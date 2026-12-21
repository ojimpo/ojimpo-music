#!/usr/bin/env bash
# NAS コンテンツ置き場（content/）のスナップショットをハードリンク方式で取得する。
#
# 使い方:
#   ./scripts/content_snapshot.sh [--keep N]
#
# 環境変数（テスト・運用上書き用）:
#   CONTENT_DIR     対象ディレクトリ（既定: /home/kouki/docker/ojimpo-music/content）
#   SNAPSHOT_DIR    保存先ディレクトリ（既定: /home/kouki/docker/ojimpo-music/content-snapshots）
#   KEEP_SNAPSHOTS  保持する世代数（既定: 30）
#
# 方式:
#   rsync -a --link-dest=<直近スナップショット> により、未変更ファイルは
#   ハードリンクで共有し、ディスク消費を抑えつつ各世代を完全なディレクトリとして保持する。
set -euo pipefail

CONTENT_DIR="${CONTENT_DIR:-/home/kouki/docker/ojimpo-music/content}"
SNAPSHOT_DIR="${SNAPSHOT_DIR:-/home/kouki/docker/ojimpo-music/content-snapshots}"
KEEP="${KEEP_SNAPSHOTS:-30}"

while [[ $# -gt 0 ]]; do
  case "$1" in
    --keep)
      KEEP="$2"
      shift 2
      ;;
    -h|--help)
      sed -n '2,16p' "$0"
      exit 0
      ;;
    *)
      echo "ERROR: 不明な引数: $1" >&2
      exit 2
      ;;
  esac
done

if ! [[ "$KEEP" =~ ^[1-9][0-9]*$ ]]; then
  echo "ERROR: --keep / KEEP_SNAPSHOTS は 1 以上の整数である必要があります: $KEEP" >&2
  exit 2
fi

if [[ ! -d "$CONTENT_DIR" ]]; then
  echo "ERROR: コンテンツディレクトリが存在しません: $CONTENT_DIR" >&2
  exit 1
fi

mkdir -p "$SNAPSHOT_DIR"

# タイムスタンプ生成（同一秒に連続実行された場合は連番を付与）
BASE_TS="$(TZ=Asia/Tokyo date +%Y%m%d-%H%M%S)"
NAME="$BASE_TS"
n=1
while [[ -e "$SNAPSHOT_DIR/$NAME" || -e "$SNAPSHOT_DIR/${NAME}.tmp" ]]; do
  NAME="${BASE_TS}-${n}"
  n=$((n + 1))
done

DEST="$SNAPSHOT_DIR/$NAME"
TMP="${DEST}.tmp"
LATEST_LINK="$SNAPSHOT_DIR/latest"

cleanup() {
  rm -rf "$TMP"
}
trap cleanup ERR

RSYNC_OPTS=(-a)
if [[ -L "$LATEST_LINK" && -d "$LATEST_LINK" ]]; then
  PREV_TARGET="$(readlink -f "$LATEST_LINK")"
  RSYNC_OPTS+=("--link-dest=$PREV_TARGET")
fi

mkdir -p "$TMP"
rsync "${RSYNC_OPTS[@]}" "$CONTENT_DIR/" "$TMP/"
chmod -R a+rX "$TMP"
mv "$TMP" "$DEST"
ln -sfn "$NAME" "$LATEST_LINK"

# 古い世代を削除（新しい順に KEEP 件だけ残す）
mapfile -t SNAPS < <(find "$SNAPSHOT_DIR" -mindepth 1 -maxdepth 1 -type d -name '[0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9]-*' -printf '%f\n' | sort -r)
if (( ${#SNAPS[@]} > KEEP )); then
  for (( i=KEEP; i<${#SNAPS[@]}; i++ )); do
    rm -rf "${SNAPSHOT_DIR:?}/${SNAPS[$i]}"
  done
fi

echo "$DEST"

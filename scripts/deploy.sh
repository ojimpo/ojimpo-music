#!/usr/bin/env bash
# ojimpo music 本番デプロイスクリプト
#
# 処理順:
#   1. 追跡ファイルの未コミット変更チェック（未追跡ファイルは無視）
#   2. 検証ゲート（データ検査＋挙動検査、--with-visual で見た目検査も実行）
#   3. index.html の ?v= を最新コミットハッシュへ更新してコミット・push
#   4. site/ へガワ資産を rsync コピー（--delete 禁止、content/ には一切触れない）
#   5. chmod -R a+rX site/ と NAS content/ 必須ファイル実在確認・配信データ検証
#   6. ローカル nginx (:8540) と公開 https://music.ojimpo.com の主要パス・画像 HTTP 200 と新 ?v= の裏取り
#
# 使い方:
#   ./scripts/deploy.sh                 # 通常デプロイ
#   ./scripts/deploy.sh --with-visual   # 見た目検査も通してからデプロイ
#   ./scripts/deploy.sh --no-push       # git push を省略（ローカル検証用）
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
SITE_DIR="${SITE_DIR:-/home/kouki/docker/ojimpo-music/site}"
CONTENT_DIR="${CONTENT_DIR:-/home/kouki/docker/ojimpo-music/content}"
PUBLIC_URL="${PUBLIC_URL:-https://music.ojimpo.com}"
LOCAL_URL="${LOCAL_URL:-http://127.0.0.1:8540}"
WITH_VISUAL=0
DO_PUSH=1

for arg in "$@"; do
  case "$arg" in
    --with-visual) WITH_VISUAL=1 ;;
    --no-push) DO_PUSH=0 ;;
    -h|--help)
      sed -n '2,18p' "$0"
      exit 0
      ;;
    *)
      echo "ERROR: 不明な引数: $arg" >&2
      exit 2
      ;;
  esac
done

cd "$ROOT"

echo "==> 1. 作業ツリー（追跡ファイル）の確認"
if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "ERROR: 追跡ファイルに未コミットの変更があります。先に commit してから実行してください。" >&2
  git status -s --untracked-files=no >&2
  exit 1
fi

if [[ ! -d "$SITE_DIR" ]]; then
  echo "ERROR: デプロイ先ディレクトリが存在しません: $SITE_DIR" >&2
  exit 1
fi

echo "==> 2. 検証ゲート（データ検査＋挙動検査）"
./scripts/run_tests.sh

if [[ "$WITH_VISUAL" -eq 1 ]]; then
  echo "==> 2b. 見た目検査 (scripts/visual_check.py)"
  python3 scripts/visual_check.py
fi

echo "==> 3. index.html の ?v= 更新"
HEAD_SHORT="$(git rev-parse --short HEAD)"
HEAD_MSG="$(git log -1 --pretty=%s)"
CURRENT_V="$(python3 -c '
import re, pathlib
s = pathlib.Path("index.html").read_text(encoding="utf-8")
m = re.search(r"css/style\.css\?v=([0-9a-f]+)", s)
print(m.group(1) if m else "")
')"

# すでに直前コミットが ?v= 更新で、その親コミットを指しているなら再コミット不要
PARENT_SHORT="$(git rev-parse --short HEAD~1 2>/dev/null || true)"
if [[ "$HEAD_MSG" == "?v=を"* && -n "$PARENT_SHORT" && "$CURRENT_V" == "$PARENT_SHORT" ]]; then
  NEW_V="$CURRENT_V"
  echo "   ?v=${NEW_V} は最新済み（スキップ）"
elif [[ "$CURRENT_V" == "$HEAD_SHORT" ]]; then
  NEW_V="$CURRENT_V"
  echo "   ?v=${NEW_V} は最新済み（スキップ）"
else
  NEW_V="$HEAD_SHORT"
  python3 - "$NEW_V" <<'PY'
import pathlib, re, sys
v = sys.argv[1]
for name in ("index.html", "record.html"):
    p = pathlib.Path(name)
    if not p.is_file():
        continue
    src = p.read_text(encoding="utf-8")
    dst, n = re.subn(r"(\?v=)[0-9a-f]{7,}", r"\g<1>" + v, src)
    if n == 0:
        raise SystemExit(f"ERROR: {name} に ?v=<hash> が見つかりません")
    p.write_text(dst, encoding="utf-8")
    print(f"   {name} の ?v= を {v} に更新 ({n} 箇所)")
PY
  git add index.html record.html
  git -c user.email=kou997@gmail.com -c user.name='Kouki Ojima' commit -m "?v=を${NEW_V}に更新"
fi

if [[ "$DO_PUSH" -eq 1 ]]; then
  echo "==> 3b. git push origin main"
  git push origin main
fi

echo "==> 4. site/ へガワ資産をコピー（--delete 禁止、content/ は変更しない）"
rsync -a \
  --exclude='.git/' \
  --exclude='.git' \
  --exclude='assets/art/raw/' \
  --exclude='assets/art/raw' \
  --exclude='tests/' \
  --exclude='docs/' \
  --exclude='__pycache__/' \
  --exclude='SAFARI-TOPBAR-*' \
  --exclude='run-safari-topbar-research.sh' \
  "$ROOT/" "$SITE_DIR/"

chmod -R a+rX "$SITE_DIR"
# Phase 1 / Phase 2 で content/ へ分離済みの旧 JS データファイルを site/ から掃除
rm -f "$SITE_DIR/data/lyrics.js" "$SITE_DIR/data/issues.js" "$SITE_DIR/data/weeks.js"

for req in issues.json weeks.json heard.json lyrics.json manifest.json discover-map.json record.json; do
  if [[ ! -f "$CONTENT_DIR/$req" ]]; then
    echo "ERROR: $CONTENT_DIR/$req が見つかりません！" >&2
    exit 1
  fi
done
echo "   content/ 必須ファイル存在確認 OK ($CONTENT_DIR)"

echo "==> 5. 配信データ検証 ($SITE_DIR + $CONTENT_DIR)"
python3 scripts/validate_data.py "$SITE_DIR" --content-dir "$CONTENT_DIR"

echo "==> 6. ローカル・公開の HTTP 200 と新 ?v=${NEW_V} の裏取り"
check_status() {
  local base="$1"
  local path="$2"
  local code
  code="$(curl -sS -o /dev/null -w "%{http_code}" "${base}${path}")"
  if [[ "$code" != "200" ]]; then
    echo "ERROR: ${base}${path} が HTTP ${code} を返しました" >&2
    exit 1
  fi
  echo "   OK ${code} ${base}${path}"
}

# /content/record.json は Record Tailnet内のみ公開（2026-12-27）のため公開側404が正。検査対象外
for p in \
  "/" \
  "/themes" \
  "/catalog" \
  "/themes/2026-12-21" \
  "/catalog/2026-12-19-extra" \
  "/map" \
  "/discover-map.json" \
  "/api/nowplaying" \
  "/api/heard-live" \
  "/api/manifest" \
  "/assets/covers/jacket-2026-12-21.jpg" \
  "/assets/og/og-2026-12-21.png"
do
  check_status "$LOCAL_URL" "$p"
  check_status "$PUBLIC_URL" "$p"
done

for base in "$LOCAL_URL" "$PUBLIC_URL"; do
  if ! curl -fsS "${base}/" | grep -q "css/style.css?v=${NEW_V}"; then
    echo "ERROR: ${base}/ の配信 HTML に css/style.css?v=${NEW_V} が含まれていません" >&2
    exit 1
  fi
  echo "   OK ?v=${NEW_V} 配信確認: ${base}/"
done

echo "DEPLOY OK (?v=${NEW_V})"

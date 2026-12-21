#!/usr/bin/env python3
"""フッター歌詞 JSON を検証し、content/lyrics.json をアトミック更新する。

Phase 1（2026-12-21）以降の lyrics sync 書き手スクリプト。
- 引数で渡された JSON ファイル（または '-' で標準入力）を読み込み、
  [{"text": "...", "source": "..."}, ...] 形式を検証する。
- 既存の content/lyrics.json と内容が同一なら何もしない
  （スナップショットも manifest 更新もスキップ）。
- 変更がある場合のみ、書き込み前に content_snapshot.sh でスナップショットを取り、
  content/lyrics.json と content/manifest.json をアトミック書き出しする。
- git コミット、index.html の ?v= 更新、site/ へのコピーは一切行わない。

使い方:
  python3 scripts/update_lyrics.py /path/to/lyrics.json
  cat lyrics.json | python3 scripts/update_lyrics.py -
"""
import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import content_lib  # noqa: E402
import validate_data  # noqa: E402


def normalize_lyrics(raw) -> list[dict]:
    """検証済みの歌詞配列を [{text, source}, ...] に正規化する（余分なキーを落とす）。"""
    errs = validate_data.validate_lyrics_obj(raw)
    if errs:
        raise ValueError("lyrics.json 検証エラー:\n" + "\n".join(f"  - {e}" for e in errs))
    return [
        {"text": item["text"], "source": item["source"]}
        for item in raw
    ]


def update_lyrics(
    *,
    input_path: str,
    content_dir: Path,
    snapshot_dir: Path,
    take_snap: bool = True,
    keep_snapshots: int = 30,
    dry_run: bool = False,
) -> dict:
    if input_path == "-":
        raw_text = sys.stdin.read()
    else:
        p = Path(input_path)
        if not p.is_file():
            raise FileNotFoundError(f"入力ファイルが見つかりません: {p}")
        raw_text = p.read_text(encoding="utf-8")

    raw = json.loads(raw_text)
    new_list = normalize_lyrics(raw)

    lyrics_path = content_dir / "lyrics.json"
    old_list = None
    if lyrics_path.is_file():
        try:
            old_list = json.loads(lyrics_path.read_text(encoding="utf-8"))
        except Exception:
            old_list = None

    if old_list == new_list:
        return {
            "changed": False,
            "count": len(new_list),
            "snapshot": None,
            "manifest": None,
        }

    if dry_run:
        return {
            "changed": True,
            "dryRun": True,
            "count": len(new_list),
            "snapshot": None,
            "manifest": None,
        }

    snap = None
    if take_snap:
        snap = content_lib.take_snapshot(
            content_dir, snapshot_dir, keep=keep_snapshots
        )

    content_lib.atomic_write_json(lyrics_path, new_list)
    manifest = content_lib.write_manifest(content_dir)

    return {
        "changed": True,
        "count": len(new_list),
        "snapshot": str(snap) if snap else None,
        "manifest": manifest,
    }


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(
        description="フッター歌詞 JSON を検証し、content/lyrics.json をアトミック更新する"
    )
    ap.add_argument(
        "input_json",
        help="入力 JSON ファイルのパス（'-' で標準入力）",
    )
    ap.add_argument(
        "--content-dir",
        default=str(content_lib.DEFAULT_CONTENT_DIR),
        help="content/ ディレクトリのパス",
    )
    ap.add_argument(
        "--snapshot-dir",
        default=str(content_lib.DEFAULT_SNAPSHOT_DIR),
        help="content-snapshots/ ディレクトリのパス",
    )
    ap.add_argument(
        "--keep-snapshots",
        type=int,
        default=30,
        help="スナップショット保持世代数（既定: 30）",
    )
    ap.add_argument(
        "--no-snapshot",
        action="store_true",
        help="書き込み前のスナップショット取得を省略する",
    )
    ap.add_argument(
        "--dry-run",
        action="store_true",
        help="検証と変更有無の確認のみ行い、書き込まない",
    )
    args = ap.parse_args(argv)

    try:
        res = update_lyrics(
            input_path=args.input_json,
            content_dir=Path(args.content_dir),
            snapshot_dir=Path(args.snapshot_dir),
            take_snap=not args.no_snapshot,
            keep_snapshots=args.keep_snapshots,
            dry_run=args.dry_run,
        )
    except Exception as e:
        print(f"ERROR: {e}", file=sys.stderr)
        return 1

    if not res["changed"]:
        print(f"NOOP: lyrics.json に変更なし ({res['count']}件)")
        return 0
    if res.get("dryRun"):
        print(f"DRY-RUN: lyrics.json に変更あり ({res['count']}件)")
        return 0

    snap_msg = f", snapshot={res['snapshot']}" if res["snapshot"] else ""
    h = (res["manifest"] or {}).get("hashes", {}).get("lyrics", "")
    print(f"UPDATED: lyrics.json ({res['count']}件, hash={h}{snap_msg})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

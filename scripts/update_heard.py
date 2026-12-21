#!/usr/bin/env python3
"""feedback-data/outcomes.json から content/heard.json を更新する。

Phase 1（2026-12-21）以降の heard refresh 書き手スクリプト。
- feedback-data/outcomes.json を読み込み、号id -> 曲index -> {plays, playDays, loved, lastPlayAt}
  を生成して検証する。
- 既存の content/heard.json と実データ（issues 部分）が同一なら何もしない
  （スナップショットも manifest 更新もスキップ）。
- 変更がある場合のみ、書き込み前に content_snapshot.sh でスナップショットを取り、
  content/heard.json と content/manifest.json をアトミック書き出しする。
- git コミット、index.html の ?v= 更新、site/ へのコピーは一切行わない。

使い方:
  python3 scripts/update_heard.py
  python3 scripts/update_heard.py --outcomes /path/to/outcomes.json --content-dir /path/to/content
  python3 scripts/update_heard.py --dry-run
"""
import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import content_lib  # noqa: E402
import validate_data  # noqa: E402


def build_heard_issues_from_outcomes(outcomes: dict) -> dict:
    """outcomes.json から heard.json の issues マップを構築する。"""
    if not isinstance(outcomes, dict) or not isinstance(outcomes.get("issues"), list):
        raise ValueError("outcomes.json: トップレベルに issues 配列がありません")

    issues_map: dict[str, dict[str, dict]] = {}
    for iss in outcomes["issues"]:
        if not isinstance(iss, dict):
            raise ValueError("outcomes.json: issue 要素がオブジェクトではありません")
        issue_id = iss.get("id") or iss.get("date")
        if not isinstance(issue_id, str) or not issue_id.strip():
            raise ValueError(f"outcomes.json: 無効な issue id: {issue_id!r}")
        tracks = iss.get("tracks")
        if not isinstance(tracks, list):
            raise ValueError(f"outcomes.json: [{issue_id}] tracks が配列ではありません")

        rows: dict[str, dict] = {}
        for pos, tr in enumerate(tracks):
            if not isinstance(tr, dict):
                raise ValueError(f"outcomes.json: [{issue_id}] tracks[{pos}] が不正です")
            idx = tr.get("index", pos)
            if not isinstance(idx, int) or isinstance(idx, bool) or idx < 0:
                raise ValueError(f"outcomes.json: [{issue_id}] 無効な曲 index: {idx!r}")
            plays = tr.get("plays_after", 0)
            play_days = tr.get("distinct_days_after", 0)
            loved = bool(tr.get("loved", False))
            last_play_at = tr.get("last_play_at")

            if not isinstance(plays, int) or isinstance(plays, bool) or plays < 0:
                raise ValueError(
                    f"outcomes.json: [{issue_id}][{idx}] plays_after が不正: {plays!r}"
                )
            if not isinstance(play_days, int) or isinstance(play_days, bool) or play_days < 0:
                raise ValueError(
                    f"outcomes.json: [{issue_id}][{idx}] distinct_days_after が不正: {play_days!r}"
                )
            if plays == 0:
                last_play_at = None
            elif not isinstance(last_play_at, int) or isinstance(last_play_at, bool) or last_play_at <= 0:
                raise ValueError(
                    f"outcomes.json: [{issue_id}][{idx}] plays={plays} ですが last_play_at が不正: {last_play_at!r}"
                )

            rows[str(idx)] = {
                "plays": plays,
                "playDays": play_days,
                "loved": loved,
                "lastPlayAt": last_play_at,
            }
        issues_map[issue_id] = rows
    return issues_map


def update_heard(
    *,
    outcomes_path: Path,
    content_dir: Path,
    snapshot_dir: Path,
    take_snap: bool = True,
    keep_snapshots: int = 30,
    dry_run: bool = False,
) -> dict:
    """outcomes.json から content/heard.json を更新する。結果辞書を返す。"""
    if not outcomes_path.is_file():
        raise FileNotFoundError(f"outcomes.json が見つかりません: {outcomes_path}")

    outcomes = json.loads(outcomes_path.read_text(encoding="utf-8"))
    new_issues = build_heard_issues_from_outcomes(outcomes)

    updated_at = content_lib.now_jst_iso()
    new_doc = {
        "updatedAt": updated_at,
        "issues": new_issues,
    }
    errs = validate_data.validate_heard_obj(new_doc)
    if errs:
        raise ValueError("heard.json 検証エラー:\n" + "\n".join(f"  - {e}" for e in errs))

    heard_path = content_dir / "heard.json"
    old_issues = None
    if heard_path.is_file():
        try:
            old_doc = json.loads(heard_path.read_text(encoding="utf-8"))
            if isinstance(old_doc, dict) and isinstance(old_doc.get("issues"), dict):
                old_issues = old_doc["issues"]
        except Exception:
            old_issues = None

    if old_issues == new_issues:
        # 変更なし：ファイル・スナップショット・manifest いずれも触らない
        return {
            "changed": False,
            "issues": len(new_issues),
            "tracks": sum(len(v) for v in new_issues.values()),
            "snapshot": None,
            "manifest": None,
        }

    if dry_run:
        return {
            "changed": True,
            "dryRun": True,
            "issues": len(new_issues),
            "tracks": sum(len(v) for v in new_issues.values()),
            "snapshot": None,
            "manifest": None,
        }

    snap = None
    if take_snap:
        snap = content_lib.take_snapshot(
            content_dir, snapshot_dir, keep=keep_snapshots
        )

    content_lib.atomic_write_json(heard_path, new_doc)
    manifest = content_lib.write_manifest(content_dir, updated_at=updated_at)

    return {
        "changed": True,
        "issues": len(new_issues),
        "tracks": sum(len(v) for v in new_issues.values()),
        "snapshot": str(snap) if snap else None,
        "manifest": manifest,
    }


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(
        description="feedback-data/outcomes.json から content/heard.json をアトミック更新する"
    )
    ap.add_argument(
        "--outcomes",
        default=str(content_lib.DEFAULT_OUTCOMES_PATH),
        help="outcomes.json のパス",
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
        help="変更有無の確認のみ行い、書き込まない",
    )
    args = ap.parse_args(argv)

    try:
        res = update_heard(
            outcomes_path=Path(args.outcomes),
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
        print(
            f"NOOP: heard.json に変更なし ({res['issues']}号 / {res['tracks']}曲)"
        )
        return 0
    if res.get("dryRun"):
        print(
            f"DRY-RUN: heard.json に変更あり ({res['issues']}号 / {res['tracks']}曲)"
        )
        return 0

    snap_msg = f", snapshot={res['snapshot']}" if res["snapshot"] else ""
    h = (res["manifest"] or {}).get("hashes", {}).get("heard", "")
    print(
        f"UPDATED: heard.json ({res['issues']}号 / {res['tracks']}曲, hash={h}{snap_msg})"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

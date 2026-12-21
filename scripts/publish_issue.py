#!/usr/bin/env python3
"""ojimpo music 号公開（publish）スクリプト。

定期便発行（平日 04:30）やリクエスト便が、新しい号 JSON（1号分、必要なら週テーマも）を
NAS コンテンツ置き場（content/）へ安全にマージ・検証・スナップショット・アトミック反映する。
git コミット・?v= 更新・site/ コピーは一切行わない。

処理順:
  1. 入力の号 JSON（＋任意で週テーマ）を読み込み、既存 issues.json / weeks.json とマージ
     （号 id 重複や週テーマ矛盾は即エラーで中断）
  2. 画像ファイル配置の確認（--assets-dir 指定時は参照画像を content/assets/... へコピー）
  3. scripts/validate_data.py と同一基準で全件検証（1件でも失敗すれば一切書き込まない）
  4. 書き込み前スナップショット取得（scripts/content_snapshot.sh）
  5. content/issues.json（および変更時 weeks.json）・content/manifest.json をアトミック書き出し
  6. （任意 --generate-og）scripts/generate_og.py で号の横長 OGP 画像を生成
  7. 最終的な validate_content で公開側整合性を裏取り

使い方:
  # 事前に画像を /home/kouki/docker/ojimpo-music/content/assets/{covers,bg,art}/ へ配置して公開
  python3 scripts/publish_issue.py /path/to/issue.json

  # 作業ディレクトリ内の assets/{covers,bg,art}/ を自動で content/assets/ へコピーしつつ公開＋OGP生成
  python3 scripts/publish_issue.py /path/to/issue.json --assets-dir /path/to/staging --generate-og

  # 週テーマも同時に登録する場合（ファイルまたは --week / --theme）
  python3 scripts/publish_issue.py /path/to/issue.json --week-json /path/to/week.json
  python3 scripts/publish_issue.py /path/to/issue.json --week 2026-12-28 --theme "次の週テーマ"

  # 検証だけ行う（書き込まない）
  python3 scripts/publish_issue.py /path/to/issue.json --dry-run

  # 号の取り消し（スナップショット取得後に指定 id を削除して manifest 更新）
  python3 scripts/publish_issue.py --remove 2026-12-99-test
"""
import argparse
import json
import os
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import content_lib  # noqa: E402
import validate_data  # noqa: E402

ALLOWED_ASSET_PREFIXES = (
    "assets/covers/",
    "assets/bg/",
    "assets/art/",
    "assets/og/",
)


def _issue_id_of(it: dict) -> str:
    raw = it.get("id")
    if isinstance(raw, str) and raw.strip():
        return raw.strip()
    d = it.get("date")
    return d.strip() if isinstance(d, str) else ""


def _collect_issue_assets(issue: dict) -> list[str]:
    """号オブジェクトが参照する画像相対パス（クエリ除去済み）を集める。"""
    rels: list[str] = []
    for key in ("art", "jacket", "ornament"):
        v = issue.get(key)
        if isinstance(v, str) and v.strip():
            rels.append(validate_data.strip_query(v))
    bg = issue.get("bg")
    if isinstance(bg, dict):
        for key in ("wide", "tall"):
            v = bg.get(key)
            if isinstance(v, str) and v.strip():
                rels.append(validate_data.strip_query(v))
    # 重複除去しつつ順序保持
    seen: set[str] = set()
    out: list[str] = []
    for r in rels:
        if r not in seen:
            seen.add(r)
            out.append(r)
    return out


def _resolve_staging_asset(assets_dir: Path, clean_rel: str) -> Path | None:
    """--assets-dir 配下から参照画像のコピー元を探す。
    1) <assets_dir>/assets/covers/foo.jpg
    2) <assets_dir>/covers/foo.jpg
    3) <assets_dir>/foo.jpg
    """
    candidates = [assets_dir / clean_rel]
    if clean_rel.startswith("assets/"):
        candidates.append(assets_dir / clean_rel[len("assets/"):])
    candidates.append(assets_dir / Path(clean_rel).name)
    for c in candidates:
        if c.is_file():
            return c
    return None


def _load_json_arg(path_or_dash: str):
    if path_or_dash == "-":
        raw = sys.stdin.read()
    else:
        p = Path(path_or_dash)
        if not p.is_file():
            raise FileNotFoundError(f"入力ファイルが見つかりません: {p}")
        raw = p.read_text(encoding="utf-8")
    return json.loads(raw)


def _merge_weeks(existing_weeks: list[dict], incoming: list[dict]) -> tuple[list[dict], bool]:
    """週テーマ配列をマージし、(merged_weeks, changed) を返す。"""
    by_week: dict[str, dict] = {}
    for w in existing_weeks:
        if isinstance(w, dict) and isinstance(w.get("week"), str):
            by_week[w["week"]] = dict(w)

    changed = False
    for w in incoming:
        if not isinstance(w, dict):
            raise ValueError(f"週テーマがオブジェクトではありません: {w!r}")
        wk = w.get("week")
        theme = w.get("theme")
        if not isinstance(wk, str) or not isinstance(theme, str):
            raise ValueError(f"週テーマには week と theme が必要です: {w!r}")
        if wk in by_week:
            if by_week[wk].get("theme") != theme:
                raise ValueError(
                    f"週 {wk} は既に別のテーマで登録されています: "
                    f"既存={by_week[wk].get('theme')!r}, 指定={theme!r}"
                )
        else:
            by_week[wk] = {"week": wk, "theme": theme}
            changed = True

    merged = sorted(by_week.values(), key=lambda x: x["week"], reverse=True)
    return merged, changed


def _insert_issue(existing_issues: list[dict], new_issue: dict) -> list[dict]:
    """号を既存 issues 配列へマージする（id 重複はエラー、date 降順の位置へ挿入）。"""
    new_id = _issue_id_of(new_issue)
    if not new_id:
        raise ValueError("号 JSON に有効な date または id がありません")

    for it in existing_issues:
        if isinstance(it, dict) and _issue_id_of(it) == new_id:
            raise ValueError(f"号 id が既に存在します（重複）: {new_id}")

    new_date = str(new_issue.get("date") or "")
    # 既存配列は新しい順（date 降順）。同じ date より前（先頭側）に差し込む
    merged = list(existing_issues)
    insert_at = len(merged)
    for idx, it in enumerate(merged):
        cur_date = str(it.get("date") or "") if isinstance(it, dict) else ""
        if new_date >= cur_date:
            insert_at = idx
            break
    merged.insert(insert_at, new_issue)
    return merged


def publish_issue(
    *,
    issue_obj: dict,
    weeks_to_add: list[dict] | None = None,
    content_dir: Path,
    snapshot_dir: Path,
    site_root: Path = ROOT,
    assets_dir: Path | None = None,
    take_snap: bool = True,
    keep_snapshots: int = 30,
    dry_run: bool = False,
    generate_og: bool = False,
) -> dict:
    if not isinstance(issue_obj, dict):
        raise ValueError("号 JSON のルートは 1 号分のオブジェクトである必要があります")
    if not content_dir.is_dir():
        raise FileNotFoundError(f"content_dir が存在しません: {content_dir}")

    issues_path = content_dir / "issues.json"
    weeks_path = content_dir / "weeks.json"
    existing_issues = (
        json.loads(issues_path.read_text(encoding="utf-8"))
        if issues_path.is_file()
        else []
    )
    existing_weeks = (
        json.loads(weeks_path.read_text(encoding="utf-8"))
        if weeks_path.is_file()
        else []
    )

    merged_weeks, weeks_changed = _merge_weeks(existing_weeks, weeks_to_add or [])
    merged_issues = _insert_issue(existing_issues, issue_obj)
    issue_id = _issue_id_of(issue_obj)

    # 1. ガワ設定読み込み
    site = validate_data.load_site_config(site_root)
    s_errs, valid_kinds = validate_data.validate_site_obj(site)
    if s_errs:
        raise ValueError("data/site.js 検証エラー:\n" + "\n".join(f"  - {e}" for e in s_errs))

    # 2. コピー予定アセットの確認（dry-run 時はまだコピーしない）
    planned_copies: list[tuple[Path, Path]] = []
    extra_asset_roots: list[Path] = []
    if assets_dir is not None:
        if not assets_dir.is_dir():
            raise FileNotFoundError(f"assets_dir が存在しません: {assets_dir}")
        for clean_rel in _collect_issue_assets(issue_obj):
            dest = content_dir / clean_rel
            if dest.is_file():
                continue
            if not clean_rel.startswith(ALLOWED_ASSET_PREFIXES):
                continue
            src = _resolve_staging_asset(assets_dir, clean_rel)
            if src is not None:
                planned_copies.append((src, dest))
        # 検証用：assets_dir に存在してこれからコピー予定のファイルも解決可能にする
        extra_asset_roots.append(assets_dir)

    # 3. 検証ゲート（通らなければ一切書き込まない）
    w_errs, week_set = validate_data.validate_weeks_obj(merged_weeks)
    # コピー予定先の仮想パスも考慮して検査する
    planned_rel_set = {str(dest.relative_to(content_dir)) for _, dest in planned_copies}

    class _VirtualAssetRoot:
        """検証時にコピー予定ファイルを実在扱いするための軽量チェック補助。"""

        def __init__(self, rels: set[str]):
            self._rels = rels

        def __truediv__(self, rel: str):
            exists = rel in self._rels

            class _FakeFile:
                def is_file(self_inner):
                    return exists

            return _FakeFile()

    asset_roots: list = [content_dir, site_root]
    if planned_rel_set:
        asset_roots.insert(1, _VirtualAssetRoot(planned_rel_set))

    i_errs = validate_data.validate_issues_obj(
        merged_issues,
        valid_kinds=valid_kinds,
        week_set=week_set,
        asset_roots=asset_roots,
    )
    all_errs = w_errs + i_errs
    if all_errs:
        raise ValueError(
            "データ検証エラー（公開を中止しました）:\n"
            + "\n".join(f"  - {e}" for e in all_errs)
        )

    if dry_run:
        return {
            "dryRun": True,
            "id": issue_id,
            "totalIssues": len(merged_issues),
            "weeksChanged": weeks_changed,
            "copiedAssets": [str(d.relative_to(content_dir)) for _, d in planned_copies],
            "snapshot": None,
            "manifest": None,
        }

    # 4. 書き込み前スナップショット取得
    snap = None
    if take_snap:
        snap = content_lib.take_snapshot(
            content_dir, snapshot_dir, keep=keep_snapshots
        )

    # 5. アセットコピー（指定時）
    copied: list[str] = []
    for src, dest in planned_copies:
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dest)
        os.chmod(dest, 0o644)
        copied.append(str(dest.relative_to(content_dir)))

    # 6. アトミック書き出し＋manifest 更新
    updated_at = content_lib.now_jst_iso()
    if weeks_changed or not weeks_path.is_file():
        content_lib.atomic_write_json(weeks_path, merged_weeks)
    content_lib.atomic_write_json(issues_path, merged_issues)
    manifest = content_lib.write_manifest(content_dir, updated_at=updated_at)

    # 7. OGP 画像生成（任意）
    og_generated = None
    if generate_og:
        cmd = [
            sys.executable,
            str(ROOT / "scripts" / "generate_og.py"),
            issue_id,
            "--content-dir",
            str(content_dir),
        ]
        subprocess.run(cmd, check=True)
        og_generated = f"assets/og/og-{issue_id}.png"

    # 8. 公開側最終裏取り
    final_errs = validate_data.validate_content(
        content_dir, site_root=site_root, valid_kinds=valid_kinds
    )
    if final_errs:
        raise RuntimeError(
            "書き出し後の検証に失敗しました（スナップショットから復旧してください）:\n"
            + "\n".join(f"  - {e}" for e in final_errs)
        )

    return {
        "dryRun": False,
        "id": issue_id,
        "totalIssues": len(merged_issues),
        "weeksChanged": weeks_changed,
        "copiedAssets": copied,
        "ogGenerated": og_generated,
        "snapshot": str(snap) if snap else None,
        "manifest": manifest,
    }


def remove_issue(
    *,
    issue_id: str,
    content_dir: Path,
    snapshot_dir: Path,
    site_root: Path = ROOT,
    take_snap: bool = True,
    keep_snapshots: int = 30,
    dry_run: bool = False,
) -> dict:
    """指定 id の号を content/issues.json から削除し、manifest を更新する。"""
    issues_path = content_dir / "issues.json"
    if not issues_path.is_file():
        raise FileNotFoundError(f"issues.json が見つかりません: {issues_path}")
    existing_issues = json.loads(issues_path.read_text(encoding="utf-8"))
    remaining = [
        it for it in existing_issues
        if not (isinstance(it, dict) and _issue_id_of(it) == issue_id)
    ]
    if len(remaining) == len(existing_issues):
        raise ValueError(f"削除対象の号 id が見つかりません: {issue_id}")

    if dry_run:
        return {
            "dryRun": True,
            "removed": issue_id,
            "totalIssues": len(remaining),
            "snapshot": None,
            "manifest": None,
        }

    snap = None
    if take_snap:
        snap = content_lib.take_snapshot(
            content_dir, snapshot_dir, keep=keep_snapshots
        )

    content_lib.atomic_write_json(issues_path, remaining)
    manifest = content_lib.write_manifest(content_dir)
    errs = validate_data.validate_content(content_dir, site_root=site_root)
    if errs:
        raise RuntimeError(
            "削除後の検証に失敗しました:\n" + "\n".join(f"  - {e}" for e in errs)
        )
    return {
        "dryRun": False,
        "removed": issue_id,
        "totalIssues": len(remaining),
        "snapshot": str(snap) if snap else None,
        "manifest": manifest,
    }


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(
        description="ojimpo music の号 JSON を検証し、NAS content/ へ安全に公開する"
    )
    ap.add_argument(
        "issue_json",
        nargs="?",
        default=None,
        help="1号分の号 JSON ファイル（'-' で標準入力）。--remove 指定時は不要",
    )
    ap.add_argument(
        "--week-json",
        default=None,
        help="同時登録する週テーマ JSON ファイル（{week, theme} またはその配列）",
    )
    ap.add_argument("--week", default=None, help="同時登録する週の月曜 (YYYY-MM-DD)")
    ap.add_argument("--theme", default=None, help="--week と組で指定する週テーマ名")
    ap.add_argument(
        "--assets-dir",
        default=None,
        help="号が参照する画像（covers/bg/art/og）のコピー元ディレクトリ",
    )
    ap.add_argument(
        "--generate-og",
        action="store_true",
        help="公開後に scripts/generate_og.py で横長 OGP 画像を生成する",
    )
    ap.add_argument(
        "--remove",
        metavar="ISSUE_ID",
        default=None,
        help="指定した号 id を issues.json から安全に削除する",
    )
    ap.add_argument(
        "--content-dir",
        default=str(content_lib.DEFAULT_CONTENT_DIR),
        help="NAS content/ ディレクトリのパス",
    )
    ap.add_argument(
        "--snapshot-dir",
        default=str(content_lib.DEFAULT_SNAPSHOT_DIR),
        help="content-snapshots/ ディレクトリのパス",
    )
    ap.add_argument(
        "--site-root",
        default=str(ROOT),
        help="data/site.js があるリポジトリルート",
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
        help="検証のみ行い、ファイルへの書き込みを行わない",
    )
    args = ap.parse_args(argv)

    try:
        if args.remove:
            res = remove_issue(
                issue_id=args.remove,
                content_dir=Path(args.content_dir),
                snapshot_dir=Path(args.snapshot_dir),
                site_root=Path(args.site_root),
                take_snap=not args.no_snapshot,
                keep_snapshots=args.keep_snapshots,
                dry_run=args.dry_run,
            )
            tag = "DRY-RUN REMOVE" if res["dryRun"] else "REMOVED"
            snap_msg = f", snapshot={res['snapshot']}" if res["snapshot"] else ""
            print(
                f"{tag}: {res['removed']} (残り {res['totalIssues']}号{snap_msg})"
            )
            return 0

        if not args.issue_json:
            ap.error("issue_json を指定するか --remove ISSUE_ID を指定してください")

        issue_obj = _load_json_arg(args.issue_json)
        weeks_to_add: list[dict] = []
        if args.week_json:
            wraw = _load_json_arg(args.week_json)
            if isinstance(wraw, dict):
                weeks_to_add.append(wraw)
            elif isinstance(wraw, list):
                weeks_to_add.extend(wraw)
            else:
                raise ValueError("--week-json はオブジェクトまたは配列である必要があります")
        if args.week or args.theme:
            if not (args.week and args.theme):
                raise ValueError("--week と --theme はセットで指定してください")
            weeks_to_add.append({"week": args.week, "theme": args.theme})

        res = publish_issue(
            issue_obj=issue_obj,
            weeks_to_add=weeks_to_add,
            content_dir=Path(args.content_dir),
            snapshot_dir=Path(args.snapshot_dir),
            site_root=Path(args.site_root),
            assets_dir=Path(args.assets_dir) if args.assets_dir else None,
            take_snap=not args.no_snapshot,
            keep_snapshots=args.keep_snapshots,
            dry_run=args.dry_run,
            generate_og=args.generate_og,
        )
    except Exception as e:
        print(f"ERROR: {e}", file=sys.stderr)
        return 1

    if res["dryRun"]:
        print(
            f"DRY-RUN OK: {res['id']} (計 {res['totalIssues']}号, "
            f"weeksChanged={res['weeksChanged']}, copy予定={len(res['copiedAssets'])}件)"
        )
        return 0

    h = (res["manifest"] or {}).get("hashes", {}).get("issues", "")
    snap_msg = f", snapshot={res['snapshot']}" if res["snapshot"] else ""
    og_msg = f", og={res['ogGenerated']}" if res.get("ogGenerated") else ""
    print(
        f"PUBLISHED: {res['id']} (計 {res['totalIssues']}号, hash={h}, "
        f"copied={len(res['copiedAssets'])}件{og_msg}{snap_msg})"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

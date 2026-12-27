#!/usr/bin/env python3
"""ojimpo music のデータ検証スクリプト（標準ライブラリ＋Node.js のみ）。

ガワ設定 data/site.js（Node.js vm で読み込み）と、NAS コンテンツ置き場
content/ 内の JSON（issues.json / weeks.json / heard.json / lyrics.json /
discover-map.json / manifest.json）および参照画像ファイルの実在を検査する。
正規表現による JS パースは行わない。

使い方:
  python3 scripts/validate_data.py --content-dir /home/kouki/docker/ojimpo-music/content
  python3 scripts/validate_data.py /path/to/site --content-dir /path/to/content
  python3 scripts/validate_data.py --site-only

終了コード:
  0: 全項目合格
  1: 1件以上の検証エラー
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import unicodedata
from datetime import date, datetime, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_CONTENT_DIR = Path(
    os.environ.get("OJIMPO_CONTENT_DIR", "/home/kouki/docker/ojimpo-music/content")
)

DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
SPOTIFY_TRACK_RE = re.compile(
    r"^https://open\.spotify\.com/track/[A-Za-z0-9]{22}(?:\?.*)?$"
)
THEME_KINDS = frozenset({"intro", "dig", "noise", "deepdive", "wrapup"})
MAX_LEAD_LEN = 100
MAX_META_WIDTH = 12.0

_NODE_SITE_LOADER = r"""
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = process.argv[1];
const rel = "data/site.js";
const ctx = vm.createContext({ window: {} });
const code = fs.readFileSync(path.join(root, rel), "utf8");
vm.runInContext(code, ctx, { filename: rel, timeout: 5000 });

process.stdout.write(JSON.stringify({ site: ctx.window.OJIMPO_SITE }));
"""


def find_node():
    candidates = [
        os.environ.get("NODE_BIN"),
        shutil.which("node"),
        str(Path.home() / ".local" / "bin" / "node"),
    ]
    for c in candidates:
        if c and os.path.isfile(c) and os.access(c, os.X_OK):
            return c
    return None


def load_site_config(root: Path) -> dict:
    """Node.js の vm で data/site.js を安全に評価して返す。"""
    node = find_node()
    if not node:
        raise RuntimeError(
            "node が見つかりません（NODE_BIN または ~/.local/bin/node を確認してください）"
        )
    site_js = root / "data" / "site.js"
    if not site_js.is_file():
        raise FileNotFoundError("必須ファイルが見つかりません: data/site.js")

    res = subprocess.run(
        [node, "-e", _NODE_SITE_LOADER, str(root)],
        capture_output=True,
        text=True,
        timeout=15,
    )
    if res.returncode != 0:
        err = (res.stderr or res.stdout).strip()
        raise RuntimeError(f"data/site.js の読み込みに失敗しました:\n{err}")
    return json.loads(res.stdout).get("site")


def is_strict_int(v):
    return isinstance(v, int) and not isinstance(v, bool)


def parse_ymd(s):
    if not isinstance(s, str) or not DATE_RE.match(s):
        return None
    try:
        return datetime.strptime(s, "%Y-%m-%d").date()
    except ValueError:
        return None


def monday_of(d: date) -> str:
    return (d - timedelta(days=d.weekday())).strftime("%Y-%m-%d")


def fullwidth_len(s: str) -> float:
    """全角=1、半角=0.5 換算の表示文字数。"""
    total = 0.0
    for ch in s:
        eaw = unicodedata.east_asian_width(ch)
        if eaw in ("Na", "H"):
            total += 0.5
        else:
            total += 1.0
    return total


def strip_query(rel: str) -> str:
    return rel.split("?", 1)[0].lstrip("/")


def validate_site_obj(site) -> tuple[list[str], set[str]]:
    """data/site.js の OJIMPO_SITE を検証し、(errors, valid_kinds) を返す。"""
    errors: list[str] = []
    valid_kinds: set[str] = set()
    if not isinstance(site, dict):
        return ["data/site.js: window.OJIMPO_SITE がオブジェクトではありません"], valid_kinds
    kinds = site.get("kinds")
    if not isinstance(kinds, list) or not kinds:
        errors.append("data/site.js: kinds が空または配列ではありません")
    else:
        for idx, k in enumerate(kinds):
            if not isinstance(k, dict) or not isinstance(k.get("key"), str) or not k["key"]:
                errors.append(f"data/site.js: kinds[{idx}] に有効な key がありません")
            else:
                if k["key"] in valid_kinds:
                    errors.append(f"data/site.js: kinds の key が重複しています: {k['key']}")
                valid_kinds.add(k["key"])
    return errors, valid_kinds


def validate_weeks_obj(weeks) -> tuple[list[str], set[str]]:
    """weeks.json の配列を検証し、(errors, week_set) を返す。"""
    errors: list[str] = []
    week_set: set[str] = set()
    if not isinstance(weeks, list):
        return ["weeks.json: ルートが配列ではありません"], week_set
    for idx, w in enumerate(weeks):
        if not isinstance(w, dict):
            errors.append(f"weeks.json: weeks[{idx}] がオブジェクトではありません")
            continue
        wk = w.get("week")
        d = parse_ymd(wk)
        if d is None:
            errors.append(
                f"weeks.json: weeks[{idx}].week が実在する YYYY-MM-DD ではありません: {wk!r}"
            )
        else:
            if d.weekday() != 0:
                errors.append(f"weeks.json: weeks[{idx}].week ({wk}) が月曜ではありません")
            if wk in week_set:
                errors.append(f"weeks.json: week が重複しています: {wk}")
            week_set.add(wk)
        theme = w.get("theme")
        if not isinstance(theme, str) or not theme.strip():
            errors.append(f"weeks.json: weeks[{idx}].theme が空です")
    return errors, week_set


def _asset_exists(clean_rel: str, asset_roots: list[Path]) -> bool:
    for base in asset_roots:
        if (base / clean_rel).is_file():
            return True
    return False


def validate_issues_obj(
    issues,
    *,
    valid_kinds: set[str],
    week_set: set[str],
    asset_roots: list[Path],
) -> list[str]:
    """issues.json の配列を検証し、エラーメッセージ一覧を返す。"""
    errors: list[str] = []
    if not isinstance(issues, list):
        return ["issues.json: ルートが配列ではありません"]

    seen_ids: set[str] = set()
    for idx, it in enumerate(issues):
        if not isinstance(it, dict):
            errors.append(f"issues[{idx}]: オブジェクトではありません")
            continue

        raw_date = it.get("date")
        raw_id = it.get("id")
        label = raw_id or raw_date or f"index={idx}"

        # date & id
        d = parse_ymd(raw_date)
        if d is None:
            errors.append(f"[{label}] date が実在する YYYY-MM-DD ではありません: {raw_date!r}")
        if raw_id is not None:
            if not isinstance(raw_id, str) or not raw_id.strip():
                errors.append(f"[{label}] id が空文字列または非文字列です: {raw_id!r}")
            elif isinstance(raw_date, str) and not raw_id.startswith(raw_date):
                errors.append(f"[{label}] id ({raw_id}) が date ({raw_date}) で始まっていません")

        issue_id = raw_id if isinstance(raw_id, str) and raw_id else raw_date
        if isinstance(issue_id, str) and issue_id:
            if issue_id in seen_ids:
                errors.append(f"[{issue_id}] 号 id が重複しています")
            seen_ids.add(issue_id)

        # kind & weeks membership
        kind = it.get("kind")
        if not isinstance(kind, str) or (valid_kinds and kind not in valid_kinds):
            errors.append(f"[{label}] kind が data/site.js の kinds にありません: {kind!r}")
        elif kind in THEME_KINDS and d is not None:
            wk = monday_of(d)
            if wk not in week_set:
                errors.append(
                    f"[{label}] テーマ週の号（kind={kind}）の週 {wk} が weeks.json にありません"
                )

        # title / lead
        title = it.get("title")
        if not isinstance(title, str) or not title.strip():
            errors.append(f"[{label}] title が必須です")

        lead = it.get("lead")
        if not isinstance(lead, str) or not lead.strip():
            errors.append(f"[{label}] lead が必須です")
        elif len(lead) > MAX_LEAD_LEN:
            errors.append(f"[{label}] lead が {MAX_LEAD_LEN} 文字を超えています ({len(lead)}文字)")

        # asset files
        def check_asset(field_name, rel_path, required=False):
            if rel_path is None:
                if required:
                    errors.append(f"[{label}] {field_name} が必須です")
                return
            if not isinstance(rel_path, str) or not rel_path.strip():
                errors.append(f"[{label}] {field_name} のパスが不正です: {rel_path!r}")
                return
            clean = strip_query(rel_path)
            if not _asset_exists(clean, asset_roots):
                errors.append(f"[{label}] {field_name} のファイルが存在しません: {clean}")

        check_asset("art", it.get("art"), required=True)
        if "jacket" in it and it["jacket"] is not None:
            check_asset("jacket", it.get("jacket"))
        if "ornament" in it and it["ornament"] is not None:
            check_asset("ornament", it.get("ornament"))
        if "bg" in it and it["bg"] is not None:
            bg = it["bg"]
            if not isinstance(bg, dict):
                errors.append(f"[{label}] bg がオブジェクトではありません")
            else:
                check_asset("bg.wide", bg.get("wide"), required=True)
                check_asset("bg.tall", bg.get("tall"), required=True)

        # more
        more = it.get("more")
        if not isinstance(more, dict):
            errors.append(f"[{label}] more が必須です")
        else:
            if not isinstance(more.get("title"), str) or not more["title"].strip():
                errors.append(f"[{label}] more.title が必須です")
            if not isinstance(more.get("intro"), str) or not more["intro"].strip():
                errors.append(f"[{label}] more.intro が必須です")
            body = more.get("body")
            if not isinstance(body, list) or not body or not all(
                isinstance(p, str) and p.strip() for p in body
            ):
                errors.append(f"[{label}] more.body は1段落以上の文字列配列が必要です")

            # sources（出典、任意。2026-12-24 Wikipedia 式）：[{label, url}] で、
            # 本文中の [n] マーカー（1始まり）と対応する
            sources = more.get("sources")
            if sources is not None:
                if not isinstance(sources, list) or not sources:
                    errors.append(f"[{label}] more.sources は1件以上の配列が必要です")
                else:
                    for si, src in enumerate(sources):
                        if not isinstance(src, dict) or not str(src.get("label", "")).strip():
                            errors.append(f"[{label}] more.sources[{si}].label が必須です")
                        u = src.get("url") if isinstance(src, dict) else None
                        if not isinstance(u, str) or not u.startswith(("https://", "http://")):
                            errors.append(f"[{label}] more.sources[{si}].url が http(s) URL ではありません: {u!r}")
                    if isinstance(body, list):
                        import re as _re
                        for para in body:
                            if isinstance(para, str):
                                for mk in _re.findall(r"\[(\d+)\]", para):
                                    if not (1 <= int(mk) <= len(sources)):
                                        errors.append(f"[{label}] 本文の出典マーカー [{mk}] が more.sources の範囲外です")

        # tracks
        tracks = it.get("tracks")
        if not isinstance(tracks, list) or len(tracks) < 1:
            errors.append(f"[{label}] tracks は1曲以上必要です")
        else:
            for ti, tr in enumerate(tracks):
                tlabel = f"[{label}] tracks[{ti}]"
                if not isinstance(tr, dict):
                    errors.append(f"{tlabel}: オブジェクトではありません")
                    continue
                if not isinstance(tr.get("title"), str) or not tr["title"].strip():
                    errors.append(f"{tlabel}: title が必須です")
                if not isinstance(tr.get("artist"), str) or not tr["artist"].strip():
                    errors.append(f"{tlabel}: artist が必須です")

                if "url" in tr and tr["url"] is not None:
                    u = tr["url"]
                    if not isinstance(u, str) or not SPOTIFY_TRACK_RE.match(u):
                        errors.append(
                            f"{tlabel}: url が Spotify track 形式ではありません: {u!r}"
                        )

                if "plays" in tr and tr["plays"] is not None:
                    plays = tr["plays"]
                    if not is_strict_int(plays) or plays < 0:
                        errors.append(
                            f"{tlabel}: plays は 0 以上の整数である必要があります: {plays!r}"
                        )
                    elif plays > 0:
                        lpa = tr.get("lastPlayAt")
                        if not is_strict_int(lpa) or lpa <= 0:
                            errors.append(
                                f"{tlabel}: plays={plays} ですが lastPlayAt が正の整数ではありません: {lpa!r}"
                            )
                if "lastPlayAt" in tr and tr["lastPlayAt"] is not None:
                    lpa = tr["lastPlayAt"]
                    if not is_strict_int(lpa) or lpa <= 0:
                        errors.append(
                            f"{tlabel}: lastPlayAt が正の整数ではありません: {lpa!r}"
                        )

                if "meta" in tr and tr["meta"] is not None:
                    meta = tr["meta"]
                    if not isinstance(meta, str):
                        errors.append(f"{tlabel}: meta が文字列ではありません: {meta!r}")
                    else:
                        w = fullwidth_len(meta)
                        if w > MAX_META_WIDTH:
                            errors.append(
                                f"{tlabel}: meta が全角換算{MAX_META_WIDTH:g}文字を超えています ({w:g}文字): {meta!r}"
                            )

    return errors


def validate_heard_obj(obj, *, issues=None) -> list[str]:
    """heard.json のデータ構造を検証する。issues が渡された場合は号id・曲index範囲も確認する。"""
    errors: list[str] = []
    if not isinstance(obj, dict):
        return ["heard.json: ルートがオブジェクトではありません"]
    updated_at = obj.get("updatedAt")
    if updated_at is not None and (not isinstance(updated_at, str) or not updated_at.strip()):
        errors.append(f"heard.json: updatedAt が不正です: {updated_at!r}")
    issues_map = obj.get("issues")
    if not isinstance(issues_map, dict):
        errors.append("heard.json: issues がオブジェクトではありません")
        return errors

    track_counts = None
    if isinstance(issues, list):
        track_counts = {}
        for it in issues:
            if isinstance(it, dict):
                iid = it.get("id") or it.get("date")
                tr = it.get("tracks")
                if isinstance(iid, str) and isinstance(tr, list):
                    track_counts[iid] = len(tr)

    for issue_id, rows in issues_map.items():
        if not isinstance(issue_id, str) or not issue_id.strip():
            errors.append(f"heard.json: 無効な号idキー: {issue_id!r}")
            continue
        if not isinstance(rows, dict):
            errors.append(f"heard.json: [{issue_id}] がオブジェクトではありません")
            continue
        for idx_s, row in rows.items():
            label = f"heard.json: [{issue_id}][{idx_s}]"
            if not isinstance(idx_s, str) or not idx_s.isdigit():
                errors.append(f"{label}: 曲indexキーが非負整数文字列ではありません")
                continue
            idx = int(idx_s)
            if track_counts is not None and issue_id in track_counts:
                if idx >= track_counts[issue_id]:
                    errors.append(
                        f"{label}: 曲index {idx} が号の曲数({track_counts[issue_id]})を超えています"
                    )
            if not isinstance(row, dict):
                errors.append(f"{label}: オブジェクトではありません")
                continue
            plays = row.get("plays")
            play_days = row.get("playDays")
            loved = row.get("loved")
            last_play_at = row.get("lastPlayAt")
            if not is_strict_int(plays) or plays < 0:
                errors.append(f"{label}: plays は0以上の整数である必要があります: {plays!r}")
            if not is_strict_int(play_days) or play_days < 0:
                errors.append(
                    f"{label}: playDays は0以上の整数である必要があります: {play_days!r}"
                )
            if not isinstance(loved, bool):
                errors.append(f"{label}: loved は真偽値である必要があります: {loved!r}")
            if is_strict_int(plays) and plays > 0:
                if not is_strict_int(last_play_at) or last_play_at <= 0:
                    errors.append(
                        f"{label}: plays={plays} ですが lastPlayAt が正の整数ではありません: {last_play_at!r}"
                    )
            elif last_play_at is not None:
                if not is_strict_int(last_play_at) or last_play_at <= 0:
                    errors.append(f"{label}: lastPlayAt が正の整数ではありません: {last_play_at!r}")
    return errors


def validate_lyrics_obj(obj) -> list[str]:
    """lyrics.json のデータ構造を検証する。"""
    errors: list[str] = []
    if not isinstance(obj, list) or len(obj) < 1:
        return ["lyrics.json: 1件以上の配列である必要があります"]
    for idx, item in enumerate(obj):
        if not isinstance(item, dict):
            errors.append(f"lyrics.json[{idx}]: オブジェクトではありません")
            continue
        text = item.get("text")
        source = item.get("source")
        if not isinstance(text, str) or not text.strip():
            errors.append(f"lyrics.json[{idx}]: text が空または非文字列です")
        if not isinstance(source, str) or not source.strip():
            errors.append(f"lyrics.json[{idx}]: source が空または非文字列です")
    return errors


SPOTIFY_PLAYLIST_RE = re.compile(
    r"^https://open\.spotify\.com/playlist/[A-Za-z0-9]{22}(?:\?.*)?$"
)


def validate_record_obj(obj, *, asset_roots=None) -> list[str]:
    """record.json（Record 週の聴取記録）を検証する。

    形式: {schema: "ojimpo-record/v1", weeks: [週レコード, ...]}（新しい週が先）。
    週レコード: week（月曜）/ date（日曜）/ title / lead / bg / ornament /
    playlistUrl（null 可、後から差し込む）/ playlist（12曲）/
    article.blocks / summary / daily / designationTop / archive。
    """
    errors: list[str] = []
    if not isinstance(obj, dict):
        return ["record.json: ルートがオブジェクトではありません"]
    if obj.get("schema") != "ojimpo-record/v1":
        errors.append(f"record.json: schema が ojimpo-record/v1 ではありません: {obj.get('schema')!r}")
    weeks = obj.get("weeks")
    if not isinstance(weeks, list) or not weeks:
        return errors + ["record.json: weeks は1件以上の配列が必要です"]
    seen = set()
    prev_week = None
    for idx, w in enumerate(weeks):
        label = f"record.json: weeks[{idx}]"
        if not isinstance(w, dict):
            errors.append(f"{label}: オブジェクトではありません")
            continue
        wk = parse_ymd(w.get("week"))
        if wk is None or wk.weekday() != 0:
            errors.append(f"{label}.week が月曜の YYYY-MM-DD ではありません: {w.get('week')!r}")
        else:
            if w["week"] in seen:
                errors.append(f"{label}.week が重複しています: {w['week']}")
            seen.add(w["week"])
            if prev_week is not None and w["week"] >= prev_week:
                errors.append(f"{label}.week が降順（新しい週が先）になっていません")
            prev_week = w["week"]
            sun = parse_ymd(w.get("date"))
            if sun is None or (sun - wk).days != 6:
                errors.append(f"{label}.date が week の6日後（日曜）ではありません: {w.get('date')!r}")
        for field in ("title", "lead"):
            if not isinstance(w.get(field), str) or not w[field].strip():
                errors.append(f"{label}.{field} が必須です")
        if isinstance(w.get("lead"), str) and len(w["lead"]) > MAX_LEAD_LEN:
            errors.append(f"{label}.lead が {MAX_LEAD_LEN} 文字を超えています ({len(w['lead'])}文字)")
        bg = w.get("bg")
        if bg is not None:
            if not isinstance(bg, dict) or not bg.get("wide") or not bg.get("tall"):
                errors.append(f"{label}.bg は wide/tall を持つオブジェクトが必要です")
            elif asset_roots:
                for k in ("wide", "tall"):
                    if not _asset_exists(strip_query(bg[k]), asset_roots):
                        errors.append(f"{label}.bg.{k} のファイルが存在しません: {bg[k]}")
        if asset_roots and w.get("ornament"):
            if not _asset_exists(strip_query(w["ornament"]), asset_roots):
                errors.append(f"{label}.ornament のファイルが存在しません: {w['ornament']}")
        purl = w.get("playlistUrl")
        if purl is not None and not (isinstance(purl, str) and SPOTIFY_PLAYLIST_RE.match(purl)):
            errors.append(f"{label}.playlistUrl が Spotify playlist 形式ではありません: {purl!r}")
        playlist = w.get("playlist")
        if not isinstance(playlist, list) or len(playlist) != 12:
            errors.append(f"{label}.playlist は12曲必要です: {len(playlist) if isinstance(playlist, list) else playlist!r}")
        else:
            for ti, t in enumerate(playlist):
                tl = f"{label}.playlist[{ti}]"
                if not isinstance(t, dict):
                    errors.append(f"{tl}: オブジェクトではありません")
                    continue
                if not str(t.get("title", "")).strip() or not str(t.get("artist", "")).strip():
                    errors.append(f"{tl}: title/artist が必須です")
                if t.get("url") is not None and not SPOTIFY_TRACK_RE.match(str(t["url"])):
                    errors.append(f"{tl}.url が Spotify track 形式ではありません: {t['url']!r}")
                if t.get("spotifyUri") is not None and not re.fullmatch(
                        r"spotify:track:[A-Za-z0-9]{22}", str(t["spotifyUri"])):
                    errors.append(f"{tl}.spotifyUri が不正です: {t['spotifyUri']!r}")
        blocks = (w.get("article") or {}).get("blocks") if isinstance(w.get("article"), dict) else None
        if not isinstance(blocks, list) or not blocks:
            errors.append(f"{label}.article.blocks は1件以上の配列が必要です")
        else:
            for bi, b in enumerate(blocks):
                if not isinstance(b, dict) or b.get("type") not in ("p", "figure"):
                    errors.append(f"{label}.article.blocks[{bi}].type は p/figure が必要です")
                elif b["type"] == "p" and not str(b.get("text", "")).strip():
                    errors.append(f"{label}.article.blocks[{bi}].text が必須です")
                elif b["type"] == "figure" and b.get("kind") not in ("designation", "daily"):
                    errors.append(f"{label}.article.blocks[{bi}].kind は designation/daily が必要です")
        summary = w.get("summary")
        if not isinstance(summary, dict) or not is_strict_int(summary.get("plays")):
            errors.append(f"{label}.summary.plays が整数ではありません")
        daily = w.get("daily")
        if not isinstance(daily, dict) or len(daily) != 7:
            errors.append(f"{label}.daily は7日分必要です")
        archive = w.get("archive")
        if not isinstance(archive, dict):
            errors.append(f"{label}.archive が必須です")
        else:
            for k in ("top_tracks", "top_artists", "albums_through", "new_artists", "returns"):
                if not isinstance(archive.get(k), list):
                    errors.append(f"{label}.archive.{k} が配列ではありません")
    return errors


def validate_content(
    content_dir: Path,
    *,
    site_root: Path | None = None,
    valid_kinds: set[str] | None = None,
    extra_asset_roots: list[Path] | None = None,
) -> list[str]:
    """NAS コンテンツ置き場（content/）の JSON と参照画像を検証する。"""
    errors: list[str] = []
    if not content_dir.is_dir():
        return [f"content_dir が存在しません: {content_dir}"]

    if valid_kinds is None:
        sroot = site_root or ROOT
        try:
            site = load_site_config(sroot)
            s_errs, valid_kinds = validate_site_obj(site)
            errors.extend(s_errs)
        except Exception as e:
            errors.append(str(e))
            valid_kinds = set()

    # weeks.json
    weeks_path = content_dir / "weeks.json"
    week_set: set[str] = set()
    if not weeks_path.is_file():
        errors.append(f"weeks.json が見つかりません: {weeks_path}")
    else:
        try:
            weeks_obj = json.loads(weeks_path.read_text(encoding="utf-8"))
        except Exception as e:
            errors.append(f"weeks.json の JSON 読み込みに失敗しました: {e}")
        else:
            w_errs, week_set = validate_weeks_obj(weeks_obj)
            errors.extend(w_errs)

    # issues.json
    issues_path = content_dir / "issues.json"
    issues_obj = None
    asset_roots = [content_dir]
    if extra_asset_roots:
        asset_roots.extend(extra_asset_roots)
    if site_root is not None:
        asset_roots.append(site_root)

    if not issues_path.is_file():
        errors.append(f"issues.json が見つかりません: {issues_path}")
    else:
        try:
            issues_obj = json.loads(issues_path.read_text(encoding="utf-8"))
        except Exception as e:
            errors.append(f"issues.json の JSON 読み込みに失敗しました: {e}")
        else:
            errors.extend(
                validate_issues_obj(
                    issues_obj,
                    valid_kinds=valid_kinds,
                    week_set=week_set,
                    asset_roots=asset_roots,
                )
            )

    # heard.json
    heard_path = content_dir / "heard.json"
    if not heard_path.is_file():
        errors.append(f"heard.json が見つかりません: {heard_path}")
    else:
        try:
            heard_obj = json.loads(heard_path.read_text(encoding="utf-8"))
        except Exception as e:
            errors.append(f"heard.json の JSON 読み込みに失敗しました: {e}")
        else:
            errors.extend(validate_heard_obj(heard_obj, issues=issues_obj))

    # lyrics.json
    lyrics_path = content_dir / "lyrics.json"
    if not lyrics_path.is_file():
        errors.append(f"lyrics.json が見つかりません: {lyrics_path}")
    else:
        try:
            lyrics_obj = json.loads(lyrics_path.read_text(encoding="utf-8"))
        except Exception as e:
            errors.append(f"lyrics.json の JSON 読み込みに失敗しました: {e}")
        else:
            errors.extend(validate_lyrics_obj(lyrics_obj))

    # discover-map.json（あれば形式検証）
    dm_path = content_dir / "discover-map.json"
    if dm_path.is_file():
        try:
            dm_obj = json.loads(dm_path.read_text(encoding="utf-8"))
            if not isinstance(dm_obj, dict):
                errors.append("discover-map.json: ルートがオブジェクトではありません")
        except Exception as e:
            errors.append(f"discover-map.json の JSON 読み込みに失敗しました: {e}")

    # record.json（Record 週の聴取記録）
    record_path = content_dir / "record.json"
    if not record_path.is_file():
        errors.append(f"record.json が見つかりません: {record_path}")
    else:
        try:
            record_obj = json.loads(record_path.read_text(encoding="utf-8"))
        except Exception as e:
            errors.append(f"record.json の JSON 読み込みに失敗しました: {e}")
        else:
            errors.extend(validate_record_obj(record_obj, asset_roots=asset_roots))

    # manifest.json
    manifest_path = content_dir / "manifest.json"
    if not manifest_path.is_file():
        errors.append(f"manifest.json が見つかりません: {manifest_path}")
    else:
        try:
            m = json.loads(manifest_path.read_text(encoding="utf-8"))
        except Exception as e:
            errors.append(f"manifest.json の JSON 読み込みに失敗しました: {e}")
        else:
            if not isinstance(m, dict):
                errors.append("manifest.json: ルートがオブジェクトではありません")
            else:
                if not is_strict_int(m.get("version")) or m["version"] < 1:
                    errors.append(f"manifest.json: version が不正です: {m.get('version')!r}")
                for key, prefix in (
                    ("issues", "/content/issues.json"),
                    ("weeks", "/content/weeks.json"),
                    ("heard", "/content/heard.json"),
                    ("lyrics", "/content/lyrics.json"),
                    ("record", "/content/record.json"),
                ):
                    val = m.get(key)
                    if not isinstance(val, str) or not val.startswith(prefix):
                        errors.append(f"manifest.json: {key} の URL が不正です: {val!r}")
                hashes = m.get("hashes")
                if not isinstance(hashes, dict):
                    errors.append("manifest.json: hashes がオブジェクトではありません")
                else:
                    for key in ("issues", "weeks", "heard", "lyrics", "record"):
                        h = hashes.get(key)
                        if not isinstance(h, str) or not re.fullmatch(r"[0-9a-f]{8,64}", h):
                            errors.append(f"manifest.json: hashes.{key} が不正です: {h!r}")
    return errors


def validate(root: Path, *, content_dir: Path | None = None) -> list[str]:
    """サイト設定 data/site.js と（指定時は）content_dir を一括検証する。"""
    try:
        site = load_site_config(root)
    except Exception as e:
        return [str(e)]
    errors, valid_kinds = validate_site_obj(site)
    if content_dir is not None:
        errors.extend(
            validate_content(content_dir, site_root=root, valid_kinds=valid_kinds)
        )
    return errors


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(
        description="ojimpo music の data/site.js および content/ を検証する"
    )
    ap.add_argument(
        "target_dir",
        nargs="?",
        default=str(ROOT),
        help="サイト（data/site.js を持つディレクトリ。省略時はリポジトリルート）",
    )
    ap.add_argument(
        "--content-dir",
        default=None,
        help="NAS content/ ディレクトリ（省略時は既定ディレクトリが存在すれば自動使用）",
    )
    ap.add_argument(
        "--site-only",
        action="store_true",
        help="data/site.js のみ検証し content/ 検証を省略する",
    )
    ap.add_argument("-q", "--quiet", action="store_true", help="合格時の出力を抑える")
    args = ap.parse_args(argv)

    target = Path(args.target_dir).resolve()
    cdir: Path | None = None
    if not args.site_only:
        if args.content_dir:
            cdir = Path(args.content_dir).resolve()
        elif DEFAULT_CONTENT_DIR.is_dir():
            cdir = DEFAULT_CONTENT_DIR.resolve()

    errors = validate(target, content_dir=cdir)
    if errors:
        print(f"FAIL: {len(errors)}件のエラー ({target})", file=sys.stderr)
        for e in errors:
            print(f"  - {e}", file=sys.stderr)
        return 1
    if not args.quiet:
        extra = f" + content={cdir}" if cdir else " (site-only)"
        print(f"OK: データ検証合格 ({target}{extra})")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

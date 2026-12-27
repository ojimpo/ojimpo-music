#!/usr/bin/env python3
"""Record（週の聴取記録）の生成・公開スクリプト。

週定義は月曜〜日曜（JST）。データ正本は scrobble-gateway の SQLite
（読み取り専用で開く）。集計 → 切り口候補 → 記事（LLM/人が差し込む）
→ アーカイブ → 記録プレイリスト12曲 → アートワーク解決 → content/record.json
へのマージ公開までを担う。手順の詳細は docs/record.md。

使い方:
  # 1. 集計と切り口候補を出す（記事を書く材料）
  python3 scripts/record_week.py aggregate --week 2026-12-21 --out /tmp/week.json

  # 2. 記事JSON（{title, lead, blocks}）を差し込んで公開する
  python3 scripts/record_week.py publish --week 2026-12-21 --article /tmp/article.json

  # 3. 後から記録プレイリストのURLを差し込む（Spotify発行は別担当）
  python3 scripts/record_week.py set-playlist --week 2026-12-21 \
      --url https://open.spotify.com/playlist/<id>

アートワーク: 曲URIは spotify_play_contexts → content/issues.json の順で解決し、
取れたURIは Spotify oEmbed（認証不要）でジャケットURLに変換してキャッシュする。
どちらにも無い曲は unresolved として出力するので、Spotify検索（MCP search_tracks
等、間隔8〜15秒・429で即停止）で解決し --resolved <json> で渡す。
resolved 形式: {"<artist>|<track>": {"uri": "spotify:track:...", "artwork": "https://..."}}
（artwork 省略時は oEmbed で取得する）
"""
import argparse
import json
import os
import re
import sqlite3
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import content_lib  # noqa: E402

JST = timezone(timedelta(hours=9))
ROOT = Path(__file__).resolve().parent.parent
DEFAULT_DB = Path(os.environ.get(
    "OJIMPO_SCROBBLE_DB", "/home/kouki/dev/scrobble-gateway/data/lastfm.sqlite"))
DEFAULT_CACHE = Path(os.environ.get(
    "OJIMPO_RECORD_CACHE",
    "/home/kouki/docker/ojimpo-music/feedback-data/record-artwork-cache.json"))

# 表示名の正規化（試作 build_prod.py と同じ置換。データ側の表記揺れを吸収）
DISPLAY_FIXES = {"7Co": "7co", "Brandy Senki": "ブランデー戦記",
                 "SPITZ": "スピッツ", "rubens": "リュベンス"}


def disp(name):
    return DISPLAY_FIXES.get(name, name)


def norm(s):
    s = unicodedata.normalize("NFKC", s or "").lower()
    return re.sub(r"[\s・'\"’“”「」『』（）()\[\].,、。!！?？:：;；\-–—~〜]", "", s)


def fmt(u):
    return datetime.fromtimestamp(u, JST).strftime("%Y.%m.%d %H:%M")


def day(u):
    return datetime.fromtimestamp(u, JST).strftime("%Y-%m-%d")


# ---------------------------------------------------------------- 集計

def aggregate(db_path, monday, end_unix=None):
    """月曜0時JSTから7日間（end_unix 指定時はそこまで）を集計する。"""
    start_dt = datetime.strptime(monday, "%Y-%m-%d").replace(tzinfo=JST)
    if start_dt.weekday() != 0:
        raise SystemExit(f"--week {monday} は月曜ではありません")
    start = int(start_dt.timestamp())
    end = min(start + 7 * 86400, end_unix) if end_unix else start + 7 * 86400
    now = int(time.time())
    if start <= now < start + 7 * 86400:
        end = min(end, now)
    prev = start - 7 * 86400

    con = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
    rows = con.execute(
        "SELECT played_at_unix,artist,album,track,loved FROM scrobbles "
        "WHERE played_at_unix>=? AND played_at_unix<? ORDER BY played_at_unix",
        (prev, end)).fetchall()
    cur = [r for r in rows if r[0] >= start]
    old = [r for r in rows if r[0] < start]

    first, lastbefore = {}, {}
    for u, a in con.execute(
            "SELECT played_at_unix,artist FROM scrobbles WHERE played_at_unix<? "
            "ORDER BY played_at_unix", (start,)):
        first.setdefault(a, u)
        lastbefore[a] = u

    ca, oa = Counter(r[1] for r in cur), Counter(r[1] for r in old)
    ct = Counter((r[1], r[3]) for r in cur)
    track_days, track_loved = defaultdict(set), {}
    for u, a, al, t, l in cur:
        track_days[(a, t)].add(day(u))
        track_loved[(a, t)] = max(track_loved.get((a, t), 0), l)
    artist_top = {a: max((n, t) for (aa, t), n in ct.items() if aa == a)[1]
                  for a in ca}

    top_tracks = [{"artist": disp(a), "track": t, "plays": n,
                   "days": len(track_days[(a, t)]),
                   "loved": bool(track_loved[(a, t)])}
                  for (a, t), n in ct.most_common(10)]
    top_artists = [{"artist": disp(a), "plays": n, "prev": oa[a],
                    "delta": n - oa[a], "top_track": artist_top[a]}
                   for a, n in ca.most_common(10)]

    def runs_of(data):
        runs, c = [], []
        for r in data:
            if c and r[1] == c[-1][1] and r[2] == c[-1][2] and r[0] - c[-1][0] < 1800:
                c.append(r)
            else:
                if len(c) >= 4:
                    runs.append(c)
                c = [r]
        if len(c) >= 4:
            runs.append(c)
        return runs

    runs, prev_runs = runs_of(cur), runs_of(old)
    run_list = [{"artist": disp(r[0][1]), "album": r[0][2], "start": fmt(r[0][0]),
                 "date": datetime.fromtimestamp(r[0][0], JST).strftime("%m.%d"),
                 "time": datetime.fromtimestamp(r[0][0], JST).strftime("%H:%M"),
                 "plays": len(r), "distinct": len(set(x[3] for x in r)),
                 "first_track": r[0][3]} for r in runs]
    albums = {}
    for r in runs:
        k = (r[0][1], r[0][2])
        e = albums.setdefault(k, {"artist": disp(k[0]), "album": k[1], "runs": 0,
                                  "plays": 0, "tracks": set(), "dates": []})
        e["runs"] += 1
        e["plays"] += len(r)
        e["tracks"].update(x[3] for x in r)
        e["dates"].append(datetime.fromtimestamp(r[0][0], JST).strftime("%m.%d"))
    album_list = sorted(
        ({"artist": e["artist"], "album": e["album"], "runs": e["runs"],
          "plays": e["plays"], "distinct_tracks": len(e["tracks"]),
          "dates": e["dates"]} for e in albums.values()),
        key=lambda e: -e["plays"])

    new_artists = sorted(
        ({"artist": disp(a), "plays": ca[a], "top_track": artist_top[a]}
         for a in ca if a not in first and ca[a] >= 2),
        key=lambda e: -e["plays"])
    returns = sorted(
        ({"artist": disp(a), "plays": ca[a],
          "gap_days": round((start - lastbefore[a]) / 86400),
          "top_track": artist_top[a]}
         for a in ca if a in lastbefore and start - lastbefore[a] > 180 * 86400),
        key=lambda e: -e["plays"])

    daily = Counter(day(r[0]) for r in cur)
    prev_daily = Counter(day(r[0]) for r in old)
    hourly = Counter(datetime.fromtimestamp(r[0], JST).hour for r in cur)
    prev_hourly = Counter(datetime.fromtimestamp(r[0], JST).hour for r in old)

    def band(data, hours):
        return sum(1 for r in data
                   if datetime.fromtimestamp(r[0], JST).hour in hours)

    loved_heard = sorted(
        ({"artist": disp(a), "track": t, "plays": n,
          "days": len(track_days[(a, t)])}
         for (a, t), n in ct.items() if track_loved[(a, t)]),
        key=lambda e: -e["plays"])
    once = sum(1 for n in ct.values() if n == 1)
    top5_share = round(100 * sum(n for _, n in ct.most_common(5)) / len(cur)) if cur else 0

    # 一曲指名候補: null context、gap G>60秒。
    # G = (次played_at - 次duration) - 前played_at（played_at は終了時刻）。
    # 候補表示であり断定しない。context 記録開始前の週は空になる。
    ctx = con.execute(
        "SELECT played_at_unix,track_name,artist_name,context_type,duration_ms,"
        "track_uri FROM spotify_play_contexts "
        "WHERE played_at_unix>=? AND played_at_unix<? ORDER BY played_at_unix",
        (prev, end)).fetchall()
    designations = []
    for i in range(1, len(ctx)):
        p, n = ctx[i - 1], ctx[i]
        if n[3] is not None or n[4] is None:
            continue
        g = (n[0] - n[4] / 1000) - p[0]
        if g > 60 and n[0] >= start:
            designations.append({"at": fmt(n[0]), "artist": disp(n[2]),
                                 "track": n[1], "gap_sec": round(g)})
    des_counter = Counter((d["artist"], d["track"]) for d in designations)
    ctx_in_week = [c for c in ctx if c[0] >= start]

    # 記録プレイリスト12曲: よく聴いた5 → アルバム通し代表 → 新規2 → 戻り2
    # → よく聴いた続き。同一アーティストは2曲まで。
    playlist, seen = [], set()

    def add(artist, track, tag):
        if (artist, track) in seen or len(playlist) >= 12:
            return
        if sum(1 for p in playlist if p["artist"] == artist) >= 2:
            return
        seen.add((artist, track))
        raw = next((k for k in ct if disp(k[0]) == artist and k[1] == track), None)
        playlist.append({"artist": artist, "title": track, "tag": tag,
                         "plays": ct.get(raw, 0) if raw else 0,
                         "days": len(track_days.get(raw, [])) if raw else 0,
                         "loved": bool(track_loved.get(raw, 0)) if raw else False})

    for e in top_tracks[:5]:
        add(e["artist"], e["track"], "よく聴いた")
    for e in album_list[:4]:
        cand = Counter(r[3] for r in cur
                       if disp(r[1]) == e["artist"] and r[2] == e["album"])
        if cand and cand.most_common(1)[0][1] >= 2:
            add(e["artist"], cand.most_common(1)[0][0], "アルバム通し")
    for e in new_artists[:2]:
        add(e["artist"], e["top_track"], "新しく出会った")
    for e in returns[:2]:
        add(e["artist"], e["top_track"], "戻ってきた")
    for e in top_tracks[5:]:
        add(e["artist"], e["track"], "よく聴いた")
    for (a, t), n in ct.most_common(40):
        if len(playlist) >= 12:
            break
        add(disp(a), t, "よく聴いた")

    uri_index = {}
    for tn, an, uri in con.execute(
            "SELECT track_name,artist_name,track_uri FROM spotify_play_contexts "
            "WHERE track_uri IS NOT NULL"):
        uri_index.setdefault((norm(an), norm(tn)), uri)
        uri_index.setdefault((norm(disp(an)), norm(tn)), uri)
    con.close()

    sunday = (start_dt + timedelta(days=6)).strftime("%Y-%m-%d")
    out = {
        "schema": "ojimpo-listening-archive/v1",
        "generated_at": fmt(now),
        "week": monday,
        "date": sunday,
        "period": {"definition": "mon-sun week (JST)",
                   "start": fmt(start), "end": fmt(end),
                   "in_progress": end < start + 7 * 86400},
        "summary": {
            "plays": len(cur), "prev_plays": len(old),
            "artists": len(ca), "prev_artists": len(oa),
            "new_artists": sum(1 for a in ca if a not in first),
            "album_runs": len(runs),
            "album_run_plays": sum(len(r) for r in runs),
            "album_run_share_pct": round(100 * sum(len(r) for r in runs) / len(cur)) if cur else 0,
            "prev_album_runs": len(prev_runs),
            "prev_album_run_plays": sum(len(r) for r in prev_runs),
            "distinct_tracks": len(ct), "once_tracks": once,
            "top5_share_pct": top5_share,
            "loved_tracks_heard": len(loved_heard),
            "designation_candidates": len(designations),
            "context_coverage": len(ctx_in_week),
        },
        "daily": {day(start + i * 86400): daily.get(day(start + i * 86400), 0)
                  for i in range(7)},
        "prev_daily": dict(sorted(prev_daily.items())),
        "hourly": {str(h): hourly[h] for h in range(24)},
        "prev_hourly": {str(h): prev_hourly[h] for h in range(24)},
        "bands": {"morning_6_9": band(cur, range(6, 10)),
                  "prev_morning_6_9": band(old, range(6, 10)),
                  "evening_17_20": band(cur, range(17, 21)),
                  "prev_evening_17_20": band(old, range(17, 21)),
                  "night_21_24": band(cur, range(21, 24)),
                  "prev_night_21_24": band(old, range(21, 24))},
        "album_runs_timeline": run_list,
        "designation_candidates": designations,
        "designation_top": [{"artist": a, "track": t, "count": n}
                            for (a, t), n in des_counter.most_common(8)],
        "loved_heard_top": loved_heard[:10],
        "archive": {"top_tracks": top_tracks, "top_artists": top_artists,
                    "albums_through": album_list,
                    "new_artists": new_artists[:8], "returns": returns[:8],
                    "record_playlist": playlist},
    }
    out["angles"] = angle_candidates(out)
    return out, uri_index


def angle_candidates(d):
    """切り口候補をデータから出す。記事はこの中から1つ選んで書く（docs/record.md）。"""
    s, b, arc = d["summary"], d["bands"], d["archive"]
    angles = []
    des = d["designation_top"]
    if des and des[0]["count"] >= 3:
        angles.append({
            "key": "designation",
            "score": des[0]["count"] * 2 + s["designation_candidates"] // 10,
            "evidence": f"一曲指名候補{s['designation_candidates']}件、最多は{des[0]['artist']}「{des[0]['track']}」{des[0]['count']}回"})
    if s["prev_album_run_plays"]:
        ratio = s["album_run_plays"] / s["prev_album_run_plays"]
        if ratio >= 1.5 or ratio <= 0.67:
            angles.append({
                "key": "album_runs", "score": abs(ratio - 1) * 10,
                "evidence": f"アルバム通し{s['album_runs']}回・{s['album_run_plays']}再生（前週{s['prev_album_runs']}回・{s['prev_album_run_plays']}再生、全体の{s['album_run_share_pct']}%）"})
    if s["new_artists"] >= 30:
        top_new = arc["new_artists"][0]["plays"] if arc["new_artists"] else 0
        angles.append({
            "key": "new_names", "score": s["new_artists"] / 5,
            "evidence": f"新規アーティスト{s['new_artists']}組、最多でも{top_new}回"})
    if arc["returns"]:
        r = arc["returns"][0]
        angles.append({
            "key": "returns", "score": min(r["gap_days"] / 200, 8),
            "evidence": f"{r['artist']}が{r['gap_days']}日ぶりに{r['plays']}回"})
    for name, cur_v, prev_v in (("夕方17〜20時", b["evening_17_20"], b["prev_evening_17_20"]),
                                ("朝6〜9時", b["morning_6_9"], b["prev_morning_6_9"]),
                                ("夜21〜24時", b["night_21_24"], b["prev_night_21_24"])):
        if prev_v >= 40 and (cur_v / prev_v >= 1.4 or cur_v / prev_v <= 0.7):
            angles.append({
                "key": "time_band", "score": abs(cur_v / prev_v - 1) * 12,
                "evidence": f"{name}が前週{prev_v}回→{cur_v}回"})
    daily = list(d["daily"].values())
    if daily and max(daily) >= 2 * max(1, sorted(daily)[3]):
        angles.append({
            "key": "daily_shape", "score": 5,
            "evidence": f"日別再生 {daily}（最多{max(daily)}回）"})
    if s["distinct_tracks"]:
        once_pct = round(100 * s["once_tracks"] / s["distinct_tracks"])
        if once_pct >= 80:
            angles.append({
                "key": "once_share", "score": once_pct / 12,
                "evidence": f"{s['distinct_tracks']}曲中{s['once_tracks']}曲（{once_pct}%）が1回だけ、上位5曲の占有{s['top5_share_pct']}%"})
    surge = max(arc["top_artists"], key=lambda a: a["delta"], default=None)
    if surge and surge["delta"] >= 15:
        angles.append({
            "key": "artist_surge", "score": surge["delta"] / 3,
            "evidence": f"{surge['artist']}が前週{surge['prev']}回→{surge['plays']}回（代表曲「{surge['top_track']}」）"})
    return sorted(angles, key=lambda a: -a["score"])


# ------------------------------------------------------- アートワーク解決

def load_cache(path):
    if path.is_file():
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except Exception:
            return {}
    return {}


def save_cache(path, cache):
    path.parent.mkdir(parents=True, exist_ok=True)
    content_lib.atomic_write_json(path, cache)


def oembed_artwork(track_url):
    q = urllib.parse.urlencode({"url": track_url})
    req = urllib.request.Request(
        f"https://open.spotify.com/oembed?{q}",
        headers={"User-Agent": "ojimpo-music record_week"})
    with urllib.request.urlopen(req, timeout=20) as r:
        return json.loads(r.read().decode("utf-8")).get("thumbnail_url")


def uri_to_url(uri):
    m = re.match(r"spotify:track:([A-Za-z0-9]{22})$", uri or "")
    return f"https://open.spotify.com/track/{m.group(1)}" if m else None


def resolve_artwork(agg, uri_index, content_dir, cache, resolved):
    """archive 行と記録プレイリストの各曲に artwork / spotifyUri を付ける。

    解決順: キャッシュ → --resolved → spotify_play_contexts → issues.json。
    URIが取れたら oEmbed でジャケットURLを取得しキャッシュする。
    戻り値: 未解決リスト [{artist, track, key}]（Spotify検索で解決して再実行）。
    """
    issues_index = {}
    issues_path = content_dir / "issues.json"
    if issues_path.is_file():
        for it in json.loads(issues_path.read_text(encoding="utf-8")):
            for t in it.get("tracks", []):
                m = re.search(r"track/([A-Za-z0-9]{22})", t.get("url") or "")
                if m:
                    issues_index.setdefault(
                        (norm(t.get("artist")), norm(t.get("title"))),
                        f"spotify:track:{m.group(1)}")
                    issues_index.setdefault(
                        (norm(disp(t.get("artist") or "")), norm(t.get("title"))),
                        f"spotify:track:{m.group(1)}")

    def resolve(artist, track):
        key = f"{artist}|{track}"
        hit = cache.get(key) or {}
        res = (resolved or {}).get(key) or {}
        uri = hit.get("uri") or res.get("uri")
        art = hit.get("artwork") or res.get("artwork")
        if not uri:
            uri = (uri_index.get((norm(artist), norm(track)))
                   or issues_index.get((norm(artist), norm(track))))
        if uri and not art:
            url = uri_to_url(uri)
            if url:
                try:
                    art = oembed_artwork(url)
                except Exception as e:
                    print(f"WARN: oEmbed失敗 {key}: {e}", file=sys.stderr)
        if uri or art:
            cache[key] = {"uri": uri, "artwork": art}
        return uri, art

    arc = agg["archive"]
    for e in arc["top_artists"]:
        _, e["artwork"] = resolve(e["artist"], e["top_track"])
    for e in arc["albums_through"]:
        cand = [p for p in arc["record_playlist"] if p["artist"] == e["artist"]]
        track = cand[0]["title"] if cand else None
        e["artwork"] = resolve(e["artist"], track)[1] if track else None
    for name in ("new_artists", "returns"):
        for e in arc[name][:6]:
            _, e["artwork"] = resolve(e["artist"], e["top_track"])
    for p in arc["record_playlist"]:
        uri, art = resolve(p["artist"], p["title"])
        p["spotifyUri"] = uri
        p["url"] = uri_to_url(uri)
        p["artwork"] = art

    unresolved, seen_keys = [], set()
    rows = ([(e["artist"], e["top_track"], e.get("artwork")) for e in arc["top_artists"]]
            + [(e["artist"], e["top_track"], e.get("artwork"))
               for e in arc["new_artists"][:6]]
            + [(e["artist"], e["top_track"], e.get("artwork"))
               for e in arc["returns"][:6]]
            + [(p["artist"], p["title"], p.get("artwork"))
               for p in arc["record_playlist"]])
    for artist, track, art in rows:
        key = f"{artist}|{track}"
        if not art and key not in seen_keys:
            seen_keys.add(key)
            unresolved.append({"artist": artist, "track": track, "key": key})
    return unresolved


# ---------------------------------------------------------------- 公開

def pick_bg_ornament(content_dir, monday):
    """その週の号（無ければ直近の号）の背景・モチーフを借りる。"""
    issues_path = content_dir / "issues.json"
    if not issues_path.is_file():
        return None, None
    issues = json.loads(issues_path.read_text(encoding="utf-8"))
    sunday = (datetime.strptime(monday, "%Y-%m-%d") + timedelta(days=6)).strftime("%Y-%m-%d")
    in_week = [it for it in issues if monday <= (it.get("date") or "") <= sunday]
    pool = in_week or issues
    if not pool:
        return None, None
    it = sorted(pool, key=lambda x: x.get("date") or "")[-1]
    return it.get("bg"), it.get("ornament") or "assets/art/vinyl.png"


def build_week_record(agg, article, content_dir):
    bg, ornament = pick_bg_ornament(content_dir, agg["week"])
    return {
        "week": agg["week"],
        "date": agg["date"],
        "title": article["title"],
        "lead": article["lead"],
        "angle": article.get("angle"),
        "bg": bg,
        "ornament": ornament,
        "playlistUrl": article.get("playlistUrl"),
        "playlist": agg["archive"]["record_playlist"],
        "article": {"blocks": article["blocks"]},
        "summary": agg["summary"],
        "daily": agg["daily"],
        "bands": agg["bands"],
        "designationTop": agg["designation_top"],
        "designationCount": agg["summary"]["designation_candidates"],
        "archive": {k: agg["archive"][k] for k in
                    ("top_tracks", "top_artists", "albums_through",
                     "new_artists", "returns")},
        "generatedAt": agg["generated_at"],
        "period": agg["period"],
    }


def load_record_doc(content_dir):
    path = content_dir / "record.json"
    if path.is_file():
        doc = json.loads(path.read_text(encoding="utf-8"))
        if isinstance(doc, dict) and isinstance(doc.get("weeks"), list):
            return doc
    return {"schema": "ojimpo-record/v1", "weeks": []}


def publish_doc(content_dir, doc):
    """検証 → スナップショット → record.json/manifest アトミック書き出し → 再検証。"""
    import validate_data
    doc["weeks"] = sorted(doc["weeks"], key=lambda w: w["week"], reverse=True)
    errs = validate_data.validate_record_obj(doc)
    if errs:
        raise SystemExit("record.json 検証エラー:\n  - " + "\n  - ".join(errs))
    content_lib.take_snapshot(content_dir, content_lib.DEFAULT_SNAPSHOT_DIR)
    content_lib.atomic_write_json(content_dir / "record.json", doc)
    content_lib.write_manifest(content_dir)
    errs = validate_data.validate(ROOT, content_dir=content_dir)
    if errs:
        raise SystemExit("公開後の全体検証エラー:\n  - " + "\n  - ".join(errs))


def main(argv=None):
    ap = argparse.ArgumentParser(description="Record（週の聴取記録）生成・公開")
    sub = ap.add_subparsers(dest="cmd", required=True)

    def common(p):
        p.add_argument("--week", required=True, help="月曜 YYYY-MM-DD")
        p.add_argument("--db", default=str(DEFAULT_DB))
        p.add_argument("--content-dir", default=str(content_lib.DEFAULT_CONTENT_DIR))
        p.add_argument("--cache", default=str(DEFAULT_CACHE))
        p.add_argument("--resolved", default=None,
                       help="Spotify検索で解決した {artist|track:{uri,artwork}} JSON")

    p = sub.add_parser("aggregate", help="集計＋切り口候補をJSONで出す")
    common(p)
    p.add_argument("--out", default="-")

    p = sub.add_parser("publish", help="記事を差し込んで content/record.json へ公開")
    common(p)
    p.add_argument("--article", required=True,
                   help="{title, lead, angle?, playlistUrl?, blocks}")
    p.add_argument("--keep-playlist-url", action="store_true",
                   help="既存週の playlistUrl を保持する（再生成時）")

    p = sub.add_parser("set-playlist", help="記録プレイリストURLを後から差し込む")
    p.add_argument("--week", required=True)
    p.add_argument("--url", required=True,
                   help="https://open.spotify.com/playlist/<id>（空文字で未発行に戻す）")
    p.add_argument("--content-dir", default=str(content_lib.DEFAULT_CONTENT_DIR))

    args = ap.parse_args(argv)
    content_dir = Path(getattr(args, "content_dir", content_lib.DEFAULT_CONTENT_DIR))

    if args.cmd == "set-playlist":
        doc = load_record_doc(content_dir)
        for w in doc["weeks"]:
            if w["week"] == args.week:
                w["playlistUrl"] = args.url or None
                break
        else:
            raise SystemExit(f"record.json に週 {args.week} がありません")
        publish_doc(content_dir, doc)
        print(f"OK: {args.week} playlistUrl={args.url or None}")
        return 0

    agg, uri_index = aggregate(Path(args.db), args.week)
    resolved = (json.loads(Path(args.resolved).read_text(encoding="utf-8"))
                if args.resolved else {})
    cache = load_cache(Path(args.cache))
    unresolved = resolve_artwork(agg, uri_index, content_dir, cache, resolved)
    save_cache(Path(args.cache), cache)
    agg["unresolved_artwork"] = unresolved

    if args.cmd == "aggregate":
        text = json.dumps(agg, ensure_ascii=False, indent=1)
        if args.out == "-":
            print(text)
        else:
            Path(args.out).write_text(text + "\n", encoding="utf-8")
            print(f"OK: {args.out} plays={agg['summary']['plays']} "
                  f"angles={[a['key'] for a in agg['angles']]} "
                  f"unresolved={len(unresolved)}")
            for u in unresolved:
                print(f"  unresolved: {u['key']}")
        return 0

    article = json.loads(Path(args.article).read_text(encoding="utf-8"))
    record = build_week_record(agg, article, content_dir)
    doc = load_record_doc(content_dir)
    old = next((w for w in doc["weeks"] if w["week"] == args.week), None)
    if old and args.keep_playlist_url and not record["playlistUrl"]:
        record["playlistUrl"] = old.get("playlistUrl")
    doc["weeks"] = [w for w in doc["weeks"] if w["week"] != args.week] + [record]
    publish_doc(content_dir, doc)
    print(f"OK: published {args.week} 「{record['title']}」 "
          f"plays={agg['summary']['plays']} playlist={len(record['playlist'])}曲 "
          f"unresolved={len(unresolved)}")
    for u in unresolved:
        print(f"  unresolved: {u['key']}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

#!/usr/bin/env python3
"""ojimpo music owner-feedback receiver.

Trust model: this service is only reachable through the site's nginx
(/api/feedback/). Public traffic arrives via Cloudflare, where a
Cloudflare Access application on that path authenticates the owner and
sets Cf-Access-Authenticated-User-Email. The service accepts requests
only when that header matches an allowed address.
Entries are appended to /data/feedback.jsonl; the weekday delivery job
consumes them and records consumed ids in /data/processed.json.
Entries with issueDate=null are comments on tracks outside the catalog
(e.g. whatever the owner is playing right now); they carry
trackTitle/trackArtist instead.
Entries may also carry issueId, the catalog's per-issue identifier
(issueDate, or issueDate plus a suffix such as "2026-12-10-extra"),
which disambiguates multiple issues published on the same date.
issueDate is always stored alongside it, for readability and for
legacy entries that predate issueId.
GET /api/feedback/nowplaying proxies Last.fm user.getRecentTracks and
reports the owner's currently playing track, if any.
Canonical source: the ojimpo-music repo, feedback/app.py. The docker
build context is a deployed copy; edit the repo, then copy it over.
"""
import base64
import json
import os
import re
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import uuid
import html as html_mod
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ALLOWED = {e.strip() for e in os.environ.get(
    "FEEDBACK_ALLOWED_EMAILS", "kou997@gmail.com").split(",") if e.strip()}
DATA_DIR = os.environ.get("FEEDBACK_DATA_DIR", "/data")
SITE_DIR = os.environ.get("SITE_DIR", "/site")
CONTENT_DIR = os.environ.get("CONTENT_DIR", "/content")
LOG = os.path.join(DATA_DIR, "feedback.jsonl")
GUEST_LOG = os.path.join(DATA_DIR, "guest.jsonl")
GUEST_HITS = {}  # ip -> [timestamps]（Guest Selector のレート制限）
PROCESSED = os.path.join(DATA_DIR, "processed.json")
FLOW_POOL = os.path.join(DATA_DIR, "flow-pool.json")
FLOW_LOG = os.path.join(DATA_DIR, "flow-sessions.jsonl")
FLOW_STEER = os.path.join(DATA_DIR, "flow-steer-request.json")
JST = timezone(timedelta(hours=9))
LOCK = threading.Lock()
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
ISSUE_ID_RE = re.compile(r"^\d{4}-\d{2}-\d{2}(-[a-z0-9]+)*$")
LASTFM_KEY = os.environ.get("LASTFM_API_KEY", "")
LASTFM_USER = os.environ.get("LASTFM_USER", "")
SPOTIFY_CLIENT_ID = os.environ.get("SPOTIFY_CLIENT_ID", "")
SPOTIFY_CLIENT_SECRET = os.environ.get("SPOTIFY_CLIENT_SECRET", "")
SPOTIFY_TOKEN_PATH = os.path.join(DATA_DIR, "spotify-token.json")
SPOTIFY_REDIRECT_URI = "https://music.ojimpo.com/api/feedback/spotify/callback"
SPOTIFY_AUTH_STATE = os.path.join(DATA_DIR, "spotify-auth-state.json")
SPOTIFY_SCOPES = ("user-library-read user-library-modify user-read-currently-playing "
                  "streaming user-read-email user-read-private "
                  "user-read-playback-state user-modify-playback-state "
                  "user-read-recently-played")  # Flow用に2026-12-17拡張
SPOTIFY_API = "https://api.spotify.com/v1"
_NP = {"at": 0.0, "data": None}
_NPP = {"at": 0.0, "data": None}
_RECENT = {"at": 0.0, "data": []}
_HEARD = {"at": 0.0, "data": None}



def _flow_append(entry):
    entry = {"id": uuid.uuid4().hex,
             "ts": datetime.now(JST).isoformat(timespec="seconds"), **entry}
    with LOCK:
        os.makedirs(DATA_DIR, exist_ok=True)
        with open(FLOW_LOG, "a", encoding="utf-8") as f:
            f.write(json.dumps(entry, ensure_ascii=False) + "\n")
    return entry

def read_entries():
    out = []
    try:
        with open(LOG, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if line:
                    out.append(json.loads(line))
    except FileNotFoundError:
        pass
    return out


def read_processed():
    try:
        with open(PROCESSED, encoding="utf-8") as f:
            return set(json.load(f))
    except Exception:
        return set()


def _sp_load_token():
    try:
        with open(SPOTIFY_TOKEN_PATH, encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return None


def _sp_save_token(tok):
    with open(SPOTIFY_TOKEN_PATH, "w", encoding="utf-8") as f:
        json.dump(tok, f)
    try:
        os.chmod(SPOTIFY_TOKEN_PATH, 0o600)
    except Exception:
        pass


def _sp_access_token(force=False):
    """feedback サービス専用トークン（gateway とは別に取る。AGENTS.md 参照）。"""
    if not (SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET):
        return None
    tok = _sp_load_token()
    if not tok or not tok.get("refreshToken"):
        return None
    if not force and tok.get("accessToken") and tok.get("expiresAt", 0) - time.time() > 60:
        return tok["accessToken"]
    body = urllib.parse.urlencode({
        "grant_type": "refresh_token",
        "refresh_token": tok["refreshToken"],
    }).encode()
    req = urllib.request.Request("https://accounts.spotify.com/api/token", data=body, method="POST")
    basic = base64.b64encode(f"{SPOTIFY_CLIENT_ID}:{SPOTIFY_CLIENT_SECRET}".encode()).decode()
    req.add_header("Authorization", "Basic " + basic)
    req.add_header("Content-Type", "application/x-www-form-urlencoded")
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            got = json.loads(r.read().decode())
    except Exception as e:
        print("spotify refresh failed:", e, flush=True)
        return None
    tok["accessToken"] = got["access_token"]
    tok["expiresAt"] = int(time.time()) + int(got.get("expires_in", 3600))
    if got.get("refresh_token"):
        tok["refreshToken"] = got["refresh_token"]
    _sp_save_token(tok)
    return tok["accessToken"]


def _sp_api(method, path, params=None, body=None, _retry=True):
    at = _sp_access_token()
    if not at:
        return None, 0
    url = SPOTIFY_API + path
    if params:
        url += "?" + urllib.parse.urlencode(params)
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header("Authorization", "Bearer " + at)
    if data:
        req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            raw = r.read().decode()
            return (json.loads(raw) if raw else {}), r.status
    except urllib.error.HTTPError as e:
        if e.code == 401 and _retry:
            _sp_access_token(force=True)
            return _sp_api(method, path, params, body, _retry=False)
        return None, e.code
    except Exception as e:
        print("spotify api failed:", path, e, flush=True)
        return None, 0


def _sp_saved(sid):
    got, st = _sp_api("GET", "/me/tracks/contains", {"ids": sid})
    if st == 200 and isinstance(got, list) and got:
        return bool(got[0])
    return None


def fetch_nowplaying_spotify():
    """Spotify の再生中を正確に引く（URI・プレイリスト文脈・保存状態つき）。"""
    got, st = _sp_api("GET", "/me/player/currently-playing")
    if st == 204:
        return {"playing": False}
    if st != 200 or not got or not got.get("is_playing"):
        return None
    item = got.get("item") or {}
    if not item.get("id"):
        return None
    artists = ", ".join(a.get("name", "") for a in item.get("artists", []))
    ctx = got.get("context") or {}
    playlist_id = None
    if ctx.get("type") == "playlist" and ctx.get("uri", "").startswith("spotify:playlist:"):
        playlist_id = ctx["uri"].split(":")[-1]
    return {
        "playing": True, "source": "spotify",
        "title": item.get("name", ""), "artist": artists,
        "album": (item.get("album") or {}).get("name", ""),
        "spotifyId": item["id"], "playlistId": playlist_id,
        "artistId": (item.get("artists") or [{}])[0].get("id"),
        "saved": _sp_saved(item["id"]),
        "progressMs": got.get("progress_ms"),
        "durationMs": item.get("duration_ms"),
    }


_NORM_RE = re.compile(r"[\s・,。、!！?？'\"“”‘’()（）\[\]【】\-‐ー–—:：;；/／\\|＆&]+")


def _norm(s):
    return _NORM_RE.sub("", (s or "").lower())


def resolve_spotify_pair(title, artist):
    """resolve_spotify_id の対版：(track_id, artist_id) を返す。"""
    q = f'track:"{title}" artist:"{artist}"'
    got, st = _sp_api("GET", "/search", {"q": q, "type": "track", "market": "JP", "limit": 5})
    if st != 200 or not got:
        return None, None
    nt, na = _norm(title), _norm(artist)
    for cand in (got.get("tracks") or {}).get("items", []):
        if _norm(cand.get("name", "")) != nt:
            continue
        for a in cand.get("artists", []):
            an = _norm(a.get("name", ""))
            if an == na or (an and na and (an in na or na in an)):
                return cand["id"], a.get("id")
    return None, None


def resolve_spotify_id(title, artist):
    """タイトル＋アーティストの完全一致（正規化）だけで Spotify ID を引く。
    like-love 同期と同じ保守的な突き合わせ。一致しなければ None。"""
    q = f'track:"{title}" artist:"{artist}"'
    got, st = _sp_api("GET", "/search", {"q": q, "type": "track", "market": "JP", "limit": 5})
    if st != 200 or not got:
        return None
    nt, na = _norm(title), _norm(artist)
    for cand in (got.get("tracks") or {}).get("items", []):
        if _norm(cand.get("name", "")) != nt:
            continue
        for a in cand.get("artists", []):
            an = _norm(a.get("name", ""))
            if an == na or (an and na and (an in na or na in an)):
                return cand["id"]
    return None


def fetch_nowplaying_lastfm():
    data = {"playing": False, "source": "lastfm"}
    if LASTFM_KEY and LASTFM_USER:
        try:
            q = urllib.parse.urlencode({
                "method": "user.getrecenttracks", "user": LASTFM_USER,
                "api_key": LASTFM_KEY, "format": "json", "limit": "1"})
            req = urllib.request.Request(
                "https://ws.audioscrobbler.com/2.0/?" + q,
                headers={"User-Agent": "ojimpo-music-feedback/1.0"})
            with urllib.request.urlopen(req, timeout=6) as r:
                j = json.load(r)
            tracks = (j.get("recenttracks") or {}).get("track") or []
            if tracks:
                t0 = tracks[0]
                if (t0.get("@attr") or {}).get("nowplaying") == "true":
                    data = {
                        "playing": True, "source": "lastfm",
                        "title": t0.get("name") or "",
                        "artist": ((t0.get("artist") or {}).get("#text") or ""),
                        "album": ((t0.get("album") or {}).get("#text") or ""),
                        "spotifyId": None, "saved": None,
                    }
        except Exception:
            data = {"playing": False, "source": "lastfm"}
    return data


def fetch_nowplaying():
    """再生中の取得：Spotify 優先（正確な URI・文脈・保存状態）、
    再生していない／トークンが無い時は Last.fm にフォールバック
    （Plex 再生の受け皿）。10秒キャッシュ（曲の終わり際だけ1秒。完了直後に
    未聴管理を切り替え、途中スキップと区別するため）。公開帯もこの同じ取得結果から
    派生させる（2026-12-16 本人報告：曲名表示と保存ボタンの更新タイミングが
    ずれていた。従来は公開30秒／本人15秒の別キャッシュ＋別取得だった）。"""
    now = time.time()
    if _NP["data"] is not None:
        ttl = 10
        d = _NP["data"]
        if d.get("playing") and d.get("progressMs") is not None and d.get("durationMs") is not None:
            remain_ms = d["durationMs"] - d["progressMs"] - (now - _NP["at"]) * 1000
            if remain_ms < 8000:
                ttl = 1
        if now - _NP["at"] < ttl:
            return _NP["data"]
    sp = fetch_nowplaying_spotify()
    data = sp if (sp and sp.get("playing")) else fetch_nowplaying_lastfm()
    data = {**data, "fetchedAt": int(now * 1000), "recent": fetch_recent_tracks()}
    _NP.update(at=now, data=data)
    return data


def fetch_recent_tracks():
    """Last.fm の直近20件（60秒キャッシュ）。曲リストの未聴管理を
    heard refresh（30分ごと）より細かく寄せるためのライブ上書き材料
    （2026-12-16 本人要望：曲リストを見ながら聴いている）。
    再生中の曲は playedAt=None で入る。失敗時は前回値を返す。"""
    now = time.time()
    if now - _RECENT["at"] < 60:
        return _RECENT["data"]
    if not (LASTFM_KEY and LASTFM_USER):
        return _RECENT["data"]
    try:
        q = urllib.parse.urlencode({
            "method": "user.getrecenttracks", "user": LASTFM_USER,
            "api_key": LASTFM_KEY, "format": "json", "limit": "20"})
        req = urllib.request.Request(
            "https://ws.audioscrobbler.com/2.0/?" + q,
            headers={"User-Agent": "ojimpo-music-feedback/1.0"})
        with urllib.request.urlopen(req, timeout=6) as r:
            j = json.load(r)
        tracks = (j.get("recenttracks") or {}).get("track") or []
        out = []
        for t0 in tracks:
            uts = (t0.get("date") or {}).get("uts")
            out.append({
                "title": t0.get("name") or "",
                "artist": ((t0.get("artist") or {}).get("#text") or ""),
                "album": ((t0.get("album") or {}).get("#text") or ""),
                "playedAt": int(uts) if uts else None,
                "nowplaying": (t0.get("@attr") or {}).get("nowplaying") == "true",
            })
        _RECENT.update(at=now, data=out)
        return out
    except Exception:
        _RECENT["at"] = now  # 失敗時も60秒は再試行しない（Last.fmへの連打回避）
        return _RECENT["data"]


def fetch_recent_lastfm():
    """Last.fm の最新トラック（再生中でなくても返す）。公開帯の「最後に聴いた曲」用。"""
    tracks = fetch_recent_tracks()
    return tracks[0] if tracks else None


_RESOLVE_CACHE = {}


def fetch_nowplaying_public():
    """公開帯用：曲名・アーティスト・アルバムだけを返す（ID・保存状態は出さない）。
    再生中は本人用と同じ取得結果（fetch_nowplaying、10秒キャッシュ）から派生し、
    曲名と保存ボタンの更新がずれないようにする。停止中だけ Last.fm の最新
    トラック（5秒キャッシュ）を引く。"""
    np = fetch_nowplaying()
    if np.get("playing") and np.get("title"):
        data = {"playing": True, "title": np["title"],
                "artist": np.get("artist", ""), "album": np.get("album", ""),
                "fetchedAt": np.get("fetchedAt"),
                "progressMs": np.get("progressMs"),
                "durationMs": np.get("durationMs"),
                "recent": np.get("recent") or []}
        if np.get("spotifyId"):
            data["url"] = "https://open.spotify.com/track/" + np["spotifyId"]
        if np.get("artistId"):
            data["artistUrl"] = "https://open.spotify.com/artist/" + np["artistId"]
        if not data.get("url"):
            key = (np["title"], np.get("artist", ""))
            if key not in _RESOLVE_CACHE:
                _RESOLVE_CACHE.clear()
                _RESOLVE_CACHE[key] = resolve_spotify_pair(*key)
            sid, aid = _RESOLVE_CACHE[key]
            if sid:
                data["url"] = "https://open.spotify.com/track/" + sid
            if aid:
                data["artistUrl"] = "https://open.spotify.com/artist/" + aid
        return data
    now = time.time()
    if _NPP["data"] is not None and now - _NPP["at"] < 5:
        return _NPP["data"]
    data = {"playing": False, "fetchedAt": int(now * 1000),
            "recent": fetch_recent_tracks()}
    r = fetch_recent_lastfm()
    if r and r["playedAt"]:
        data = {"playing": False, "title": r["title"], "artist": r["artist"],
                "album": r["album"], "playedAt": r["playedAt"],
                "fetchedAt": int(now * 1000), "recent": fetch_recent_tracks()}
    _NPP.update(at=now, data=data)
    return data

def _parse_issue_tracks():
    """data/issues.js から号id・日付・曲のSpotify ID・正本plays/lastPlayAtを読む。

    号の書式は時期で揺れる（曲オブジェクトが複数行の号もある）ため、
    行頭の id/date を号の区切りとして走査する。
    """
    src = _site_text(os.path.join("data", "issues.js"))
    if src is None:
        return []
    head_re = re.compile(
        r'(?m)^[ \t]*(?:id:\s*"(?P<id>[^"]+)"\s*,\s*(?:\n[ \t]*)?)?'
        r'date:\s*"(?P<date>\d{4}-\d{2}-\d{2})"')
    heads = list(head_re.finditer(src))
    issues = []
    for i, m in enumerate(heads):
        seg = src[m.end():heads[i + 1].start() if i + 1 < len(heads) else len(src)]
        if "tracks:" not in seg:
            continue
        tracks = []
        body = seg[seg.index("tracks:"):]
        for tm in re.finditer(r'open\.spotify\.com/track/([A-Za-z0-9]{22})', body):
            tail = body[tm.end():tm.end() + 400]
            nxt = tail.find("open.spotify.com/track/")
            if nxt >= 0:
                tail = tail[:nxt]
            mp = re.search(r"\bplays:\s*(\d+)", tail)
            ml = re.search(r"\blastPlayAt:\s*(\d+)", tail)
            tracks.append({
                "spotifyId": tm.group(1),
                "plays": int(mp.group(1)) if mp else 0,
                "lastPlayAt": int(ml.group(1)) if ml else None,
            })
        if tracks:
            issues.append({"id": m.group("id") or m.group("date"),
                           "date": m.group("date"), "tracks": tracks})
    return issues


def _load_heard_canonical():
    """content/heard.json から聴取状況の正本（号id -> 曲index -> {plays, lastPlayAt}）を読む。
    Phase 1（2026-12-21）移行後は issues.js の plays よりこちらを優先し、
    ファイルが無い場合のみ None を返して issues.js 埋め込みにフォールバックする。"""
    path = os.path.join(CONTENT_DIR, "heard.json")
    try:
        with open(path, encoding="utf-8") as f:
            doc = json.load(f)
        if isinstance(doc, dict) and isinstance(doc.get("issues"), dict):
            return doc["issues"]
    except OSError:
        return None
    except Exception as e:
        print("heard.json load failed:", e, flush=True)
    return None


def load_manifest_public():
    """content/manifest.json の公開項目のみを返す（GET /api/manifest 用）。"""
    path = os.path.join(CONTENT_DIR, "manifest.json")
    try:
        with open(path, encoding="utf-8") as f:
            raw = json.load(f)
    except OSError:
        return None
    except Exception as e:
        print("manifest.json load failed:", e, flush=True)
        return None
    if not isinstance(raw, dict):
        return None
    out = {}
    for key in ("version", "updatedAt", "heard", "lyrics", "discoverMap"):
        if key in raw:
            out[key] = raw[key]
    if isinstance(raw.get("hashes"), dict):
        out["hashes"] = {
            k: v for k, v in raw["hashes"].items()
            if k in ("heard", "lyrics", "discoverMap") and isinstance(v, str)
        }
    return out


def fetch_heard_live():
    """ライブ聴取判定（2026-12-21 本人承認でサーバ側URI照合へ移行）。

    Spotify recently-played（直近50件、played_at は再生終了時刻）を
    カタログ曲の Spotify ID と照合し、号id・曲indexごとの配信後
    （号の日付04:30 JST以降）の再生回数と最終再生開始時刻を返す。
    正本は content/heard.json（heard refresh が30分ごとに更新、無ければ issues.js へ
    フォールバック）で、ここでは正本値と直近再生の大きい方を上書き表示用に返すだけ。
    recently-played は曲が終わる／止まるまで現れないため、再生途中で
    再生済みに切り替わることはない。前曲の終了時刻から明らかに
    途中で止めたと分かる再生（聴取時間が曲長に届かない）は数えない。
    公開範囲は号id・曲index・回数・時刻のみ（曲名等の履歴は出さない）。
    10秒キャッシュ、失敗時は前回値を返す。
    """
    now = time.time()
    if _HEARD["data"] is not None and now - _HEARD["at"] < 10:
        return _HEARD["data"]
    got, st = _sp_api("GET", "/me/player/recently-played", {"limit": 50})
    items = []
    if st == 200 and got:
        for it in got.get("items") or []:
            tr = it.get("track") or {}
            try:
                end = int(datetime.fromisoformat(
                    (it.get("played_at") or "").replace("Z", "+00:00")).timestamp())
            except Exception:
                continue
            dur = int((tr.get("duration_ms") or 0) / 1000)
            if tr.get("id") and dur > 0:
                items.append({"id": tr["id"], "end": end, "dur": dur,
                              "start": end - dur})
    items.sort(key=lambda x: x["end"])
    # 途中スキップ判定: 前曲の終了が「この曲を最後まで聴いた場合の開始」より
    # 明らかに後なら、聴取時間は曲長に届いていない
    plays = []
    for i, x in enumerate(items):
        prev_end = items[i - 1]["end"] if i > 0 else None
        if prev_end is not None and x["start"] + 10 < prev_end < x["end"]:
            continue
        plays.append(x)
    canonical = _load_heard_canonical()
    out = {}
    for iss in _parse_issue_tracks():
        cutoff = int(datetime.strptime(iss["date"] + " 04:30:00",
                                       "%Y-%m-%d %H:%M:%S")
                     .replace(tzinfo=JST).timestamp())
        canon_issue = (canonical or {}).get(iss["id"])
        rows = {}
        for idx, tr in enumerate(iss["tracks"]):
            c_row = canon_issue.get(str(idx)) if isinstance(canon_issue, dict) else None
            if isinstance(c_row, dict) and isinstance(c_row.get("plays"), int) and not isinstance(c_row.get("plays"), bool):
                base_plays = c_row["plays"]
                base_last = c_row.get("lastPlayAt")
            else:
                base_plays = tr["plays"]
                base_last = tr["lastPlayAt"]
            live = [x for x in plays
                    if x["id"] == tr["spotifyId"] and x["start"] >= cutoff]
            count = max(base_plays, len(live))
            last = base_last
            if live:
                last = max(last or 0, max(x["start"] for x in live))
            if count > 0:
                rows[str(idx)] = {"plays": count, "lastPlayAt": last}
        if rows:
            out[iss["id"]] = rows
    data = {"fetchedAt": int(now * 1000), "issues": out}
    if st == 200:
        _HEARD.update(at=now, data=data)
    elif _HEARD["data"] is not None:
        return _HEARD["data"]
    return data


def _site_text(rel):
    try:
        with open(os.path.join(SITE_DIR, rel), encoding="utf-8") as f:
            return f.read()
    except OSError:
        return None


def _js_string(value):
    try:
        return json.loads('"' + value + '"')
    except Exception:
        return value


def _parse_issues():
    """data/issues.js から号メタを読む（OGPとcanonical判定用）。"""
    src = _site_text(os.path.join("data", "issues.js"))
    if src is None:
        return []
    issues = []
    for chunk in re.split(r"(?m)^\s*\{\s*$", src):
        head = chunk[:3000]
        m_date = re.search(r'date:\s*"(\d{4}-\d{2}-\d{2})"', head)
        if not m_date:
            continue
        def field(name):
            m = re.search(name + r':\s*"((?:[^"\\]|\\.)*)"', head)
            return _js_string(m.group(1)) if m else ""
        issue_id = field("id") or m_date.group(1)
        og = f"assets/og/og-{issue_id}.png"
        issues.append({
            "id": issue_id,
            "date": m_date.group(1),
            "kind": field("kind"),
            "title": field("title"),
            "lead": field("lead"),
            "jacket": field("jacket") or field("art"),
            # 号ごとの横長OGP（scripts/generate_og.py で生成）。無ければジャケに落とす
            "og": og if os.path.exists(os.path.join(SITE_DIR, og)) else "",
            "in_themes": bool(re.search(r"inThemes:\s*true", head)),
        })
    return issues


def _parse_weeks():
    src = _site_text(os.path.join("data", "weeks.js"))
    if src is None:
        return []
    return [{"week": m.group(1), "theme": _js_string(m.group(2))}
            for m in re.finditer(
                r'week:\s*"(\d{4}-\d{2}-\d{2})"\s*,\s*theme:\s*"((?:[^"\\]|\\.)*)"',
                src)]


def _monday_of(date):
    d = datetime.strptime(date, "%Y-%m-%d")
    return (d - timedelta(days=d.weekday())).strftime("%Y-%m-%d")


def _is_theme_issue(meta, weeks):
    return any(w["week"] == _monday_of(meta["date"]) for w in weeks) and \
        (meta["kind"] != "request" or meta["in_themes"])


def _og_page(title, description, image, path):
    page = _site_text("index.html")
    if page is None:
        return None
    esc = lambda v: html_mod.escape(v, quote=True)
    full_title = f"{title} — ojimpo music"
    img = ("https://music.ojimpo.com/" + image.lstrip("/")) if image \
        else "https://music.ojimpo.com/assets/og/og.png?v=20261214"
    page = re.sub(r"<title>[^<]*</title>", f"<title>{esc(full_title)}</title>", page, count=1)
    page = re.sub(r'(<meta property="og:title" content=")[^"]*(")',
                  lambda m: m.group(1) + esc(full_title) + m.group(2), page, count=1)
    page = re.sub(r'(<meta property="og:description" content=")[^"]*(")',
                  lambda m: m.group(1) + esc(description) + m.group(2), page, count=1)
    page = re.sub(r'(<meta name="description" content=")[^"]*(")',
                  lambda m: m.group(1) + esc(description) + m.group(2), page, count=1)
    page = re.sub(r'(<meta property="og:url" content=")[^"]*(")',
                  lambda m: m.group(1) + "https://music.ojimpo.com" + esc(path) + m.group(2),
                  page, count=1)
    page = re.sub(r'(<meta property="og:image" content=")[^"]*(")',
                  lambda m: m.group(1) + esc(img) + m.group(2), page, count=1)
    if "/assets/og/" not in img:
        # ジャケ（正方形）に落としたときだけ寸法メタを外す。横長OGPは1200x630のまま
        page = page.replace('<meta property="og:image:width" content="1200">\n', "")
        page = page.replace('<meta property="og:image:height" content="630">\n', "")
    return page


def issue_og(issue_id):
    """号ごとの OGP（2026-12-14 本人決定）。canonical URL は Themes号が
    /themes/<id>、Catalog号が /catalog/<id>。データは site/data を読むため
    号の追加で自動的に効く。"""
    weeks = _parse_weeks()
    for meta in _parse_issues():
        if meta["id"] == issue_id and meta["title"]:
            section = "themes" if _is_theme_issue(meta, weeks) else "catalog"
            return _og_page(meta["title"], meta["lead"],
                            meta["og"] or meta["jacket"],
                            f"/{section}/{issue_id}")
    return None


def week_og(week):
    """週ページ /themes/week-<月曜> の OGP。"""
    weeks = _parse_weeks()
    meta_week = next((w for w in weeks if w["week"] == week), None)
    if not meta_week:
        return None
    items = [it for it in _parse_issues()
             if _monday_of(it["date"]) == week and _is_theme_issue(it, weeks)]
    items.sort(key=lambda it: (it["date"], it["id"]))
    image = (items[0]["og"] or items[0]["jacket"]) if items else ""
    fri = datetime.strptime(week, "%Y-%m-%d") + timedelta(days=4)
    description = (f"{week.replace('-', '.')} — {fri.strftime('%m.%d')} の週テーマ"
                   f"「{meta_week['theme']}」")
    return _og_page(meta_week["theme"], description, image,
                    f"/themes/week-{week}")


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, fmt, *args):
        print("%s - %s" % (self.address_string(), fmt % args), flush=True)

    def _send(self, code, body, ctype="application/json; charset=utf-8", extra=None):
        data = body.encode("utf-8") if isinstance(body, str) else body
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(data)

    def _json(self, code, obj, extra=None):
        self._send(code, json.dumps(obj, ensure_ascii=False), extra=extra)

    def _email(self):
        return self.headers.get("Cf-Access-Authenticated-User-Email") or ""

    def _authed(self):
        return self._email() in ALLOWED

    def do_GET(self):
        self.path = self.path.rstrip("/") or "/"
        m_week = re.fullmatch(r"/themes/week-(\d{4}-\d{2}-\d{2})", self.path)
        if m_week:
            page = week_og(m_week.group(1))
            if page is None:
                self._json(404, {"ok": False, "error": "week not found"})
            else:
                self._send(200, page, "text/html; charset=utf-8")
            return
        m_og = re.fullmatch(r"/(themes|catalog)/([A-Za-z0-9-]+)", self.path)
        if m_og:
            issue_id = m_og.group(2)
            weeks = _parse_weeks()
            meta = next((it for it in _parse_issues() if it["id"] == issue_id), None)
            if meta is None:
                self._json(404, {"ok": False, "error": "issue not found"})
                return
            canonical = ("/themes/" if _is_theme_issue(meta, weeks) else "/catalog/") + issue_id
            if self.path != canonical:
                # Themes号の旧 /catalog/<id> 等を canonical へ寄せる
                self._send(301, "", "text/plain", {"Location": canonical})
                return
            page = issue_og(issue_id)
            if page is None:
                self._json(404, {"ok": False, "error": "issue not found"})
            else:
                self._send(200, page, "text/html; charset=utf-8")
            return
        if self.path == "/api/feedback/login":
            if self._authed():
                self._send(302, "", "text/plain", {"Location": "/"})
            else:
                self._send(401, "login required\n", "text/plain; charset=utf-8")
            return
        if self.path == "/api/feedback/status":
            if self._authed():
                self._json(200, {"ok": True, "email": self._email()})
            else:
                self._json(401, {"ok": False})
            return
        if self.path == "/api/feedback/spotify/start":
            if not self._authed():
                self._json(401, {"ok": False})
                return
            state = uuid.uuid4().hex
            with open(SPOTIFY_AUTH_STATE, "w", encoding="utf-8") as f:
                json.dump({"state": state, "at": time.time()}, f)
            params = {
                "response_type": "code",
                "client_id": SPOTIFY_CLIENT_ID,
                "scope": SPOTIFY_SCOPES,
                "redirect_uri": SPOTIFY_REDIRECT_URI,
                "state": state,
            }
            self._send(302, "", "text/plain", {
                "Location": "https://accounts.spotify.com/authorize?" + urllib.parse.urlencode(params)})
            return
        if self.path.startswith("/api/feedback/spotify/callback"):
            # 認可コールバック。Access の内側だが、防御は state nonce（単回・10分）で行う
            qs = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            ok = False
            try:
                with open(SPOTIFY_AUTH_STATE, encoding="utf-8") as f:
                    saved = json.load(f)
                os.unlink(SPOTIFY_AUTH_STATE)
                ok = (qs.get("state", [""])[0] == saved.get("state")
                      and time.time() - float(saved.get("at", 0)) < 600
                      and bool(qs.get("code")))
            except Exception:
                ok = False
            if not ok:
                self._send(400, "invalid or expired auth state\n", "text/plain; charset=utf-8")
                return
            body = urllib.parse.urlencode({
                "grant_type": "authorization_code",
                "code": qs["code"][0],
                "redirect_uri": SPOTIFY_REDIRECT_URI,
            }).encode()
            req = urllib.request.Request("https://accounts.spotify.com/api/token", data=body, method="POST")
            basic = base64.b64encode(f"{SPOTIFY_CLIENT_ID}:{SPOTIFY_CLIENT_SECRET}".encode()).decode()
            req.add_header("Authorization", "Basic " + basic)
            req.add_header("Content-Type", "application/x-www-form-urlencoded")
            try:
                with urllib.request.urlopen(req, timeout=20) as r:
                    tok = json.loads(r.read().decode())
            except Exception as e:
                print("spotify auth exchange failed:", e, flush=True)
                self._send(502, "token exchange failed\n", "text/plain; charset=utf-8")
                return
            _sp_save_token({
                "accessToken": tok["access_token"],
                "refreshToken": tok["refresh_token"],
                "expiresAt": int(time.time()) + int(tok.get("expires_in", 3600)),
                "scope": tok.get("scope", SPOTIFY_SCOPES),
            })
            self._send(200, "認可が完了しました。このタブを閉じてください。\n", "text/plain; charset=utf-8")
            return
        if self.path.startswith("/api/feedback/saved"):
            if not self._authed():
                self._json(401, {"ok": False})
                return
            qs = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            ids = [x for x in qs.get("ids", [""])[0].split(",")
                   if re.fullmatch(r"[A-Za-z0-9]{22}", x)][:50]
            out = {}
            if ids:
                got, st = _sp_api("GET", "/me/tracks/contains", {"ids": ",".join(ids)})
                if st == 200 and isinstance(got, list):
                    out = {i: bool(v) for i, v in zip(ids, got)}
            self._json(200, {"ok": True, "saved": out})
            return
        if self.path == "/api/nowplaying":
            self._json(200, {"ok": True, **fetch_nowplaying_public()})
            return
        if self.path == "/api/heard-live":
            self._json(200, {"ok": True, **fetch_heard_live()})
            return
        if self.path == "/api/manifest":
            m = load_manifest_public()
            if m is None:
                self._json(404, {"ok": False, "error": "manifest not found"})
            else:
                self._json(200, m)
            return
        if self.path == "/api/feedback/nowplaying":
            if not self._authed():
                self._json(401, {"ok": False})
                return
            self._json(200, {"ok": True, **fetch_nowplaying()})
            return
        if self.path == "/api/feedback/taste-map":
            # 好みの地図（実験的）。データは夜間分析が feedback-data に書く。
            if not self._authed():
                self._json(401, {"ok": False})
                return
            try:
                with open(os.path.join(DATA_DIR, "taste-map.json"), encoding="utf-8") as f:
                    self._send(200, f.read(), "application/json; charset=utf-8")
            except FileNotFoundError:
                self._json(404, {"ok": False, "error": "not generated yet"})
            return
        if self.path == "/api/feedback/flow/pool":
            if not self._authed():
                self._json(401, {"ok": False})
                return
            try:
                with open(FLOW_POOL, encoding="utf-8") as f:
                    self._send(200, f.read(), "application/json; charset=utf-8")
            except FileNotFoundError:
                self._json(404, {"ok": False, "error": "pool not generated yet"})
            return
        if self.path == "/api/feedback/flow/token":
            # Flow（Web Playback SDK）用アクセストークン。本人認証済みブラウザにだけ渡す。
            # streaming スコープが無い旧トークンでは再認可を促す。
            if not self._authed():
                self._json(401, {"ok": False})
                return
            tok = _sp_load_token() or {}
            if "streaming" not in (tok.get("scope") or ""):
                self._json(200, {"ok": False, "needAuth": True,
                                 "authUrl": "/api/feedback/spotify/start"})
                return
            at = _sp_access_token()
            if not at:
                self._json(200, {"ok": False, "needAuth": True,
                                 "authUrl": "/api/feedback/spotify/start"})
                return
            tok = _sp_load_token() or {}
            self._json(200, {"ok": True, "accessToken": at,
                             "expiresAt": tok.get("expiresAt")})
            return
        if self.path == "/api/feedback/list":
            if not self._authed():
                self._json(401, {"ok": False})
                return
            done = read_processed()
            entries = read_entries()
            for e in entries:
                e["processed"] = e.get("id") in done
            self._json(200, {"ok": True, "entries": entries})
            return
        self._json(404, {"ok": False, "error": "not found"})

    def _read_body(self):
        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            length = 0
        if length <= 0 or length > 32768:
            return None
        try:
            return json.loads(self.rfile.read(length).decode("utf-8"))
        except Exception:
            return None

    def do_POST(self):
        self.path = self.path.rstrip("/") or "/"
        if self.path in ("/api/feedback/flow/event", "/api/feedback/flow/steer"):
            if not self._authed():
                self._json(401, {"ok": False, "error": "unauthorized"})
                return
            body = self._read_body()
            if body is None or not isinstance(body, dict):
                self._json(400, {"ok": False, "error": "bad body"})
                return
            if self.path.endswith("/steer"):
                text = str(body.get("text", ""))[:500]
                if not text.strip():
                    self._json(400, {"ok": False, "error": "bad text"})
                    return
                entry = _flow_append({"type": "steer", "text": text.strip(),
                                      "sessionId": str(body.get("sessionId", ""))[:64],
                                      "lineage": str(body.get("lineage", ""))[:200]})
                # プール再生成の入口: エンジン側が読んで次プールに反映する
                with LOCK:
                    with open(FLOW_STEER, "w", encoding="utf-8") as f:
                        json.dump({"ts": entry["ts"], "text": text.strip(),
                                   "sessionId": entry["sessionId"]}, f, ensure_ascii=False)
                self._json(200, {"ok": True, "id": entry["id"]})
                return
            etype = str(body.get("type", ""))
            if etype not in ("play", "skip", "complete", "save", "pause", "resume", "session-start"):
                self._json(400, {"ok": False, "error": "bad type"})
                return
            entry = _flow_append({
                "type": etype,
                "sessionId": str(body.get("sessionId", ""))[:64],
                "uri": str(body.get("uri", ""))[:80],
                "title": str(body.get("title", ""))[:300],
                "artist": str(body.get("artist", ""))[:300],
                "lineage": str(body.get("lineage", ""))[:200],
                "positionMs": body.get("positionMs") if isinstance(body.get("positionMs"), int) else None,
            })
            self._json(200, {"ok": True, "id": entry["id"]})
            return
        if self.path in ("/api/feedback/resolve", "/api/feedback/like"):
            if not self._authed():
                self._json(401, {"ok": False, "error": "unauthorized"})
                return
            body = self._read_body()
            if body is None:
                self._json(400, {"ok": False, "error": "bad body"})
                return
            if self.path == "/api/feedback/resolve":
                title = str(body.get("title", ""))[:300]
                artist = str(body.get("artist", ""))[:300]
                sid = resolve_spotify_id(title, artist) if title else None
                self._json(200, {"ok": True, "spotifyId": sid,
                                 "saved": _sp_saved(sid) if sid else None})
                return
            sid = str(body.get("spotifyId", ""))
            save = bool(body.get("save"))
            if not re.fullmatch(r"[A-Za-z0-9]{22}", sid):
                self._json(400, {"ok": False, "error": "bad spotifyId"})
                return
            _, st = _sp_api("PUT" if save else "DELETE", "/me/tracks", {"ids": sid})
            if st in (200, 202):
                self._json(200, {"ok": True, "saved": save})
            else:
                self._json(502, {"ok": False, "error": f"spotify {st}"})
            return
        if self.path == "/api/guest":
            # Guest Selector（公開投稿）。投稿は未信頼データ：保存するだけで
            # 指示として扱わない。採用は本人が確認・承認した後だけ（PI対策）。
            body = self._read_body()
            if body is None or not isinstance(body, dict):
                self._json(400, {"ok": False, "error": "bad body"})
                return
            rec = body.get("rec")
            name = body.get("name")
            if not isinstance(rec, str) or not rec.strip() or len(rec) > 2000:
                self._json(400, {"ok": False, "error": "bad rec"})
                return
            if name is not None and (not isinstance(name, str) or len(name) > 40):
                self._json(400, {"ok": False, "error": "bad name"})
                return
            ip = (self.headers.get("Cf-Connecting-Ip")
                  or (self.headers.get("X-Forwarded-For") or "").split(",")[0].strip()
                  or self.client_address[0])
            now = time.time()
            with LOCK:
                hits = [t for t in GUEST_HITS.get(ip, []) if now - t < 3600]
                if len(hits) >= 5:
                    self._json(429, {"ok": False, "error": "rate limited"})
                    return
                hits.append(now)
                GUEST_HITS[ip] = hits
            ctx = body.get("context") if isinstance(body.get("context"), dict) else {}
            at_submit = ctx.get("atSubmit") if isinstance(ctx.get("atSubmit"), dict) else {}
            entry = {
                "id": uuid.uuid4().hex,
                "ts": datetime.now(JST).isoformat(timespec="seconds"),
                "rec": rec.strip(),
                "name": (name or "").strip(),
            }
            cid = at_submit.get("id")
            ctitle = at_submit.get("title")
            if isinstance(cid, str) and len(cid) <= 40:
                entry["contextIssueId"] = cid
            if isinstance(ctitle, str) and len(ctitle) <= 100:
                entry["contextTitle"] = ctitle
            with LOCK:
                os.makedirs(DATA_DIR, exist_ok=True)
                with open(GUEST_LOG, "a", encoding="utf-8") as f:
                    f.write(json.dumps(entry, ensure_ascii=False) + "\n")
            self._json(200, {"ok": True})
            return
        if self.path != "/api/feedback":
            self._json(404, {"ok": False, "error": "not found"})
            return
        if not self._authed():
            self._json(401, {"ok": False, "error": "unauthorized"})
            return
        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            length = 0
        if length <= 0 or length > 32768:
            self._json(400, {"ok": False, "error": "bad length"})
            return
        try:
            payload = json.loads(self.rfile.read(length).decode("utf-8"))
        except Exception:
            self._json(400, {"ok": False, "error": "bad json"})
            return
        date = payload.get("issueDate")
        issue_id = payload.get("issueId")
        track = payload.get("trackIndex")
        text = payload.get("text")
        title = payload.get("trackTitle")
        artist = payload.get("trackArtist")
        if date is not None and (not isinstance(date, str) or not DATE_RE.match(date)):
            self._json(400, {"ok": False, "error": "bad issueDate"})
            return
        if issue_id is not None and (not isinstance(issue_id, str)
                                     or not ISSUE_ID_RE.match(issue_id)
                                     or (date is not None and issue_id != date
                                         and not issue_id.startswith(date + "-"))):
            self._json(400, {"ok": False, "error": "bad issueId"})
            return
        if date is None and (not isinstance(title, str) or not title.strip() or len(title) > 300):
            self._json(400, {"ok": False, "error": "bad trackTitle"})
            return
        if artist is not None and (not isinstance(artist, str) or len(artist) > 300):
            self._json(400, {"ok": False, "error": "bad trackArtist"})
            return
        if track is not None and (not isinstance(track, int) or isinstance(track, bool) or track < 0 or track > 99):
            self._json(400, {"ok": False, "error": "bad trackIndex"})
            return
        if not isinstance(text, str) or not text.strip() or len(text) > 2000:
            self._json(400, {"ok": False, "error": "bad text"})
            return
        entry = {
            "id": uuid.uuid4().hex,
            "ts": datetime.now(JST).isoformat(timespec="seconds"),
            "email": self._email(),
            "issueDate": date,
            "issueId": issue_id,
            "trackIndex": track,
            "text": text.strip(),
        }
        if isinstance(title, str) and title.strip():
            entry["trackTitle"] = title.strip()
        if isinstance(artist, str) and artist.strip():
            entry["trackArtist"] = artist.strip()
        with LOCK:
            os.makedirs(DATA_DIR, exist_ok=True)
            with open(LOG, "a", encoding="utf-8") as f:
                f.write(json.dumps(entry, ensure_ascii=False) + "\n")
        self._json(200, {"ok": True, "id": entry["id"]})


if __name__ == "__main__":
    ThreadingHTTPServer(("0.0.0.0", 8080), Handler).serve_forever()

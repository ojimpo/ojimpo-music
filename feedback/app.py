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
GET /api/feedback/nowplaying proxies Last.fm user.getRecentTracks and
reports the owner's currently playing track, if any.
Canonical source: the ojimpo-music repo, feedback/app.py. The docker
build context is a deployed copy; edit the repo, then copy it over.
"""
import json
import os
import re
import threading
import time
import urllib.parse
import urllib.request
import uuid
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

ALLOWED = {e.strip() for e in os.environ.get(
    "FEEDBACK_ALLOWED_EMAILS", "kou997@gmail.com").split(",") if e.strip()}
DATA_DIR = os.environ.get("FEEDBACK_DATA_DIR", "/data")
LOG = os.path.join(DATA_DIR, "feedback.jsonl")
PROCESSED = os.path.join(DATA_DIR, "processed.json")
JST = timezone(timedelta(hours=9))
LOCK = threading.Lock()
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
LASTFM_KEY = os.environ.get("LASTFM_API_KEY", "")
LASTFM_USER = os.environ.get("LASTFM_USER", "")
_NP = {"at": 0.0, "data": None}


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


def fetch_nowplaying():
    now = time.time()
    if _NP["data"] is not None and now - _NP["at"] < 15:
        return _NP["data"]
    data = {"playing": False}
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
                        "playing": True,
                        "title": t0.get("name") or "",
                        "artist": ((t0.get("artist") or {}).get("#text") or ""),
                        "album": ((t0.get("album") or {}).get("#text") or ""),
                    }
        except Exception:
            data = {"playing": False}
    _NP.update(at=now, data=data)
    return data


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
        if self.path == "/api/feedback/nowplaying":
            if not self._authed():
                self._json(401, {"ok": False})
                return
            self._json(200, {"ok": True, **fetch_nowplaying()})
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

    def do_POST(self):
        self.path = self.path.rstrip("/") or "/"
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
        track = payload.get("trackIndex")
        text = payload.get("text")
        title = payload.get("trackTitle")
        artist = payload.get("trackArtist")
        if date is not None and (not isinstance(date, str) or not DATE_RE.match(date)):
            self._json(400, {"ok": False, "error": "bad issueDate"})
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

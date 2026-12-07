#!/usr/bin/env python3
"""ojimpo music feedback 用 Spotify 認可ヘルパー（ワンショット）。

メインアカウントの Spotify 認可を feedback サービス専用トークンとして取得する。
gateway (scrobble-gateway) と同じ Spotify アプリを使うが、トークンは別に取る
（リフレッシュトークンのローテーションで共用すると片方が死ぬため）。

使い方: python3 spotify_auth.py <secrets.env> <token-out.json>
- NAS 上で実行し、127.0.0.1:8888 で待つ（リダイレクト URI はアプリ登録済みの
  http://127.0.0.1:8888/callback）。
- ブラウザで http://127.0.0.1:8888/start を開くと Spotify の認可画面へ飛ぶ。
- 認可が完了すると token-out.json に書いて終了する。
"""
import base64
import json
import secrets as secretlib
import sys
import time
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

REDIRECT_URI = "http://127.0.0.1:8888/callback"
SCOPES = "user-library-read user-library-modify user-read-currently-playing"


def load_env(path):
    env = {}
    for line in Path(path).read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            k, v = line.split("=", 1)
            env[k.strip()] = v.strip()
    return env


def main():
    env = load_env(sys.argv[1])
    out_path = Path(sys.argv[2])
    cid = env["SPOTIFY_CLIENT_ID"]
    csec = env["SPOTIFY_CLIENT_SECRET"]
    state = secretlib.token_urlsafe(16)

    class H(BaseHTTPRequestHandler):
        def log_message(self, *a):
            pass

        def do_GET(self):
            u = urllib.parse.urlparse(self.path)
            q = urllib.parse.parse_qs(u.query)
            if u.path == "/start":
                params = {
                    "response_type": "code",
                    "client_id": cid,
                    "scope": SCOPES,
                    "redirect_uri": REDIRECT_URI,
                    "state": state,
                }
                self.send_response(302)
                self.send_header("Location", "https://accounts.spotify.com/authorize?" + urllib.parse.urlencode(params))
                self.end_headers()
                return
            if u.path == "/callback":
                if q.get("state", [""])[0] != state or "code" not in q:
                    self.send_response(400)
                    self.end_headers()
                    self.wfile.write(b"state mismatch or no code")
                    return
                body = urllib.parse.urlencode({
                    "grant_type": "authorization_code",
                    "code": q["code"][0],
                    "redirect_uri": REDIRECT_URI,
                }).encode()
                req = urllib.request.Request("https://accounts.spotify.com/api/token", data=body, method="POST")
                req.add_header("Authorization", "Basic " + base64.b64encode(f"{cid}:{csec}".encode()).decode())
                req.add_header("Content-Type", "application/x-www-form-urlencoded")
                with urllib.request.urlopen(req, timeout=20) as r:
                    tok = json.loads(r.read().decode())
                data = {
                    "accessToken": tok["access_token"],
                    "refreshToken": tok["refresh_token"],
                    "expiresAt": int(time.time()) + int(tok.get("expires_in", 3600)),
                    "scope": tok.get("scope", SCOPES),
                }
                out_path.write_text(json.dumps(data), encoding="utf-8")
                out_path.chmod(0o600)
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.end_headers()
                self.wfile.write("認可が完了しました。このタブを閉じてください。".encode())
                print("TOKEN_SAVED", out_path, flush=True)
                raise SystemExit(0)
            self.send_response(404)
            self.end_headers()

    print("AUTH_HELPER_READY http://127.0.0.1:8888/start", flush=True)
    HTTPServer(("127.0.0.1", 8888), H).serve_forever()


if __name__ == "__main__":
    main()

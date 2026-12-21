#!/usr/bin/env python3
"""号ごとの OGP 横長画像（1200x630）を生成する。

2026-12-14 本人採用の案D6：各号の背景をぼかして暗くし、その上に実物ジャケ
（文字は描き直さない）と、本番サイトと同じ CSS/SVG 描画のレコード盤が
スリーブから出た状態で浮かぶ構図。

描画は本番の css/style.css（.sleeve / .jacket / .vinyl / .platter / .gloss）と
js/app.js の grooveGaps() / label()、js/tone.js の色抽出をそのまま使うため、
一時ローカル HTTP サーバ経由で headless Chrome で撮る。

使い方:
  python3 scripts/generate_og.py              # 全号（古いものだけ再生成）
  python3 scripts/generate_og.py 2026-12-21   # 指定した号だけ
  python3 scripts/generate_og.py --force      # 全号を強制再生成

出力: <content_dir>/assets/og/og-<号id>.png
Chrome は CHROME_BIN 環境変数、無ければ google-chrome-stable 等を探す。
"""
import argparse
import functools
import html as html_mod
import http.server
import json
import os
import shutil
import socketserver
import struct
import subprocess
import sys
import tempfile
import threading
from datetime import date
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import content_lib  # noqa: E402
import validate_data  # noqa: E402

WIDTH, HEIGHT = 1200, 630
# 案D6の配置：ジャケ544px（上下余白43px）、スリーブ幅はジャケの70%換算。
# 本番の .sleeve 比率（ジャケ左へ13cqw・盤右へ14cqw）のまま置く。
SLEEVE_W = 544 / 0.70
STAGE_LEFT = (WIDTH - SLEEVE_W) / 2 + 4
STAGE_TOP = (HEIGHT - 544) / 2
CONTENT_ASSET_PREFIXES = ("/assets/covers/", "/assets/bg/", "/assets/art/", "/assets/og/")


def load_issues(content_dir: Path) -> list[dict]:
    issues_path = content_dir / "issues.json"
    raw = json.loads(issues_path.read_text(encoding="utf-8"))
    issues = []
    for it in raw:
        if not isinstance(it, dict) or not it.get("date"):
            continue
        bg = it.get("bg")
        bg_wide = bg.get("wide", "") if isinstance(bg, dict) else ""
        issues.append({
            "id": it.get("id") or it["date"],
            "date": it["date"],
            "kind": it.get("kind", ""),
            "title": it.get("title", ""),
            "art": it.get("art", ""),
            "jacket": it.get("jacket") or "",
            "bg": bg_wide,
            "tracks": len(it.get("tracks") or []),
        })
    return issues


def load_kinds() -> dict[str, str]:
    site = validate_data.load_site_config(ROOT)
    return {k["key"]: k["label"] for k in (site.get("kinds") or []) if "key" in k and "label" in k}


def extract_function(src: str, name: str) -> str:
    """js/app.js から関数をそのまま抜き出す（本番描画とずらさないため）。"""
    start = src.index(f"function {name}")
    i = src.index("{", start)
    depth = 0
    for j in range(i, len(src)):
        if src[j] == "{":
            depth += 1
        elif src[j] == "}":
            depth -= 1
            if depth == 0:
                return src[start:j + 1]
    raise ValueError(f"{name} の終わりが見つからない")


def asset_path(rel: str) -> str:
    """data のパス（?v= 付き）から実ファイルの相対パスにする。"""
    return rel.split("?", 1)[0].lstrip("/")


def cover_html(issue: dict, kinds: dict[str, str]) -> str:
    esc = lambda v: html_mod.escape(v, quote=True)
    if issue["jacket"]:
        return f'<img src="/{esc(asset_path(issue["jacket"]))}" alt="">'
    # 完成形カバーが無い号は本番と同じく色帯＋原画を CSS で組む
    y, m, d = issue["date"].split("-")
    dow = "月火水木金土日"[date(int(y), int(m), int(d)).weekday()]
    kind = kinds.get(issue["kind"], issue["kind"])
    return (
        f'<span class="band"><span class="j-title">{esc(issue["title"])}</span>'
        f'<span class="j-foot"><span class="j-kind">{dow}・{esc(kind)}</span>'
        f'<span class="j-date">{m}.{d}</span></span></span>'
        f'<span class="art"><img src="/{esc(asset_path(issue["art"]))}" alt=""></span>'
    )


def render_html(issue: dict, kinds: dict[str, str], funcs: str) -> str:
    esc = lambda v: html_mod.escape(v, quote=True)
    bg = "/" + asset_path(issue["bg"] or issue["art"])
    tone_src = "/" + asset_path(issue["jacket"] or issue["art"])
    return f"""<!doctype html>
<html lang="ja"><head><meta charset="utf-8">
<link rel="stylesheet" href="/css/style.css">
<style>
  html, body {{ margin: 0; width: {WIDTH}px; height: {HEIGHT}px; overflow: hidden; background: #000; }}
  .og {{ position: relative; width: {WIDTH}px; height: {HEIGHT}px; overflow: hidden; }}
  .og-bg {{ position: absolute; inset: 0; width: {WIDTH}px; height: {HEIGHT}px;
            object-fit: cover; filter: blur(4px) brightness(.85); }}
  .stage {{ position: absolute; left: {STAGE_LEFT:.2f}px; top: {STAGE_TOP:.0f}px; width: {SLEEVE_W:.2f}px; }}
  .sleeve {{ width: {SLEEVE_W:.2f}px; }}
  .jacket, .vinyl {{ transition: none !important; }}
  .platter {{ animation: none !important; }}
</style></head>
<body>
<div class="og" id="og">
  <img class="og-bg" src="{esc(bg)}" alt="">
  <div class="stage">
    <div class="sleeve out">
      <a class="vinyl"><span class="platter" id="platter"></span><span class="gloss"></span></a>
      <a class="jacket cv">{cover_html(issue, kinds)}</a>
    </div>
  </div>
</div>
<script src="/js/util.js"></script>
<script src="/js/tone.js"></script>
<script>
{funcs}
const it = {{ date: {json.dumps(issue["date"])}, tracks: Array({issue["tracks"]}) }};
const platter = document.getElementById("platter");
platter.style.setProperty("--gaps", grooveGaps({issue["tracks"]}));
platter.innerHTML = label(it, 0);
const im = new Image();
im.onload = () => tone(document.getElementById("og"), im);
im.src = {json.dumps(tone_src)};
</script>
</body></html>
"""


class _OgHandler(http.server.SimpleHTTPRequestHandler):
    content_dir: Path = content_lib.DEFAULT_CONTENT_DIR
    page_html: bytes = b""

    def log_message(self, fmt, *args):
        pass

    def translate_path(self, path):
        clean = urlparse(path).path
        for prefix in CONTENT_ASSET_PREFIXES:
            if clean.startswith(prefix):
                rel = clean.lstrip("/")
                return str(self.content_dir / rel)
        return super().translate_path(path)

    def do_GET(self):
        if urlparse(self.path).path == "/og-render.html":
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(self.page_html)))
            self.end_headers()
            self.wfile.write(self.page_html)
            return
        return super().do_GET()


class _ThreadedTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True


def find_chrome():
    candidates = [os.environ.get("CHROME_BIN"), "google-chrome-stable",
                  "google-chrome", "chromium", "chromium-browser"]
    for c in candidates:
        if c and shutil.which(c):
            return shutil.which(c)
    return None


def png_size(path: Path):
    with open(path, "rb") as f:
        head = f.read(24)
    if head[:8] != b"\x89PNG\r\n\x1a\n":
        return None
    return struct.unpack(">II", head[16:24])


def needs_regen(issue: dict, out: Path, content_dir: Path) -> bool:
    if not out.exists():
        return True
    out_mtime = out.stat().st_mtime
    sources = [
        content_dir / "issues.json",
        ROOT / "css" / "style.css",
        ROOT / "js" / "app.js",
        ROOT / "js" / "tone.js",
        Path(__file__).resolve(),
    ]
    for rel in (issue["jacket"], issue["art"], issue["bg"]):
        if rel:
            sources.append(content_dir / asset_path(rel))
    return any(p.exists() and p.stat().st_mtime > out_mtime for p in sources)


def generate(issue: dict, kinds: dict[str, str], funcs: str, chrome: str, content_dir: Path) -> Path:
    out = content_dir / "assets" / "og" / f"og-{issue['id']}.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    html_bytes = render_html(issue, kinds, funcs).encode("utf-8")
    handler = type(
        "BoundOgHandler",
        (_OgHandler,),
        {"content_dir": content_dir, "page_html": html_bytes},
    )
    bound = functools.partial(handler, directory=str(ROOT))
    srv = _ThreadedTCPServer(("127.0.0.1", 0), bound)
    port = srv.server_address[1]
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    try:
        with tempfile.TemporaryDirectory(prefix="og-chrome-") as profile:
            cmd = [
                chrome,
                "--headless=new",
                "--no-sandbox",
                "--disable-gpu",
                "--hide-scrollbars",
                f"--window-size={WIDTH},{HEIGHT}",
                "--force-device-scale-factor=1",
                "--virtual-time-budget=10000",
                f"--user-data-dir={profile}",
                f"--screenshot={out}",
                f"http://127.0.0.1:{port}/og-render.html",
            ]
            r = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
        if r.returncode != 0 or not out.exists() or png_size(out) != (WIDTH, HEIGHT):
            raise RuntimeError(
                f"{issue['id']}: Chrome 撮影に失敗 (rc={r.returncode}, "
                f"size={png_size(out) if out.exists() else None})\n{r.stderr[-2000:]}"
            )
        os.chmod(out, 0o644)
    finally:
        srv.shutdown()
        srv.server_close()
    return out


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="号ごとの OGP 横長画像を生成する")
    ap.add_argument("ids", nargs="*", help="号id（省略時は全号）")
    ap.add_argument("--force", action="store_true", help="古さ判定なしで再生成する")
    ap.add_argument(
        "--content-dir",
        default=str(content_lib.DEFAULT_CONTENT_DIR),
        help="NAS content/ ディレクトリ",
    )
    args = ap.parse_args(argv)

    content_dir = Path(args.content_dir).resolve()
    issues = load_issues(content_dir)
    if args.ids:
        by_id = {it["id"]: it for it in issues}
        missing = [i for i in args.ids if i not in by_id]
        if missing:
            print(f"号が見つからない: {', '.join(missing)}", file=sys.stderr)
            return 1
        issues = [by_id[i] for i in args.ids]

    chrome = find_chrome()
    if not chrome:
        print("Chrome が見つからない（CHROME_BIN で指定できる）", file=sys.stderr)
        return 1

    kinds = load_kinds()
    app_js = (ROOT / "js" / "app.js").read_text(encoding="utf-8")
    funcs = extract_function(app_js, "grooveGaps") + "\n" + extract_function(app_js, "label")

    for issue in issues:
        out = content_dir / "assets" / "og" / f"og-{issue['id']}.png"
        if not args.force and not needs_regen(issue, out, content_dir):
            print(f"skip {issue['id']}（最新）")
            continue
        generate(issue, kinds, funcs, chrome, content_dir)
        print(f"generated {out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

#!/usr/bin/env python3
"""ojimpo music の見た目検査（headless Chrome スクリーンショット＋DOM存在チェック）。

一時ローカル HTTP サーバでリポジトリの静的ファイルを配信し（/api/* は決定的な
モック応答を返すため、再生中バーや時間経過による揺らぎを排除）、主要画面を
headless Chrome で撮影・DOM 検証して tests/golden/ と突き合わせる。

ピクセル完全一致ではなく、レイアウト崩れ・要素消失・不変条件破壊の検出が目的。

使い方:
  python3 scripts/visual_check.py           # tests/golden/ と突き合わせて検証
  python3 scripts/visual_check.py --update  # 意図した見た目変更後に正解画像を更新

正解画像の置き場所: tests/golden/
"""
import argparse
import functools
import http.server
import json
import os
import re
import shutil
import socketserver
import struct
import subprocess
import sys
import tempfile
import threading
from pathlib import Path
from urllib.parse import parse_qs, urlparse

try:
    from PIL import Image, ImageChops, ImageStat
    HAS_PIL = True
except ImportError:
    HAS_PIL = False

ROOT = Path(__file__).resolve().parent.parent
DEFAULT_CONTENT_DIR = Path(
    os.environ.get("OJIMPO_CONTENT_DIR", "/home/kouki/docker/ojimpo-music/content")
)
GOLDEN_DIR = ROOT / "tests" / "golden"
VIEWPORT_W = 1280
VIEWPORT_H = 900
CONTENT_ASSET_PREFIXES = ("/assets/covers/", "/assets/bg/", "/assets/art/", "/assets/og/")

# 許容閾値（レイアウト崩れを検知しつつ、日付表記やフォント描画差で落ちない水準）
MAX_MEAN_RGB_DIFF = 15.0
MAX_THUMB_RMS_DIFF = 22.0
MIN_IMAGE_STDDEV = 5.0

SCENES = [
    {
        "name": "themes",
        "path": "/themes",
        "desc": "Themes一覧",
    },
    {
        "name": "catalog",
        "path": "/catalog",
        "desc": "Catalog一覧",
    },
    {
        "name": "single-2026-12-21",
        "path": "/themes/2026-12-21",
        "desc": "号単独 (/themes/2026-12-21)",
    },
    {
        "name": "feedback-sheet",
        "path": "/themes/2026-12-21?_visual_open_fb=2026-12-21:0",
        "desc": "感想シート展開状態",
        "mock_owner": True,
    },
]

# 感想シート撮影時のみ一時サーバがメモリ上で末尾に挿すフック（リポジトリ本体は不変）
# スライドイン遷移の途中で撮られる揺らぎを防ぐため、一時的にシートの transition を切る
_OPEN_FB_HOOK = """<style>#fb-sheet, #fb-sheet * { transition: none !important; animation: none !important; }</style>
<script>
(window.ojimpoReady || Promise.resolve()).then(() => {
  setTimeout(() => {
    if (typeof fbOpen === "function") fbOpen("%s", %d);
  }, 150);
});
</script>
"""


def find_chrome():
    for c in (
        os.environ.get("CHROME_BIN"),
        "google-chrome-stable",
        "google-chrome",
        "chromium",
        "chromium-browser",
    ):
        if c and shutil.which(c):
            return shutil.which(c)
    return None


class _VisualHandler(http.server.SimpleHTTPRequestHandler):
    """SPA ルーティングと決定的 API モック、content/ 配信を持つ一時検証サーバ。"""

    mock_owner = False
    content_dir: Path = DEFAULT_CONTENT_DIR

    def log_message(self, fmt, *args):
        pass

    def translate_path(self, path):
        clean = urlparse(path).path
        if clean.startswith("/content/"):
            return str(self.content_dir / clean[len("/content/"):])
        for prefix in CONTENT_ASSET_PREFIXES:
            if clean.startswith(prefix):
                return str(self.content_dir / clean.lstrip("/"))
        return super().translate_path(path)

    def _send_json(self, code, obj):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urlparse(self.path)
        path = parsed.path
        qs = parse_qs(parsed.query)

        # API は決定的なモックで返す（本番 API や外部へアクセスしない）
        if path == "/api/nowplaying":
            return self._send_json(200, {"ok": True, "playing": False})
        if path == "/api/heard-live":
            return self._send_json(200, {"ok": True, "fetchedAt": 0, "issues": {}})
        if path == "/api/manifest":
            # ランダム歌詞による見た目揺らぎを避けるため lyrics は省略し、
            # issues / weeks / heard のみ content_dir から配信する
            m = {
                "version": 1,
                "issues": "/content/issues.json",
                "weeks": "/content/weeks.json",
            }
            if (self.content_dir / "heard.json").is_file():
                m["heard"] = "/content/heard.json"
            return self._send_json(200, m)
        if path.startswith("/api/feedback"):
            if not self.mock_owner:
                return self._send_json(401, {"ok": False})
            if path == "/api/feedback/status":
                return self._send_json(200, {"ok": True, "email": "visual-test@example.com"})
            if path == "/api/feedback/list":
                return self._send_json(200, {"ok": True, "entries": []})
            if path == "/api/feedback/nowplaying":
                return self._send_json(200, {"ok": True, "playing": False})
            if path == "/api/feedback/saved":
                return self._send_json(200, {"ok": True, "saved": {}})
            return self._send_json(404, {"ok": False})

        # SPA パス（/themes, /catalog, /themes/..., /catalog/..., /page/N）
        is_spa = (
            path in ("/", "/themes", "/catalog")
            or re.fullmatch(r"/(themes|catalog)/[A-Za-z0-9-]+/?", path) is not None
            or re.fullmatch(r"/page/[0-9]+/?", path) is not None
        )
        if is_spa:
            html_bytes = (Path(self.directory) / "index.html").read_bytes()
            fb_param = (qs.get("_visual_open_fb") or [""])[0]
            if fb_param and ":" in fb_param and self.mock_owner:
                iss_id, idx_s = fb_param.split(":", 1)
                if re.fullmatch(r"[A-Za-z0-9-]+", iss_id) and idx_s.isdigit():
                    hook = (_OPEN_FB_HOOK % (iss_id, int(idx_s))).encode("utf-8")
                    html_bytes = html_bytes.replace(b"</body>", hook + b"</body>")
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(html_bytes)))
            self.send_header("Cache-Control", "no-store")
            self.end_headers()
            self.wfile.write(html_bytes)
            return

        return super().do_GET()


class _ThreadedTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True


def start_server(root: Path, mock_owner: bool, content_dir: Path):
    handler = type(
        "BoundVisualHandler",
        (_VisualHandler,),
        {"mock_owner": mock_owner, "content_dir": content_dir},
    )
    bound = functools.partial(handler, directory=str(root))
    srv = _ThreadedTCPServer(("127.0.0.1", 0), bound)
    port = srv.server_address[1]
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv, port


def png_size(path: Path):
    with open(path, "rb") as f:
        head = f.read(24)
    if head[:8] != b"\x89PNG\r\n\x1a\n":
        return None
    return struct.unpack(">II", head[16:24])


def capture_scene(chrome: str, url: str, out_png: Path):
    """headless Chrome でスクリーンショットと描画後 DOM を取得する。"""
    base_flags = [
        chrome,
        "--headless=new",
        "--no-sandbox",
        "--disable-gpu",
        "--hide-scrollbars",
        f"--window-size={VIEWPORT_W},{VIEWPORT_H}",
        "--force-device-scale-factor=1",
        "--virtual-time-budget=8000",
    ]
    with tempfile.TemporaryDirectory(prefix="ojimpo-vis-") as prof:
        r_shot = subprocess.run(
            base_flags + [f"--user-data-dir={prof}", f"--screenshot={out_png}", url],
            capture_output=True,
            text=True,
            timeout=90,
        )
        if r_shot.returncode != 0 or not out_png.is_file():
            raise RuntimeError(f"スクリーンショット取得失敗 ({url}):\n{r_shot.stderr[-1500:]}")

    with tempfile.TemporaryDirectory(prefix="ojimpo-dom-") as prof:
        r_dom = subprocess.run(
            base_flags + [f"--user-data-dir={prof}", "--dump-dom", url],
            capture_output=True,
            text=True,
            timeout=90,
        )
        if r_dom.returncode != 0:
            raise RuntimeError(f"DOM 取得失敗 ({url}):\n{r_dom.stderr[-1500:]}")
        return r_dom.stdout


def check_dom_invariants(scene_name: str, dom: str) -> list[str]:
    """主要要素の存在と不変条件を実レンダリング後 DOM で検証する。"""
    errs = []
    if "<header" not in dom or 'id="feed"' not in dom:
        errs.append("基本骨格（header / #feed）が欠落")
    if 'class="gs-fab"' not in dom:
        errs.append("Guest Selector ボタン (.gs-fab) が欠落")

    if scene_name == "themes":
        if 'data-kind-context="themes"' not in dom:
            errs.append("body[data-kind-context='themes'] が設定されていない")
        if not re.search(r'<body[^>]*class="[^"]*\bobi\b', dom):
            errs.append("Themes 表示の body.obi クラスがない")
        if not re.search(r'<section class="week-head"[^>]*>(?!.*hidden)', dom):
            # hidden 属性が無い week-head が少なくとも1つあること
            if not re.search(r'<section class="week-head" data-week="\d{4}-\d{2}-\d{2}">', dom):
                errs.append("表示中の .week-head が見つからない")
        for cls in ('class="dur"', 'class="go"', 'class="reactcol"', 'class="like-btn', 'class="fb-btn'):
            if cls not in dom:
                errs.append(f"曲行右側固定列の要素が欠落: {cls}")

    elif scene_name == "catalog":
        if 'data-kind-context="catalog"' not in dom:
            errs.append("body[data-kind-context='catalog'] が設定されていない")
        if 'data-kind="request"' not in dom:
            errs.append("Catalog フィルタに「リクエスト」チップがない")
        if re.search(r'<button class="chip" data-kind="extra"', dom):
            errs.append("Catalog フィルタに extra チップが漏れている")
        # Catalog 内の extra 号は「リクエスト」に塗り替えられていること
        extra_card = re.search(r'<article class="issue[^"]*" data-kind="extra"[^>]*>.*?</article>', dom, re.S)
        if extra_card and 'class="kind"' in extra_card.group(0):
            mk = re.search(r'<span class="kind">([^<]+)</span>', extra_card.group(0))
            if mk and "リクエスト" not in mk.group(1):
                errs.append(f"Catalog の extra 号の種別表示が「リクエスト」ではない: {mk.group(1)}")

    elif scene_name == "single-2026-12-21":
        if not re.search(r'<body[^>]*class="[^"]*\bsingle\b', dom):
            errs.append("単独ビューの body.single クラスがない")
        if 'id="back-link"' not in dom or "Themes に戻る" not in dom:
            errs.append("戻るリンク (#back-link / Themes に戻る) が見つからない")
        visible_issues = re.findall(
            r'<article class="issue[^"]*"[^>]*data-id="([^"]+)"(?![^>]*\bhidden\b)', dom
        )
        if visible_issues != ["2026-12-21"]:
            errs.append(f"単独ビューの表示号が 2026-12-21 のみではない: {visible_issues}")

    elif scene_name == "feedback-sheet":
        if not re.search(r'id="fb-sheet"[^>]*class="[^"]*is-open|class="[^"]*is-open[^"]*"[^>]*id="fb-sheet"', dom):
            errs.append("感想シート (#fb-sheet.is-open) が開いていない")
        m_ctx = re.search(r'<p class="fb-ctx" id="fb-ctx">(.*?)</p>', dom, re.S)
        if not m_ctx:
            # ブロック要素が入るとパーサが <p> を閉じるので、id="fb-ctx" から id="fb-list" までを見る
            m_ctx = re.search(r'id="fb-ctx"[^>]*>(.*?)id="fb-list"', dom, re.S)
        ctx_html = m_ctx.group(1) if m_ctx else ""
        if "fb-ctx-tracks" not in ctx_html:
            errs.append("感想シートに対象曲行 (.fb-ctx-tracks) が表示されていない")
        if "like-btn" not in ctx_html:
            errs.append("感想シートの曲行に Liked ボタン (.like-btn) が残置されていない")
        if 'class="fb-btn' in ctx_html:
            errs.append("感想シートの曲行に不要な .fb-btn が残っている")

    return errs


def image_metrics(path: Path) -> dict:
    size = png_size(path)
    info = {"width": size[0] if size else 0, "height": size[1] if size else 0}
    if HAS_PIL:
        with Image.open(path) as im:
            rgb = im.convert("RGB")
            st = ImageStat.Stat(rgb)
            info["mean_rgb"] = [round(v, 2) for v in st.mean]
            info["stddev_rgb"] = [round(v, 2) for v in st.stddev]
    return info


def compare_images(golden_path: Path, actual_path: Path) -> tuple[list[str], dict]:
    errs = []
    g_size = png_size(golden_path)
    a_size = png_size(actual_path)
    if g_size != a_size:
        errs.append(f"画像寸法不一致: golden={g_size}, actual={a_size}")
        return errs, {"golden_size": g_size, "actual_size": a_size}

    stats = {"size": a_size}
    if not HAS_PIL:
        return errs, stats

    with Image.open(golden_path) as gim, Image.open(actual_path) as aim:
        grgb = gim.convert("RGB")
        argb = aim.convert("RGB")

        ast = ImageStat.Stat(argb)
        gst = ImageStat.Stat(grgb)
        avg_std = sum(ast.stddev) / 3.0
        stats["actual_stddev"] = round(avg_std, 2)
        if avg_std < MIN_IMAGE_STDDEV:
            errs.append(f"画面がほぼ単色になっています (stddev={avg_std:.2f})")

        mean_diff = max(abs(a - g) for a, g in zip(ast.mean, gst.mean))
        stats["max_mean_rgb_diff"] = round(mean_diff, 2)
        if mean_diff > MAX_MEAN_RGB_DIFF:
            errs.append(f"平均色差が閾値超過: {mean_diff:.2f} > {MAX_MEAN_RGB_DIFF}")

        # 160x112 に縮小して RMS 差分を取る（細部の文字揺れを吸収しつつレイアウト崩れを検知）
        g_thumb = grgb.resize((160, 112), Image.Resampling.BILINEAR)
        a_thumb = argb.resize((160, 112), Image.Resampling.BILINEAR)
        diff = ImageChops.difference(g_thumb, a_thumb)
        rms_vals = ImageStat.Stat(diff).rms
        rms = sum(rms_vals) / len(rms_vals)
        stats["thumb_rms"] = round(rms, 2)
        if rms > MAX_THUMB_RMS_DIFF:
            errs.append(f"縮小画像 RMS 差分が閾値超過: {rms:.2f} > {MAX_THUMB_RMS_DIFF}")

    return errs, stats


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description="ojimpo music 見た目検査（headless Chrome）")
    ap.add_argument("--update", action="store_true", help="tests/golden/ の正解画像を更新する")
    ap.add_argument("--root", default=str(ROOT), help="配信対象ディレクトリ（省略時はリポジトリルート）")
    ap.add_argument(
        "--content-dir",
        default=str(DEFAULT_CONTENT_DIR),
        help="NAS content/ ディレクトリ（issues.json / weeks.json / assets/ を配信）",
    )
    args = ap.parse_args(argv)

    chrome = find_chrome()
    if not chrome:
        print("FAIL: Chrome が見つかりません（CHROME_BIN で指定可能）", file=sys.stderr)
        return 1

    root = Path(args.root).resolve()
    content_dir = Path(args.content_dir).resolve()
    if not (content_dir / "issues.json").is_file():
        print(f"FAIL: content_dir に issues.json がありません: {content_dir}", file=sys.stderr)
        return 1
    GOLDEN_DIR.mkdir(parents=True, exist_ok=True)
    diff_dir = Path(tempfile.gettempdir()) / "ojimpo-visual-actual"
    diff_dir.mkdir(parents=True, exist_ok=True)

    all_ok = True
    baseline = {}

    for sc in SCENES:
        name = sc["name"]
        srv, port = start_server(root, mock_owner=bool(sc.get("mock_owner")), content_dir=content_dir)
        try:
            url = f"http://127.0.0.1:{port}{sc['path']}"
            out_png = GOLDEN_DIR / f"{name}.png" if args.update else diff_dir / f"{name}.png"
            dom = capture_scene(chrome, url, out_png)
        finally:
            srv.shutdown()
            srv.server_close()

        dom_errs = check_dom_invariants(name, dom)
        if args.update:
            metrics = image_metrics(out_png)
            baseline[name] = {"path": sc["path"], "desc": sc["desc"], **metrics}
            if dom_errs:
                all_ok = False
                print(f"FAIL [{name}] DOM検査エラー:", file=sys.stderr)
                for e in dom_errs:
                    print(f"  - {e}", file=sys.stderr)
            else:
                print(f"UPDATED [{name}] {out_png.relative_to(ROOT)} ({metrics['width']}x{metrics['height']})")
        else:
            golden_png = GOLDEN_DIR / f"{name}.png"
            if not golden_png.is_file():
                all_ok = False
                print(f"FAIL [{name}] 正解画像がありません: {golden_png}（--update で作成してください）", file=sys.stderr)
                continue
            img_errs, stats = compare_images(golden_png, out_png)
            errs = dom_errs + img_errs
            if errs:
                all_ok = False
                print(f"FAIL [{name}] ({sc['desc']}) stats={stats} actual={out_png}", file=sys.stderr)
                for e in errs:
                    print(f"  - {e}", file=sys.stderr)
            else:
                print(f"OK [{name}] ({sc['desc']}) stats={stats}")

    if args.update and all_ok:
        (GOLDEN_DIR / "baseline.json").write_text(
            json.dumps(baseline, ensure_ascii=False, indent=2) + "\n",
            encoding="utf-8",
        )
        print(f"baseline.json を更新しました: {(GOLDEN_DIR / 'baseline.json').relative_to(ROOT)}")

    return 0 if all_ok else 1


if __name__ == "__main__":
    raise SystemExit(main())

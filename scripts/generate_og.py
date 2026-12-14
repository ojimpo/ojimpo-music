#!/usr/bin/env python3
"""号ごとの OGP 横長画像（1200x630）を生成する。

2026-12-14 本人採用の案D6：各号の背景をぼかして暗くし、その上に実物ジャケ
（文字は描き直さない）と、本番サイトと同じ CSS/SVG 描画のレコード盤が
スリーブから出た状態で浮かぶ構図。

描画は本番の css/style.css（.sleeve / .jacket / .vinyl / .platter / .gloss）と
js/app.js の grooveGaps() / label()、js/tone.js の色抽出をそのまま使うため、
headless Chrome で一時 HTML を撮る。盤やジャケの見た目を変えたら OGP も追随する。

使い方:
  python3 scripts/generate_og.py              # 全号（古いものだけ再生成）
  python3 scripts/generate_og.py 2026-12-14   # 指定した号だけ
  python3 scripts/generate_og.py --force      # 全号を強制再生成

出力: assets/og/og-<号id>.png
Chrome は CHROME_BIN 環境変数、無ければ google-chrome-stable 等を探す。
"""
import argparse
import html as html_mod
import json
import os
import re
import shutil
import struct
import subprocess
import sys
import tempfile
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WIDTH, HEIGHT = 1200, 630
# 案D6の配置：ジャケ544px（上下余白43px）、スリーブ幅はジャケの70%換算。
# 本番の .sleeve 比率（ジャケ左へ13cqw・盤右へ14cqw）のまま置く。
SLEEVE_W = 544 / 0.70
STAGE_LEFT = (WIDTH - SLEEVE_W) / 2 + 4
STAGE_TOP = (HEIGHT - 544) / 2


def js_string(value):
    try:
        return json.loads('"' + value + '"')
    except Exception:
        return value


def parse_issues():
    src = (ROOT / "data" / "issues.js").read_text(encoding="utf-8")
    issues = []
    for chunk in re.split(r"(?m)^\s*\{\s*$", src):
        head = chunk[:3000]
        m_date = re.search(r'date:\s*"(\d{4}-\d{2}-\d{2})"', head)
        if not m_date:
            continue

        def field(name):
            m = re.search(name + r':\s*"((?:[^"\\]|\\.)*)"', head)
            return js_string(m.group(1)) if m else ""

        bg = re.search(r'bg:\s*\{\s*wide:\s*"((?:[^"\\]|\\.)*)"', head)
        tracks = re.search(r"tracks:\s*\[(.*?)\n\],", chunk, re.S)
        track_count = len(re.findall(r"\btitle:\s*\"", tracks.group(1))) if tracks else 0
        issues.append({
            "id": field("id") or m_date.group(1),
            "date": m_date.group(1),
            "kind": field("kind"),
            "title": field("title"),
            "art": field("art"),
            "jacket": field("jacket"),
            "bg": js_string(bg.group(1)) if bg else "",
            "tracks": track_count,
        })
    return issues


def parse_kinds():
    src = (ROOT / "data" / "site.js").read_text(encoding="utf-8")
    return dict(re.findall(r'key:\s*"([^"]+)",\s*label:\s*"([^"]+)"', src))


def extract_function(src, name):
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


def asset_path(rel):
    """data のパス（?v= 付き）から実ファイルの相対パスにする。"""
    return rel.split("?", 1)[0].lstrip("/")


def cover_html(issue, kinds):
    esc = lambda v: html_mod.escape(v, quote=True)
    if issue["jacket"]:
        return f'<img src="{esc(asset_path(issue["jacket"]))}" alt="">'
    # 完成形カバーが無い号は本番と同じく色帯＋原画を CSS で組む
    y, m, d = issue["date"].split("-")
    dow = "月火水木金土日"[date(int(y), int(m), int(d)).weekday()]
    kind = kinds.get(issue["kind"], issue["kind"])
    return (
        f'<span class="band"><span class="j-title">{esc(issue["title"])}</span>'
        f'<span class="j-foot"><span class="j-kind">{dow}・{esc(kind)}</span>'
        f'<span class="j-date">{m}.{d}</span></span></span>'
        f'<span class="art"><img src="{esc(asset_path(issue["art"]))}" alt=""></span>'
    )


def render_html(issue, kinds, funcs):
    esc = lambda v: html_mod.escape(v, quote=True)
    bg = asset_path(issue["bg"] or issue["art"])
    tone_src = asset_path(issue["jacket"] or issue["art"])
    return f"""<!doctype html>
<html lang="ja"><head><meta charset="utf-8">
<link rel="stylesheet" href="css/style.css">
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
<script src="js/util.js"></script>
<script src="js/tone.js"></script>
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


def find_chrome():
    candidates = [os.environ.get("CHROME_BIN"), "google-chrome-stable",
                  "google-chrome", "chromium", "chromium-browser"]
    for c in candidates:
        if c and shutil.which(c):
            return shutil.which(c)
    return None


def png_size(path):
    with open(path, "rb") as f:
        head = f.read(24)
    if head[:8] != b"\x89PNG\r\n\x1a\n":
        return None
    return struct.unpack(">II", head[16:24])


def needs_regen(issue, out):
    if not out.exists():
        return True
    out_mtime = out.stat().st_mtime
    sources = [ROOT / "data" / "issues.js", ROOT / "css" / "style.css",
               ROOT / "js" / "app.js", ROOT / "js" / "tone.js",
               Path(__file__).resolve()]
    for rel in (issue["jacket"], issue["art"], issue["bg"]):
        if rel:
            sources.append(ROOT / asset_path(rel))
    return any(p.exists() and p.stat().st_mtime > out_mtime for p in sources)


def generate(issue, kinds, funcs, chrome):
    out = ROOT / "assets" / "og" / f"og-{issue['id']}.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_name = tempfile.mkstemp(prefix=".og-render-", suffix=".html", dir=ROOT)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            f.write(render_html(issue, kinds, funcs))
        with tempfile.TemporaryDirectory(prefix="og-chrome-") as profile:
            cmd = [chrome, "--headless=new", "--no-sandbox", "--disable-gpu",
                   "--hide-scrollbars", f"--window-size={WIDTH},{HEIGHT}",
                   "--force-device-scale-factor=1",
                   "--allow-file-access-from-files",
                   "--virtual-time-budget=10000",
                   f"--user-data-dir={profile}",
                   f"--screenshot={out}", Path(tmp_name).as_uri()]
            r = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
        if r.returncode != 0 or png_size(out) != (WIDTH, HEIGHT):
            raise RuntimeError(
                f"{issue['id']}: Chrome 撮影に失敗 (rc={r.returncode}, "
                f"size={png_size(out) if out.exists() else None})\n{r.stderr[-2000:]}")
    finally:
        os.unlink(tmp_name)
    return out


def main():
    ap = argparse.ArgumentParser(description="号ごとの OGP 横長画像を生成する")
    ap.add_argument("ids", nargs="*", help="号id（省略時は全号）")
    ap.add_argument("--force", action="store_true", help="古さ判定なしで再生成する")
    args = ap.parse_args()

    issues = parse_issues()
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

    kinds = parse_kinds()
    app_js = (ROOT / "js" / "app.js").read_text(encoding="utf-8")
    funcs = extract_function(app_js, "grooveGaps") + "\n" + extract_function(app_js, "label")

    for issue in issues:
        out = ROOT / "assets" / "og" / f"og-{issue['id']}.png"
        if not args.force and not needs_regen(issue, out):
            print(f"skip {issue['id']}（最新）")
            continue
        generate(issue, kinds, funcs, chrome)
        print(f"generated {out.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

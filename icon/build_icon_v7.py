#!/usr/bin/env python3
"""v7: v4 dark (Archivo Expanded 700, left aligned) + Fourier-flavoured graphics.
A: FFT spectrum bars under the wordmark. B: polar (radial) spectrum ring behind it."""
import math, random
from PIL import Image, ImageDraw, ImageFont

S = 3200
OUT = 1600
CREAM = (255, 240, 211)
INK = (24, 24, 24)
FONT = '/home/hatch/workspace/ojimpo-music/icon/ArchivoExpanded-Bold.ttf'
LINES = ['ojimpo', 'music']

def spectrum(n, seed=11):
    rnd = random.Random(seed)
    vals = []
    for i in range(n):
        t = i / max(1, n - 1)
        v = (0.62 * math.exp(-2.6 * t)
             + 0.30 * math.exp(-((t - 0.30) ** 2) / 0.004)
             + 0.22 * math.exp(-((t - 0.58) ** 2) / 0.002)
             + 0.10 * rnd.random())
        vals.append(max(0.04, min(1.0, v)))
    return vals

def draw_wordmark(d):
    size = 100
    font = ImageFont.truetype(FONT, size)
    def line_width(s, font, tracking):
        return sum(font.getlength(c) + tracking for c in s) - tracking
    target = S * 0.66
    while line_width('ojimpo', font, -0.036 * size) < target:
        size += 10
        font = ImageFont.truetype(FONT, size)
    tracking = -0.036 * size
    line_h = size * 1.04
    y = (S - line_h * len(LINES)) / 2
    for line in LINES:
        x = S * 0.14
        for ch in line:
            d.text((x, y), ch, font=font, fill=CREAM, anchor='la')
            x += font.getlength(ch) + tracking
        y += line_h
    return y  # baseline bottom of text block

# --- A: spectrum bars under the wordmark ---
img = Image.new('RGB', (S, S), INK)
d = ImageDraw.Draw(img)
bottom = draw_wordmark(d)
n = 56
vals = spectrum(n)
x0, x1 = S * 0.14, S * 0.86
top = bottom + S * 0.055
maxh = S * 0.115
bw = (x1 - x0) / n
for i, v in enumerate(vals):
    h = v * maxh
    x = x0 + i * bw
    d.rectangle([x, top + (maxh - h), x + bw * 0.55, top + maxh], fill=CREAM)
img.resize((OUT, OUT), Image.LANCZOS).save('/home/hatch/workspace/ojimpo-music/icon/ojimpo-music-icon-v7a-spectrum.jpg', quality=92)

# --- B: polar spectrum ring behind the wordmark ---
img = Image.new('RGB', (S, S), INK)
d = ImageDraw.Draw(img, 'RGBA')
cx = cy = S / 2
n = 140
vals = spectrum(n, seed=23)
r0 = S * 0.295
maxlen = S * 0.185
for i, v in enumerate(vals):
    ang = 2 * math.pi * i / n - math.pi / 2
    r1 = r0 + v * maxlen
    x_s, y_s = cx + r0 * math.cos(ang), cy + r0 * math.sin(ang)
    x_e, y_e = cx + r1 * math.cos(ang), cy + r1 * math.sin(ang)
    d.line([x_s, y_s, x_e, y_e], fill=CREAM + (110,), width=7)
d2 = ImageDraw.Draw(img)
draw_wordmark(d2)
img.save('/home/hatch/workspace/ojimpo-music/icon/_v7b_full.png')
from PIL import Image as _Im
full = _Im.open('/home/hatch/workspace/ojimpo-music/icon/_v7b_full.png').convert('RGBA')
W = full.width
mask = _Im.new('L', (W, W), 0)
from PIL import ImageDraw as _ID
_md = _ID.Draw(mask)
r = int(W * 0.495)
c = W // 2
_md.ellipse([c - r, c - r, c + r, c + r], fill=255)
full.putalpha(mask)
full.resize((OUT, OUT), Image.LANCZOS).save('/home/hatch/workspace/ojimpo-music/icon/ojimpo-music-icon-final-circle.png')
bg = Image.new('RGB', (W, W), INK)
bg.paste(full, (0, 0), full)
bg.resize((OUT, OUT), Image.LANCZOS).save('/home/hatch/workspace/ojimpo-music/icon/ojimpo-music-icon-final-circle.jpg', quality=92)
print('saved v7a/v7b')

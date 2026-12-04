#!/usr/bin/env python3
"""ojimpo music account icon: vinyl with grooves, cream label, circular Archivo Expanded text."""
import math
from PIL import Image, ImageDraw, ImageFont, ImageFilter

S = 3200                      # supersample canvas
OUT = 1600
CREAM = (255, 240, 211)
INK = (24, 24, 24)
FONT = '/home/hatch/workspace/ojimpo-music/icon/ArchivoExpanded-Bold.ttf'

img = Image.new('RGB', (S, S), CREAM)
cx = cy = S // 2
R = int(S * 0.368)            # record radius

# --- record base ---
base = Image.new('RGBA', (S, S), (0, 0, 0, 0))
bd = ImageDraw.Draw(base)
bd.ellipse([cx - R, cy - R, cx + R, cy + R], fill=(16, 16, 16, 255))
img.paste(Image.alpha_composite(img.convert('RGBA'), base).convert('RGB'), (0, 0))
d = ImageDraw.Draw(img, 'RGBA')

# --- grooves: many fine rings with varying light ---
import random
random.seed(7)
r = int(R * 0.40)
while r < int(R * 0.965):
    gap = random.randint(14, 30)
    alpha = random.randint(16, 44)
    wdt = random.randint(3, 6)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(255, 255, 255, alpha), width=wdt)
    r += gap
# track separator bands (slightly wider dark gaps with a brighter edge)
for frac in (0.55, 0.70, 0.85):
    rr = int(R * frac)
    d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=(255, 255, 255, 52), width=5)

# --- sheen arcs (soft light streaks) ---
sheen = Image.new('RGBA', (S, S), (0, 0, 0, 0))
sd = ImageDraw.Draw(sheen)
for start, end in ((195, 255), (15, 75)):
    sd.arc([cx - R, cy - R, cx + R, cy + R], start=start, end=end,
           fill=(255, 255, 255, 26), width=int(R * 0.42))
sheen = sheen.filter(ImageFilter.GaussianBlur(60))
mask = Image.new('L', (S, S), 0)
md = ImageDraw.Draw(mask)
md.ellipse([cx - R, cy - R, cx + R, cy + R], fill=255)
img.paste(Image.alpha_composite(img.convert('RGBA'), Image.composite(sheen, Image.new('RGBA', (S, S), (0, 0, 0, 0)), mask)).convert('RGB'), (0, 0))
d = ImageDraw.Draw(img, 'RGBA')
# rim light
d.ellipse([cx - R, cy - R, cx + R, cy + R], outline=(255, 255, 255, 60), width=4)

# --- label disc ---
LR = int(R * 0.30)
d.ellipse([cx - LR, cy - LR, cx + LR, cy + LR], fill=CREAM + (255,))
font_o = ImageFont.truetype(FONT, int(LR * 1.15))
d.text((cx, cy), 'o', font=font_o, fill=INK + (255,), anchor='mm')
# spindle hole
hr = int(R * 0.016)
d.ellipse([cx - hr, cy - hr, cx + hr, cy + hr], fill=CREAM + (255,))

# --- circular text ---
TEXT = 'ojimpo music'
ring_r = int(R * 0.815)
font_size = int(R * 0.128)
font_t = ImageFont.truetype(FONT, font_size)
tracking = font_size * 0.16

def text_width(s, font, tracking):
    w = 0
    for ch in s:
        w += font.getlength(ch) + tracking
    return w - tracking

def draw_arc_text(center_angle_deg, flip):
    """Draw TEXT centered at center_angle (deg, 0=top, clockwise). flip=True for bottom arc."""
    total = text_width(TEXT, font_t, tracking)
    arc = total / ring_r                      # radians spanned
    start = math.radians(center_angle_deg) - arc / 2
    a = start
    for ch in (TEXT if not flip else TEXT[::-1]):
        wch = font_t.getlength(ch)
        da = (wch / 2) / ring_r
        a += da
        ang = a                               # current char center angle (rad, from top, cw)
        x = cx + ring_r * math.sin(ang)
        y = cy - ring_r * math.cos(ang)
        glyph = Image.new('RGBA', (int(wch * 3), int(font_size * 3)), (0, 0, 0, 0))
        gd = ImageDraw.Draw(glyph)
        gd.text((glyph.width / 2, glyph.height / 2), ch, font=font_t, fill=CREAM + (255,), anchor='mm')
        rot = -math.degrees(ang) if not flip else 180 - math.degrees(ang)
        glyph = glyph.rotate(rot, expand=True, resample=Image.BICUBIC)
        img.paste(glyph, (int(x - glyph.width / 2), int(y - glyph.height / 2)), glyph)
        a += da + tracking / ring_r

draw_arc_text(0, flip=False)      # top
draw_arc_text(180, flip=True)     # bottom, readable

# separator dots at left/right
for sx in (cx - ring_r, cx + ring_r):
    dr = int(font_size * 0.09)
    d.ellipse([sx - dr, cy - dr, sx + dr, cy + dr], fill=CREAM + (255,))

img = img.resize((OUT, OUT), Image.LANCZOS)
img.save('/home/hatch/workspace/ojimpo-music/icon/ojimpo-music-icon-v2.png')
img.save('/home/hatch/workspace/ojimpo-music/icon/ojimpo-music-icon-v2.jpg', quality=92)
print('saved v2')

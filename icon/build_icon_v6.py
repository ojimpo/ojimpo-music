#!/usr/bin/env python3
"""v3: plain two-line wordmark icon in Archivo Expanded Bold."""
from PIL import Image, ImageDraw, ImageFont

S = 3200
OUT = 1600
CREAM = (255, 240, 211)
INK = (24, 24, 24)
FONT = '/home/hatch/workspace/ojimpo-music/icon/ArchivoExpanded-ExtraBold.ttf'
LINES = ['ojimpo', 'music']

def draw_wordmark(bg, fg):
    img = Image.new('RGB', (S, S), bg)
    d = ImageDraw.Draw(img)
    size = 100
    font = ImageFont.truetype(FONT, size)
    def line_width(s, font, tracking):
        return sum(font.getlength(c) + tracking for c in s) - tracking
    # fit the wider line to 66% of canvas
    target = S * 0.66
    while line_width('ojimpo', font, -0.036 * size) < target:
        size += 10
        font = ImageFont.truetype(FONT, size)
    tracking = -0.036 * size
    line_h = size * 1.04
    total_h = line_h * len(LINES)
    y = (S - total_h) / 2
    for line in LINES:
        w = line_width(line, font, tracking)
        x = S * 0.14
        for ch in line:
            d.text((x, y), ch, font=font, fill=fg, anchor='la')
            x += font.getlength(ch) + tracking
        y += line_h
    return img.resize((OUT, OUT), Image.LANCZOS)

draw_wordmark(CREAM, INK).save('/home/hatch/workspace/ojimpo-music/icon/ojimpo-music-icon-v6-light.jpg', quality=92)
draw_wordmark(INK, CREAM).save('/home/hatch/workspace/ojimpo-music/icon/ojimpo-music-icon-v6-dark.jpg', quality=92)
print('saved v3 light/dark')

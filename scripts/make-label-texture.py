#!/usr/bin/env python3
"""Woven bag label texture for the Blender scene (assets/3d/src/textures/label_woven.png).

A woven cotton tag with the Puqito logo (assets/logo/puqito.png) woven in, tacked on with
a short stitch at each corner.

    python3 scripts/make-label-texture.py
"""
import random
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'assets/3d/src/textures/label_woven.png'
LOGO = ROOT / 'assets/logo/puqito.png'
INK = (62, 42, 30)        # the logo's brown
W, H = 640, 400

rng = random.Random(7)
im = Image.new('RGB', (W, H), (244, 241, 234))
d = ImageDraw.Draw(im)
# plain weave: faint warp + weft threads
for x in range(0, W, 3):
    v = rng.randint(-6, 4)
    d.line([(x, 0), (x, H)], fill=(238 + v, 235 + v, 227 + v))
for y in range(0, H, 3):
    v = rng.randint(-5, 3)
    d.line([(0, y), (W, y)], fill=(240 + v, 237 + v, 230 + v), width=1)
# woven-in logo (slightly soft, like thread)
logo = Image.open(LOGO).convert('RGBA')
lw = int(W * 0.66)
logo = logo.resize((lw, round(logo.height * lw / logo.width)), Image.LANCZOS)
txt = Image.new('L', (W, H), 0)
txt.paste(logo.getchannel('A'), ((W - logo.width) // 2, (H - logo.height) // 2))
txt = txt.filter(ImageFilter.GaussianBlur(1.0))
im.paste(Image.new('RGB', (W, H), INK), (0, 0), txt)
# folded hem: a slightly darker band all round
hem = Image.new('L', (W, H), 0)
ImageDraw.Draw(hem).rectangle([0, 0, W - 1, H - 1], outline=60, width=14)
im.paste(Image.new('RGB', (W, H), (214, 209, 198)), (0, 0), hem.filter(ImageFilter.GaussianBlur(4)))
# red tack stitch at each corner (a short diagonal over the edge)
for cx, cy, sx, sy in ((30, 34, 1, 1), (W - 30, 34, -1, 1), (30, H - 34, 1, -1), (W - 30, H - 34, -1, -1)):
    d.line([(cx - 24 * sx, cy - 22 * sy), (cx + 10 * sx, cy + 9 * sy)], fill=INK, width=8)
    d.line([(cx - 22 * sx, cy - 20 * sy), (cx + 8 * sx, cy + 7 * sy)], fill=(96, 70, 52), width=3)
im.filter(ImageFilter.GaussianBlur(0.5)).save(OUT)
print(OUT, im.size)

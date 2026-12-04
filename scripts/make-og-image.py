#!/usr/bin/env python3
"""Link-preview image (og:image / twitter:image): the wardrobe render with the logo on the wall.

    python3 scripts/make-og-image.py

Source: assets/3d/src/wardrobe-hero-2560.png (the full-quality hero render).
Output: assets/og-image.jpg, 1200×630 — JPEG, since some link-preview crawlers don't read WebP.
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'assets/3d/src/wardrobe-hero-2560.png'
LOGO = ROOT / 'assets/logo/puqito.png'
OUT = ROOT / 'assets/og-image.jpg'
W, H = 1200, 630

hero = Image.open(SRC).convert('RGB')
# 1.905:1 window over the rail: wall above it for the logo, the bags' feet just in
cw = 2400
ch = round(cw * H / W)
x0 = (hero.width - cw) // 2
y0 = hero.height - ch
im = hero.crop((x0, y0, x0 + cw, y0 + ch)).resize((W, H), Image.LANCZOS)
logo = Image.open(LOGO).convert('RGBA')
lw = 215
logo = logo.resize((lw, round(logo.height * lw / logo.width)), Image.LANCZOS)
im.paste(logo, ((W - lw) // 2, 22), logo)
im.save(OUT, 'JPEG', quality=86, optimize=True, progressive=True)
print(OUT, im.size, OUT.stat().st_size // 1024, 'KB')

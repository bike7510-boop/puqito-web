#!/usr/bin/env python3
"""Finish the product renders for the site (after scripts/render-product-photos.py).

    python3 scripts/finish-product-photos.py /tmp/products [--height 1200]

The renders come out at 2× (e.g. 2400 px tall) so the fine jersey-knit detail survives the
denoiser; here they are downsampled to the site size with a high-quality filter and get a
whisper of monochrome film grain (~0.7 % RMS) — perfectly clean pixels are a CG tell.
  <bag>.png / <bag>-grey.png   → assets/bags/ (then run scripts/make-webp.py on them)
  <bag>-label.png              → assets/bags/<bag>-label.png (greyscale mask), only if non-empty
  dims.json                    → updates each bag's dimBox in js/config.js
"""
import argparse
import json
import re
from pathlib import Path

from PIL import Image, ImageChops

ROOT = Path(__file__).resolve().parent.parent
BAGS = ROOT / 'assets/bags'
IDS = {'mocha': 'mocha-crossbody', 'red': 'red-crossbody', 'navy': 'navy-bucket', 'denim': 'denim-bucket'}
GRAIN_SIGMA = 1.8          # in 0–255 units ≈ 0.7 % RMS


def finish(src, dst, height, grain=True):
    im = Image.open(src).convert('RGBA')
    w = round(im.width * height / im.height)
    im = im.resize((w, height), Image.LANCZOS)
    if grain:
        noise = Image.effect_noise((w, height), GRAIN_SIGMA)            # mean 128
        r, g, b, a = im.split()
        r, g, b = (ImageChops.add(ch, noise, 1.0, -128) for ch in (r, g, b))
        im = Image.merge('RGBA', (r, g, b, a))
    im.save(dst, optimize=True)
    return im.size


def main(src, height):
    src = Path(src)
    done = set()
    for bag in IDS:
        ok = True
        for variant in ('', '-grey'):
            p = src / f'{bag}{variant}.png'
            if p.exists():
                print(bag + variant, finish(p, BAGS / f'{bag}{variant}.png', height))
            else:
                ok = False
        if ok:
            done.add(bag)
        lab = src / f'{bag}-label.png'
        if lab.exists():
            m = Image.open(lab).getchannel('A')
            if m.getbbox():
                m = m.resize((round(m.width * height / m.height), height), Image.LANCZOS)
                m.save(BAGS / f'{bag}-label.png', optimize=True)
                print(bag, 'label mask', m.size)
    dims = src / 'dims.json'
    if dims.exists():
        d = json.loads(dims.read_text())
        cfg = ROOT / 'js/config.js'
        s = cfg.read_text(encoding='utf-8')
        for bag, b in d.items():
            if bag not in done:                       # never pair new dimensions with old photos
                print(bag, 'dimBox skipped (photos not finished)')
                continue
            new = f"dimBox:{{ left:{b['left']}, right:{b['right']}, top:{b['top']}, bottom:{b['bottom']} }}"
            # stay inside this bag's object: stop at the next top-level "  {" entry
            pat = r"(id:\s*'" + re.escape(IDS[bag]) + r"'(?:(?!\n  \{)[\s\S])*?)dimBox:\{[^}]*\}"
            s, n = re.subn(pat, lambda m: m.group(1) + new, s, count=1)
            print(bag, 'dimBox updated' if n else 'dimBox NOT found')
        cfg.write_text(s, encoding='utf-8')


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument('src', nargs='?', default='/tmp/products')
    ap.add_argument('--height', type=int, default=1200)
    a = ap.parse_args()
    main(a.src, a.height)

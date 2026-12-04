#!/usr/bin/env python3
"""Make the web copies of the bag cut-outs: assets/bags/<name>.png -> <name>.webp

    python3 scripts/make-webp.py                 # every bag image referenced in js/config.js
    python3 scripts/make-webp.py assets/bags/sage.png   # just this one

The PNGs stay as masters (and as og:image — some link-preview crawlers don't
read WebP). The site loads the .webp named in PUQITO.bags[].image.

Settings: lossy colour at quality 88 (~40 dB PSNR, visually identical, ~85%
smaller), LOSSLESS alpha and exact RGB under transparent pixels — hero.js
finds the bag's edges from the alpha channel and recolours from luminance,
so the alpha must be bit-identical to the PNG. Needs Pillow with WebP.
"""
import re
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
QUALITY = 88


def targets():
    if len(sys.argv) > 1:
        return [Path(a) for a in sys.argv[1:]]
    src = (ROOT / 'js' / 'config.js').read_text(encoding='utf-8')
    names = re.findall(r"(?:image|tint):\s*'assets/bags/([\w-]+)\.(?:png|webp)(?:\?[^']*)?'", src)
    return [ROOT / 'assets' / 'bags' / f'{n}.png' for n in names]


def main():
    for png in targets():
        if not png.exists():
            print(f'skip  {png} (no PNG master)'); continue
        out = png.with_suffix('.webp')
        im = Image.open(png).convert('RGBA')
        im.save(out, 'WEBP', quality=QUALITY, method=6, alpha_quality=100, exact=True)
        back = Image.open(out).convert('RGBA')
        if back.getchannel('A').tobytes() != im.getchannel('A').tobytes():
            sys.exit(f'FAIL  {out}: alpha changed — hero edge detection would differ')
        print(f'ok    {out.relative_to(ROOT)}  {png.stat().st_size // 1024} KB -> {out.stat().st_size // 1024} KB')


if __name__ == '__main__':
    main()

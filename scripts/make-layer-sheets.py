#!/usr/bin/env python3
"""Pack the bag layers (scripts/render-wardrobe-layers.py) for js/wardrobe.js.

    python3 scripts/make-layer-sheets.py /tmp/layers

Writes to assets/hero/:
  wr-plate.webp            the rail with every bag removed (only the area the bags can reach)
  wr-<bag-id>-bag.webp     the bag + hook, one frame per twist angle (RGBA sprite sheet)
  wr-<bag-id>-shade.webp   how much the bag darkens the wall per twist angle (multiply layer)
  wr-layers.json           sizes, positions and pivots, in px of the render size (meta.size)
Each layer is trimmed to the pixels it ever uses. Checks the rest-pose composite against the
hero still and prints the mean difference per bag (a few /255 = resampling, more = misaligned).
"""
import hashlib
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
HERO = ROOT / 'assets/hero/wardrobe-2560.webp'
OUT = ROOT / 'assets/hero'
IDS = {'mocha': 'mocha-crossbody', 'red': 'red-crossbody', 'navy': 'navy-bucket', 'denim': 'denim-bucket'}
COLS = 5


def v(name):
    """web path + a content hash, so a re-render never mixes with cached old layers"""
    return f'assets/hero/{name}?v=' + hashlib.md5((OUT / name).read_bytes()).hexdigest()[:8]


def load(p, mode):
    return np.asarray(Image.open(p).convert(mode), dtype=np.float32) / 255


def bbox(mask):
    ys, xs = np.nonzero(mask)
    return int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1


def sheet(frames, box, mode):
    x0, y0, x1, y1 = box
    fw, fh = x1 - x0, y1 - y0
    rows = math.ceil(len(frames) / COLS)
    sh = Image.new(mode, (fw * COLS, fh * rows))
    for k, f in enumerate(frames):
        im = Image.fromarray(np.clip(f[y0:y1, x0:x1] * 255 + 0.5, 0, 255).astype(np.uint8), mode)
        sh.paste(im, ((k % COLS) * fw, (k // COLS) * fh))
    return sh, fw, fh


def main(src):
    src = Path(src)
    meta = json.loads((src / 'crops.json').read_text())
    RW, RH = meta['size']
    P = meta['plate']
    plate = load(src / 'plate.png', 'RGB')
    assert plate.shape[:2] == (P['h'], P['w']), ('plate size', plate.shape, P)
    hero = np.asarray(Image.open(HERO).convert('RGB').resize((RW, RH), Image.LANCZOS), dtype=np.float32) / 255
    Image.fromarray((plate * 255 + 0.5).astype(np.uint8)).save(OUT / 'wr-plate.webp', 'WEBP', quality=86, method=6)
    out = dict(size=[RW, RH], plate=dict(src=v('wr-plate.webp'), **P), bags={})
    comp = hero.copy()
    comp[P['y']:P['y'] + P['h'], P['x']:P['x'] + P['w']] = plate
    rest = {}
    for bag, bid in IDS.items():
        m = meta.get(bag)
        if not m or not (src / bag / f'bag_{m["frames"] - 1:02d}.png').exists():
            print(f'skip {bag}: not rendered')
            continue
        n = m['frames']
        bags = [load(src / bag / f'bag_{k:02d}.png', 'RGBA') for k in range(n)]
        assert bags[0].shape[:2] == (m['h'], m['w']), ('crop size', bag, bags[0].shape, m)
        pl = plate[m['y'] - P['y']:m['y'] - P['y'] + m['h'], m['x'] - P['x']:m['x'] - P['x'] + m['w']]
        shades = []
        for k in range(n):
            s = load(src / bag / f'shadow_{k:02d}.png', 'RGB')
            shades.append(np.clip(s / np.maximum(pl, 1 / 255), 0, 1))
        bb = bbox(np.max([b[..., 3] for b in bags], axis=0) > 1 / 255)
        sb = bbox(np.min([s.min(axis=2) for s in shades], axis=0) < 0.992)
        bs, bw, bh = sheet(bags, bb, 'RGBA')
        ss, sw, sh = sheet(shades, sb, 'RGB')
        bs.save(OUT / f'wr-{bid}-bag.webp', 'WEBP', quality=84, alpha_quality=90, method=6)
        ss.save(OUT / f'wr-{bid}-shade.webp', 'WEBP', quality=80, method=6)
        out['bags'][bid] = dict(
            x=m['x'], y=m['y'], w=m['w'], h=m['h'], frames=n, range=m['range'], cols=COLS,
            bag=dict(src=v(f'wr-{bid}-bag.webp'), x=m['x'] + bb[0], y=m['y'] + bb[1], w=bw, h=bh),
            shade=dict(src=v(f'wr-{bid}-shade.webp'), x=m['x'] + sb[0], y=m['y'] + sb[1], w=sw, h=sh),
            pivot=m['pivot'], shadowPivot=m['shadow_pivot'])
        mid = (n - 1) // 2
        rest[bid] = (m, shades[mid], bags[mid])
        kb = sum((OUT / f'wr-{bid}-{t}.webp').stat().st_size for t in ('bag', 'shade')) // 1024
        print(f'{bag}: bag {bw}x{bh}, shade {sw}x{sh}, {kb} KB')
    # rest pose = every bag at twist 0: does the composite reproduce the hero?
    for bid, (m, s, b) in rest.items():
        y, x = m['y'], m['x']
        comp[y:y + m['h'], x:x + m['w']] *= s
    for bid, (m, s, b) in rest.items():
        y, x = m['y'], m['x']
        a = b[..., 3:4]
        comp[y:y + m['h'], x:x + m['w']] = b[..., :3] * a + comp[y:y + m['h'], x:x + m['w']] * (1 - a)
    for bid, (m, s, b) in rest.items():
        sl = (slice(m['y'], m['y'] + m['h']), slice(m['x'], m['x'] + m['w']))
        d = np.abs(comp[sl] - hero[sl]).mean() * 255
        print(f'{bid}: rest composite vs hero, mean diff {d:.2f}/255')
    Image.fromarray((np.clip(comp, 0, 1) * 255 + 0.5).astype(np.uint8)).save(src / 'rest-composite.png')
    (OUT / 'wr-layers.json').write_text(json.dumps(out, indent=1))
    print('plate', (OUT / 'wr-plate.webp').stat().st_size // 1024, 'KB')


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else '/tmp/layers')

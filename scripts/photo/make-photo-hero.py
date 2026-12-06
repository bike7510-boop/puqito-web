#!/usr/bin/env python3
"""Build the landing hero (the wardrobe rail) from PHOTO cut-outs instead of Blender renders.

    python scripts/photo/make-photo-hero.py

Uses what the Blender pipeline left behind: the empty rail (assets/hero/wr-plate.webp) over the
old still, and one brass S-hook taken from an old bag sprite. Each bag cut-out
(assets/bags/<id>.png from scripts/photo/cutout.py) is colour-graded to the scene's warm window
light, hung on a hook, and given a soft wall shadow. Twist frames are faked by squeezing the
cut-out horizontally (cos of the twist angle) — good enough for a short wobble.

Writes assets/hero/wardrobe-{960,1280,1920,2560}.webp, wr-<id>-bag.webp, wr-<id>-shade.webp,
wr-layers.json and prints the SPOTS block for js/wardrobe.js.
"""
import hashlib
import json
import math
import os

import cv2
import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
HERO = os.path.join(ROOT, 'assets', 'hero')
RW, RH = 2048, 1152                       # layer coordinate space (wr-layers.json "size")
FRAMES, RANGE, COLS = 25, 36.0, 5
HOOK_Y = 360                              # top of the S-hook on the rail (render px)
SHADOW_OFF = (129.5, 138.6)               # wall-shadow offset of the hook pivot (from the old render)

# bag id, cut-out, hook x (render px), hanging height (render px), options:
#   gain     brightness factor (e.g. a backlit photo)
#   converge strap tips cut below the hand are drawn together onto the hook over this top
#            fraction of the cut-out (a held bag's straps meet where the fingers were)
RAIL = [
    ('plum-hobo', 'plum-knot', 700, 380, {}),
    ('navy-crossbody', 'navy-crossbody-hang', 1300, 600, {'gain': 1.45, 'converge': 0.16}),
]


def converge(img, frac):
    """pull the top rows toward the centre column so separate strap tips meet in one point"""
    h, w = img.shape[:2]
    a = img[..., 3]
    ys = np.where(a.max(1) > 0.5)[0]
    y0 = ys.min()
    span = max(2, int(frac * h))
    cols = np.where(a[y0:y0 + span].max(0) > 0.5)[0]
    cx = (cols.min() + cols.max()) / 2
    mapx = np.tile(np.arange(w, dtype=np.float32), (h, 1))
    mapy = np.tile(np.arange(h, dtype=np.float32)[:, None], (1, w))
    for y in range(y0, min(h, y0 + span)):
        t = (y - y0) / span
        s = 0.12 + 0.88 * (t * t * (3 - 2 * t))         # squeeze factor: 0.12 at the tip -> 1
        mapx[y] = cx + (np.arange(w) - cx) / s
    out = cv2.remap(img, mapx, mapy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT, borderValue=0)
    return out

# the Blender pipeline's layer metadata (kept so this script can be re-run)
meta_old = json.load(open(os.path.join(HERO, 'src', 'blender-wr-layers.json')))
P = meta_old['plate']


def rgba(path):
    return np.asarray(Image.open(path).convert('RGBA'), np.float32) / 255


# --- clean background: old still with the empty-rail plate pasted over the bags' area ---------
still = Image.open(os.path.join(ROOT, 'assets', '3d', 'src', 'wardrobe-hero-2560.png')).convert('RGB').resize((RW, RH), Image.LANCZOS)
bg = np.asarray(still, np.float32) / 255
plate = np.asarray(Image.open(os.path.join(ROOT, P['src'].split('?')[0])).convert('RGB'), np.float32) / 255
bg[P['y']:P['y'] + P['h'], P['x']:P['x'] + P['w']] = plate

# --- one S-hook, cut from the centre twist frame of an old bag sprite -------------------------
ob = meta_old['bags']['navy-bucket']
sheet = rgba(os.path.join(HERO, 'wr-navy-bucket-bag.webp'))
fw, fh = ob['bag']['w'], ob['bag']['h']
k = FRAMES // 2
fr = sheet[(k // COLS) * fh:(k // COLS + 1) * fh, (k % COLS) * fw:(k % COLS + 1) * fw]
widths = (fr[..., 3] > 0.5).sum(1)
hook_h = int(np.argmax(widths > 30))                  # first row where the bag handle starts
hook = fr[:max(8, hook_h - 2)].copy()
hx = ob['pivot'][0] - ob['bag']['x']                   # pivot column inside the frame
cols = np.where(hook[..., 3].max(0) > 0.05)[0]
hook = hook[:, cols.min():cols.max() + 1]
hook_cx = hx - cols.min()
HOOK_H = hook.shape[0]
print('hook', hook.shape, 'pivot col', round(hook_cx, 1))


def grade(img):
    """photo daylight -> the scene's warm, slightly softer window light"""
    out = img.copy()
    rgb = out[..., :3]
    rgb = rgb * np.array([1.03, 0.98, 0.90]) + 0.015       # warm
    rgb = 0.92 * rgb + 0.08 * rgb.mean(-1, keepdims=True)   # a touch less saturated
    h, w = rgb.shape[:2]
    grad = np.linspace(1.06, 0.92, w)[None, :, None]        # window on the left
    out[..., :3] = np.clip(rgb * grad, 0, 1)
    return out


def blit(dst, src, x, y):
    """alpha-over src (RGBA float) onto dst (RGB float) at integer x, y (clipped)"""
    h, w = src.shape[:2]
    x0, y0 = max(0, x), max(0, y)
    x1, y1 = min(dst.shape[1], x + w), min(dst.shape[0], y + h)
    if x1 <= x0 or y1 <= y0:
        return
    s = src[y0 - y:y1 - y, x0 - x:x1 - x]
    a = s[..., 3:4]
    dst[y0:y1, x0:x1] = s[..., :3] * a + dst[y0:y1, x0:x1] * (1 - a)


layers = {'size': [RW, RH], 'plate': P, 'bags': {}}
final = bg.copy()
spots = {}
for bid, cut, hxp, height, opt in RAIL:
    im = rgba(os.path.join(ROOT, 'assets', 'bags', cut + '.png'))
    if opt.get('gain'):
        im[..., :3] = np.clip(im[..., :3] * opt['gain'], 0, 1)
    if opt.get('converge'):
        im = converge(im, opt['converge'])
    im = grade(im)
    s = height / im.shape[0]
    im = cv2.resize(im, (int(im.shape[1] * s), height), interpolation=cv2.INTER_AREA)
    # hang point: the topmost yarn near the middle of the cut-out
    a = im[..., 3]
    top = int(np.argmax(a.max(1) > 0.5))
    row = np.where(a[top:top + 6].max(0) > 0.5)[0]
    cx = float(row.mean())
    # bag frame = S-hook + bag, pivot at the hook top
    bw, bh = im.shape[1], HOOK_H - 6 + im.shape[0] - top
    bx = int(round(hxp - cx))
    by = HOOK_Y
    pivot = [float(hxp), float(HOOK_Y + 5)]
    # region the bag + shadow can reach while swinging (inside the plate)
    pad = int(0.35 * bh)
    rx0 = max(P['x'], bx - pad)
    rx1 = min(P['x'] + P['w'], bx + bw + pad + int(SHADOW_OFF[0]) + 40)
    ry0 = P['y']
    ry1 = min(P['y'] + P['h'], by + bh + int(SHADOW_OFF[1]) + 60)
    reg = dict(x=rx0, y=ry0, w=rx1 - rx0, h=ry1 - ry0)
    bag_sheet = np.zeros((bh * math.ceil(FRAMES / COLS), bw * COLS, 4), np.float32)
    shade_sheet = np.ones((reg['h'] * math.ceil(FRAMES / COLS), reg['w'] * COLS, 3), np.float32)
    for f in range(FRAMES):
        th = -RANGE + 2 * RANGE * f / (FRAMES - 1)
        sq = max(0.35, math.cos(math.radians(th)))
        nw = max(2, int(round(bw * sq)))
        b = cv2.resize(im[top:], (nw, im.shape[0] - top), interpolation=cv2.INTER_AREA)
        b[..., :3] *= 1 - 0.18 * abs(math.sin(math.radians(th)))    # turned away = a bit darker
        frame = np.zeros((bh, bw, 4), np.float32)
        ox = int(round(cx - cx * sq))                                 # keep the hang point fixed
        blit_rgba = frame[HOOK_H - 6:HOOK_H - 6 + b.shape[0], ox:ox + nw]
        frame[HOOK_H - 6:HOOK_H - 6 + b.shape[0], ox:ox + nw] = b[:blit_rgba.shape[0], :blit_rgba.shape[1]]
        # the hook sits on top of the bag's handle
        hk = hook
        hx0 = int(round(cx - hook_cx))
        ha = hk[..., 3:4]
        seg = frame[:HOOK_H, hx0:hx0 + hk.shape[1]]
        seg[..., :3] = hk[:seg.shape[0], :seg.shape[1], :3] * ha[:seg.shape[0], :seg.shape[1]] + seg[..., :3] * (1 - ha[:seg.shape[0], :seg.shape[1]])
        seg[..., 3:4] = np.maximum(seg[..., 3:4], ha[:seg.shape[0], :seg.shape[1]])
        r_, c_ = divmod(f, COLS)
        bag_sheet[r_ * bh:(r_ + 1) * bh, c_ * bw:(c_ + 1) * bw] = frame
        # wall shadow: the frame's alpha, offset like the window light, softened
        sh = np.zeros((reg['h'], reg['w']), np.float32)
        sx, sy = bx + int(SHADOW_OFF[0]) - reg['x'], by + int(SHADOW_OFF[1]) - reg['y']
        al = frame[..., 3]
        y0, x0 = max(0, sy), max(0, sx)
        y1, x1 = min(reg['h'], sy + bh), min(reg['w'], sx + bw)
        if y1 > y0 and x1 > x0:
            sh[y0:y1, x0:x1] = al[y0 - sy:y1 - sy, x0 - sx:x1 - sx]
        sh = cv2.GaussianBlur(sh, (0, 0), 9)
        shade = 1 - 0.38 * sh[..., None] * np.array([1.0, 1.02, 1.06])
        shade_sheet[r_ * reg['h']:(r_ + 1) * reg['h'], c_ * reg['w']:(c_ + 1) * reg['w']] = np.clip(shade, 0, 1)
        if f == FRAMES // 2:
            final[reg['y']:reg['y'] + reg['h'], reg['x']:reg['x'] + reg['w']] *= np.clip(shade, 0, 1)
            centre = frame
    blit(final, centre, bx, by)
    # sheets
    def save(arr, name, alpha):
        path = os.path.join(HERO, name)
        mode = 'RGBA' if alpha else 'RGB'
        Image.fromarray((np.clip(arr, 0, 1) * 255).astype(np.uint8), mode).save(path, 'WEBP', quality=86, method=6,
                                                                                 lossless=False, exact=alpha)
        return 'assets/hero/' + name + '?v=' + hashlib.md5(open(path, 'rb').read()).hexdigest()[:8]
    layers['bags'][bid] = dict(**reg, frames=FRAMES, range=RANGE, cols=COLS,
                               bag=dict(src=save(bag_sheet, f'wr-{bid}-bag.webp', True), x=bx, y=by, w=bw, h=bh),
                               shade=dict(src=save(shade_sheet, f'wr-{bid}-shade.webp', False), **reg),
                               pivot=pivot, shadowPivot=[pivot[0] + SHADOW_OFF[0], pivot[1] + SHADOW_OFF[1]])
    al = centre[..., 3] > 0.5
    rows = np.where(al.any(1))[0]
    body_rows = np.where(al.sum(1) >= 0.6 * al.sum(1).max())[0]
    colsb = np.where(al.any(0))[0]
    spots[bid] = dict(l=round((bx + colsb.min()) / RW * 100, 2), r=round((bx + colsb.max()) / RW * 100, 2),
                      t=round(by / RH * 100, 2), b=round((by + rows.max()) / RH * 100, 2),
                      bodyT=round((by + body_rows.min()) / RH * 100, 2))

json.dump(layers, open(os.path.join(HERO, 'wr-layers.json'), 'w'), indent=1)
out = Image.fromarray((np.clip(final, 0, 1) * 255).astype(np.uint8))
for w in (960, 1280, 1920, 2560):
    out.resize((w, int(w * RH / RW)), Image.LANCZOS).save(os.path.join(HERO, f'wardrobe-{w}.webp'), 'WEBP', quality=84, method=6)
print('SPOTS = {')
for k, v in spots.items():
    print(f"    '{k}': {{ l: {v['l']}, r: {v['r']}, t: {v['t']}, b: {v['b']}, bodyT: {v['bodyT']} }},")
print('}')

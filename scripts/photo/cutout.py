#!/usr/bin/env python3
"""Cut a photographed bag out of a plain/wooden floor shot and make the site's assets.

    python scripts/photo/cutout.py PHOTO.JPG <bag-id> [--height 1200] [--keep-holes 0.004]

Writes assets/bags/<bag-id>.png (RGBA, real colours), <bag-id>-grey.png (neutral grey
luminance copy — hero.js recolours this for the yarn swatches), <bag-id>-label.png (white =
woven label, kept untinted) and prints the dimBox for js/config.js.

Needs numpy, opencv-python-headless, pillow and rembg (BiRefNet matting, runs locally; the
~1 GB model downloads once to ~/.rembg). --key falls back to a colour key ("not the warm floor"
in Lab), which tears stitch edges — use it only without rembg.
"""
import argparse
import os

import cv2
import numpy as np
from PIL import Image, ImageOps

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

ap = argparse.ArgumentParser()
ap.add_argument('photo')
ap.add_argument('bag_id')
ap.add_argument('--height', type=int, default=1200)
ap.add_argument('--keep-holes', type=float, default=0.004)
ap.add_argument('--bmax', type=float, default=10.0, help='Lab b* above this counts as floor (warm wood)')
ap.add_argument('--cmin', type=float, default=12.0, help='min Lab chroma for yarn (drops white walls/windows)')
ap.add_argument('--key', action='store_true', help='colour key instead of BiRefNet')
ap.add_argument('--held', action='store_true',
                help='bag held up by a hand (e.g. straps hanging from the fingers): keep only yarn-coloured '
                     'pixels connected to the bag body and drop the hand and everything above it')
ap.add_argument('--out', default=os.path.join(ROOT, 'assets', 'bags'))
a = ap.parse_args()

im = ImageOps.exif_transpose(Image.open(a.photo)).convert('RGB')
bgr = cv2.cvtColor(np.asarray(im), cv2.COLOR_RGB2BGR)
H, W = bgr.shape[:2]
lab = cv2.cvtColor(bgr, cv2.COLOR_BGR2LAB).astype(np.float32)
L, A, B = lab[..., 0], lab[..., 1] - 128, lab[..., 2] - 128

# --- mask --------------------------------------------------------------------------------------
if not a.key:
    from rembg import new_session, remove
    half = im.resize((W // 2, H // 2), Image.LANCZOS)
    matte = np.asarray(remove(half, session=new_session('birefnet-general'), only_mask=True), np.float32) / 255
    matte = cv2.resize(matte, (W, H), interpolation=cv2.INTER_CUBIC).clip(0, 1)
    m = (matte > 0.5).astype(np.uint8)
    n, lbl, st, _ = cv2.connectedComponentsWithStats(m)
    keep = (lbl == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA]))
    matte *= cv2.dilate(keep.astype(np.uint8), np.ones((9, 9), np.uint8))
    m = (matte > 0.5).astype(np.uint8)
    if a.held:
        # yarn colour = median of the lower half of the matte (the bag body)
        ys_, xs_ = np.where(m > 0)
        low = ys_ > np.percentile(ys_, 60)
        ref = np.median(lab[ys_[low], xs_[low]], 0)
        d = np.linalg.norm(lab - ref, axis=-1)
        yarnish = ((d < 38) & (m > 0)).astype(np.uint8)
        n, lbl, st, _ = cv2.connectedComponentsWithStats(cv2.morphologyEx(yarnish, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)))
        body = (lbl == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
        # small holes inside (label, stitch gaps) back in; the strap loop stays open
        inv = 1 - body
        n, lbl, st, _ = cv2.connectedComponentsWithStats(inv)
        border = set(np.unique(np.concatenate([lbl[0], lbl[-1], lbl[:, 0], lbl[:, -1]])))
        for k in range(1, n):
            if k not in border and st[k, cv2.CC_STAT_AREA] < a.keep_holes * H * W:
                body[lbl == k] = 1
        # the hand: skin-coloured pixels; cut everything above its lowest row near the straps
        skin = ((lab[..., 1] - 128 > 8) & (lab[..., 2] - 128 > 8) & (L > 110) & (m > 0)).astype(np.uint8)
        skin = cv2.morphologyEx(skin, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
        bys, bxs = np.where(body > 0)
        top = bys.min()
        near = skin[:, max(0, bxs.min()):bxs.max() + 1]
        sy = np.where(near.any(1))[0]
        cut = int(sy.max()) + 6 if len(sy) else top
        body[:cut] = 0
        print('held: yarn ref Lab', ref.round(1), 'cut above row', cut)
        # edges from the matte; the yarn mask only decides WHICH part of the matte is the bag
        region = cv2.dilate(body, np.ones((131, 131), np.uint8))
        region[:cut] = 0
        matte = matte * region.astype(np.float32)
        body = (matte > 0.5).astype(np.uint8)
        m = body
else:
    m = ((B < a.bmax) & (np.hypot(A, B) > a.cmin)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, lbl, st, _ = cv2.connectedComponentsWithStats(m)
    m = (lbl == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    inv = 1 - m
    n, lbl, st, _ = cv2.connectedComponentsWithStats(inv)
    border = set(np.unique(np.concatenate([lbl[0], lbl[-1], lbl[:, 0], lbl[:, -1]])))
    for k in range(1, n):
        if k not in border and st[k, cv2.CC_STAT_AREA] < a.keep_holes * H * W:
            m[lbl == k] = 1
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    matte = None

# --- crop around the bag ----------------------------------------------------------------------
ys, xs = np.where(m > 0)
pad = int(0.02 * max(H, W))
y0, y1 = max(0, ys.min() - pad), min(H, ys.max() + pad)
x0, x1 = max(0, xs.min() - pad), min(W, xs.max() + pad)
bgr, m, L = bgr[y0:y1, x0:x1], m[y0:y1, x0:x1], L[y0:y1, x0:x1]
if matte is not None:
    matte = matte[y0:y1, x0:x1]
lab = lab[y0:y1, x0:x1]

# --- soft alpha, pulled 1 px inside, edge colours decontaminated from the floor -------------
if matte is not None:
    alpha = matte
    inner = matte > 0.97
else:
    core = cv2.erode(m, np.ones((3, 3), np.uint8))
    alpha = cv2.GaussianBlur(core.astype(np.float32), (0, 0), 1.0)
    inner = cv2.erode(m, np.ones((7, 7), np.uint8)).astype(bool)
clean = bgr.copy()
fill = cv2.inpaint(bgr, (~inner).astype(np.uint8) * 255, 5, cv2.INPAINT_TELEA)
clean[~inner] = fill[~inner]

# --- woven label: bright, low-chroma pixels inside the bag ------------------------------------
chroma = np.hypot(lab[..., 1] - 128, lab[..., 2] - 128)
lab_m = ((L > 150) & (chroma < 18) & (m > 0)).astype(np.uint8)
lab_m = cv2.morphologyEx(lab_m, cv2.MORPH_CLOSE, np.ones((15, 15), np.uint8))
n, lbl, st, _ = cv2.connectedComponentsWithStats(lab_m)
label = np.zeros_like(lab_m)
if n > 1:
    k = 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])
    if st[k, cv2.CC_STAT_AREA] > 0.002 * m.size:
        label = (lbl == k).astype(np.uint8)
        cnt, _ = cv2.findContours(label, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        # the label is a rectangle; its dark print may be missed, so take the min-area box
        box = cv2.boxPoints(cv2.minAreaRect(max(cnt, key=cv2.contourArea)))
        label = cv2.fillPoly(np.zeros_like(label), [np.int32(box)], 1)
        # stay inside the label so its yarn-coloured border doesn't survive a recolour
        label = cv2.erode(label, np.ones((9, 9), np.uint8))
label_soft = cv2.GaussianBlur(label.astype(np.float32), (0, 0), 1.5)

# --- grey tint: yarn luminance normalised to a mid grey, stitch contrast kept -----------------
yarn = (m > 0) & (label == 0)
Lm = np.median(L[yarn])
g = np.clip(L / Lm * 0.45, 0, 1)
grey = np.dstack([g, g, g])

# --- scale to the site height and write ------------------------------------------------------
s = a.height / bgr.shape[0]
size = (int(round(bgr.shape[1] * s)), a.height)
rs = lambda x: cv2.resize(x, size, interpolation=cv2.INTER_AREA)
rgb = cv2.cvtColor(rs(clean), cv2.COLOR_BGR2RGB)
al = np.clip(rs(alpha), 0, 1)
os.makedirs(a.out, exist_ok=True)
base = os.path.join(a.out, a.bag_id)
Image.fromarray(np.dstack([rgb, (al * 255).astype(np.uint8)])).save(base + '.png')
gr = (np.clip(rs(grey), 0, 1) * 255).astype(np.uint8)
Image.fromarray(np.dstack([gr, (al * 255).astype(np.uint8)])).save(base + '-grey.png')
if label.any():
    Image.fromarray((np.clip(rs(label_soft), 0, 1) * 255).astype(np.uint8)).save(base + '-label.png')

# --- dimBox: the bag BODY (rows at least 60 % of the widest row) -----------------------------
mm = rs(m.astype(np.float32)) > 0.5
widths = mm.sum(1)
rows = np.where(widths >= 0.6 * widths.max())[0]
cols = np.where(mm[rows].any(0))[0]
hh, ww = mm.shape
box = dict(left=round(float(cols.min()) / ww, 4), right=round(float(cols.max() + 1) / ww, 4),
           top=round(float(rows.min()) / hh, 4), bottom=round(float(rows.max() + 1) / hh, 4))
med = np.median(cv2.cvtColor(clean, cv2.COLOR_BGR2RGB)[yarn], 0).astype(int)
print(f"{a.bag_id}: {size[0]}x{size[1]}  dimBox:{box}  originalHex:'#{med[0]:02X}{med[1]:02X}{med[2]:02X}'"
      f"  label:{bool(label.any())}")

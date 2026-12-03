#!/usr/bin/env python3
"""Procedural 3D model of a Puqito bucket bag -> .glb (stdlib + Pillow, no Blender).

    python3 scripts/build-bag-model.py                       # Navy Bucket -> assets/3d/navy-bucket.glb
    python3 scripts/build-bag-model.py --bag denim-bucket --color "#5E7FA8" --out assets/3d/denim-bucket.glb

A stand-in until a real scan exists — stylised, not photoreal — but built to the
contract the 3D wardrobe prototype expects (see scripts/check-bag-model.py):
  - real size in metres from the bag's M dims in js/config.js, Y up, origin at the
    centre of the base (S/M/L scaling grows the bag upward from the table)
  - material "yarn" (body, rolled rim, handle): light-grey crochet texture that
    tiles seamlessly + a normal map for stitch relief; baseColorFactor = the bag's
    own colour, so "Original" looks right and the swatches just replace the factor
  - material "label": the fabric tag inside the back wall, never tinted
Geometry: one closed "lathe" surface around a superellipse (rounded-oval) contour —
outer wall -> rolled rim -> inner wall -> floor — plus an arched, flattened tube handle.
"""
import argparse
import io
import json
import math
import random
import re
import struct
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent

# ───────────────────────────── textures ─────────────────────────────

TEX = 512                 # tile size in px
TILE_COLS, TILE_ROWS = 4, 4   # stitches × rows per tile (128 px per stitch)


def crochet_height_field(seed=7):
    """Tileable height field (0..1) of single crochet worked in the back loop:
    each stitch = two leaning loop lobes, rows separated by the unworked-loop ridge."""
    rnd = random.Random(seed)
    cw, ch = TEX // TILE_COLS, TEX // TILE_ROWS
    jit = {(c, r): (rnd.uniform(-.06, .06), rnd.uniform(-.05, .05), rnd.uniform(.88, 1.08), rnd.uniform(-.12, .12))
           for c in range(TILE_COLS) for r in range(TILE_ROWS)}
    # small wrapping value-noise grid for fibre fuzz
    G = 32
    grid = [[rnd.random() for _ in range(G)] for _ in range(G)]

    def noise(x, y):
        gx, gy = x / TEX * G, y / TEX * G
        x0, y0 = int(gx) % G, int(gy) % G
        x1, y1 = (x0 + 1) % G, (y0 + 1) % G
        fx, fy = gx - int(gx), gy - int(gy)
        fx, fy = fx * fx * (3 - 2 * fx), fy * fy * (3 - 2 * fy)
        a = grid[y0][x0] + (grid[y0][x1] - grid[y0][x0]) * fx
        b = grid[y1][x0] + (grid[y1][x1] - grid[y1][x0]) * fx
        return a + (b - a) * fy

    def lobe(u, v, cx, cy, rx, ry, ang):
        du, dv = u - cx, v - cy
        ca, sa = math.cos(ang), math.sin(ang)
        x, y = (du * ca + dv * sa) / rx, (-du * sa + dv * ca) / ry
        d = x * x + y * y
        if d >= 1:
            return 0.0, 0.0
        # yarn twist: faint diagonal ply lines along the lobe
        ply = 0.035 * math.sin((x * 2.2 + y * 5.5) * math.pi)
        return math.sqrt(1 - d) ** 0.9, ply                     # rounded dome, not a flat pillow

    h = [[0.0] * TEX for _ in range(TEX)]
    for py in range(TEX):
        r = py // ch
        for px in range(TEX):
            # worked in rounds: every other row sits half a stitch over (pebbly, not ribbed)
            sx = (px + (cw // 2 if r % 2 else 0)) % TEX
            c = sx // cw
            jx, jy, js, ja = jit[(c, r)]
            # local coords in [-1, 1] (+v up), small per-stitch shift = handmade irregularity
            u = ((sx % cw) + .5) / cw * 2 - 1 - jx
            v = 1 - ((py % ch) + .5) / ch * 2 - jy
            # two loops of one stitch, leaning into a soft V; tall enough that rows touch
            l1, p1 = lobe(u, v, -0.34, 0.02, 0.62, 1.02, 0.30 + ja)
            l2, p2 = lobe(u, v, 0.34, 0.02, 0.62, 1.02, -0.30 + ja)
            body = max(l1 + p1 * (l1 > 0), l2 + p2 * (l2 > 0)) * js
            # back-loop ridge along the bottom of every row
            # soft, slightly wavy back-loop ridge tucked between the rows
            t = (v + 0.93 + 0.03 * math.sin(u * math.pi)) / 0.16
            ridge = 0.38 * max(0.0, 1 - t * t)
            val = max(body, ridge) + 0.07 * (noise(px, py) - 0.5)
            h[py][px] = max(0.0, min(1.0, val))
    return h


def textures_from_height(h):
    """grey albedo (cavities darker, bright enough to tint) + tangent-space normal map"""
    alb = Image.new('L', (TEX, TEX))
    nrm = Image.new('RGB', (TEX, TEX))
    ap, np_ = alb.load(), nrm.load()
    strength = 3.2
    for y in range(TEX):
        for x in range(TEX):
            v = h[y][x]
            ap[x, y] = int(255 * (0.52 + 0.46 * v ** 1.1))
            dx = (h[y][(x + 1) % TEX] - h[y][(x - 1) % TEX]) * strength
            dy = (h[(y + 1) % TEX][x] - h[(y - 1) % TEX][x]) * strength
            nx, ny, nz = -dx, dy, 1.0          # +Y up in glTF normal maps (OpenGL convention)
            l = math.sqrt(nx * nx + ny * ny + nz * nz)
            np_[x, y] = (int((nx / l * .5 + .5) * 255), int((ny / l * .5 + .5) * 255), int((nz / l * .5 + .5) * 255))
    return alb.convert('RGB'), nrm


def label_texture():
    w, hgt = 256, 160
    im = Image.new('RGB', (w, hgt))
    px = im.load()
    rnd = random.Random(3)
    for y in range(hgt):
        for x in range(w):
            weave = 6 * math.sin(x * 1.9) * math.sin(y * 1.9) + rnd.uniform(-4, 4)
            edge = 12 if (x < 4 or x > w - 5 or y < 4 or y > hgt - 5) else 0
            g = 236 + weave - edge
            px[x, y] = (int(g), int(g - 6), int(g - 16))
    for cx, cy in ((10, 10), (w - 11, 10), (10, hgt - 11), (w - 11, hgt - 11)):   # red tack stitches
        for d in range(-4, 5):
            for t in (-1, 0, 1):
                px[cx + d, cy + d + t] = (176, 30, 44)
    return im


def png_bytes(im):
    b = io.BytesIO()
    im.save(b, 'PNG', optimize=True)
    return b.getvalue()

# ───────────────────────────── geometry ─────────────────────────────


def superellipse(theta, a, b, n):
    c, s = math.cos(theta), math.sin(theta)
    e = 2.0 / n
    return (a * math.copysign(abs(c) ** e, c), b * math.copysign(abs(s) ** e, s))


def contour_normal(theta, a, b, n):
    d = 1e-4
    x0, z0 = superellipse(theta - d, a, b, n)
    x1, z1 = superellipse(theta + d, a, b, n)
    tx, tz = x1 - x0, z1 - z0
    l = math.hypot(tx, tz) or 1
    return (tz / l, -tx / l)                     # outward


def sub(p, q): return (p[0] - q[0], p[1] - q[1], p[2] - q[2])
def cross(p, q): return (p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0])
def norm(p):
    l = math.sqrt(p[0] ** 2 + p[1] ** 2 + p[2] ** 2) or 1
    return (p[0] / l, p[1] / l, p[2] / l)


def build_body(W, H, D, NU=128):
    a, b, n = W / 2, D / 2, 2.4
    r = 0.006                                   # rolled-rim radius (wall = 2r thick)

    def s_wall(y):                              # contour scale along the height
        y0 = 0.30 * H
        if y <= y0:
            return 0.97 + 0.03 * math.sin(min(1, y / y0) * math.pi / 2)
        return 1.0 - 0.10 * ((y - y0) / (H - y0)) ** 1.4

    prof = []                                   # (scale, outward offset m, y)
    for j in range(7):                          # outer floor, centre -> edge
        prof.append((0.78 * j / 6, 0.0, 0.0))
    for j in range(1, 9):                       # outer bottom fillet
        f = j / 8 * math.pi / 2
        prof.append((0.78 + 0.19 * math.sin(f), 0.0, 0.05 * (1 - math.cos(f))))
    for j in range(1, 19):                      # outer wall
        y = 0.05 + (H - 0.05) * j / 18
        prof.append((s_wall(y), 0.0, y))
    st = s_wall(H)
    for j in range(1, 12):                      # rolled rim, over the top to the inside
        psi = j / 11 * math.pi
        prof.append((st, -r + r * math.cos(psi), H + r * math.sin(psi)))
    for j in range(1, 19):                      # inner wall, top -> down
        y = H - (H - 0.06) * j / 18
        prof.append((s_wall(y), -2 * r, y))
    for j in range(1, 7):                       # inner fillet
        f = j / 6 * math.pi / 2
        prof.append((0.97 - 0.19 * math.sin(f), -2 * r, 0.06 - 0.05 * math.sin(f)))
    for j in range(1, 7):                       # inner floor, edge -> centre
        s = 0.78 * (1 - j / 6)
        prof.append((s, -2 * r * (s / 0.78), 0.010))

    NV = len(prof)
    thetas = [2 * math.pi * i / NU for i in range(NU)]
    C = [superellipse(t, a, b, n) for t in thetas]
    N = [contour_normal(t, a, b, n) for t in thetas]
    grid = [[(s * C[i][0] + d * N[i][0], y, s * C[i][1] + d * N[i][1]) for (s, d, y) in prof] for i in range(NU)]

    # smooth normals on the periodic grid (no seam), from the quads around each vertex
    acc = [[(0.0, 0.0, 0.0)] * NV for _ in range(NU)]
    for i in range(NU):
        i2 = (i + 1) % NU
        for k in range(NV - 1):
            p00, p10, p01 = grid[i][k], grid[i2][k], grid[i][k + 1]
            p11 = grid[i2][k + 1]
            fn = cross(sub(p01, p00), sub(p10, p00))
            fn2 = cross(sub(p10, p11), sub(p01, p11))
            f = (fn[0] + fn2[0], fn[1] + fn2[1], fn[2] + fn2[2])
            for (ii, kk) in ((i, k), (i2, k), (i, k + 1), (i2, k + 1)):
                o = acc[ii][kk]
                acc[ii][kk] = (o[0] + f[0], o[1] + f[1], o[2] + f[2])
    nrm = [[norm(v) for v in row] for row in acc]
    # orientation check: outer wall at theta=0 must face +x
    kmid = 7 + 8 + 9
    flip = nrm[0][kmid][0] < 0
    if flip:
        nrm = [[(-v[0], -v[1], -v[2]) for v in row] for row in nrm]

    # UVs: u around (≈56 stitches round the M bag), v along the profile by arc length
    stitches_round, row_h = 44, 0.0105
    i_ref = NU // 8
    vlen = [0.0]
    for k in range(1, NV):
        p, q = grid[i_ref][k], grid[i_ref][k - 1]
        vlen.append(vlen[-1] + math.dist(p, q))

    pos, nor, uv, idx = [], [], [], []
    for i in range(NU + 1):                     # extra seam column for the UV wrap
        ii = i % NU
        for k in range(NV):
            pos.append(grid[ii][k]); nor.append(nrm[ii][k])
            uv.append((i / NU * stitches_round / TILE_COLS, vlen[k] / (row_h * TILE_ROWS)))
    for i in range(NU):
        for k in range(NV - 1):
            a0, a1 = i * NV + k, (i + 1) * NV + k
            b0, b1 = a0 + 1, a1 + 1
            tri = [(a0, b0, a1), (a1, b0, b1)]
            if flip:
                tri = [(t[0], t[2], t[1]) for t in tri]
            for t in tri:
                idx.extend(t)
    rim_top_x = st * a - r
    return (pos, nor, uv, idx), dict(a=a, b=b, n=n, r=r, s_wall=s_wall, rim_x=rim_top_x)


def build_handle(H, rim_x, NL=72, NR=18):
    X0, Y0, Hh = rim_x, H - 0.006, 0.105
    wr, wz = 0.016, 0.0075                       # flattened band: 3.2 cm × 1.5 cm

    def centre(t):
        al = math.pi * (1 - t)
        return (X0 * math.cos(al), Y0 + Hh * max(0.0, math.sin(al)) ** 0.85, 0.0)

    cs = [centre(j / NL) for j in range(NL + 1)]
    length = [0.0]
    for j in range(1, NL + 1):
        length.append(length[-1] + math.dist(cs[j], cs[j - 1]))
    pos, nor, uv, idx = [], [], [], []
    for j in range(NL + 1):
        p = cs[j]
        q0, q1 = cs[max(0, j - 1)], cs[min(NL, j + 1)]
        T = norm(sub(q1, q0))
        Nr = norm((-T[1], T[0], 0.0))
        if Nr[1] < 0 and abs(p[0]) < 1e-6:
            Nr = (-Nr[0], -Nr[1], 0.0)
        # make Nr point away from the arch centre
        if Nr[0] * p[0] + Nr[1] * (p[1] - Y0) < 0:
            Nr = (-Nr[0], -Nr[1], 0.0)
        Z = (0.0, 0.0, 1.0)
        for i in range(NR + 1):
            ph = 2 * math.pi * i / NR
            c, s = math.cos(ph), math.sin(ph)
            pos.append((p[0] + wr * c * Nr[0], p[1] + wr * c * Nr[1], wz * s))
            nor.append(norm((c / wr * Nr[0], c / wr * Nr[1], s / wz)))
            uv.append((i / NR * 4 / TILE_COLS, length[j] / (0.0110 * TILE_ROWS)))
    for j in range(NL):
        for i in range(NR):
            a0, a1 = j * (NR + 1) + i, j * (NR + 1) + i + 1
            b0, b1 = a0 + NR + 1, a1 + NR + 1
            idx.extend((a0, b0, a1, a1, b0, b1))
    # orientation check against the analytic normal of the first quad
    p0, p1, p2 = pos[idx[0]], pos[idx[1]], pos[idx[2]]
    if sum(x * y for x, y in zip(cross(sub(p1, p0), sub(p2, p0)), nor[idx[0]])) < 0:
        idx = [v for t in range(0, len(idx), 3) for v in (idx[t], idx[t + 2], idx[t + 1])]
    return pos, nor, uv, idx


def build_label(H, g):
    a, b, n, r, s_wall = g['a'], g['b'], g['n'], g['r'], g['s_wall']
    half_w, y_lo, y_hi = 0.024, H - 0.040, H - 0.010

    def theta_for_x(x, s):                       # back wall: theta in [-pi, 0]
        lo, hi = -math.pi, 0.0
        for _ in range(50):
            mid = (lo + hi) / 2
            if s * superellipse(mid, a, b, n)[0] < x:   # x grows with theta on [-pi, 0]
                lo = mid
            else:
                hi = mid
        return (lo + hi) / 2

    NX, NY = 12, 4
    pos, nor, uv, idx = [], [], [], []
    for jy in range(NY + 1):
        y = y_lo + (y_hi - y_lo) * jy / NY
        s = s_wall(y)
        for jx in range(NX + 1):
            x = -half_w + 2 * half_w * jx / NX
            th = theta_for_x(x, s)
            C = superellipse(th, a, b, n)
            Nn = contour_normal(th, a, b, n)
            off = -2 * r - 0.0015                # just inside the inner wall
            pos.append((s * C[0] + off * Nn[0], y, s * C[1] + off * Nn[1]))
            nor.append((-Nn[0], 0.0, -Nn[1]))    # faces into the bag
            uv.append((jx / NX, 1 - jy / NY))
    for jy in range(NY):
        for jx in range(NX):
            a0 = jy * (NX + 1) + jx
            a1, b0 = a0 + 1, a0 + NX + 1
            b1 = b0 + 1
            idx.extend((a0, a1, b0, a1, b1, b0))
    p0, p1, p2 = pos[idx[0]], pos[idx[1]], pos[idx[2]]
    if sum(x * y for x, y in zip(cross(sub(p1, p0), sub(p2, p0)), nor[idx[0]])) < 0:
        idx = [v for t in range(0, len(idx), 3) for v in (idx[t], idx[t + 2], idx[t + 1])]
    return pos, nor, uv, idx

# ───────────────────────────── glb writer ─────────────────────────────


def srgb_to_linear(hexcol):
    h = hexcol.lstrip('#')
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return out + [1.0]


def write_glb(path, meshes, images, materials, name):
    bin_ = bytearray()
    views, accs = [], []

    def add_view(data, target=None):
        while len(bin_) % 4:
            bin_.append(0)
        views.append({'buffer': 0, 'byteOffset': len(bin_), 'byteLength': len(data), **({'target': target} if target else {})})
        bin_.extend(data)
        return len(views) - 1

    def add_acc(values, kind):
        if kind == 'idx':
            data = struct.pack(f'<{len(values)}I', *values)
            accs.append({'bufferView': add_view(data, 34963), 'componentType': 5125, 'count': len(values), 'type': 'SCALAR'})
        else:
            comps = len(values[0])
            flat = [c for v in values for c in v]
            acc = {'bufferView': add_view(struct.pack(f'<{len(flat)}f', *flat), 34962),
                   'componentType': 5126, 'count': len(values), 'type': 'VEC%d' % comps}
            if kind == 'pos':
                acc['min'] = [min(v[i] for v in values) for i in range(3)]
                acc['max'] = [max(v[i] for v in values) for i in range(3)]
            accs.append(acc)
        return len(accs) - 1

    gl_meshes, nodes = [], []
    for mname, (pos, nor, uv, idx), mat in meshes:
        prim = {'attributes': {'POSITION': add_acc(pos, 'pos'), 'NORMAL': add_acc(nor, 'n'), 'TEXCOORD_0': add_acc(uv, 'uv')},
                'indices': add_acc(idx, 'idx'), 'material': mat}
        gl_meshes.append({'name': mname, 'primitives': [prim]})
        nodes.append({'name': mname, 'mesh': len(gl_meshes) - 1})
    gl_images = [{'bufferView': add_view(data), 'mimeType': 'image/png', 'name': iname} for iname, data in images]
    root = {'name': name, 'children': list(range(1, len(nodes) + 1))}
    while len(bin_) % 4:
        bin_.append(0)
    gltf = {
        'asset': {'version': '2.0', 'generator': 'puqito scripts/build-bag-model.py'},
        'scene': 0, 'scenes': [{'nodes': [0]}],
        'nodes': [root] + nodes,
        'meshes': gl_meshes, 'materials': materials,
        'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 10497, 'wrapT': 10497},
                     {'magFilter': 9729, 'minFilter': 9729, 'wrapS': 33071, 'wrapT': 33071}],
        'images': gl_images,
        'textures': [{'sampler': 0, 'source': 0}, {'sampler': 0, 'source': 1}, {'sampler': 1, 'source': 2}],
        'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(bin_)}],
    }
    js = json.dumps(gltf, separators=(',', ':')).encode()
    js += b' ' * ((4 - len(js) % 4) % 4)
    total = 12 + 8 + len(js) + 8 + len(bin_)
    with open(path, 'wb') as f:
        f.write(struct.pack('<4sII', b'glTF', 2, total))
        f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack('<II', len(bin_), 0x004E4942)); f.write(bin_)


def m_dims(bag_id):
    src = (ROOT / 'js' / 'config.js').read_text(encoding='utf-8')
    m = re.search(r"id:\s*'%s'.*?name:\s*'([^']+)'.*?dims:\s*\{[^}]*?M:\s*'([^']+)'" % re.escape(bag_id), src, re.S)
    if not m:
        raise SystemExit(f'bag id {bag_id!r} not found in js/config.js')
    nums = [float(x) / 100 for x in re.findall(r'[\d.]+', m.group(2))[:3]]
    return m.group(1), nums


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('--bag', default='navy-bucket')
    ap.add_argument('--color', default='#2B3157', help='the bag\'s own yarn colour (sRGB) = "Original"')
    ap.add_argument('--out', type=Path)
    ap.add_argument('--body-height', type=float, metavar='CM',
                    help='override the body height (config M says 24 cm for Navy; the product photo reads closer to 18)')
    a = ap.parse_args()
    name, (W, H, D) = m_dims(a.bag)
    if a.body_height:
        H = a.body_height / 100
    out = a.out or ROOT / 'assets' / '3d' / f'{a.bag}.glb'
    print(f'{name}: {W*100:.0f} × {H*100:.0f} × {D*100:.0f} cm (M body) -> {out.relative_to(ROOT) if out.is_relative_to(ROOT) else out}')

    body, geo = build_body(W, H, D)
    handle = build_handle(H, geo['rim_x'])
    label = build_label(H, geo)
    print('  building crochet texture (tileable, %d px)…' % TEX)
    albedo, normal = textures_from_height(crochet_height_field())
    materials = [
        {'name': 'yarn',
         'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'baseColorFactor': srgb_to_linear(a.color),
                                  'metallicFactor': 0.0, 'roughnessFactor': 0.93},
         'normalTexture': {'index': 1, 'scale': 1.0}},
        {'name': 'label',
         'pbrMetallicRoughness': {'baseColorTexture': {'index': 2}, 'metallicFactor': 0.0, 'roughnessFactor': 0.85}},
    ]
    out.parent.mkdir(parents=True, exist_ok=True)
    write_glb(out, [('body', body, 0), ('handle', handle, 0), ('label', label, 1)],
              [('yarn-albedo', png_bytes(albedo)), ('yarn-normal', png_bytes(normal)), ('label', png_bytes(label_texture()))],
              materials, name)
    tris = (len(body[3]) + len(handle[3]) + len(label[3])) // 3
    print(f'  wrote {out.stat().st_size / 1024:.0f} KB, {tris:,} triangles, materials: yarn, label')


if __name__ == '__main__':
    main()

#!/usr/bin/env python3
"""Check a bag .glb against what the 3D wardrobe prototype needs, BEFORE wiring it in.

    python3 scripts/check-bag-model.py path/to/bag.glb --bag navy-bucket
    python3 scripts/check-bag-model.py bag.glb --bag mocha-crossbody --yarn-material yarn

Checks (FAIL = will not work as intended, WARN = works but should be fixed):
  - a material named "yarn" exists (only it gets tinted by the colour swatches)
  - yarn / strap / label / metal are separate materials, not one merged scan texture
  - the yarn texture is light grey with shading (colour multiplies onto it)
  - real-world size in metres matches the bag's M dimensions in js/config.js
    (catches cm/mm exports and wrong scale — the S/M/L stretch assumes M = 1)
  - file size, triangle count and texture resolution are web-sized
Texture checks need Pillow (pip install pillow); everything else is stdlib.
Run it on the RAW export (before scripts/optimize-bag-model.sh): quantized
geometry hides the real size.
"""
import argparse
import io
import json
import re
import struct
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
results = []


def report(level, msg):
    results.append(level)
    print(f'  {level:4}  {msg}')


def read_glb(path):
    data = path.read_bytes()
    magic, version, _ = struct.unpack_from('<4sII', data, 0)
    if magic != b'glTF':
        sys.exit(f'{path} is not a binary glTF (.glb) file')
    off, gltf, binchunk = 12, None, b''
    while off < len(data):
        clen, ctype = struct.unpack_from('<II', data, off)
        chunk = data[off + 8: off + 8 + clen]
        if ctype == 0x4E4F534A:
            gltf = json.loads(chunk)
        elif ctype == 0x004E4942:
            binchunk = chunk
        off += 8 + clen
    return data, gltf, binchunk


def m_dims_from_config(bag_id):
    """M dimensions in metres (width, height, depth) for a bag id in js/config.js"""
    src = (ROOT / 'js' / 'config.js').read_text(encoding='utf-8')
    m = re.search(r"id:\s*'%s'.*?dims:\s*\{[^}]*?M:\s*'([^']+)'" % re.escape(bag_id), src, re.S)
    if not m:
        return None
    nums = [float(x) for x in re.findall(r'[\d.]+', m.group(1))]
    return [n / 100 for n in nums[:3]] if len(nums) >= 3 else None


def mat_mul(a, b):
    return [sum(a[r * 4 + k] * b[k * 4 + c] for k in range(4)) for r in range(4) for c in range(4)]


def node_matrix(n):
    """row-major 4x4 for a glTF node (matrix or TRS)"""
    if 'matrix' in n:
        m = n['matrix']                                   # glTF stores column-major
        return [m[c * 4 + r] for r in range(4) for c in range(4)]
    tx, ty, tz = n.get('translation', [0, 0, 0])
    qx, qy, qz, qw = n.get('rotation', [0, 0, 0, 1])
    sx, sy, sz = n.get('scale', [1, 1, 1])
    r = [1 - 2 * (qy * qy + qz * qz), 2 * (qx * qy - qz * qw), 2 * (qx * qz + qy * qw),
         2 * (qx * qy + qz * qw), 1 - 2 * (qx * qx + qz * qz), 2 * (qy * qz - qx * qw),
         2 * (qx * qz - qy * qw), 2 * (qy * qz + qx * qw), 1 - 2 * (qx * qx + qy * qy)]
    return [r[0] * sx, r[1] * sy, r[2] * sz, tx,
            r[3] * sx, r[4] * sy, r[5] * sz, ty,
            r[6] * sx, r[7] * sy, r[8] * sz, tz,
            0, 0, 0, 1]


def world_bounds(g):
    """axis-aligned world bounds from POSITION accessor min/max, through node transforms"""
    lo, hi = [float('inf')] * 3, [float('-inf')] * 3
    nodes = g.get('nodes', [])
    scene = g.get('scenes', [{}])[g.get('scene', 0)] if g.get('scenes') else {'nodes': list(range(len(nodes)))}

    def walk(i, parent):
        n = nodes[i]
        m = mat_mul(parent, node_matrix(n))
        if 'mesh' in n:
            for prim in g['meshes'][n['mesh']]['primitives']:
                acc = g['accessors'][prim['attributes']['POSITION']]
                if 'min' not in acc:
                    continue
                for x in (acc['min'][0], acc['max'][0]):
                    for y in (acc['min'][1], acc['max'][1]):
                        for z in (acc['min'][2], acc['max'][2]):
                            p = [m[r * 4] * x + m[r * 4 + 1] * y + m[r * 4 + 2] * z + m[r * 4 + 3] for r in range(3)]
                            for a in range(3):
                                lo[a] = min(lo[a], p[a]); hi[a] = max(hi[a], p[a])
        for c in n.get('children', []):
            walk(c, m)

    ident = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]
    for i in scene.get('nodes', []):
        walk(i, ident)
    return (lo, hi) if lo[0] != float('inf') else None


def image_bytes(g, binchunk, tex_index):
    tex = g['textures'][tex_index]
    src = tex.get('source')
    if src is None:                                       # webp/ktx2 live in extensions
        for ext in tex.get('extensions', {}).values():
            src = ext.get('source', src)
    img = g['images'][src]
    if 'bufferView' not in img:
        return None, img.get('mimeType') or img.get('uri', '?')
    bv = g['bufferViews'][img['bufferView']]
    start = bv.get('byteOffset', 0)
    return binchunk[start:start + bv['byteLength']], img.get('mimeType', '?')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('glb', type=Path)
    ap.add_argument('--bag', help="bag id from js/config.js, e.g. navy-bucket (enables the size check)")
    ap.add_argument('--yarn-material', default='yarn')
    a = ap.parse_args()

    data, g, binchunk = read_glb(a.glb)
    mats = g.get('materials', [])
    names = [m.get('name', f'#{i}') for i, m in enumerate(mats)]
    exts = set(g.get('extensionsUsed', []))
    print(f'{a.glb.name}: {len(data) / 1e6:.2f} MB, materials: {names or "none"}')
    if exts:
        print(f'  extensions: {sorted(exts)}')

    # ── materials ──
    print('Materials')
    yarn_i = next((i for i, n in enumerate(names) if n == a.yarn_material), None)
    if yarn_i is None:
        report('FAIL', f'no material named "{a.yarn_material}" — the colour swatches tint only that material '
                       f'(rename the yarn material, or pass --yarn-material NAME and set BAGS[i].yarnMaterial)')
    else:
        report('OK', f'"{a.yarn_material}" material found')
    if len(mats) < 2:
        report('WARN', 'only one material — tinting it also recolours the strap, woven label and metal parts; '
                       'split them into their own materials in Blender')
    else:
        report('OK', f'{len(mats)} materials: strap/label/metal can stay untinted')

    # ── yarn texture ──
    print('Yarn texture')
    yarn = mats[yarn_i] if yarn_i is not None else (mats[0] if mats else None)
    tex_info = yarn and yarn.get('pbrMetallicRoughness', {}).get('baseColorTexture')
    if not tex_info:
        report('WARN', 'yarn material has no base colour texture — stitches will look flat when tinted')
    else:
        raw, mime = image_bytes(g, binchunk, tex_info['index'])
        try:
            from PIL import Image
        except ImportError:
            Image = None
            report('WARN', 'Pillow not installed — texture checks skipped (pip install pillow)')
        if Image and raw:
            try:
                im = Image.open(io.BytesIO(raw)).convert('RGB')
            except Exception as e:
                im = None
                report('WARN', f'cannot decode {mime} texture here ({e.__class__.__name__}) — check the raw export')
            if im:
                w, h = im.size
                (report('WARN', f'texture {w}×{h} — over 2048 px; optimize-bag-model.sh will cap it')
                 if max(w, h) > 2048 else report('OK', f'texture {w}×{h}'))
                small = im.copy(); small.thumbnail((256, 256))
                hsvim = small.convert('HSV')
                hsv = list(hsvim.get_flattened_data() if hasattr(hsvim, 'get_flattened_data') else hsvim.getdata())
                sat = sum(p[1] for p in hsv) / len(hsv) / 255
                val = sum(p[2] for p in hsv) / len(hsv) / 255
                vals = sorted(p[2] for p in hsv)
                spread = (vals[int(len(vals) * .95)] - vals[int(len(vals) * .05)]) / 255
                if sat > 0.15:
                    report('FAIL', f'yarn texture is coloured (mean saturation {sat:.2f}, want < 0.15) — '
                                   'tints would mix with the photographed colour; desaturate it')
                else:
                    report('OK', f'yarn texture is near-grey (saturation {sat:.2f})')
                if val < 0.55:
                    report('WARN', f'yarn texture is dark (mean brightness {val:.2f}, want ≥ 0.55) — '
                                   'multiplied tints will look muddy; lift it like the hero does (0.55 + L × 0.6)')
                else:
                    report('OK', f'brightness {val:.2f}')
                if spread < 0.12:
                    report('WARN', f'very little shading (5–95% brightness spread {spread:.2f}) — stitch relief may be lost')

    # ── size ──
    print('Size')
    if 'KHR_mesh_quantization' in exts or 'EXT_meshopt_compression' in exts:
        report('WARN', 'geometry is quantized/compressed — size check skipped; run this on the raw export')
    else:
        b = world_bounds(g)
        if not b:
            report('WARN', 'no position bounds found')
        else:
            lo, hi = b
            size = [hi[i] - lo[i] for i in range(3)]
            print(f'        model: {size[0]:.3f} × {size[1]:.3f} × {size[2]:.3f} m (x × y × z), '
                  f'origin at y={lo[1]:.3f}..{hi[1]:.3f}')
            want = m_dims_from_config(a.bag) if a.bag else None
            if a.bag and not want:
                report('WARN', f'no M dims for bag id "{a.bag}" in js/config.js')
            if want:
                # the strap/handle adds height, so compare width (x) and depth (z) only, height loosely
                ratios = [size[0] / want[0], size[1] / want[1], size[2] / want[2]]
                print(f'        config M: {want[0]:.2f} × {want[1]:.2f} × {want[2]:.2f} m (body only)')
                if any(r > 50 for r in ratios[:1] + ratios[2:]):
                    report('FAIL', 'about 100× too big — exported in centimetres; re-export in metres (scale 0.01)')
                elif any(r < 0.05 for r in ratios[:1] + ratios[2:]):
                    report('FAIL', 'far too small — exported in the wrong unit')
                elif not (0.75 <= ratios[0] <= 1.35 and 0.6 <= ratios[2] <= 1.6):
                    report('WARN', f'width/depth differ from config M by ×{ratios[0]:.2f} / ×{ratios[2]:.2f} — '
                                   'is this the M bag, scaled in metres, with Y up?')
                else:
                    report('OK', f'width ×{ratios[0]:.2f}, depth ×{ratios[2]:.2f} of config M (height incl. handle ×{ratios[1]:.2f})')
            if abs(lo[1]) > 0.02 and abs(hi[1]) > 0.02:
                report('WARN', 'origin is neither at the bottom nor the top of the bag — S/M/L scaling grows from '
                               'the origin, so put it at the base (grows upward) or the hanging point')

    # ── web weight ──
    print('Web weight')
    tris = 0
    for mesh in g.get('meshes', []):
        for prim in mesh['primitives']:
            if 'indices' in prim:
                tris += g['accessors'][prim['indices']]['count'] // 3
            else:
                tris += g['accessors'][prim['attributes']['POSITION']]['count'] // 3
    (report('WARN', f'{tris:,} triangles — scans are usually far over; optimize-bag-model.sh simplifies')
     if tris > 150_000 else report('OK', f'{tris:,} triangles'))
    mb = len(data) / 1e6
    if mb > 5:
        report('FAIL', f'{mb:.1f} MB — far too heavy for a homepage; run scripts/optimize-bag-model.sh')
    elif mb > 2:
        report('WARN', f'{mb:.1f} MB — aim for < 2 MB (scripts/optimize-bag-model.sh)')
    else:
        report('OK', f'{mb:.2f} MB')

    fails, warns = results.count('FAIL'), results.count('WARN')
    print(f'\n{"NOT READY" if fails else "READY" if not warns else "USABLE"}: {fails} fail, {warns} warn')
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()

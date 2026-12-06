"""Navy Bucket bag, built inside Blender (run via MCP for Blender or Blender's Text editor).

Source for assets/3d/navy-bucket.glb — same contract as scripts/build-bag-model.py
(see scripts/check-bag-model.py): real M size (26 × 24 × 12 cm) in metres, origin at
the centre of the base, Blender Z up (the glTF exporter writes +Y up), materials
"yarn" (light-grey crochet albedo + normal map, baseColorFactor = navy) and "label"
(untinted, blank cream tag on the inner back wall).

Textures live in assets/3d/src/textures/:
  yarn_normal.png / yarn ao  — baked in Blender from a high-poly stitch tile (collection
                               "StitchTile" in assets/3d/src/navy-bucket.blend: twisted
                               two-ply yarn loops, 4 × 4 stitches, rows offset half a stitch,
                               back-loop ridge per row; selected-to-active bake, 1024 px)
  yarn_albedo.png            — derived from the AO bake (cavities darker, mean ≥ 0.55)
  label.png                  — scripts/build-bag-model.py label_texture()

    exec(open('scripts/blender-navy-bucket.py').read())   # rebuild Body/Handle/Label + materials
    export_glb('/tmp/navy-raw.glb')
"""
import math
import os

import bmesh
import bpy
from mathutils import Vector, noise

REPO = os.environ.get('PUQITO_REPO', next((d for d in ([os.path.dirname(os.path.dirname(os.path.abspath(__file__)))] if '__file__' in globals() else []) + [os.getcwd(), os.path.expanduser('~/Developer/puqito-web')] if os.path.exists(os.path.join(d, 'scripts/blender-navy-bucket.py'))), os.path.expanduser('~/Developer/puqito-web')))
TEX_DIR = os.path.join(REPO, 'assets/3d/src/textures/')

W, HH, D = 0.26, 0.24, 0.12            # M size, metres
A, B, SE_N = W / 2, D / 2, 2.4         # superellipse footprint (rounded oval)
RIM_R = 0.006                          # rolled rim radius; wall = 2 × RIM_R thick
STITCHES, TCOLS, ROWH, TROWS = 64, 4, 0.012, 4   # stitches per round, per tile; row height, rows per tile
NAVY = '#2B3157'


def se(t):
    c, s = math.cos(t), math.sin(t)
    e = 2.0 / SE_N
    return (A * math.copysign(abs(c) ** e, c), B * math.copysign(abs(s) ** e, s))


def cn(t):
    d = 1e-4
    x0, z0 = se(t - d)
    x1, z1 = se(t + d)
    tx, tz = x1 - x0, z1 - z0
    l = math.hypot(tx, tz) or 1
    return (tz / l, -tx / l)           # outward, in footprint plane


def s_wall(y):
    """footprint scale along the height: base 0.95, widest ~32% up, opening 0.86"""
    y0 = 0.32 * HH
    if y <= y0:
        return 0.95 + 0.05 * math.sin(min(1.0, y / y0) * math.pi / 2)
    return 1.0 - 0.14 * ((y - y0) / (HH - y0)) ** 1.3


def dip(t):
    """rim pulled up at the handle sides, ~1 cm lower front/back"""
    return 0.010 * math.sin(t) ** 2


def g2b(x, y, z):
    """glTF-style (x, y up, z front) -> Blender (x, -z, y)"""
    return (x, -z, y)


def _put(name, bm, coll):
    old = bpy.data.objects.get(name)
    if old:
        bpy.data.objects.remove(old, do_unlink=True)
    old_me = bpy.data.meshes.get(name)
    if old_me and old_me.users == 0:
        bpy.data.meshes.remove(old_me)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = True
    ob = bpy.data.objects.new(name, me)
    coll.objects.link(ob)
    return ob


def build_body(coll, NU=160):
    FZ = 0.045                                   # bottom fillet height
    prof = []                                    # (scale, outward offset, height)
    for j in range(1, 7):
        prof.append((0.78 * j / 6, 0.0, 0.0))
    sz = s_wall(FZ)
    for j in range(1, 9):
        f = j / 8 * math.pi / 2
        prof.append((0.78 + (sz - 0.78) * math.sin(f), 0.0, FZ * (1 - math.cos(f))))
    for j in range(1, 25):
        y = FZ + (HH - FZ) * j / 24
        prof.append((s_wall(y), 0.0, y))
    st = s_wall(HH)
    for j in range(1, 12):
        psi = j / 11 * math.pi
        prof.append((st, -RIM_R + RIM_R * math.cos(psi), HH + RIM_R * math.sin(psi)))
    FI = 0.055
    for j in range(1, 25):
        y = HH - (HH - FI) * j / 24
        prof.append((s_wall(y), -2 * RIM_R, y))
    si = s_wall(FI)
    for j in range(1, 7):
        f = j / 6 * math.pi / 2
        prof.append((si - (si - 0.78) * math.sin(f), -2 * RIM_R, FI - (FI - 0.010) * math.sin(f)))
    for j in range(1, 6):
        s = 0.78 * (1 - j / 6)
        prof.append((s, -2 * RIM_R * (s / 0.78), 0.010))
    NV = len(prof)

    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new('UVMap')
    grid = []
    for i in range(NU):
        t = 2 * math.pi * i / NU
        C, N = se(t), cn(t)
        row = []
        for (s, dd, y) in prof:
            x, z = s * C[0] + dd * N[0], s * C[1] + dd * N[1]
            yy = y - (dip(t) * (y / HH) ** 3 if y > 0.02 else 0.0)
            w = 0.0025 * noise.noise(Vector((x * 9, yy * 9, z * 9))) * min(1.0, y / 0.04)   # handmade wobble
            row.append(bm.verts.new(g2b(x + w * N[0], yy, z + w * N[1])))
        grid.append(row)
    pole_out = bm.verts.new((0, 0, 0))
    pole_in = bm.verts.new((0, 0, 0.010))

    iref = NU // 8
    vlen = [0.0]
    for k in range(1, NV):
        vlen.append(vlen[-1] + (grid[iref][k].co - grid[iref][k - 1].co).length)
    v0 = 0.78 * A / 6
    us = STITCHES / TCOLS

    def uv(i, k):
        return (i / NU * us, (vlen[k] + v0) / (ROWH * TROWS))

    for i in range(NU):
        i2 = (i + 1) % NU
        for k in range(NV - 1):
            f = bm.faces.new((grid[i][k], grid[i2][k], grid[i2][k + 1], grid[i][k + 1]))
            for lp, (ii, kk) in zip(f.loops, ((i, k), (i + 1, k), (i + 1, k + 1), (i, k + 1))):
                lp[uvl].uv = uv(ii, kk)
        f = bm.faces.new((pole_out, grid[i2][0], grid[i][0]))
        for lp, uvv in zip(f.loops, (((i + .5) / NU * us, 0.0), uv(i + 1, 0), uv(i, 0))):
            lp[uvl].uv = uvv
        f = bm.faces.new((pole_in, grid[i][NV - 1], grid[i2][NV - 1]))
        for lp, uvv in zip(f.loops, (((i + .5) / NU * us, (vlen[-1] + 2 * v0) / (ROWH * TROWS)),
                                    uv(i, NV - 1), uv(i + 1, NV - 1))):
            lp[uvl].uv = uvv
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _put('Body', bm, coll)


def build_handle(coll, NR=28):
    HT, HWD = 0.008, 0.015                       # half thickness (radial), half width (depth)
    x0 = s_wall(HH - 0.02) * A - 2 * RIM_R - HT - 0.0012
    Ha, DROP = 0.14, 0.035                       # apex above rim; tucked-in length inside the wall
    pts = [Vector((-x0, HH - DROP + DROP * j / 8)) for j in range(8)]
    NA = 90
    for j in range(NA + 1):
        al = math.pi * (1 - j / NA)
        pts.append(Vector((x0 * math.cos(al), HH + Ha * max(0.0, math.sin(al)) ** 0.8)))
    pts += [Vector((x0, HH - DROP * j / 8)) for j in range(1, 9)]
    L = [0.0]
    for j in range(1, len(pts)):
        L.append(L[-1] + (pts[j] - pts[j - 1]).length)

    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new('UVMap')
    per = 2 * (2 * HT + 2 * HWD)
    rings = []
    for j, p in enumerate(pts):
        q0, q1 = pts[max(0, j - 1)], pts[min(len(pts) - 1, j + 1)]
        T = (q1 - q0).normalized()
        N = Vector((-T.y, T.x))
        if N.dot(p - Vector((0, HH))) < 0:
            N = -N
        wob = 0.002 * noise.noise(Vector((L[j] * 12, 0.3, 0.7)))
        ring = []
        for i in range(NR):
            ph = 2 * math.pi * i / NR
            c, s = math.cos(ph), math.sin(ph)
            cx, sz = math.copysign(abs(c) ** 0.5, c), math.copysign(abs(s) ** 0.5, s)   # rounded-rect section
            off = HT * cx + wob
            ring.append(bm.verts.new(g2b(p.x + off * N.x, p.y + off * N.y, HWD * sz)))
        rings.append(ring)
    for j in range(len(rings) - 1):
        for i in range(NR):
            i2 = (i + 1) % NR
            f = bm.faces.new((rings[j][i], rings[j][i2], rings[j + 1][i2], rings[j + 1][i]))
            for lp, (ii, jj) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                lp[uvl].uv = (ii / NR * per / 0.01 / TCOLS, L[jj] / (0.011 * TROWS))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return _put('Handle', bm, coll)


def build_label(coll, NX=14, NY=5):
    def theta_for_x(x, s):                       # back wall: theta in [-pi, 0]
        lo, hi = -math.pi, 0.0
        for _ in range(50):
            mid = (lo + hi) / 2
            if s * se(mid)[0] < x:
                lo = mid
            else:
                hi = mid
        return (lo + hi) / 2

    half_w, y_lo, y_hi = 0.026, HH - 0.052, HH - 0.020
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new('UVMap')
    vv = []
    for jy in range(NY + 1):
        y = y_lo + (y_hi - y_lo) * jy / NY
        s = s_wall(y)
        row = []
        for jx in range(NX + 1):
            th = theta_for_x(-half_w + 2 * half_w * jx / NX, s)
            C, Nn = se(th), cn(th)
            off = -2 * RIM_R - 0.0018            # just inside the inner wall
            row.append(bm.verts.new(g2b(s * C[0] + off * Nn[0], y, s * C[1] + off * Nn[1])))
        vv.append(row)
    for jy in range(NY):
        for jx in range(NX):
            f = bm.faces.new((vv[jy][jx], vv[jy][jx + 1], vv[jy + 1][jx + 1], vv[jy + 1][jx]))
            for lp, (xx, yy) in zip(f.loops, ((jx, jy), (jx + 1, jy), (jx + 1, jy + 1), (jx, jy + 1))):
                lp[uvl].uv = (xx / NX, yy / NY)
    bm.normal_update()
    if sum((f.normal for f in bm.faces), Vector()).y > 0:     # must face into the bag (-Y)
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    return _put('Label', bm, coll)


def _srgb2lin(h):
    h = h.lstrip('#')
    out = []
    for i in (0, 2, 4):
        c = int(h[i:i + 2], 16) / 255
        out.append(c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4)
    return out + [1.0]


def _img(name, cs):
    im = bpy.data.images.load(TEX_DIR + name, check_existing=True)
    im.reload()
    im.colorspace_settings.name = cs
    return im


def build_materials(color=NAVY):
    for nm in ('yarn', 'label'):
        m = bpy.data.materials.get(nm)
        if m:
            bpy.data.materials.remove(m)
    m = bpy.data.materials.new('yarn')
    m.use_nodes = True
    N, Lk = m.node_tree.nodes, m.node_tree.links
    bsdf = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs['Roughness'].default_value = 0.92
    bsdf.inputs['Metallic'].default_value = 0.0
    ta = N.new('ShaderNodeTexImage')
    ta.image = _img('yarn_albedo.png', 'sRGB')
    mix = N.new('ShaderNodeMix')                 # image × colour -> glTF baseColorTexture + baseColorFactor
    mix.data_type, mix.blend_type = 'RGBA', 'MULTIPLY'
    mix.inputs['Factor'].default_value = 1.0
    mix.inputs[7].default_value = _srgb2lin(color)
    Lk.new(ta.outputs['Color'], mix.inputs[6])
    Lk.new(mix.outputs[2], bsdf.inputs['Base Color'])
    tn = N.new('ShaderNodeTexImage')
    tn.image = _img('yarn_normal.png', 'Non-Color')
    nm_ = N.new('ShaderNodeNormalMap')
    Lk.new(tn.outputs['Color'], nm_.inputs['Color'])
    Lk.new(nm_.outputs['Normal'], bsdf.inputs['Normal'])

    l = bpy.data.materials.new('label')
    l.use_nodes = True
    lb = next(n for n in l.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    lb.inputs['Roughness'].default_value = 0.9
    tl = l.node_tree.nodes.new('ShaderNodeTexImage')
    tl.image = _img('label.png', 'sRGB')
    l.node_tree.links.new(tl.outputs['Color'], lb.inputs['Base Color'])
    return m, l


def build_all():
    coll = bpy.data.collections.get('Bag') or bpy.data.collections.new('Bag')
    if coll.name not in bpy.context.scene.collection.children:
        bpy.context.scene.collection.children.link(coll)
    yarn, label = build_materials()
    for ob, mt in ((build_body(coll), yarn), (build_handle(coll), yarn), (build_label(coll), label)):
        ob.data.materials.clear()
        ob.data.materials.append(mt)
    return coll


def export_glb(path):
    bpy.ops.object.select_all(action='DESELECT')
    for n in ('Body', 'Handle', 'Label'):
        bpy.data.objects[n].select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True,
                              export_yup=True, export_apply=True, export_texcoords=True,
                              export_normals=True, export_materials='EXPORT',
                              export_image_format='AUTO')


build_all()

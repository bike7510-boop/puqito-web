"""Wardrobe hero scene for the landing page — rendered in Blender (Cycles), pre-rendered on the site.

A brass rail on wall brackets in front of a limewash wall, one brass S-hook per bag,
warm late-morning sun through an (unseen) window, soft cool fill. Bags left -> right:
Mocha Crossbody, Red Crossbody, Navy Bucket, Denim Bucket (js/config.js order), all at
their real M size. Buckets hang by the handle, crossbodies by the strap (shortest setting).

Bag geometry comes from scripts/blender-navy-bucket.py (same lathe body / handle / label
code, re-parameterised per bag); textures from assets/3d/src/textures/.

    exec(open('scripts/blender-wardrobe-scene.py').read())   # in Blender: builds the scene
    render('/tmp/wardrobe.png', samples=256)                  # final still
"""
import math
import os

import bmesh
import bpy
from mathutils import Vector, noise

REPO = os.environ.get('PUQITO_REPO', next((d for d in ([os.path.dirname(os.path.dirname(os.path.abspath(__file__)))] if '__file__' in globals() else []) + [os.getcwd(), os.path.expanduser('~/Developer/puqito-web')] if os.path.exists(os.path.join(d, 'scripts/blender-navy-bucket.py'))), os.path.expanduser('~/Developer/puqito-web')))
BAG_SRC = open(os.path.join(REPO, 'scripts/blender-navy-bucket.py')).read().replace('\nbuild_all()\n', '\n')

# ───────────── layout (metres, Blender Z up, camera looks along +Y at the wall) ─────────────
WALL_Y = 0.20            # wall plane
ROD_Z, ROD_R = 1.00, 0.011
ROD_HALF = 0.82
WIRE_R = 0.0024          # S-hook wire
R1 = ROD_R + WIRE_R + 0.0006   # upper hook radius (sits on the rod)
R2 = 0.022               # lower hook radius (holds the bag)
SHANK = 0.030
BAG_X = (-0.545, -0.175, 0.185, 0.54)
# handmade: no two alike — size, strap length, how each one hangs
VARIETY = {
    'mocha': dict(sx=1.00, sz=0.97, drop=0.40, lean=0.010, roll=1.6),
    'red':   dict(sx=1.03, sz=1.00, drop=0.37, lean=-0.006, roll=-1.1),
    'navy':  dict(sx=1.00, sz=1.00, drop=0, lean=0, roll=0.9),
    'denim': dict(sx=0.98, sz=1.03, drop=0, lean=0, roll=-1.4),
}

BAGS = [
    # id, kind, W, H, D (M size), colour, yaw on the hook (deg) — real bags never hang square
    ('mocha', 'crossbody', 0.24, 0.19, 0.08, '#8A6A5A', -9),
    ('red',   'crossbody', 0.24, 0.19, 0.08, '#C21F2C', 6),
    ('navy',  'bucket',    0.26, 0.24, 0.12, '#2B3157', -5),
    ('denim', 'bucket',    0.26, 0.24, 0.12, '#6E8DC2', 11),
]


def hexlin(h):
    h = h.lstrip('#')
    return tuple([((c / 255) / 12.92 if c / 255 <= 0.04045 else (((c / 255) + 0.055) / 1.055) ** 2.4)
                  for c in (int(h[i:i + 2], 16) for i in (0, 2, 4))] + [1.0])


def coll(name, parent=None):
    c = bpy.data.collections.get(name) or bpy.data.collections.new(name)
    p = parent or bpy.context.scene.collection
    if c.name not in [x.name for x in p.children]:
        p.children.link(c)
    return c


def clear_coll(c):
    for o in list(c.all_objects):
        bpy.data.objects.remove(o, do_unlink=True)


def mesh_obj(name, bm, c, smooth=True):
    old = bpy.data.objects.get(name)
    if old:
        bpy.data.objects.remove(old, do_unlink=True)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = smooth
    o = bpy.data.objects.new(name, me)
    c.objects.link(o)
    return o


def tube(name, pts, r, c, nr=16, closed=False, uv_len=None, flat=1.0, up=Vector((0, 1, 0))):
    """swept circle (or flattened ellipse) along a polyline; UV u around, v along length"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new('UVMap')
    L = [0.0]
    for j in range(1, len(pts)):
        L.append(L[-1] + (pts[j] - pts[j - 1]).length)
    rings = []
    for j, p in enumerate(pts):
        a, b = pts[max(0, j - 1)], pts[min(len(pts) - 1, j + 1)]
        T = (b - a).normalized()
        N = T.cross(up)
        if N.length < 1e-6:
            N = T.cross(Vector((1, 0, 0)))
        N.normalize()
        B = T.cross(N).normalized()
        ring = []
        for i in range(nr):
            ph = 2 * math.pi * i / nr
            ring.append(bm.verts.new(p + r * math.cos(ph) * N + r * flat * math.sin(ph) * B))
        rings.append(ring)
    per = 2 * math.pi * r
    for j in range(len(rings) - 1):
        for i in range(nr):
            i2 = (i + 1) % nr
            f = bm.faces.new((rings[j][i], rings[j][i2], rings[j + 1][i2], rings[j + 1][i]))
            for lp, (ii, jj) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                lp[uvl].uv = (ii / nr * (per / uv_len[0] if uv_len else 1), L[jj] / (uv_len[1] if uv_len else 1))
    if not closed:     # cap the ends
        for ring in (rings[0], rings[-1]):
            bm.faces.new(ring)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return mesh_obj(name, bm, c)


# ─────────────────────────────── materials ───────────────────────────────

def mat_brass():
    m = bpy.data.materials.get('brass') or bpy.data.materials.new('brass')
    m.use_nodes = True
    N, Lk = m.node_tree.nodes, m.node_tree.links
    for n in list(N):
        if n.type not in ('BSDF_PRINCIPLED', 'OUTPUT_MATERIAL'):
            N.remove(n)
    b = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (0.80, 0.56, 0.26, 1)
    b.inputs['Metallic'].default_value = 1.0
    # slightly worn, satin brass: roughness varies a little
    nz = N.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 220.0
    ramp = N.new('ShaderNodeMapRange')
    ramp.inputs['To Min'].default_value = 0.22
    ramp.inputs['To Max'].default_value = 0.36
    Lk.new(nz.outputs['Fac'], ramp.inputs['Value'])
    Lk.new(ramp.outputs['Result'], b.inputs['Roughness'])
    return m


def mat_wall():
    m = bpy.data.materials.get('limewash') or bpy.data.materials.new('limewash')
    m.use_nodes = True
    N, Lk = m.node_tree.nodes, m.node_tree.links
    for n in list(N):
        if n.type not in ('BSDF_PRINCIPLED', 'OUTPUT_MATERIAL'):
            N.remove(n)
    b = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value = 0.93
    tc = N.new('ShaderNodeTexCoord')
    # big soft cloudy colour variation (limewash brush strokes)
    n1 = N.new('ShaderNodeTexNoise')
    n1.inputs['Scale'].default_value = 1.6
    n1.inputs['Detail'].default_value = 6.0
    n1.inputs['Roughness'].default_value = 0.62
    Lk.new(tc.outputs['Object'], n1.inputs['Vector'])
    cr = N.new('ShaderNodeValToRGB')
    cr.color_ramp.elements[0].position = 0.35
    cr.color_ramp.elements[0].color = (0.70, 0.64, 0.56, 1)
    cr.color_ramp.elements[1].position = 0.70
    cr.color_ramp.elements[1].color = (0.82, 0.77, 0.69, 1)
    Lk.new(n1.outputs['Fac'], cr.inputs['Fac'])
    Lk.new(cr.outputs['Color'], b.inputs['Base Color'])
    # fine plaster grain + trowel bumps
    n2 = N.new('ShaderNodeTexNoise')
    n2.inputs['Scale'].default_value = 90.0
    n2.inputs['Detail'].default_value = 10.0
    Lk.new(tc.outputs['Object'], n2.inputs['Vector'])
    n3 = N.new('ShaderNodeTexNoise')
    n3.inputs['Scale'].default_value = 7.0
    n3.inputs['Detail'].default_value = 4.0
    Lk.new(tc.outputs['Object'], n3.inputs['Vector'])
    add = N.new('ShaderNodeMath')
    add.operation = 'MULTIPLY_ADD'
    add.inputs[1].default_value = 0.35
    Lk.new(n2.outputs['Fac'], add.inputs[0])
    Lk.new(n3.outputs['Fac'], add.inputs[2])
    bump = N.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.18
    bump.inputs['Distance'].default_value = 0.002
    Lk.new(add.outputs['Value'], bump.inputs['Height'])
    Lk.new(bump.outputs['Normal'], b.inputs['Normal'])
    return m


def mat_yarn(name, hexcol):
    """the bag's yarn material for Cycles: albedo × colour, normal map, AO darkening, cotton sheen"""
    ns = {}
    exec(BAG_SRC, ns)
    old = bpy.data.materials.get(name)
    if old:
        bpy.data.materials.remove(old)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    N, Lk = m.node_tree.nodes, m.node_tree.links
    b = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value = 0.88
    for key, val in (('Sheen Weight', 0.35), ('Sheen Roughness', 0.45)):
        if key in b.inputs:
            b.inputs[key].default_value = val
    ta = N.new('ShaderNodeTexImage')
    ta.image = ns['_img']('yarn_albedo.png', 'sRGB')
    mix = N.new('ShaderNodeMix')
    mix.data_type, mix.blend_type = 'RGBA', 'MULTIPLY'
    mix.inputs['Factor'].default_value = 1.0
    mix.inputs[7].default_value = hexlin(hexcol)
    Lk.new(ta.outputs['Color'], mix.inputs[6])
    # dye-lot / handling variation over a few cm, so the stitch tile doesn't read as a print
    tc = N.new('ShaderNodeTexCoord')
    nz = N.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 9.0
    nz.inputs['Detail'].default_value = 3.0
    Lk.new(tc.outputs['Object'], nz.inputs['Vector'])
    mr = N.new('ShaderNodeMapRange')
    mr.inputs['To Min'].default_value = 0.86
    mr.inputs['To Max'].default_value = 1.08
    Lk.new(nz.outputs['Fac'], mr.inputs['Value'])
    var = N.new('ShaderNodeMix')
    var.data_type, var.blend_type = 'RGBA', 'MULTIPLY'
    var.inputs['Factor'].default_value = 1.0
    Lk.new(mix.outputs[2], var.inputs[6])
    Lk.new(mr.outputs['Result'], var.inputs[7])
    Lk.new(var.outputs[2], b.inputs['Base Color'])
    tn = N.new('ShaderNodeTexImage')
    tn.image = ns['_img']('yarn_normal.png', 'Non-Color')
    nm = N.new('ShaderNodeNormalMap')
    nm.inputs['Strength'].default_value = 0.8
    Lk.new(tn.outputs['Color'], nm.inputs['Color'])
    Lk.new(nm.outputs['Normal'], b.inputs['Normal'])
    # real relief: the baked stitch AO doubles as a height map (bright = yarn on top)
    th = N.new('ShaderNodeTexImage')
    th.image = ns['_img']('yarn_ao.png', 'Non-Color')
    th.interpolation = 'Cubic'
    disp = N.new('ShaderNodeDisplacement')
    disp.inputs['Midlevel'].default_value = 0.75
    disp.inputs['Scale'].default_value = DISP_SCALE
    Lk.new(th.outputs['Color'], disp.inputs['Height'])
    out = next(n for n in N if n.type == 'OUTPUT_MATERIAL')
    Lk.new(disp.outputs['Displacement'], out.inputs['Displacement'])
    try:
        m.displacement_method = 'BOTH'
    except AttributeError:
        m.cycles.displacement_method = 'BOTH'
    return m


DISP_SCALE = 0.0045      # metres of stitch relief
SUBDIV_RENDER = 2


def subdivide_for_displacement(o, levels=None):
    md = o.modifiers.new('Subdiv', 'SUBSURF')
    md.levels = 0
    md.render_levels = SUBDIV_RENDER if levels is None else levels
    md.uv_smooth = 'PRESERVE_BOUNDARIES'


def mat_label():
    """woven cotton tag: cream twill, folded hem, red tack stitches; toned down + weave bump"""
    ns = {}
    exec(BAG_SRC, ns)
    old = bpy.data.materials.get('label_cycles')
    if old:
        bpy.data.materials.remove(old)
    m = bpy.data.materials.new('label_cycles')
    m.use_nodes = True
    N, Lk = m.node_tree.nodes, m.node_tree.links
    b = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value = 0.9
    if 'Sheen Weight' in b.inputs:
        b.inputs['Sheen Weight'].default_value = 0.3
    t = N.new('ShaderNodeTexImage')
    t.image = ns['_img']('label_woven.png', 'sRGB')
    tone = N.new('ShaderNodeMix')
    tone.data_type, tone.blend_type = 'RGBA', 'MULTIPLY'
    tone.inputs['Factor'].default_value = 1.0
    tone.inputs[7].default_value = (0.90, 0.88, 0.85, 1)
    Lk.new(t.outputs['Color'], tone.inputs[6])
    Lk.new(tone.outputs[2], b.inputs['Base Color'])
    bump = N.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.35
    bump.inputs['Distance'].default_value = 0.0004
    Lk.new(t.outputs['Color'], bump.inputs['Height'])
    Lk.new(bump.outputs['Normal'], b.inputs['Normal'])
    return m


# ─────────────────────────────── hardware ───────────────────────────────

def build_rail(c, brass):
    rod = tube('Rod', [Vector((x, 0, ROD_Z)) for x in (-ROD_HALF, ROD_HALF)], ROD_R, c, nr=32)
    parts = [rod]
    for s in (-1, 1):
        x = s * (ROD_HALF - 0.05)
        # wall rosette
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=48, radius1=0.032, radius2=0.028, depth=0.010)
        bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=__import__('mathutils').Matrix.Rotation(math.pi / 2, 3, 'X'))
        bmesh.ops.translate(bm, verts=bm.verts, vec=(x, WALL_Y - 0.005, ROD_Z))
        parts.append(mesh_obj(f'Rosette{s}', bm, c))
        # arm from wall to rod, then a cup around the rod
        parts.append(tube(f'Arm{s}', [Vector((x, WALL_Y - 0.01, ROD_Z)), Vector((x, 0.0, ROD_Z))], 0.0085, c, nr=24))
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=ROD_R + 0.004)
        bmesh.ops.translate(bm, verts=bm.verts, vec=(x, 0.0, ROD_Z))
        parts.append(mesh_obj(f'Cup{s}', bm, c))
    # end finials
    for s in (-1, 1):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=32, v_segments=16, radius=ROD_R * 1.45)
        bmesh.ops.translate(bm, verts=bm.verts, vec=(s * (ROD_HALF + 0.004), 0, ROD_Z))
        parts.append(mesh_obj(f'Finial{s}', bm, c))
    for o in parts:
        o.data.materials.append(brass)


def hook_contact_z():
    """z of the inside bottom of the lower hook = where a handle/strap rests"""
    return ROD_Z - SHANK - R2 + WIRE_R


def build_hook(name, x, c, brass, tilt=0.0):
    pts = []
    for j in range(0, 46):                        # upper arc: tip (front, below) over the top to the back
        ph = math.radians(215 - 215 * j / 45)
        pts.append(Vector((0, R1 * math.cos(ph), ROD_Z + R1 * math.sin(ph))))
    for j in range(1, 8):                         # shank down the back
        pts.append(Vector((0, R1, ROD_Z - SHANK * j / 7)))
    cy, cz = R1 - R2, ROD_Z - SHANK
    for j in range(1, 50):                        # lower arc: back, under, up the front to the tip
        ph = math.radians(-200 * j / 49)
        pts.append(Vector((0, cy + R2 * math.cos(ph), cz + R2 * math.sin(ph))))
    pts = [Vector((p.x + x, p.y, p.z)) for p in pts]
    o = tube(name, pts, WIRE_R, c, nr=12, up=Vector((1, 0, 0)))
    o.data.materials.append(brass)
    return o, cy


# ─────────────────────────────── bags ───────────────────────────────

def bag_ns(W, H, D):
    ns = {}
    exec(BAG_SRC, ns)
    ns.update(W=W, HH=H, D=D, A=W / 2, B=D / 2)
    return ns


def place(objs, x, y, z, c):
    e = bpy.data.objects.new(f'{objs[0].name}_root', None)
    c.objects.link(e)
    for o in objs:
        o.parent = e
    e.location = (x, y, z)
    return e


def hang_warp(co, W, H, D, kind, seed):
    """what gravity + a handle on a hook does to a soft crochet tub (bag-local coords, base at z=0)"""
    x, y, z = co
    a, b = W / 2, D / 2
    bucket = kind == 'bucket'
    t = max(0.0, z / H)
    side = min(1.0, (x / a) ** 2)
    top = max(0.0, (t - 0.45) / 0.55) ** 2
    # handle pulls the rim up at the narrow sides; front/back rim slumps
    z += ((0.007 if bucket else 0.004) * side - (0.012 if bucket else 0.006) * (1 - side)) * top
    # opening pinches shut a little at the centre, belly fills out lower down
    y *= 1 - (0.16 if bucket else 0.10) * top * (1 - side)
    belly = math.sin(math.pi * min(1.0, t)) ** 2
    y *= 1 + (0.05 if bucket else 0.09) * belly
    x *= 1 + 0.02 * belly
    if z < 0.03:                                    # base sags under its own weight
        r2 = min(1.0, (x / a) ** 2 + (y / b) ** 2)
        z -= 0.008 * (1 - r2) * (1 - max(0.0, z) / 0.03)
    n = noise.noise(Vector((x * 7 + seed, y * 7, z * 7))) + 0.45 * noise.noise(Vector((x * 19, y * 19 + seed, z * 19)))
    rl = math.hypot(x, y) or 1.0
    x += 0.0050 * n * x / rl                          # handmade unevenness: lumpy, not machined
    y += 0.0050 * n * y / rl
    z += 0.0025 * noise.noise(Vector((x * 11, seed, y * 11))) * t   # a wavy rim, not a ruler line
    return (x, y, z)


def warp_objects(objs, W, H, D, kind, seed, below=None):
    for o in objs:
        for v in o.data.vertices:
            if below is None or v.co.z < below:
                v.co = hang_warp(v.co, W, H, D, kind, seed)
        o.data.update()


def build_tag(name, ns, W, H, D, c, z0, lw=0.050, lh=0.031, gap=0.0036):
    """blank woven tag on the outside front (Blender -Y), dense enough to follow the warp"""
    sw = ns['s_wall'](z0 + lh / 2)
    yf = -(sw * D / 2) - gap                       # just clears the stitches
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new('UVMap')
    NX, NY = 16, 8
    vs = []
    for jy in range(NY + 1):
        row = []
        for jx in range(NX + 1):
            xx = -lw / 2 + lw * jx / NX
            zz = z0 + lh * jy / NY
            yy = yf + 0.006 * (xx / (sw * W / 2)) ** 2 * 10 * 0.1 + 0.0004 * math.sin(xx * 260 + zz * 90)
            row.append(bm.verts.new((xx, yy, zz)))
        vs.append(row)
    for jy in range(NY):
        for jx in range(NX):
            f = bm.faces.new((vs[jy][jx], vs[jy][jx + 1], vs[jy + 1][jx + 1], vs[jy + 1][jx]))
            for lp, (aa, bb) in zip(f.loops, ((jx, jy), (jx + 1, jy), (jx + 1, jy + 1), (jx, jy + 1))):
                lp[uvl].uv = (aa / NX, bb / NY)
    bm.normal_update()
    if sum((f.normal for f in bm.faces), Vector()).y > 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces)
    o = mesh_obj(name, bm, c)
    sol = o.modifiers.new('Thickness', 'SOLIDIFY')
    sol.thickness = 0.0012
    return o


def _peak(objs, H, apex, width=0.06, lift=0.011):
    """the top of a handle/strap pulls into a soft peak where it sits on the hook"""
    for o in objs:
        for v in o.data.vertices:
            if v.co.z > H:
                u = min(1.0, (v.co.z - H) / (apex - H))
                v.co.z += lift * max(0.0, 1 - abs(v.co.x) / width) ** 2 * u
        o.data.update()


def _both_faces(name, pts, c, seed, **kw):
    """braid lumps on the front and the back face of a band lying in the x-z plane"""
    out = []
    for k, sgn in enumerate((-1, 1)):
        def plane(j, p, T, sgn=sgn):
            return (T.cross(Vector((0, sgn, 0)))).normalized()
        out.append(braid_along(f'{name}{"F" if sgn < 0 else "B"}', pts, plane, c, seed + 11 * k, **kw))
    return out


def build_bucket(bid, W, H, D, x, cy, yarn, label, c, seed=0.0, col='#2B3157'):
    ns = bag_ns(W, H, D)
    body, lab = ns['build_body'](c), ns['build_label'](c)
    for o, nm in ((body, 'Body'), (lab, 'Label')):
        o.name = f'{bid}_{nm}'
        o.data.name = o.name
    gap = mat_gap(f'gap_{bid}', col)
    body.data.materials.append(gap)
    lab.data.materials.append(label)
    st = build_stitches(f'{bid}_Stitches', ns, c, seed=int(seed * 100) + 1)
    st.data.materials.append(yarn)
    # braided handle: a flat band facing the camera, chunky braid on both faces
    A, RIM = ns['A'], ns['RIM_R']
    HB = 0.0125                                    # band half-width (radial)
    x0 = ns['s_wall'](H - 0.02) * A - 2 * RIM - HB * 0.55
    Ha, DROP = 0.14, 0.035
    pts = [Vector((-x0, 0, H - DROP + DROP * j / 8)) for j in range(8)]
    for j in range(91):
        al = math.pi * (1 - j / 90)
        pts.append(Vector((x0 * math.cos(al), 0, H + Ha * max(0.0, math.sin(al)) ** 0.8)))
    pts += [Vector((x0, 0, H - DROP * j / 8)) for j in range(1, 9)]
    for j, p in enumerate(pts):                    # handmade: not a perfect arch
        p.x += 0.002 * noise.noise(Vector((j * 0.07 + seed, 0.3, 0.1)))
    core = tube(f'{bid}_Handle', pts, HB * 0.9, c, nr=20, flat=0.5)
    core.data.materials.append(gap)
    braid = _both_faces(f'{bid}_Braid', pts, c, int(seed * 100) + 5, pitch=0.0165, L=0.027,
                        ra=0.0072, rd=0.0056, across=0.0100, tilt=34, columns=2, lift=0.0030, taper=0.7, loop=True)
    for o in braid:
        o.data.materials.append(yarn)
    hand = [core] + braid
    warp_objects([body, lab, st], W, H, D, 'bucket', seed)
    warp_objects(hand, W, H, D, 'bucket', seed, below=H + 0.01)
    add_fuzz(st, yarn, seed=int(seed * 10) + 1)
    for o in braid:
        add_fuzz(o, yarn, count=14000, seed=int(seed * 10) + 2)
    apex = max(v.co.z for o in hand for v in o.data.vertices)
    _peak(hand, H, apex)
    apex_top = max(v.co.z for o in hand for v in o.data.vertices) - 0.004   # braid squashes onto the hook
    return place([body, st, lab] + hand, x, cy, hook_contact_z() - apex_top, c)


def build_crossbody(bid, W, H, D, x, cy, yarn, label, c, drop=0.38, seed=0.0, col='#8A6A5A', lean=0.0):
    ns = bag_ns(W, H, D)
    # softer, rounder tub than the bucket (matches the crossbody photos): oval ends,
    # well-rounded bottom, narrower opening
    ns['SE_N'] = 2.05

    def s_cross(y):
        t = y / H
        if t <= 0.35:
            return 0.82 + 0.18 * math.sin(min(1.0, t / 0.35) * math.pi / 2)
        return 1.0 - 0.15 * ((t - 0.35) / 0.65) ** 1.3
    ns['s_wall'] = s_cross
    body = ns['build_body'](c)
    body.name = body.data.name = f'{bid}_Body'
    gap = mat_gap(f'gap_{bid}', col)
    body.data.materials.append(gap)
    st = build_stitches(f'{bid}_Stitches', ns, c, seed=int(seed * 100) + 1, w=0.0210, h=0.0170)
    st.data.materials.append(yarn)
    # strap: a long crochet chain, taut from the hook down to the body sides, a little twisted
    xo = s_cross(H) * W / 2 + 0.004
    e = 0.04
    pts = [Vector((-xo, 0, H - 0.035 + 0.035 * j / 6)) for j in range(6)]
    n = 160
    k = math.sqrt(1 + e * e) - e
    for j in range(n + 1):
        sv = -1 + 2 * j / n
        zz = H + drop * (1 - (math.sqrt(sv * sv + e * e) - e) / k)
        wob = 0.003 * noise.noise(Vector((sv * 5 + seed, 0.5, 0.2)))
        # under load a strap leg bows very slightly outwards (it's a chain, not a rod)
        bow = 0.006 * math.sin(math.pi * min(1.0, abs(sv))) * (1 if sv > 0 else -1)
        pts.append(Vector((xo * sv + wob + bow + lean * (1 - abs(sv)), 0.002 * noise.noise(Vector((sv * 4, seed, 1.0))), zz)))
    pts += [Vector((xo, 0, H - 0.035 * j / 6)) for j in range(1, 7)]
    core = tube(f'{bid}_Strap', pts, 0.0060, c, nr=14, flat=0.6)
    core.data.materials.append(gap)
    chain = _both_faces(f'{bid}_Chain', pts, c, int(seed * 100) + 7, pitch=0.0115, L=0.0175,
                        ra=0.0047, rd=0.0036, across=0.0050, tilt=30, columns=1, lift=0.0030, twist=0.35)
    for o in chain:
        o.data.materials.append(yarn)
    strap = [core] + chain
    lab = build_tag(f'{bid}_Label', ns, W, H, D, c, z0=H - 0.075, gap=0.0098)
    lab.data.materials.append(label)
    warp_objects([body, lab, st], W, H, D, 'crossbody', seed)
    warp_objects(strap, W, H, D, 'crossbody', seed, below=H + 0.01)
    add_fuzz(st, yarn, count=75000, seed=int(seed * 10) + 1)
    for o in chain:
        add_fuzz(o, yarn, count=9000, seed=int(seed * 10) + 2)
    apex_top = max(v.co.z for o in strap for v in o.data.vertices) - 0.003
    return place([body, st, lab] + strap, x, cy, hook_contact_z() - apex_top, c)


# ─────────────────────────────── chunky T-shirt yarn (real stitch geometry) ───────────────────────────────
# The reference bags (assets/3d/src/reference/stand-in-photos/) are single crochet in chunky T-shirt yarn: fat, smooth
# jersey "V" stitches ~1.7 cm wide, a rolled rim of stitch tops, a braided handle / a long chain
# strap. A baked texture can't give the lumpy silhouette, so every stitch is geometry: two
# tapered jersey legs per stitch, laid over the lathe body (which is darkened and just fills the
# gaps between stitches). Bag-local coords, base at z=0 — hang_warp() is applied afterwards.

STITCH_W, STITCH_H = 0.0190, 0.0160      # bucket stitch width / row height (photo: ~16 across the front)
LEG_RA, LEG_RD = 0.0046, 0.0037          # jersey leg half-width / half-depth


class Shell:
    """the bag's outer surface as F(theta, u): theta around (superellipse), u = arc length up the profile"""

    def __init__(self, ns):
        self.ns = ns
        HH, A, B = ns['HH'], ns['A'], ns['B']
        sw = ns['s_wall']
        FZ = 0.045
        sz = sw(FZ)
        prof = [(0.78, 0.0)]
        for j in range(1, 9):
            f = j / 8 * math.pi / 2
            prof.append((0.78 + (sz - 0.78) * math.sin(f), FZ * (1 - math.cos(f))))
        for j in range(1, 49):
            y = FZ + (HH - FZ) * j / 48
            prof.append((sw(y), y))
        reff = (A + B) / 2
        L = [0.0]
        for (s0, y0), (s1, y1) in zip(prof, prof[1:]):
            L.append(L[-1] + math.hypot((s1 - s0) * reff, y1 - y0))
        self.prof, self.L = prof, L
        # arc-length table round the footprint (scale 1) so stitches are evenly spaced
        n = 1440
        pts = [ns['se'](2 * math.pi * i / n) for i in range(n + 1)]
        C = [0.0]
        for p, q in zip(pts, pts[1:]):
            C.append(C[-1] + math.hypot(q[0] - p[0], q[1] - p[1]))
        self.C, self.per = C, C[-1]

    def theta_at(self, frac):
        """theta at a fraction of the perimeter"""
        target = (frac % 1.0) * self.per
        C = self.C
        lo, hi = 0, len(C) - 1
        while hi - lo > 1:
            mid = (lo + hi) // 2
            if C[mid] < target:
                lo = mid
            else:
                hi = mid
        f = (target - C[lo]) / ((C[hi] - C[lo]) or 1)
        return 2 * math.pi * (lo + f) / (len(C) - 1)

    def su(self, u):
        L, prof = self.L, self.prof
        u = max(0.0, min(L[-1], u))
        for k in range(1, len(L)):
            if L[k] >= u:
                f = (u - L[k - 1]) / ((L[k] - L[k - 1]) or 1)
                (s0, y0), (s1, y1) = prof[k - 1], prof[k]
                return s0 + (s1 - s0) * f, y0 + (y1 - y0) * f
        return prof[-1]

    def F(self, th, u, off=0.0):
        ns = self.ns
        s, y = self.su(u)
        C, N = ns['se'](th), ns['cn'](th)
        x, z = s * C[0] + off * N[0], s * C[1] + off * N[1]
        yy = y - (ns['dip'](th) * (y / ns['HH']) ** 3 if y > 0.02 else 0.0)
        w = 0.0025 * noise.noise(Vector((x * 9, yy * 9, z * 9))) * min(1.0, y / 0.04)
        return Vector((x + w * N[0], -(z + w * N[1]), yy))

    def frame(self, th, u):
        d = 1e-3
        p = self.F(th, u)
        t = (self.F(th + d, u) - self.F(th - d, u)).normalized()
        up = (self.F(th, u + d) - self.F(th, u - d)).normalized()
        n = up.cross(t).normalized()
        if n.dot(Vector((p.x, p.y, 0))) < 0:
            n = -n
        up = t.cross(n).normalized()
        if up.z < 0:
            up = -up
        return p, t, up, n


def _capsule(bm, uvl, rnd, path, side, depth, ra, rd, value, nr=14, taper=0.55, groove=0.22, twist=None, seed=0.0,
             start_width=None):
    """jersey lump along a short path; side/depth = per-point unit vectors (cross-section axes).
    T-shirt yarn is a strip of jersey curled into a tube: the section is a slightly flattened
    oval with a GROOVE where the two edges meet, and that seam spirals along the strand
    (twist). Thickness wanders a little along the length — no two loops are the same."""
    rings = []
    m = len(path)
    g0 = (math.sin(seed * 12.9898) * 43758.5453) % (2 * math.pi)        # where the seam sits
    tw = twist if twist is not None else 0.9 * math.sin(seed * 7.13)    # how much it spirals
    for j, p in enumerate(path):
        s = j / (m - 1)
        k = (taper + (1 - taper) * math.sin(math.pi * s)) ** 0.6   # tapered, tucked ends
        k *= 1 + 0.07 * math.sin(s * 5.3 + seed * 3.1) + 0.04 * math.sin(s * 11.7 + seed)
        side_k = k
        if start_width is not None:                         # pinched where the loop leaves the fabric
            side_k += (start_width - k) * max(0.0, 1 - 2 * s) ** 2
        ring = []
        for i in range(nr):
            ph = 2 * math.pi * i / nr
            d = (ph - g0 - tw * s + math.pi) % (2 * math.pi) - math.pi
            r = 1 - groove * math.exp(-(d / 0.34) ** 2)                  # the curled seam
            ring.append(bm.verts.new(p + side[j] * (ra * side_k * r * math.cos(ph)) + depth[j] * (rd * k * r * math.sin(ph))))
        rings.append(ring)
    faces = []
    for j in range(m - 1):
        for i in range(nr):
            i2 = (i + 1) % nr
            f = bm.faces.new((rings[j][i], rings[j][i2], rings[j + 1][i2], rings[j + 1][i]))
            for lp, (ii, jj) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                lp[uvl].uv = (ii / nr, jj / (m - 1))
            faces.append(f)
    for ring, end, sgn in ((rings[0], path[0], -1), (rings[-1], path[-1], 1)):
        dirv = (path[-1] - path[0]).normalized() * sgn
        pole = bm.verts.new(end + dirv * ra * 0.35 - depth[0 if sgn < 0 else -1] * rd * 0.3)
        for i in range(nr):
            f = bm.faces.new((ring[i], ring[(i + 1) % nr], pole) if sgn > 0 else (ring[(i + 1) % nr], ring[i], pole))
            for lp in f.loops:
                lp[uvl].uv = (0.5, 0.0 if sgn < 0 else 1.0)
            faces.append(f)
    for f in faces:
        for lp in f.loops:
            lp[rnd] = (value, value, value, 1.0)


def _lump_bm():
    bm = bmesh.new()
    return bm, bm.loops.layers.uv.new('UVMap'), bm.loops.layers.float_color.new('rnd')


def _finish(name, bm, c):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return mesh_obj(name, bm, c)


def build_stitches(name, ns, c, seed, w=STITCH_W, h=STITCH_H):
    """single crochet in the round over the outer wall + the rolled rim of stitch tops"""
    sh = Shell(ns)
    rng = __import__('random').Random(seed)
    bm, uvl, rnd = _lump_bm()
    rows = max(3, round(sh.L[-1] / h))
    hh = sh.L[-1] / rows
    n = max(12, round(sh.per * 0.96 / w))
    lean = 0.47                                    # rows sit half a stitch over (brickwork)
    # stitch tension wanders smoothly over 2–4 neighbours (hand-crochet rhythm), not per stitch
    nstep = 0.35
    nrad = n * nstep / math.tau                    # sample on a circle so the round's join is seamless
    for k in range(rows):
        u = (k + 0.5) * hh
        for i in range(n):
            frac = (i + k * lean) / n
            ang = math.tau * frac
            smp = Vector((nrad * math.cos(ang), nrad * math.sin(ang), seed * 0.37 + k * nstep))
            wn = noise.noise(smp)                                         # -1..1, correlated
            dh = 0.0007 * noise.noise(smp + Vector((0, 0, 17)))           # ± 0.7 mm row height
            th = sh.theta_at(frac + (0.07 * wn + rng.uniform(-0.03, 0.03)) / n)
            p, t, up, nn = sh.frame(th, u + dh)
            s, _ = sh.su(u)
            ww = w * s * (1 + 0.08 * wn)
            val = rng.uniform(0.0, 1.0)
            # knob: the plump loop on top of the stitch (what you see most of); leans 15–25°
            kc = p + up * (0.16 * hh) + t * (rng.uniform(-0.03, 0.03) * ww)
            tl = math.radians(20 + 5 * noise.noise(smp + Vector((0, 0, 31))))
            kd = (t * math.cos(tl) + up * math.sin(tl)).normalized()
            ks = kd.cross(nn).normalized()
            if ks.dot(up) < 0:
                ks = -ks
            kr = 0.0040 * (1 + 0.06 * wn)                 # ribbon curled into a soft tube: rounder than flat
            path = [kc + kd * (0.84 * ww * (j / 9 - 0.5)) + nn * (kr * (-0.55 + 1.30 * math.sin(math.pi * j / 9) ** 0.7))
                    for j in range(10)]
            _capsule(bm, uvl, rnd, path, [ks] * 10, [nn] * 10, 0.50 * hh * (1 + 0.06 * wn), kr, val, taper=0.75,
                     groove=0.32, twist=rng.uniform(-1.2, 1.2), seed=rng.uniform(0, 100), start_width=0.70)
            # leg: slants down-left under the knob and tucks into the row below
            if k == 0:
                continue
            top = p + t * (0.02 * ww) - up * (0.05 * hh)
            bot = p - t * (0.36 * ww) - up * (0.66 * hh + 0.0025) - nn * 0.001
            dv = (top - bot).normalized()
            sd = dv.cross(nn).normalized()
            path = [bot.lerp(top, j / 7) + nn * (0.0036 * 0.35 + 0.0012 * math.sin(math.pi * j / 7)) for j in range(8)]
            _capsule(bm, uvl, rnd, path, [sd] * 8, [nn] * 8, 0.0044 * (1 + 0.06 * wn), 0.0028, val, taper=0.7,
                     groove=0.3, seed=rng.uniform(0, 100))
    # rim: the tops of the last round lie over the rolled edge as a chain of plump loops
    HH, RIM = ns['HH'], ns['RIM_R']
    st = ns['s_wall'](HH)
    for i in range(n):
        th = sh.theta_at((i + 0.5 + rows * lean) / n)
        C, N = ns['se'](th), ns['cn'](th)
        dipv = ns['dip'](th)
        ctr = Vector((st * C[0] - RIM * 1.1 * N[0], -(st * C[1] - RIM * 1.1 * N[1]), HH - dipv + RIM * 1.15))
        th2 = sh.theta_at((i + 0.5 + rows * lean + 0.01) / n)
        C2 = ns['se'](th2)
        t = Vector((C2[0] - C[0], -(C2[1] - C[1]), 0)).normalized()
        radial = Vector((N[0], -N[1], 0)).normalized()
        tilt = math.radians(14 if i % 2 else -14) + rng.uniform(-0.1, 0.1)
        upv = Vector((0, 0, 1))
        dirv = (t * math.cos(tilt) + upv * math.sin(tilt) * 0.35).normalized()
        L = w * st * 0.62
        path = [ctr + dirv * (L * (j / 7 - 0.5)) for j in range(8)]
        _capsule(bm, uvl, rnd, path, [radial] * 8, [upv] * 8, 0.0058 * (1 + rng.uniform(-0.1, 0.1)), 0.0050, rng.uniform(0, 1),
                 seed=rng.uniform(0, 100))
    return _finish(name, bm, c)


def braid_along(name, pts, plane_n, c, seed, pitch=0.0125, L=0.020, ra=0.0052, rd=0.0046,
                across=0.0068, tilt=38, twist=0.0, columns=2, lift=0.0042, taper=0.55, loop=False):
    """crochet braid / chain over a centreline: lumps tilted alternately (herringbone)
    pts: Vectors along the centreline; plane_n: function(j) -> the band's 'across' axis"""
    rng = __import__('random').Random(seed)
    bm, uvl, rnd = _lump_bm()
    Ls = [0.0]
    for a, b in zip(pts, pts[1:]):
        Ls.append(Ls[-1] + (b - a).length)

    def at(s):
        for j in range(1, len(Ls)):
            if Ls[j] >= s:
                f = (s - Ls[j - 1]) / ((Ls[j] - Ls[j - 1]) or 1)
                return j, pts[j - 1].lerp(pts[j], f)
        return len(pts) - 1, pts[-1]

    s = pitch * 0.5
    k = 0
    while s < Ls[-1] - pitch * 0.3:
        j, p = at(s)
        T = (pts[min(len(pts) - 1, j)] - pts[max(0, j - 1)]).normalized()
        X = plane_n(j, p, T)
        tw = twist * math.sin(s * 5.5 + seed)
        X = (X * math.cos(tw) + T.cross(X) * math.sin(tw)).normalized()
        Nn = T.cross(X).normalized()
        for col in range(columns):
            off = (col - (columns - 1) / 2) * across * (1 if columns > 1 else 0)
            if columns == 1:
                off = across * 0.35 * (1 if k % 2 else -1)
            sg = (1 if col % 2 == 0 else -1) * (1 if k % 2 == 0 or columns > 1 else -1)
            a = math.radians(tilt) * sg + rng.uniform(-0.12, 0.12)
            dirv = (T * math.cos(a) + X * math.sin(a)).normalized()
            ctr = p + X * off
            path, side, depth = [], [], []
            for q in range(8):
                f = q / 7
                bulge = rd * (-0.5 + 1.25 * math.sin(math.pi * f) ** 0.7) if loop else 0.0012 * math.sin(math.pi * f)
                path.append(ctr + dirv * (L * (f - 0.5)) + Nn * (lift + bulge))
                side.append(dirv.cross(Nn).normalized())
                depth.append(Nn)
            _capsule(bm, uvl, rnd, path, side, depth, ra * (1 + rng.uniform(-0.10, 0.10)), rd, rng.uniform(0, 1), taper=taper,
                     seed=rng.uniform(0, 100))
        s += pitch * (1 + rng.uniform(-0.05, 0.05))
        k += 1
    return _finish(name, bm, c)


def mat_jersey(name, hexcol):
    """T-shirt yarn: cotton jersey knit curled into a strand.
    - colour: dye lot × per-stitch variation ('rnd') × a slow drift ALONG the strand
    - knit:   the jersey's own little V columns (~1.2 mm) as bump — visible in close-ups
    - light:  matte cotton with a soft sheen at grazing angles (no subsurface — see below)"""
    old = bpy.data.materials.get(name)
    if old:
        bpy.data.materials.remove(old)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    N, Lk = m.node_tree.nodes, m.node_tree.links
    b = next(n for n in N if n.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value = 0.95
    # no subsurface: on Metal it crashed the GPU on this much geometry (integrator_intersect_subsurface).
    # Cotton jersey has almost no specular: low IOR level and a faint, very soft sheen — a broad
    # highlight is what made the loops read as wax/plastic.
    for key, val in (('Sheen Weight', 0.12), ('Sheen Roughness', 0.70), ('Specular IOR Level', 0.28)):
        if key in b.inputs:
            b.inputs[key].default_value = val

    def node(t, **kw):
        n = N.new(t)
        for k, v in kw.items():
            setattr(n, k, v)
        return n

    def math_(op, a, bb=None, v1=None):
        n = node('ShaderNodeMath', operation=op)
        (Lk.new(a, n.inputs[0]) if not isinstance(a, (int, float)) else n.inputs[0].__setattr__('default_value', a))
        if bb is not None:
            (Lk.new(bb, n.inputs[1]) if not isinstance(bb, (int, float)) else n.inputs[1].__setattr__('default_value', bb))
        return n.outputs[0]

    uv = node('ShaderNodeUVMap')
    sep = node('ShaderNodeSeparateXYZ')
    Lk.new(uv.outputs['UV'], sep.inputs['Vector'])
    U, V = sep.outputs['X'], sep.outputs['Y']           # U around the strand, V along it

    # colour
    at = node('ShaderNodeAttribute', attribute_name='rnd')
    mr = node('ShaderNodeMapRange')
    mr.inputs['To Min'].default_value, mr.inputs['To Max'].default_value = 0.96, 1.04
    Lk.new(at.outputs['Fac'], mr.inputs['Value'])
    tc = node('ShaderNodeTexCoord')
    nz = node('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = 5.0
    Lk.new(tc.outputs['Object'], nz.inputs['Vector'])
    mr2 = node('ShaderNodeMapRange')
    mr2.inputs['To Min'].default_value, mr2.inputs['To Max'].default_value = 0.93, 1.06
    Lk.new(nz.outputs['Fac'], mr2.inputs['Value'])
    along = math_('MULTIPLY_ADD', math_('SINE', math_('MULTIPLY', V, 6.3)), 0.035)   # drift along the strand
    along.node.inputs[2].default_value = 1.0
    shade = math_('MULTIPLY', math_('MULTIPLY', mr.outputs['Result'], mr2.outputs['Result']), along)
    col = node('ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY')
    col.inputs['Factor'].default_value = 1.0
    col.inputs[6].default_value = hexlin(hexcol)
    Lk.new(shade, col.inputs[7])
    Lk.new(col.outputs[2], b.inputs['Base Color'])

    # jersey knit: staggered raised cells around (≈24 per circumference) and along the strand
    # (0.5 + 0.5·sinU·sinV), ~1 mm — at product size each cell is 2–4 px, so it survives the denoiser
    su = math_('SINE', math_('MULTIPLY', U, 24.0 * 2 * math.pi))
    sv = math_('SINE', math_('MULTIPLY', V, 15.0 * 2 * math.pi))
    knit = math_('MULTIPLY_ADD', math_('MULTIPLY', su, sv), 0.5)
    knit.node.inputs[2].default_value = 0.5
    fine = node('ShaderNodeTexNoise')
    fine.inputs['Scale'].default_value = 900.0                  # fibre-level grain
    fine.inputs['Detail'].default_value = 2.0
    Lk.new(tc.outputs['Object'], fine.inputs['Vector'])
    height = math_('ADD', knit, math_('MULTIPLY', fine.outputs['Fac'], 0.3))
    bump = node('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.6
    bump.inputs['Distance'].default_value = 0.0002
    Lk.new(height, bump.inputs['Height'])
    Lk.new(bump.outputs['Normal'], b.inputs['Normal'])
    # the knit also shows in the colour (±4 % luminance), so it reads in shadow too
    kc = node('ShaderNodeMapRange')
    kc.inputs['To Min'].default_value, kc.inputs['To Max'].default_value = 0.96, 1.04
    Lk.new(knit, kc.inputs['Value'])
    kcol = node('ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY')
    kcol.inputs['Factor'].default_value = 1.0
    Lk.new(col.outputs[2], kcol.inputs[6])
    Lk.new(kc.outputs['Result'], kcol.inputs[7])
    Lk.new(kcol.outputs[2], b.inputs['Base Color'])
    # roughness wanders 0.90–0.98 with the same slow noise as the dye
    rr = node('ShaderNodeMapRange')
    rr.inputs['To Min'].default_value, rr.inputs['To Max'].default_value = 0.90, 0.98
    Lk.new(nz.outputs['Fac'], rr.inputs['Value'])
    Lk.new(rr.outputs['Result'], b.inputs['Roughness'])
    return m


FUZZ = False    # particle-hair fuzz: ~1000× render time on Metal (10+ min vs 3 s per crop) for a
                # barely visible gain at site sizes — keep off unless rendering a macro still


def add_fuzz(obj, mat, count=90000, length=0.0011, seed=0):
    """cotton fuzz: short stray fibres on the stitches — softens every silhouette edge, which is
    exactly where hard CG outlines give renders away. Only when FUZZ is on (see above)."""
    if not FUZZ:
        return None
    if mat.name not in [s.material.name for s in obj.material_slots if s.material]:
        obj.data.materials.append(mat)
    md = obj.modifiers.new('Fuzz', 'PARTICLE_SYSTEM')
    ps = md.particle_system.settings
    ps.type = 'HAIR'
    ps.count = count
    ps.hair_length = length
    ps.use_advanced_hair = True
    ps.emit_from = 'FACE'
    ps.use_emit_random = True
    ps.normal_factor = 0.9
    ps.factor_random = 1.4                          # fibres stick out every which way
    ps.brownian_factor = 0.0
    ps.hair_step = 4
    ps.render_step = 3
    ps.display_step = 2
    ps.child_type = 'NONE'
    for attr, v in (('root_radius', 1.0), ('tip_radius', 0.15), ('radius_scale', 0.000018)):
        if hasattr(ps, attr):
            setattr(ps, attr, v)
    ps.material_slot = mat.name
    md.particle_system.seed = seed
    return md


def mat_gap(name, hexcol):
    """the lathe body under the stitches: only seen in the gaps, so dark and matte"""
    old = bpy.data.materials.get(name)
    if old:
        bpy.data.materials.remove(old)
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    r, g, bl, _ = hexlin(hexcol)
    b.inputs['Base Color'].default_value = (r * 0.38, g * 0.38, bl * 0.38, 1)
    b.inputs['Roughness'].default_value = 0.95
    return m


# ─────────────────────────────── styling: sideboard, vase, dried olive ───────────────────────────────

CONSOLE_TOP = 0.30


def mat_oak():
    m = bpy.data.materials.get('oak') or bpy.data.materials.new('oak')
    m.use_nodes = True
    N, Lk = m.node_tree.nodes, m.node_tree.links
    for nd in list(N):
        if nd.type not in ('BSDF_PRINCIPLED', 'OUTPUT_MATERIAL'):
            N.remove(nd)
    b = next(nd for nd in N if nd.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value = 0.48
    tc = N.new('ShaderNodeTexCoord')
    mp = N.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = (0.35, 6.0, 6.0)       # grain runs along X
    Lk.new(tc.outputs['Object'], mp.inputs['Vector'])
    wv = N.new('ShaderNodeTexWave')
    wv.wave_type = 'BANDS'
    wv.bands_direction = 'Y'
    wv.inputs['Scale'].default_value = 2.2
    wv.inputs['Distortion'].default_value = 9.0
    wv.inputs['Detail'].default_value = 5.0
    wv.inputs['Detail Scale'].default_value = 1.6
    Lk.new(mp.outputs['Vector'], wv.inputs['Vector'])
    cr = N.new('ShaderNodeValToRGB')
    cr.color_ramp.elements[0].color = (0.36, 0.22, 0.12, 1)
    cr.color_ramp.elements[1].color = (0.58, 0.40, 0.24, 1)
    Lk.new(wv.outputs['Fac'], cr.inputs['Fac'])
    Lk.new(cr.outputs['Color'], b.inputs['Base Color'])
    bump = N.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.08
    Lk.new(wv.outputs['Fac'], bump.inputs['Height'])
    Lk.new(bump.outputs['Normal'], b.inputs['Normal'])
    return m


def mat_stoneware():
    m = bpy.data.materials.get('stoneware') or bpy.data.materials.new('stoneware')
    m.use_nodes = True
    N, Lk = m.node_tree.nodes, m.node_tree.links
    for nd in list(N):
        if nd.type not in ('BSDF_PRINCIPLED', 'OUTPUT_MATERIAL'):
            N.remove(nd)
    b = next(nd for nd in N if nd.type == 'BSDF_PRINCIPLED')
    b.inputs['Roughness'].default_value = 0.62
    tc = N.new('ShaderNodeTexCoord')
    sp = N.new('ShaderNodeTexNoise')                          # iron speckles
    sp.inputs['Scale'].default_value = 140.0
    sp.inputs['Detail'].default_value = 2.0
    Lk.new(tc.outputs['Object'], sp.inputs['Vector'])
    cr = N.new('ShaderNodeValToRGB')
    cr.color_ramp.elements[0].position = 0.66
    cr.color_ramp.elements[0].color = (0.80, 0.76, 0.68, 1)
    cr.color_ramp.elements[1].position = 0.70
    cr.color_ramp.elements[1].color = (0.30, 0.24, 0.19, 1)
    Lk.new(sp.outputs['Fac'], cr.inputs['Fac'])
    Lk.new(cr.outputs['Color'], b.inputs['Base Color'])
    tx = N.new('ShaderNodeTexNoise')                          # throwing rings / glaze unevenness
    tx.inputs['Scale'].default_value = 25.0
    Lk.new(tc.outputs['Object'], tx.inputs['Vector'])
    bump = N.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.12
    Lk.new(tx.outputs['Fac'], bump.inputs['Height'])
    Lk.new(bump.outputs['Normal'], b.inputs['Normal'])
    return m


def mat_leaf():
    m = bpy.data.materials.get('olive_leaf') or bpy.data.materials.new('olive_leaf')
    m.use_nodes = True
    b = next(nd for nd in m.node_tree.nodes if nd.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (0.25, 0.28, 0.18, 1)
    b.inputs['Roughness'].default_value = 0.55
    if 'Sheen Weight' in b.inputs:
        b.inputs['Sheen Weight'].default_value = 0.4             # silvery olive underside
    if 'Subsurface Weight' in b.inputs:
        b.inputs['Subsurface Weight'].default_value = 0.08
    return m


def mat_twig():
    m = bpy.data.materials.get('twig') or bpy.data.materials.new('twig')
    m.use_nodes = True
    b = next(nd for nd in m.node_tree.nodes if nd.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = (0.20, 0.16, 0.11, 1)
    b.inputs['Roughness'].default_value = 0.8
    return m


def build_console(c):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co = Vector((v.co.x * 2.6, -0.14 + (v.co.y + 0.5) * (WALL_Y + 0.14), CONSOLE_TOP - 0.5 + v.co.z * 1.0))   # 34 cm deep
    o = mesh_obj('Console', bm, c, smooth=False)
    bv = o.modifiers.new('Bevel', 'BEVEL')
    bv.width = 0.004
    bv.segments = 3
    o.data.materials.append(mat_oak())
    return o


def build_vase(c, x, y):
    prof = [(0.0, 0.0), (0.050, 0.0), (0.062, 0.012), (0.080, 0.05), (0.088, 0.10), (0.080, 0.15),
            (0.055, 0.205), (0.036, 0.24), (0.034, 0.262), (0.041, 0.275), (0.038, 0.279)]
    NU = 64
    bm = bmesh.new()
    rings = []
    for (r, z) in prof:
        ring = []
        for i in range(NU):
            t = 2 * math.pi * i / NU
            wob = 1 + 0.012 * math.sin(3 * t + z * 20)          # hand-thrown, not perfectly round
            ring.append(bm.verts.new((x + r * wob * math.cos(t), y + r * wob * math.sin(t), CONSOLE_TOP + z)))
        rings.append(ring)
    for k in range(len(rings) - 1):
        for i in range(NU):
            i2 = (i + 1) % NU
            try:
                bm.faces.new((rings[k][i], rings[k][i2], rings[k + 1][i2], rings[k + 1][i]))
            except ValueError:
                pass
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    o = mesh_obj('Vase', bm, c)
    so = o.modifiers.new('Wall', 'SOLIDIFY')
    so.thickness = 0.005
    sd = o.modifiers.new('Smooth', 'SUBSURF')
    sd.levels, sd.render_levels = 1, 2
    o.data.materials.append(mat_stoneware())
    return o


def build_olive(c, base, seed=3):
    """a few dried olive stems leaning out of the vase"""
    import random
    rnd = random.Random(seed)
    twig, leaf = mat_twig(), mat_leaf()
    stems = [(0.02, 0.46, 0.02), (0.16, 0.56, -0.03), (0.30, 0.38, 0.04)]   # (lean x, height, lean y)
    lbm = bmesh.new()
    for si, (lx, hh, ly) in enumerate(stems):
        p0 = Vector(base)
        p1 = p0 + Vector((lx * 0.3, ly, hh * 0.55))
        p2 = p0 + Vector((lx, ly * 1.5, hh))
        pts = []
        for j in range(40):
            t = j / 39
            pts.append((1 - t) ** 2 * p0 + 2 * (1 - t) * t * p1 + t * t * p2)
        o = tube(f'OliveStem{si}', pts, 0.0022, c, nr=8, up=Vector((1, 0, 0)))
        o.data.materials.append(twig)
        # leaves in alternating pairs from ~35% up the stem
        for j in range(12, 40, 2):
            t = j / 39
            p = pts[j]
            T = (pts[min(39, j + 1)] - pts[j - 1]).normalized()
            for side in (-1, 1):
                if rnd.random() < 0.15:
                    continue
                ang = side * math.radians(rnd.uniform(35, 60))
                L, Wd = rnd.uniform(0.045, 0.065) * (1.15 - 0.4 * t), rnd.uniform(0.009, 0.012)
                # leaf frame: direction rotated off the stem, slight droop
                side_v = T.cross(Vector((0, 1, 0))).normalized() * side
                d = (T * math.cos(abs(ang)) + side_v * math.sin(abs(ang))).normalized()
                d.z -= rnd.uniform(0.0, 0.25)
                d.normalize()
                wv = d.cross(Vector((0, 1, 0)))
                if wv.length < 1e-4:
                    wv = Vector((1, 0, 0))
                wv.normalize()
                twist = rnd.uniform(-0.6, 0.6)
                nrm = d.cross(wv).normalized()
                wv = (wv * math.cos(twist) + nrm * math.sin(twist)).normalized()
                NL = 8
                left, right = [], []
                for k in range(NL + 1):
                    u = k / NL
                    w = Wd / 2 * math.sin(math.pi * u) ** 0.8
                    bend = 0.008 * u * u                          # tip curls down a touch
                    q = p + d * (L * u) + Vector((0, 0, -bend))
                    left.append(lbm.verts.new(q + wv * w))
                    right.append(lbm.verts.new(q - wv * w))
                for k in range(NL):
                    try:
                        lbm.faces.new((left[k], left[k + 1], right[k + 1], right[k]))
                    except ValueError:
                        pass
    bmesh.ops.remove_doubles(lbm, verts=lbm.verts, dist=1e-7)
    lo = mesh_obj('OliveLeaves', lbm, c)
    lo.data.materials.append(leaf)
    return lo


# ─────────────────────────────── room, light, camera ───────────────────────────────

def build_room(c, wallmat):
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=2.2)
    bmesh.ops.rotate(bm, verts=bm.verts, cent=(0, 0, 0), matrix=__import__('mathutils').Matrix.Rotation(math.pi / 2, 3, 'X'))
    bmesh.ops.translate(bm, verts=bm.verts, vec=(0, WALL_Y, 0.6))
    w = mesh_obj('Wall', bm, c, smooth=False)
    w.data.materials.append(wallmat)


def build_window_gobo(c, sun_dir):
    """window frame + reveal, hidden from camera, only casts the sun's shadow pattern"""
    gob = coll('Gobo', c)
    clear_coll(gob)
    d = Vector(sun_dir).normalized()
    centre = Vector((0.05, WALL_Y, 0.78)) - d * 1.6
    # local frame axes perpendicular to the sun direction
    up = Vector((0, 0, 1))
    u = d.cross(up).normalized()
    v = u.cross(d).normalized()
    win_w, win_h = 1.25, 1.55
    bars = []

    def slab(name, cu, cv, su, sv):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1.0)
        for vert in bm.verts:
            p = vert.co
            vert.co = centre + u * (cu + p.x * su) + v * (cv + p.z * sv) + d * (p.y * 0.04)
        o = mesh_obj(name, bm, gob, smooth=False)
        o.visible_camera = False
        o.visible_glossy = False
        bars.append(o)

    big = 6.0
    slab('GoboL', -win_w / 2 - big / 2, 0, big, big * 2)          # solid wall around the opening
    slab('GoboR', win_w / 2 + big / 2, 0, big, big * 2)
    slab('GoboT', 0, win_h / 2 + big / 2, win_w, big)
    slab('GoboB', 0, -win_h / 2 - big / 2, win_w, big)
    slab('MullionV', 0, 0, 0.055, win_h)                           # mullion + transoms (4 panes high)
    for t in (-0.25, 0.08, 0.40):
        slab(f'Transom{t}', 0, t * win_h, win_w, 0.04)
    return gob


def build_lights(c):
    lc = coll('Lights', c)
    clear_coll(lc)
    sun_dir = Vector((0.62, 0.78, -0.55))           # from front-left-above, onto the wall
    ld = bpy.data.lights.new('Sun', 'SUN')
    ld.energy = 4.2
    ld.angle = math.radians(1.6)
    ld.color = (1.0, 0.86, 0.70)
    s = bpy.data.objects.new('Sun', ld)
    lc.objects.link(s)
    s.rotation_euler = (-sun_dir).to_track_quat('Z', 'Y').to_euler()
    # soft sky fill from the window side and a faint warm bounce from below
    ld2 = bpy.data.lights.new('Fill', 'AREA')
    ld2.energy = 35
    ld2.size = 2.0
    ld2.color = (0.86, 0.90, 1.0)
    f = bpy.data.objects.new('Fill', ld2)
    lc.objects.link(f)
    f.location = (-1.4, -1.6, 1.4)
    f.rotation_euler = (Vector((0, 0, 0.7)) - f.location).to_track_quat('-Z', 'Y').to_euler()
    f.visible_camera = False
    ld3 = bpy.data.lights.new('Bounce', 'AREA')
    ld3.energy = 12
    ld3.size = 2.5
    ld3.color = (1.0, 0.85, 0.68)
    bo = bpy.data.objects.new('Bounce', ld3)
    lc.objects.link(bo)
    bo.location = (0.3, -1.0, -0.2)
    bo.rotation_euler = (Vector((0, 0.1, 0.7)) - bo.location).to_track_quat('-Z', 'Y').to_euler()
    bo.visible_camera = False
    build_window_gobo(lc, sun_dir)
    w = bpy.context.scene.world or bpy.data.worlds.new('World')
    bpy.context.scene.world = w
    w.use_nodes = True
    bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND')
    bg.inputs['Color'].default_value = (0.78, 0.74, 0.68, 1)
    bg.inputs['Strength'].default_value = 0.25


def build_camera(c, focus_obj=None):
    cam = bpy.data.objects.get('HeroCam')
    if not cam:
        cam = bpy.data.objects.new('HeroCam', bpy.data.cameras.new('HeroCam'))
        c.objects.link(cam)
    # headroom above the rail for the landing-page headline; sideboard edge just in frame
    cam.location = (0.0, -2.45, 0.86)
    cam.rotation_euler = (math.radians(88.5), 0, 0)
    cd = cam.data
    cd.lens = 42
    cd.dof.use_dof = True
    cd.dof.aperture_fstop = 5.6
    cd.dof.focus_distance = 2.45
    bpy.context.scene.camera = cam
    return cam


def setup_render(w=1600, h=900, samples=96):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.resolution_percentage = 100
    try:
        sc.view_settings.view_transform = 'AgX'
        sc.view_settings.look = 'AgX - Medium High Contrast'
    except TypeError:
        pass
    sc.view_settings.exposure = 0.0


def build_scene():
    root = coll('Wardrobe')
    for sub in ('Hardware', 'Bags', 'Room'):
        clear_coll(coll(sub, root))
    hw, bags, room = coll('Hardware', root), coll('Bags', root), coll('Room', root)
    brass, wall, label = mat_brass(), mat_wall(), mat_label()
    build_room(room, wall)
    build_rail(hw, brass)
    for (bid, kind, W, H, D, col, yaw), x in zip(BAGS, BAG_X):
        _, cy = build_hook(f'{bid}_Hook', x, hw, brass)
        yarn = mat_jersey(f'yarn_{bid}', col)
        seed = 3.7 * BAG_X.index(x)
        v = VARIETY[bid]
        if kind == 'bucket':
            bag_root = build_bucket(bid, W * v['sx'], H * v['sz'], D, x, cy, yarn, label, bags, seed=seed, col=col)
        else:
            bag_root = build_crossbody(bid, W * v['sx'], H * v['sz'], D, x, cy, yarn, label, bags, seed=seed,
                                       col=col, drop=v['drop'], lean=v['lean'])
        # nothing hangs dead square: a little yaw, and a roll where the weight sits off the hook
        bag_root.rotation_euler = (0, math.radians(v['roll']), math.radians(yaw))
        # ...pivoting on the hook, not on the base: keep the hang point where it was
        a = hook_contact_z() - bag_root.location.z
        r, yw = math.radians(v['roll']), math.radians(yaw)
        bag_root.location.x -= a * math.sin(r) * math.cos(yw)
        bag_root.location.y -= a * math.sin(r) * math.sin(yw)
        bag_root.location.z += a * (1 - math.cos(r))
    style = coll('Styling', root)
    clear_coll(style)
    build_console(style)
    build_vase(style, 0.93, 0.03)
    build_olive(style, (0.93, 0.03, CONSOLE_TOP + 0.27))
    build_lights(root)
    build_camera(root)
    setup_render()


def render(path, samples=256, w=2400, h=1350):
    setup_render(w, h, samples)
    bpy.context.scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


build_scene()

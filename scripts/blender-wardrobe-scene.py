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

REPO = os.environ.get('PUQITO_REPO', '/Users/andrejbetak/Documents/puqito/puqito-web')
BAG_SRC = open(os.path.join(REPO, 'scripts/blender-navy-bucket.py')).read().replace('\nbuild_all()\n', '\n')

# ───────────── layout (metres, Blender Z up, camera looks along +Y at the wall) ─────────────
WALL_Y = 0.20            # wall plane
ROD_Z, ROD_R = 1.00, 0.011
ROD_HALF = 0.82
WIRE_R = 0.0024          # S-hook wire
R1 = ROD_R + WIRE_R + 0.0006   # upper hook radius (sits on the rod)
R2 = 0.022               # lower hook radius (holds the bag)
SHANK = 0.030
BAG_X = (-0.54, -0.18, 0.18, 0.54)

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
    t.image = ns['_img']('label_fabric.png', 'sRGB')
    tone = N.new('ShaderNodeMix')
    tone.data_type, tone.blend_type = 'RGBA', 'MULTIPLY'
    tone.inputs['Factor'].default_value = 1.0
    tone.inputs[7].default_value = (0.80, 0.78, 0.74, 1)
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
    n = noise.noise(Vector((x * 7 + seed, y * 7, z * 7)))   # handmade unevenness
    rl = math.hypot(x, y) or 1.0
    x += 0.0035 * n * x / rl
    y += 0.0035 * n * y / rl
    return (x, y, z)


def warp_objects(objs, W, H, D, kind, seed, below=None):
    for o in objs:
        for v in o.data.vertices:
            if below is None or v.co.z < below:
                v.co = hang_warp(v.co, W, H, D, kind, seed)
        o.data.update()


def build_tag(name, ns, W, H, D, c, z0, lw=0.042, lh=0.027):
    """blank woven tag on the outside front (Blender -Y), dense enough to follow the warp"""
    sw = ns['s_wall'](z0 + lh / 2)
    yf = -(sw * D / 2) - 0.0036                    # just clears the displaced stitches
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


def build_bucket(bid, W, H, D, x, cy, yarn, label, c, seed=0.0):
    ns = bag_ns(W, H, D)
    body, handle, lab = ns['build_body'](c), ns['build_handle'](c), ns['build_label'](c)
    for o, nm in ((body, 'Body'), (handle, 'Handle'), (lab, 'Label')):
        o.name = f'{bid}_{nm}'
        o.data.name = o.name
    body.data.materials.append(yarn)
    handle.data.materials.append(yarn)
    lab.data.materials.append(label)
    warp_objects([body, lab], W, H, D, 'bucket', seed)
    warp_objects([handle], W, H, D, 'bucket', seed, below=H + 0.01)   # the ends tucked inside the rim
    # the handle's top pulls into a soft peak where it sits on the hook
    zs = [v.co.z for v in handle.data.vertices]
    apex = max(zs)
    for v in handle.data.vertices:
        if v.co.z > H:
            u = (v.co.z - H) / (apex - H)
            v.co.z += 0.011 * max(0.0, 1 - abs(v.co.x) / 0.06) ** 2 * u
    handle.data.update()
    subdivide_for_displacement(body)
    subdivide_for_displacement(handle)
    apex_top = max(v.co.z for v in handle.data.vertices) + DISP_SCALE * 0.25
    return place([body, handle, lab], x, cy, hook_contact_z() - apex_top, c)


def build_crossbody(bid, W, H, D, x, cy, yarn, label, c, drop=0.30, strap_r=0.0090, seed=0.0):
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
    body.data.materials.append(yarn)
    # strap: chunky flat crochet band, taut V up over the hook, rounded tip, a little uneven
    xo = s_cross(H) * W / 2 + strap_r * 0.35
    e = 0.05
    pts = [Vector((-xo, 0, H - 0.04 + 0.04 * j / 6)) for j in range(6)]
    n = 140
    k = math.sqrt(1 + e * e) - e
    for j in range(n + 1):
        s = -1 + 2 * j / n
        zz = H + drop * (1 - (math.sqrt(s * s + e * e) - e) / k)
        wob = 0.0022 * noise.noise(Vector((s * 6 + seed, 0.5, 0.2)))
        pts.append(Vector((xo * s + wob, 0.0015 * noise.noise(Vector((s * 4, seed, 1.0))), zz)))
    pts += [Vector((xo, 0, H - 0.04 * j / 6)) for j in range(1, 7)]
    strap = tube(f'{bid}_Strap', pts, strap_r, c, nr=16, uv_len=(0.01 * 4, 0.011 * 4), flat=0.5)
    strap.data.materials.append(yarn)
    lab = build_tag(f'{bid}_Label', ns, W, H, D, c, z0=H - 0.07)
    lab.data.materials.append(label)
    warp_objects([body, lab], W, H, D, 'crossbody', seed)
    warp_objects([strap], W, H, D, 'crossbody', seed, below=H + 0.01)
    subdivide_for_displacement(body)
    subdivide_for_displacement(strap)
    apex_top = max(v.co.z for v in strap.data.vertices) + DISP_SCALE * 0.25
    return place([body, strap, lab], x, cy, hook_contact_z() - apex_top, c)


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
        yarn = mat_yarn(f'yarn_{bid}', col)
        seed = 3.7 * BAG_X.index(x)
        if kind == 'bucket':
            bag_root = build_bucket(bid, W, H, D, x, cy, yarn, label, bags, seed=seed)
        else:
            bag_root = build_crossbody(bid, W, H, D, x, cy, yarn, label, bags, seed=seed)
        bag_root.rotation_euler = (0, 0, math.radians(yaw))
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

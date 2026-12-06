"""Studio product cut-outs of every bag, rendered from the wardrobe scene's bag models.

    blender -b assets/3d/src/wardrobe-scene.blend --python scripts/render-product-photos.py -- \
        --out /tmp/products [--bags mocha,red] [--height 1200] [--samples 256]

Per bag, front view, transparent background (the site's product-image contract, see js/config.js):
  <bag>.png        the bag in its own yarn colour, Puqito label
  <bag>-grey.png   the same in neutral grey yarn — the luminance source the detail page
                   tints with the chosen yarn colour (hero.js tintedUrl)
  <bag>-label.png  alpha = where the woven label is visible; the tint leaves those pixels alone
  dims.json        where the bag BODY sits in each image (fractions), for the size annotations
Everything but the bag is hidden; the scene's sun/window light is swapped for a soft
three-light studio setup. The bag keeps its hang (strap/handle pulled up into a peak) but
hangs square to the camera, as in a catalogue shot.
"""
import json
import math
import os
import sys

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def arg(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = arg('--out', '/tmp/products')
BAGS = arg('--bags', 'mocha,red,navy,denim').split(',')
HEIGHT = int(arg('--height', '1200'))
SAMPLES = int(arg('--samples', '256'))
YAW = math.radians(-7)          # a touch of turn so it reads as an object, not a flat print
GREY = (0.33, 0.33, 0.33, 1)    # linear ≈ #9C9C9C

sc = bpy.context.scene
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'METAL'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    sc.cycles.device = 'GPU'
except Exception as e:                          # noqa: BLE001
    print('GPU setup skipped:', e)
sc.render.engine = 'CYCLES'
sc.cycles.samples = SAMPLES
sc.cycles.use_denoising = True
# keep fine knit detail: denoise with albedo + normal guides, accurate prefilter
try:
    sc.cycles.denoising_input_passes = 'RGB_ALBEDO_NORMAL'
    sc.cycles.denoising_prefilter = 'ACCURATE'
except (AttributeError, TypeError):
    pass
sc.render.film_transparent = True
sc.render.use_border = False
sc.render.resolution_percentage = 100
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGBA'
sc.view_settings.view_transform = 'AgX'
try:
    sc.view_settings.look = 'AgX - Medium High Contrast'
except TypeError:
    pass

ALL = ['mocha', 'red', 'navy', 'denim']


def bag_objs(bid):
    return [o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith(bid + '_') and not o.name.endswith('_Hook')]


# hide the room, rail, styling, the scene lights; keep only what we switch on per bag
for o in bpy.data.objects:
    if o.type in ('MESH', 'CURVE', 'LIGHT'):
        o.hide_render = True

# studio: big soft key front-left-above, fill right, rim from behind; pale warm world
studio = []


def area(name, loc, size, energy, color=(1, 1, 1)):
    ld = bpy.data.lights.new(name, 'AREA')
    ld.size, ld.energy, ld.color = size, energy, color
    ob = bpy.data.objects.new(name, ld)
    ob.location = loc
    sc.collection.objects.link(ob)
    studio.append(ob)
    return ob


# real studio light: a CC0 HDRI (Poly Haven, studio_small_09) for the soft fill and believable
# reflections — the area lights below only shape it. Film is transparent, so it's never seen.
world = sc.world
WN, WL = world.node_tree.nodes, world.node_tree.links
bg = next(n for n in WN if n.type == 'BACKGROUND')
HDRI = os.path.join(os.environ.get('PUQITO_REPO', next((d for d in ([os.path.dirname(os.path.dirname(os.path.abspath(__file__)))] if '__file__' in globals() else []) + [os.getcwd(), os.path.expanduser('~/Developer/puqito-web')] if os.path.exists(os.path.join(d, 'scripts/blender-navy-bucket.py'))), os.path.expanduser('~/Developer/puqito-web'))),
                    'assets/3d/src/hdri/studio_small_09_2k.hdr')
if os.path.exists(HDRI):
    env = WN.new('ShaderNodeTexEnvironment')
    env.image = bpy.data.images.load(HDRI, check_existing=True)
    mp = WN.new('ShaderNodeMapping')
    mp.inputs['Rotation'].default_value[2] = math.radians(110)
    tc = WN.new('ShaderNodeTexCoord')
    WL.new(tc.outputs['Generated'], mp.inputs['Vector'])
    WL.new(mp.outputs['Vector'], env.inputs['Vector'])
    WL.new(env.outputs['Color'], bg.inputs['Color'])
    bg.inputs['Strength'].default_value = 0.4       # keep enough fill for shadows between the stitches
else:
    bg.inputs['Color'].default_value = (0.92, 0.89, 0.85, 1)
    bg.inputs['Strength'].default_value = 0.10

cam = bpy.data.objects.new('ProductCam', bpy.data.cameras.new('ProductCam'))
sc.collection.objects.link(cam)
cam.data.type = 'ORTHO'
sc.camera = cam


def colour_inputs(bid):
    """the yarn colour (jersey mix node, input A) and the dark gap body under the stitches"""
    m = bpy.data.materials[f'yarn_{bid}']
    mix = next(n for n in m.node_tree.nodes
               if n.type == 'MIX' and n.data_type == 'RGBA' and not n.inputs[6].is_linked and n.inputs[7].is_linked)
    gap = next(n for n in bpy.data.materials[f'gap_{bid}'].node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    return mix.inputs[6], gap.inputs['Base Color']


os.makedirs(OUT, exist_ok=True)
dpath = os.path.join(OUT, 'dims.json')
dims = json.load(open(dpath)) if os.path.exists(dpath) else {}
dg = bpy.context.evaluated_depsgraph_get()

for bid in BAGS:
    objs = bag_objs(bid)
    root = bpy.data.objects[f'{bid}_Body_root']
    saved = (root.rotation_euler.copy(), root.location.copy())
    root.rotation_euler = (0, 0, YAW)
    bpy.context.view_layer.update()
    for o in objs:
        o.hide_render = False

    # bounds of the bag (world) and of its body (stitch shell)
    pts, body = [], []
    for o in objs:
        ev = o.evaluated_get(dg)
        me = ev.to_mesh()
        for i in range(0, len(me.vertices), 3):
            p = ev.matrix_world @ me.vertices[i].co
            pts.append(p)
            if o.name.endswith('_Stitches') or o.name.endswith('_Body'):
                body.append(p)
        ev.to_mesh_clear()
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    c = (lo + hi) / 2
    w, h = hi.x - lo.x, hi.z - lo.z
    margin = 1.03                                # ~1.5 % transparent edge, like the old cut-outs
    cam.data.ortho_scale = max(w, h) * margin    # sensor fit AUTO: spans the longer side
    cam.location = (c.x, c.y - 2.0, c.z)
    cam.rotation_euler = (math.radians(90), 0, 0)
    sc.render.resolution_y = HEIGHT
    sc.render.resolution_x = max(2, round(HEIGHT * w / h / 2) * 2)

    for ob in studio:
        bpy.data.objects.remove(ob, do_unlink=True)
    studio.clear()
    # Light from the side and above so the raised loops cast soft shadows across the next row.
    key_run = 0.78                                # equal left and forward offsets give 45 degrees off camera
    key_rise = math.hypot(key_run, key_run) * math.tan(math.radians(35))
    key_energy = 30
    k = area('Key', (c.x - key_run, c.y - key_run, c.z + key_rise), 1.4, key_energy, (1.0, 0.96, 0.9))
    f = area('Fill', (c.x + 1.1, c.y - 1.2, c.z - 0.1), 1.8, 0.0, (0.92, 0.95, 1.0))
    r = area('Rim', (c.x + 0.5, c.y + 1.1, c.z + 0.6), 0.9, key_energy / 4, (1.0, 0.95, 0.88))
    for ob in (k, f, r):
        ob.rotation_euler = (c - ob.location).to_track_quat('-Z', 'Y').to_euler()

    # body box in image fractions, for the dimension annotations
    bpy.context.view_layer.update()            # camera matrix must be current for the projection
    xs, ys = [], []
    for p in body:
        v = world_to_camera_view(sc, cam, p)
        xs.append(v.x)
        ys.append(1 - v.y)
    dims[bid] = dict(left=round(min(xs), 4), right=round(max(xs), 4), top=round(min(ys), 4), bottom=round(max(ys), 4))
    json.dump(dims, open(dpath, 'w'), indent=1)

    yarn_in, gap_in = colour_inputs(bid)
    colour, gapc = tuple(yarn_in.default_value), tuple(gap_in.default_value)
    for variant, col in (('', None), ('-grey', GREY)):
        path = os.path.join(OUT, f'{bid}{variant}.png')
        if os.path.exists(path):
            continue
        if col:
            yarn_in.default_value = col
            gap_in.default_value = (col[0] * 0.55, col[1] * 0.55, col[2] * 0.55, 1)
        sc.render.filepath = path
        bpy.ops.render.render(write_still=True)
        yarn_in.default_value, gap_in.default_value = colour, gapc
        print(f'PRODUCT {bid}{variant}', flush=True)

    # label mask: only the woven tag shows (alpha), every other part of the bag is a holdout so
    # whatever covers the tag cuts it correctly. The detail page keeps these pixels untinted.
    path = os.path.join(OUT, f'{bid}-label.png')
    if not os.path.exists(path):
        samples = sc.cycles.samples
        sc.cycles.samples = 16
        for o in objs:
            o.is_holdout = not o.name.endswith('_Label')
        sc.render.filepath = path
        bpy.ops.render.render(write_still=True)
        for o in objs:
            o.is_holdout = False
        sc.cycles.samples = samples
        print(f'PRODUCT {bid}-label', flush=True)

    for o in objs:
        o.hide_render = True
    root.rotation_euler, root.location = saved
print('PRODUCTS DONE', flush=True)

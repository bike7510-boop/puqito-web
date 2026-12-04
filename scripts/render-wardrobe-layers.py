"""Render each bag as movable layers over the still hero, so the page can swing it on its hook.

    blender -b assets/3d/src/wardrobe-scene.blend --python scripts/render-wardrobe-layers.py -- \
        --out /tmp/layers [--bags navy,denim] [--frames 25] [--range 36] [--scale 0.8] [--samples 64]

  plate.png        one crop over all the bags' regions: the scene with every bag and S-hook removed
Per bag, cropped to the region the bag + its wall shadow can reach (Cycles render border),
with the OTHER bags removed, so any number of bags can move at once on the page:
  bag_NN.png       RGBA: only the bag + hook (everything else holdout, so the rail still
                   covers the back of the hook), twisted on the hook by -range..+range degrees
  shadow_NN.png    the bag invisible to the camera but still casting light/shadow
                   → shadow / plate = how much this bag darkens the wall (a multiply layer)
The page draws plate × shadow then the bag, and swings both with a 2-D rotation: the bag
about the hook's pivot on the rail, the shadow about that pivot's shadow on the wall (a swing
parallel to the wall moves the wall shadow by a pure rotation about that point).
Twist = pre-rendered frames; swing = live. crops.json holds rectangles and pivots in % of
the hero. scripts/make-layer-sheets.py packs everything for the web.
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


OUT = arg('--out', '/tmp/layers')
BAGS = arg('--bags', 'mocha,red,navy,denim').split(',')
FRAMES = int(arg('--frames', '25'))
RANGE = float(arg('--range', '36'))
SCALE = float(arg('--scale', '0.8'))           # of the 2560×1440 hero
SAMPLES = int(arg('--samples', '64'))
SWING = 7.0                                     # max swing the crop must allow for (deg)

sc = bpy.context.scene
cam = sc.camera
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'METAL'
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    sc.cycles.device = 'GPU'
except Exception as e:                          # noqa: BLE001 — CPU still works
    print('GPU setup skipped:', e)

sc.render.engine = 'CYCLES'
sc.cycles.samples = SAMPLES
sc.cycles.use_denoising = True
sc.cycles.seed = 0
sc.render.resolution_x, sc.render.resolution_y = 2560, 1440
sc.render.resolution_percentage = int(round(SCALE * 100))
sc.render.image_settings.file_format = 'PNG'
sc.render.use_border = True
sc.render.use_crop_to_border = True


def img_pct(p):
    v = world_to_camera_view(sc, cam, p)
    return v.x * 100, (1 - v.y) * 100


def bag_objs(bid):
    return [o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith(bid + '_')]


def pivot_of(bid):
    """where the S-hook rests on the rail (world)"""
    hook = bpy.data.objects[f'{bid}_Hook']
    xs = [(hook.matrix_world @ v.co).x for v in hook.data.vertices]
    rod = bpy.data.objects['Rod']
    top = max((rod.matrix_world @ v.co).z for v in rod.data.vertices)
    return Vector(((min(xs) + max(xs)) / 2, 0.0, top))


def shadow_of(p):
    """p projected along the sun onto the wall"""
    sun = bpy.data.objects['Sun']
    d = (sun.matrix_world.to_3x3() @ Vector((0, 0, -1))).normalized()
    wall_y = bpy.data.objects['Wall'].matrix_world.translation.y + \
        sum(v.co.y for v in bpy.data.objects['Wall'].data.vertices) / len(bpy.data.objects['Wall'].data.vertices)
    t = (wall_y - p.y) / d.y
    return p + d * t


def region(bid, piv):
    """image-% box the bag can reach over its twist range and swing"""
    root = bpy.data.objects[f'{bid}_Body_root']
    yaw0 = root.rotation_euler.z
    objs = bag_objs(bid)
    xs, ys = [], []
    dg = bpy.context.evaluated_depsgraph_get()
    for k in (-RANGE, -RANGE / 2, 0, RANGE / 2, RANGE):
        root.rotation_euler.z = yaw0 + math.radians(k)
        bpy.context.view_layer.update()
        for o in objs:
            ev = o.evaluated_get(dg)
            me = ev.to_mesh()
            mw = ev.matrix_world
            for i in range(0, len(me.vertices), 9):
                p = mw @ me.vertices[i].co
                for sw in (-SWING, SWING):                      # the swing, about the pivot
                    a = math.radians(sw)
                    r = p - piv
                    q = piv + Vector((r.x * math.cos(a) - r.z * math.sin(a), r.y, r.x * math.sin(a) + r.z * math.cos(a)))
                    x, y = img_pct(q)
                    xs.append(x)
                    ys.append(y)
            ev.to_mesh_clear()
    root.rotation_euler.z = yaw0
    bpy.context.view_layer.update()
    l, r, t, b = min(xs), max(xs), min(ys), max(ys)
    # the wall shadow falls right and down of the bag (sun from front-left-above)
    return dict(l=max(0.0, l - 1.5), r=min(100.0, r + 12.0), t=max(0.0, t - 1.0), b=min(100.0, b + 16.0))


RW, RH = round(2560 * SCALE), round(1440 * SCALE)


def snap(c):
    """border on whole output pixels, so every crop lines up exactly with the hero"""
    x0, x1 = math.floor(c['l'] / 100 * RW), math.ceil(c['r'] / 100 * RW)
    y0, y1 = math.floor(c['t'] / 100 * RH), math.ceil(c['b'] / 100 * RH)
    return dict(x=x0, y=y0, w=x1 - x0, h=y1 - y0)


def set_border(px):
    sc.render.border_min_x, sc.render.border_max_x = px['x'] / RW, (px['x'] + px['w']) / RW
    sc.render.border_min_y = 1 - (px['y'] + px['h']) / RH
    sc.render.border_max_y = 1 - px['y'] / RH


def shot(path, mode):
    if os.path.exists(path):
        return                                   # resumable
    sc.render.film_transparent = mode == 'bag'
    sc.render.image_settings.color_mode = 'RGBA' if mode == 'bag' else 'RGB'
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)


os.makedirs(OUT, exist_ok=True)
jpath = os.path.join(OUT, 'crops.json')
meta = json.load(open(jpath)) if os.path.exists(jpath) else {}
meta['size'] = [RW, RH]
others = [o for o in bpy.data.objects if o.type in ('MESH', 'CURVE')]
ALL = ['mocha', 'red', 'navy', 'denim']
regions = {}
for bid in ALL:
    piv = pivot_of(bid)
    regions[bid] = (snap(region(bid, piv)), piv)


def hide(bids, on):
    for b in bids:
        for o in bag_objs(b):
            o.hide_render = on


# one plate for everything: no bags, no hooks
u = [r for r, _ in regions.values()]
plate = dict(x=min(r['x'] for r in u), y=min(r['y'] for r in u))
plate.update(w=max(r['x'] + r['w'] for r in u) - plate['x'], h=max(r['y'] + r['h'] for r in u) - plate['y'])
meta['plate'] = plate
json.dump(meta, open(jpath, 'w'), indent=1)
set_border(plate)
hide(ALL, True)
shot(os.path.join(OUT, 'plate.png'), 'plate')
hide(ALL, False)

for bid in BAGS:
    objs = bag_objs(bid)
    root = bpy.data.objects[f'{bid}_Body_root']
    yaw0 = root.rotation_euler.z
    px, piv = regions[bid]
    meta[bid] = dict(px, frames=FRAMES, range=RANGE,  # x, y, w, h = the region (px)
                     pivot=[round(v / 100 * n, 2) for v, n in zip(img_pct(piv), (RW, RH))],
                     shadow_pivot=[round(v / 100 * n, 2) for v, n in zip(img_pct(shadow_of(piv)), (RW, RH))])
    json.dump(meta, open(jpath, 'w'), indent=1)
    set_border(px)
    d = os.path.join(OUT, bid)
    os.makedirs(d, exist_ok=True)
    rest = [b for b in ALL if b != bid]
    hide(rest, True)
    for k in range(FRAMES):
        root.rotation_euler.z = yaw0 + math.radians(-RANGE + 2 * RANGE * k / (FRAMES - 1))
        # shadow: the bag still blocks the sun and bounces light, the camera just doesn't see it
        for o in objs:
            o.visible_camera = False
        shot(os.path.join(d, f'shadow_{k:02d}.png'), 'shadow')
        for o in objs:
            o.visible_camera = True
        # the bag alone; the rest of the scene still lights it and covers it where it should
        for o in others:
            if o not in objs:
                o.is_holdout = True
        shot(os.path.join(d, f'bag_{k:02d}.png'), 'bag')
        for o in others:
            o.is_holdout = False
        print(f'LAYER {bid} {k + 1}/{FRAMES}', flush=True)
    hide(rest, False)
    root.rotation_euler.z = yaw0
print('LAYERS DONE', flush=True)

"""Editorial close-ups for the Story and Craft pages, from the wardrobe scene (same bags, same
window light) — so every picture on the site shows the real modelled product, nothing invented.

    blender -b assets/3d/src/wardrobe-scene.blend --python scripts/render-page-images.py -- \
        --out /tmp/pages [--only story|yarn] [--samples 256] [--scale 1.0]

  story.png  portrait 4:5 — the red crossbody on its hook, wall shadow, shallow depth of field
  yarn.png   landscape 4:3 macro — chunky stitches + the woven Puqito label (mocha crossbody)

Deliberately NOT rendered: per-stitch / per-strap pictures — only one stitch and two strap
types are modelled, so those would show techniques that don't exist. Use real photos there.
"""
import math
import os
import sys

import bpy
from mathutils import Vector

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def arg(name, default):
    return argv[argv.index(name) + 1] if name in argv else default


OUT = arg('--out', '/tmp/pages')
ONLY = arg('--only', None)
SAMPLES = int(arg('--samples', '256'))
SCALE = float(arg('--scale', '1.0'))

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
sc.render.use_border = False
sc.render.film_transparent = False
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGB'
sc.render.resolution_percentage = int(round(SCALE * 100))
dg = bpy.context.evaluated_depsgraph_get()


def bounds(name):
    o = bpy.data.objects[name]
    ev = o.evaluated_get(dg)
    me = ev.to_mesh()
    pts = [ev.matrix_world @ v.co for v in me.vertices]
    ev.to_mesh_clear()
    lo = Vector((min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)))
    hi = Vector((max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts)))
    return lo, hi


def camera(name, loc, target, lens, fstop, focus):
    cam = bpy.data.objects.get(name) or bpy.data.objects.new(name, bpy.data.cameras.new(name))
    if cam.name not in sc.collection.objects:
        sc.collection.objects.link(cam)
    cam.location = loc
    cam.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    cam.data.lens = lens
    cam.data.dof.use_dof = True
    cam.data.dof.aperture_fstop = fstop
    cam.data.dof.focus_distance = focus
    return cam


def shot(name, cam, w, h):
    path = os.path.join(OUT, f'{name}.png')
    if os.path.exists(path):
        return
    sc.camera = cam
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print(f'PAGE {name}', flush=True)


os.makedirs(OUT, exist_ok=True)

if ONLY in (None, 'story'):
    # the red crossbody from slightly left and below: hook, strap rising to the rail, its shadow
    lo, hi = bounds('red_Stitches')
    body = (lo + hi) / 2
    hook_lo, hook_hi = bounds('red_Hook')
    top = hook_hi.z + 0.02
    target = Vector((body.x + 0.02, body.y, (top + lo.z) / 2))     # hook to base, centred
    loc = Vector((body.x - 0.40, body.y - 1.55, target.z - 0.06))
    focus = (Vector((body.x, body.y, body.z)) - loc).length
    cam = camera('StoryCam', loc, target, 62, 2.4, focus)
    shot('story', cam, 1200, 1500)

if ONLY in (None, 'yarn'):
    # macro on the mocha crossbody: label + chunky stitches, focus on the label
    lo, hi = bounds('mocha_Label')
    lab = (lo + hi) / 2
    # from the side, so the window light rakes across the stitches; label in focus, the rest falls off
    loc = Vector((lab.x - 0.36, lab.y - 0.50, lab.z + 0.12))
    cam = camera('YarnCam', loc, lab + Vector((0.04, 0, -0.02)), 90, 2.0, (lab - loc).length)
    shot('yarn', cam, 1600, 1200)

print('PAGES DONE', flush=True)

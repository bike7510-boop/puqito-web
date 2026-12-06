---
name: puqito-blender-lookdev
description: Photoreal look-dev of Puqito's crocheted bag renders in Blender 5.3 Cycles — matching one static shot to reference photos or a phone video of a real bag (stitch geometry, jersey-yarn shading, braided handle, body shape, colour, lighting), then rolling the approved look out to product photos, hero and swing layers. Use whenever the user asks to make the bag renders more realistic, compares a render with a photo/video, sends footage of a real bag, or wants to tune stitches, yarn, handle, shape or colour of a bag model — even if they just say "render to podľa fotky" or "uško je zlé".
---

# Puqito bag look-dev

The renders are the shop's product imagery, so they must read as the real hand-made bag, not CG.
Generic Blender know-how lives in the user-level skills `blender-core` (5.x API, CLI), `blender-pbr-materials`,
`blender-lighting-lookdev`, `blender-rendering`, `blender-hair-grooming`, `blender-geometry-nodes`,
`blender-asset-qa` and `reference-look-calibration`; load them as needed. This skill holds what is
specific to Puqito. Research behind it: `docs/strategy/2026-12-06-blender-crochet-render-research.md`.

## Rules
- **One static shot first.** Iterate on a single bag/angle (Navy Bucket front) until the user approves.
  Only then merge parameters into the repo scripts and re-render other bags, product photos, hero and
  swing layers (`render-product-photos.py`, `render-wardrobe-layers.py`, `make-layer-sheets.py`).
- **References are references.** Photos in `assets/3d/src/reference/stand-in-photos/` are another brand
  (adolphinata) — use for look only, never show their branding on the site. Prefer the owner's own bag
  photos/video once they exist; then the render can be shown next to the real thing.
- Work on scratch copies in the session scratchpad (`lookdev/scene-vNx.py`), never edit the repo scripts
  mid-loop. Name variants v5d, v5e…; record what changed per variant.
- Show the user **two columns only — reference | newest render** (rows: whole bag, stitch macro, handle).
  Mixing older variants in caused confusion ("the second bag still has a pointy handle" was the old one).
- Measure, don't eyeball: median sRGB of the bag mask vs reference, width/height ratio, stitch pitch.
- Video/photo files of the real bag are never committed (large, private).

## Pipeline
Scripts (repo root `~/Developer/puqito-web`):
- `scripts/blender-navy-bucket.py` — body profile (`s_wall`), label; exec'd by the scene via `BAG_SRC`.
- `scripts/blender-wardrobe-scene.py` — `build_stitches` (knob + leg capsules per stitch), `braid_along`
  (handle braid, `spiral` param), `build_bucket` (handle arch), yarn/gap materials, fuzz.
- `scripts/render-product-photos.py --bags navy --height 2400 --samples 384`.

Loop per variant:
```sh
export PUQITO_REPO=$HOME/Developer/puqito-web   # needed: exec'd scripts see the caller's __file__
blender -b --python-exit-code 1 --python build.py   > build.log 2>&1   # exec scene-vNx.py + save_as_mainfile
blender -b out.blend --python-exit-code 1 --python $PUQITO_REPO/scripts/render-product-photos.py -- --bags navy --height 2400 --samples 384
```
Without `--python-exit-code 1` Blender exits 0 on a Python error — always check `build.log`.
Draft at 50 % / 32–64 samples; finals 256–512 samples, adaptive threshold 0.005–0.015, OIDN with albedo+normal.

## What the loop has learned (2026-12-06)
| Variant | Result |
|---|---|
| v5a | darker navy `#1E2140`, darker gaps, smaller knobs → colour/shape better |
| v5b | knit bump + "fold" bump layer, split braid strands → **knob shape closest to the photo**, but rows drift into diagonals; handle wide, scaly, pointy (`_peak`) |
| v5c | narrow stitch, `lean 0.06`, `#1B1A36`, flare, round symmetric handle (no `_peak`), 2-column herringbone braid → **handle approved direction**; stitches stacked into vertical "corduroy" columns with deep gaps; flare barely visible |
Next (v5d): v5b knob shape + **alternating half-stitch row offset** (`(k % 2) * 0.5` + tiny jitter, not
cumulative `k*lean`), wider knobs (~0.95·pitch) to close column gaps, stronger flare, keep v5c handle.
Reference median ≈ sRGB (23,21,31); v5c (29,29,39). Reference W/H ≈ 0.91, v5c 0.74.

### Swatch test (2026-12-06, `scratchpad/swatch/swatch.py`)
- A continuous yarn path per row (legs dive behind the parent top chain) + flat-tape sweep with tape UVs
  immediately reads as real interlocked yarn instead of beads. But the first path shape gave
  **knit-like V columns with see-through holes**; the reference shows tight round knobs, no holes,
  strong fuzz. Next: shorter row height vs tape (H≈0.011), fatter rolled tape (≈7.5 × 5.5 mm),
  legs closing into a knob, then sparse fuzz.
- Poly Haven `cotton_jersey` (tile 263.6 mm) is invisible at bag scale — fuzz and per-stitch tone
  variation matter more than the knit grain.
- Light rig key 260 W / fill 70 W / rim 120 W at ~1 m needs **exposure ≈ −4 EV** (AgX) for navy;
  at 0 EV navy renders pale lavender. Calibrate exposure on a known swatch, not by eye.
- 5.x Mix node: link by identifier (`A_Color`, `B_Color`, `Result_Color`), names are ambiguous.

### Breakthrough: stitch material scanned from the owner's photos (2026-12-06)
Procedural stitch geometry (swatch v1–v8) never looked real. What works: **photometric stereo from
the owner's photos** of the real bag (IMG_0353–0359: same framing, one lamp moved around).
Pipeline in `scripts/scan/` (needs the scratchpad venv: numpy + opencv-python-headless + pillow):
1. `align.py` — SIFT homography at 1/4 res + ECC refinement on gradient magnitude at 1/2 res.
2. `photometric_stereo.py` — bag mask (purple hue), low-freq "dome" normals from the silhouette,
   per-image light vector fit on blurred intensity, weighted per-pixel PS (drops shadow/specular sample).
3. `make_maps.py` — crop the front body, high-pass normals (σ 90 px), Frankot–Chellappa height,
   albedo from ρ. Scale: **87 px per stitch at half res = 8.7 px/mm** (owner gauge 10 st/10 cm).
4. `render_plane_test.py` — plane with the maps (adaptive subdiv, displacement 2.2 mm, normal map,
   sheen tinted with the yarn colour) lit from the photo's light direction; compare medians.
Result: render matches the photo crop closely and relights correctly (`assets/3d/src/reference/puqito/scan/`,
gitignored — derived from private photos). Weak spot: no strong light from the left in the set →
slight streaks when lit from the left; a re-shoot with 8 even directions on a tripod would fix it.
Real stitch look (in the round, both loops): two wide flat ribbon bands per stitch lying diagonally
(~35°, upper-left→lower-right), shingled, sharp fold edge, curled cut edge, small dark slit at the end.

## Realism recipe (starting values, from research)
- **Stitch structure beats shading.** Real single crochet: each stitch's loop goes under both top legs of
  the parent stitch; front shows a small V/bump, rows sit offset by the attachment. If capsules keep
  looking like beads, build a swatch (8 × 4 stitches) with a continuous yarn path through the parent
  loops, check it front/back/top with a matte material, then map tiles onto the body by arc length
  (`pitch = C(v)/N`). Guo 2020 "Representing Crochet with Stitch Meshes" has the sc tile diagram.
- **T-shirt yarn = rolled jersey strip:** flattened, asymmetric profile with slow irregular roll and
  occasional exposed cut edge; 12–16 profile verts. Knit-grain detail aligned to the tape UV
  (Poly Haven `cotton_jersey`, CC0; data maps Non-Color, OpenGL normal), bump 0.02–0.08 mm.
- **Principled:** roughness 0.65–0.85, IOR 1.5, Sheen Weight 0.12–0.30, Sheen Roughness 0.5–0.8,
  metallic/coat/transmission 0; optional SSS 0.02–0.05 at 0.2–0.5 mm for pale yarns. Small colour and
  roughness variation along the tape and per stitch.
- **Fuzz:** sparse — hair curves 0.2–0.7 mm long, 5–12 µm root radius, ~1–5 flyaways/cm², biased to edges.
- **Displacement:** bump for full shots; 0.05–0.15 mm true displacement only for macros
  (5.3: `use_adaptive_subdivision` on the Subsurf modifier, `adaptive_pixel_size` 1–2,
  `material.displacement_method = 'BOTH'`).
- **Light/camera:** 85 mm (36 mm sensor) ~1 m from a 30 cm bag, f/8–11 (DOF off for geometry checks);
  key softbox 0.8 × 1.2 m, 35–55° off axis, 25–45° up; fill 1–2 stops lower; rear strip for braid
  separation; studio HDRI (`studio_small_03/09`) at 0.1–0.25; bag rests on a matte sweep for contact
  shadow. AgX (or Khronos PBR Neutral for catalogue colour), 0 EV, compare 10/50/90 luminance percentiles.

## Working from a phone video of the real bag
`ffmpeg` is installed (Homebrew). Rank sharp frames, then extract per angle:
```sh
ffmpeg -hide_banner -loglevel error -i bag.mov -vf 'format=yuv420p,blurdetect,metadata=print:key=lavfi.blur:file=-' -an -f null - |
  awk '/^frame:/{n=$1;sub(/^frame:/,"",n);t=$3;sub(/^pts_time:/,"",t)} /^lavfi.blur=/{split($0,a,"=");if(a[2]+0>0)print a[2],n,t}' | sort -n | head -15
ffmpeg -i bag.mov -vf 'select=eq(n\,123)' -frames:v 1 frame-123.png      # lower blur = sharper
```
Pick one sharp frame per angle (front, 3/4, side, top/rim, handle side, base, stitch macro). Put frames in
the scratchpad, not the repo. Use video for shape, flare, handle cross-section and drape; ask for sharp
stills for stitch texture. Photogrammetry/splats (RealityScan, Polycam, COLMAP) are only worth it for
pose/silhouette — repetitive stitches and fuzz don't reconstruct; keep the procedural model.

## Done when
The user approves the static shot side by side with the reference; then parameters are merged into the
repo scripts, all bags re-rendered, site images regenerated (WebP), and a commit is proposed (ask first).

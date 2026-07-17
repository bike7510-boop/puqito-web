# Architecture

## Mesh System

Instead of animating thousands of particles (which creates gaps), the bag texture is mapped onto a deformable grid: PixiJS `SimplePlane` with `settings.mesh.vx × vy` vertices (default 40×30). We move vertices; the GPU interpolates texture between them, keeping the surface smooth, full-resolution, and gapless even during animation.

### Texture Layers

Each bag has three textures:

1. **colorTex** — original photo
2. **lumaTex** — luminance-only (greyscale), used for yarn recoloring
3. **alpha** — downsampled alpha mask for edge detection (determines which vertices can flex/wave)

### Defringe
PNG edges often have semi-transparent fringes that create grey halos in WebGL. We pre-process edges by blending them with the background color during mesh creation, eliminating artifacts.

## Mesh Lifecycle (hero.js)

1. **prep(bag)** — Load image and create textures:
   - `colorTex` — original photo
   - `lumaTex` — greyscale (for recoloring)
   - `alpha` — downsampled alpha map

2. **buildMeta(bag)** — For each vertex, compute:
   - `rest` — resting position in texture coordinates
   - `flex` — whether vertex is on silhouette edge (can wave)
   - `strap` — whether vertex belongs to strap (swings more)
   - `hangY` — topmost silhouette point = suspension point (where bag hangs from)

3. **update()** — Every frame:
   - Recalculate vertex positions based on physics (below)
   - Update mesh position buffer
   - Re-apply tint/color if yarn color changed

## Yarn Recoloring

Luminance tinting preserves stitch shading while changing yarn color:

- For each color swatch, we apply `plane.tint` (color multiplication) to `lumaTex`
- "Original" uses `colorTex` directly (no tint)
- Result: same bag silhouette, different yarn color, stitches still shaded

**Limitation:** recoloring uses `getImageData()` to analyze pixels, which requires CORS and a local server (not `file://`). Without a server, the feature degrades gracefully—bags display, colors work via CSS only.

## Physics

All calculations are **frame-rate independent** using delta-time normalization: `s = dt * 60` (scaling factor).

### Swing (Pendulum)
- Bag hangs from `hangY` (top silhouette point)
- Angle `theta` springs toward zero (gravity)
- Damping factor `damp` controls decay
- `arrival` impulse applies when bag enters
- `maxAngle` hard-stops rotation to prevent off-frame
- `idle` subtle continuous rocking when at rest
- `mobileScale` reduces swing on touch devices to keep bag in frame

### Squash & Bounce
- Scalar `squash` (resting = 1.0)
- On click or yarn/size change: impulse deforms bag vertically
- `spring` and `damp` control oscillation
- `widen` spreads bag horizontally during compression (elastic effect)

### Wave (Flag Effect)
- On impact: stores contact point `wave.cx`
- Transverse wave propagates from contact point
- Amplitude increases with distance from impact
- `speed`, `freq`, `decay`, `life` parameters control wave shape and fade

### Edge Breathing
- Gentle continuous movement on `flex`/`strap` vertices (silhouette edges)
- Main body stays still
- Creates subtle life without distraction

### Entry Animation (Arrival)
- When swapping bags: new bag springs in from side (`posX`)
- Combined with swing impulse for dynamic entrance

### Detail Transition (Fade + Slide-Up)
- "View details" button triggers smooth CSS animation
- Hero fades out and slides up
- Detail overlay fades in from bottom
- Navbar stays visible throughout

## Positioning & Scaling

- `plane.pivot` — suspension point (top, center)
- `plane.scale` = `baseScale × sizeCur × squash` (compound scaling)
- `plane.y` — vertical centering in hero section
- Mesh rotates around `hangY` during swing

### UI Overlays

Color swatches (left-center) and size buttons (bottom-left) are **fixed in CSS**, not attached to the mesh. This keeps them stable while the bag swings and simplifies layout.

## Tuning Parameters (config.js → PUQITO.settings)

All values are safe to tweak live in the browser console (e.g., `PUQITO.settings.swing.arrival = 0.06`).

| Category | Key | Purpose |
|----------|-----|---------|
| (global) | `rate` | EUR → CZK exchange rate |
| (global) | `sizes` | [S, M, L] scale multipliers |
| mesh | `vx`, `vy` | vertex grid resolution (default 40×30) |
| **swing** | `arrival` | entry impulse strength |
| | `gravity` | spring stiffness toward upright (larger = faster oscillation) |
| | `damp` | damping factor (closer to 1 = longer swing) |
| | `idle` | continuous subtle rocking amplitude |
| | `maxAngle` | hard angle limit (prevents off-frame) |
| | `mobileScale` | swing reduction on touch devices |
| **wave** | `amp` | wave amplitude |
| | `speed` | wave propagation speed |
| | `freq` | wavelength (oscillations per length) |
| | `decay` | exponential fade rate |
| | `life` | max wave duration (seconds) |
| **squash** | `impulse` | deformation strength on impact/change |
| | `spring` | bounce stiffness |
| | `damp` | bounce damping |
| | `widen` | horizontal expansion during squash |
| **dive** | `duration` | fade+slide-up animation length (s) |
| | `zoom` | scale factor toward detail |
| | `drop` | vertical offset during transition |

## Module Overview

### hero.js
- PixiJS Application setup (WebGL stage)
- Mesh creation and animation loop
- Swing, wave, squash physics
- Yarn color tinting
- Navigation (keyboard/touch/arrows)
- Detail transition (fade + slide-up)

### shop.js
- Sidebar filter logic (Type, Color, Sort)
- Product grid rendering
- Currency-aware pricing
- Click handlers for detail overlay

### pages.js
- Page navigation (Our Story, Help, etc.)
- FAQ accordion
- Static page content (Privacy, Terms, Shipping)

### cart.js
- localStorage persistence
- Cart drawer UI (add/remove/quantity)
- CustomEvent dispatching ('cart-changed')
- Cart badge rendering
- Shoptet checkout redirect chain

### i18n.js
- Language strings (EN/SK/CZ)
- Shop filter labels
- Page content
- Currency formatting

### config.js
- Product array (bags)
- Yarn color palette
- Shoptet store URL and product GUIDs
- Physics/motion tuning parameters

## Data Flow

```
Product Selection
  ↓
hero.js: prep() + buildMeta() + animate loop
  ↓
User clicks "View details" (Escape or detail overlay → slide-up transition)
  ↓
Detail Overlay: loads spec (desc, dims, material)
  ↓
User selects size & yarn color, clicks "Add to cart"
  ↓
cart.js: add() → save to localStorage → dispatch 'cart-changed'
  ↓
Cart drawer updates (badge, item list, total)
  ↓
User clicks "Checkout" → cart.js chains Shoptet add-to-cart redirects
  ↓
Shoptet: pre-filled cart, user completes checkout
```

## Known Limitations & Future Work

- No WebGL fallback (static image on old browsers)
- Yarn recoloring requires CORS + local server (canvas pixel reading)
- Shoptet GUIDs must be manually set in `config.js`
- No product variants (size/color only)

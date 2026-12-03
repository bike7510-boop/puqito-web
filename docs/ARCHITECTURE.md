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

- **Color swatches** — fixed right side, above the right arrow (`#palette`, right-aligned column)
- **Size buttons (S/M/L)** — fixed bottom-right, below the product name/price
- **Product meta** (name, price, count) — fixed bottom-right, above size buttons

All overlays are **CSS-positioned**, not attached to the mesh. This keeps them stable while the bag swings.

### Size-Based Pricing

Price is calculated per size using `settings.sizes` multipliers:
```js
sizedPrice(baseEur) = Math.round(baseEur * settings.sizes[sizeIdx])
```
- S = `baseEur × 0.82`
- M = `baseEur × 1.0` (base price)
- L = `baseEur × 1.18`

### Bottom-Anchored Scaling

When size changes, the **bottom of the bag stays fixed** and the bag grows upward:
```js
yBase = sh*0.5 + baseScale*texH*0.5 - (texH - Hy)*eff
```
This replaces the previous center-anchored formula (`sh*0.5 - (texH*0.5 - Hy)*eff`).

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
- Navigation (keyboard/touch/arrows), with `role="radiogroup"`/`role="radio"` + arrow-key support on the size and color pickers
- Detail transition (fade + slide-up), reachable both from the hero ("View details") and from the shop grid — both paths share the same `diving` state, so Escape and the fade-back-in always behave the same regardless of entry point
- Single `sizeIdx` shared between the hero size pills and the detail-page size pills (`setSizeIdx()`), so the displayed price always matches what gets added to the cart
- Failed product images (`img.onerror`) are skipped when cycling bags; if every image fails, the hero degrades to the static single-image fallback instead of showing a blank stage
- Language preference persists to `localStorage` (`puqito_lang`) and is restored on load
- Dispatches `lang-changed` and `currency-changed` on `document` (see **State & Events** below)

### shop.js
- Sidebar filter logic (Type, Color, Sort) — filtered list is computed once (`filtered()`) and shared by the grid render and the mobile item-count label
- Product grid rendering — Roman numerals are keyed to each bag's original index (`bag._i`), so sorting/filtering never relabels a bag
- Filter/sort button labels and "All" pulled from `PUQITO.i18n` (`filterAll`, `sortDefault`, etc.) instead of being hardcoded
- Re-renders on `currency-changed` (prices) and `lang-changed` (labels), only while the shop page is open
- Click handlers for detail overlay

### pages.js
- Mobile menu (burger) — `PUQITO.mobileMenu.open/close`, registered with the overlay stack
- URL routing (hash): `#shop`, `#craft`, `#story`, `#help`, `#privacy`, `#terms`, `#shipping`, and `#bag/<bagId>` / `#shop/<bagId>` for the product detail over the hero / the shop. `PUQITO.router.sync()` records a new history entry after a UI open; `PUQITO.router.close()` closes the top routed layer (history.back() when the previous entry is exactly the view underneath, else replaceState). Back/Forward, typed URLs and deep links are applied by `apply()`; hashes that aren't routes (e.g. a Shoptet theme's skip link) are ignored. The cart drawer and mobile menu are deliberately not routed. Hash URLs work on the Shoptet homepage because the hash never reaches the server — but they are not indexable as separate pages (see SEO).
- Page navigation (Our Story, Help, Craft, etc.) — `open()` also closes the product detail overlay if one is showing, so navigating away from a detail view via the navbar doesn't leave it stacked underneath the new page
- FAQ accordion — toggles `aria-expanded` on the trigger button alongside the open/closed class
- Static page content (Privacy, Terms, Shipping)

### cart.js
- localStorage persistence — loaded items are validated (`Array.isArray` + shape check) and malformed/corrupted data is dropped rather than crashing the checkout button
- Cart drawer UI (add/remove/quantity) — rows are built with `createElement`/`textContent`, never `innerHTML`, since item fields (bag name, image) come from user-writable `localStorage` and must not be treated as trusted markup
- CustomEvent dispatching ('cart-changed'); also listens for `currency-changed` to re-render prices instead of polling the DOM
- Cart badge rendering, with a spring-pop animation (`.pop` class, re-triggered via forced reflow) whenever the item count increases
- Checkout button is `disabled` (and visually muted) whenever the cart is empty
- Shoptet checkout redirect chain — opens with `noopener`; does **not** currently pass size/color to Shoptet (see Known Limitations)

### i18n.js
- Language strings (EN/SK/CZ) — all three blocks carry the same 101 keys
- `data-i18n="key"` sets an element's text; `data-i18n-aria="key"` sets its `aria-label` (icon buttons, radiogroups). Text next to an icon must be wrapped in its own `<span data-i18n>` — translating the button itself would wipe the `<svg>`
- Counts use `Intl.PluralRules` with `itemsOne` / `itemsFew` / `itemsMany` (SK/CZ need three forms: 1 kabelka · 2–4 kabelky · 5+ kabeliek/kabelek)
- Deliberately English in all languages: the "Made for your moments." slogan, product names/copy and yarn colour names from `config.js`, and the legal pages' body text
- Shop filter labels (`filters`, `filterType`, `filterAll`, `sortPriceAsc`, …) — actually consumed by shop.js
- Craft page copy (`craftYarnH`, `craftStitchIntro`, `craftNoBags`, …) — consumed by craft.js and `index.html`'s `data-i18n` attributes
- Page content
- Currency formatting
- Only `storyH2`, `craftYarnIntro`, and `craftStrapIntro` are applied via `innerHTML` (they contain `<br>`/`<strong>`); every other `data-i18n` key is applied via `textContent` to avoid an HTML-injection surface (see hero.js's `HTML_I18N_KEYS` allowlist)

### craft.js
- Renders the Craft page (yarn info, stitch patterns, strap styles)
- Reads `PUQITO.yarn`, `PUQITO.stitches`, `PUQITO.straps` from config.js
- Generates quality cards, stitch cards (with bag assignments), strap cards (with shoulder/crossbody variants)
- Card chrome (headings, "Not yet assigned to a bag", Crossbody/Shoulder pill labels) is translated via `PUQITO.i18n`; re-renders on `lang-changed` (also exposed as `window._craftRender`)
- The underlying product content itself (stitch/strap descriptions, yarn quality blurbs in config.js) is still English-only — see Known Limitations

### config.js
- Product array (bags) — includes `stitching`, `stitchingDesc`, `strap`, `strapDesc` per bag
- Yarn color palette
- Stitch patterns (`PUQITO.stitches`) — id, name, desc, bag assignments
- Strap styles (`PUQITO.straps`) — id, name, desc, variants (shoulder/crossbody)
- Yarn/material info (`PUQITO.yarn`) — quality cards for Craft page
- Shoptet store URL, cart path and product/variant codes (`shoptetCodes`, `PUQITO.shoptetCode`)
- Physics/motion tuning parameters
- `PUQITO.currentCurrency` — single source of truth for the active currency, and `PUQITO.fmtPrice()` reads from it (previously each of hero.js/cart.js/shop.js parsed the `#curLbl` DOM text independently, which produced three slightly different price formats)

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

## State & Events

Cross-module state that used to be re-derived independently in each file now lives in one place and is pushed out via `document`-level `CustomEvent`s:

| State | Owner | Event | Consumers |
|---|---|---|---|
| Current language | hero.js (`applyLang`) | `lang-changed` | shop.js (re-render filter labels), craft.js (re-render card chrome) |
| Current currency | config.js (`PUQITO.currentCurrency`), set by hero.js (`applyCur`) | `currency-changed` | cart.js (re-render drawer), shop.js (re-render grid prices) |
| Cart contents | cart.js (`PUQITO.cart`) | `cart-changed` | cart.js itself (badge + drawer) |
| Overlay stack (pages, detail, drawer, mobile menu) | a11y.js (`PUQITO.a11y`) | `overlay-changed` (`{open, top}`) | hero.js (pauses PixiJS rendering while covered) |

This replaced an earlier approach where cart.js and shop.js each ran a `MutationObserver` on `#curLbl`'s text content to detect currency switches, and `PUQITO.fmtPrice()` re-parsed that same DOM text on every call.

## Accessibility

- Size pickers (hero + detail overlay) and the yarn color swatches use `role="radiogroup"`/`role="radio"` with `aria-checked`, `tabindex="0"`, and arrow-key/Enter/Space handling (`wireRadioGroup()` in hero.js) — previously these were plain unlabelled/non-focusable `<div>`s.
- The topbar marquee respects `prefers-reduced-motion` (animation disabled, falls back to a scrollable strip); duplicate marquee copies are `aria-hidden`.
- The third-party PixiJS `<script>` tag is pinned with Subresource Integrity (`integrity`/`crossorigin`).
- Cart drawer rows are rendered via DOM APIs, not `innerHTML`, since row data comes from `localStorage` (see cart.js above).
- A single visually-hidden `<h1>` anchors the page; secondary pages use `<h2>` for their headings.
- **Overlay stack (`js/a11y.js`, `PUQITO.a11y`)** — every overlay calls `A.register(el, {keep, initial})` once, then `A.opened(el, closeFn)` / `A.closed(el)`. The stack moves focus into the overlay (`initial` selector, else first focusable) and back to the opener on close; makes every other top-level child of `#puqito` `inert` except the overlay and its `keep` ids (pages/detail/menu keep `topbar`+`nav`, the drawer keeps `cart-overlay`); keeps closed overlays `inert` (the off-screen drawer is not Tab-reachable); and owns Escape (closes the top overlay only). Opening an overlay without `A.opened` breaks all of this — always go through it.
- Cart drawer and product detail are `role="dialog" aria-modal="true"`; pages are labelled `role="region"`s; dropdown/burger/shop-filter toggles expose `aria-expanded`; language, currency and shop filters use `aria-pressed`.
- Shop cards are `role="button"` with `tabindex="0"`, Enter/Space and an accessible name ("Navy Bucket, €78"); re-renders (filters, currency, cart rows) put focus back on the equivalent control.
- The cart button's name includes the count, and adding to cart is announced via a polite live region (`A.announce`).
- `:focus-visible` shows a 2px `--ink` outline everywhere inside `#puqito`.
- `--muted` is `#6F5F4C` (4.5:1 on `--bg`, 5.1:1 on `--paper`, WCAG AA); the original `#A28F77` was 2.3:1.
- `prefers-reduced-motion`: the hero bag hangs still (no idle swing, edge breathing, arrival slide/wobble, tap ripple), overlays appear without slide/scale, the loader shimmer stops. PixiJS stops rendering while any overlay covers the hero.

## Motion / Micro-interactions

Beyond the hero's physics, small CSS-driven interactions were added for overall polish (all following a soft "ease-out" or gentle spring-overshoot curve to stay consistent with the handmade/premium brand feel, not a snappy/playful one):

- Nav links: underline sweeps in from the left on hover instead of a flat opacity dim.
- Language/currency dropdown menus: fade + scale in instead of an instant `display` toggle.
- Chevron arrows: icon nudges a couple pixels in the direction of travel on hover.
- Size pills / swatches: hover lift and a springy overshoot on the swatches; a pressed/active state on click.
- Cart badge + icon: a spring-pop / bump animation plays when an item is added (triggered off the real count increase in `renderBadge()`, not decoratively on every render).
- Hero name/price/count: fades out and back in when switching bags via the arrows, instead of the text snapping instantly.

## Prototypes / Concept Explorations

### Wardrobe homepage (`mockup-wardrobe.html`)

Standalone, not linked from `index.html` or any production page — a comparison prototype for a possible hero replacement: bags hang on a rail, turned edge-on at rest (`rotateY(var(--rest))`, ~78°), and "picking" one turns it to face forward, grows it, and centers it via a GSAP timeline (`back.out` easing — real overshoot, not hand-tuned keyframes).

- Rail is draggable (GSAP Draggable + InertiaPlugin, loaded from cdnjs with SRI) — throwing it glides toward whichever bag the velocity was headed for via Draggable's `snap` + inertia, not just the nearest one at release.
- Ambient motion (hanger sway, a breathing pulse on the active bag, cursor-tilt) is deliberately split across separate elements/properties so GSAP tweens and CSS animations never fight over the same `transform`.
- **Multi-angle photo test (Navy Bucket only):** a flat photo rotated in CSS skews instead of turning and vanishes to a line near 90°. Tested replacing that with AI-generated angle photos (Gemini, prompts in `assets/bags/gemini-prompt-navy-*deg.txt`) swapped in by rotation threshold instead of skewing one photo across the whole turn. A 45° generation held up well (`assets/bags/navy-45.png`, chroma-keyed to transparent from the raw `Navy_45.jpg`); a ~78° near-edge-on attempt failed twice specifically on the handle geometry, so that range still falls back to a flat color sliver rather than a photo. Only Navy has this (`BAGS[i].angles`/`edgeColor` in the mockup's data) — the other three bags use the single-image behavior.
- Full design-direction write-up (the idea, what's built, the photo-test results, open decisions, recommended next step): https://claude.ai/code/artifact/c7b46fd7-5dac-43a3-b169-fce7f4992599

**Open decisions**, not yet made: whether this replaces the PixiJS hero or stays a parallel concept; how it'd scale past a curated handful of bags (the shop grid likely keeps doing the full-catalog job regardless); whether the steep-angle gap gets closed with real photography or just ships with the sliver fallback.

## Known Limitations & Future Work

- No WebGL fallback (static image on old browsers)
- Yarn recoloring requires CORS + local server (canvas pixel reading)
- CSS is scoped under `#puqito` (`scripts/scope-css.py`; `--check` fails on any unscoped rule). Theme rules with ids/`!important`, and theme `svg{…}` rules, can still reach Puqito elements; Puqito element ids (`#nav`, `#hero`, `#shop`, …) must not collide with ids in the Shoptet theme, or `getElementById` picks the theme element
- Fixed overlays (`#detail`, `.pg`, `#mobile`, cart drawer) assume the Puqito bar sits at the top of the viewport (`inset:98px …`); embedded lower on a Shoptet page they cover the theme header
- Shoptet product/variant codes must be set manually in `config.js` (`shoptetCodes`); lines without a code block checkout
- Every yarn colour sold online needs its own Shoptet variant code per size; Shoptet's price list is binding, so keep `eur` in sync
- Canonical URL, OG image, and JSON-LD (`index.html`) still point at `https://puqito.myshoptet.com`, a placeholder — needs the real production domain once this static site is deployed
- Legal pages (Privacy/Terms/Shipping) and product content (bag descriptions, yarn/stitch/strap copy in `config.js`) are English-only; only UI chrome is fully translated in all three languages

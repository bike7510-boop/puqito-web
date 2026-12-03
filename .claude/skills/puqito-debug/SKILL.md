---
name: puqito-debug
description: Diagnose a reported bug in Puqito (hero rendering/physics, yarn recoloring, cart/checkout, i18n, shop filters) by checking the known silent-failure points first instead of guessing. Use when the user reports something "not working" or "looks wrong" on the site, before writing a fix.
---

# Debug a Puqito issue

Puqito has no backend, no build step, and no error boundary — most bugs here
don't throw, they **degrade silently**: a swatch click does nothing, a price
shows blank, a product vanishes from a filter. Read `docs/ARCHITECTURE.md`
("Module Overview", "State & Events", "Known Limitations") if you haven't
this session — most real bugs map directly onto something documented there.

Don't start editing code on a bug report. First reproduce it with the console
open (use `puqito-local-preview` to get a real HTTP origin — **not** `file://`)
and work through the checks below in order; they're ordered by how often
they're actually the cause.

## 1. Is this actually `file://` / CORS?

The single most common false bug report. Symptoms: yarn swatches don't
visibly change anything, or recoloring "sort of" works but looks wrong.
Check the address bar — if it's `file://`, that's the whole bug. Also check
bag images aren't being loaded cross-origin (must be same-origin as the page
for `getImageData()` in hero.js's recoloring).

## 2. Check the console first, always

Open DevTools console before reproducing. Common silent-but-logged failures:

- `img.onerror` firing on a bag image → hero.js skips that bag when cycling;
  if it's the *only* bag or all images fail, hero falls back to a static
  image. A "missing bag" report is usually a bad `image` path in
  `PUQITO.bags[]` (js/config.js), not a logic bug.
- A thrown error during `prep()`/`buildMeta()` (hero.js) usually means a
  malformed/corrupt image, not a physics bug — don't go tuning
  `PUQITO.settings` for this.

## 3. Check `PUQITO.bags[]` for the specific product, not the code

A huge fraction of "bug" reports are missing/wrong data on one bag, not a
code defect:

- Missing entry in `shoptetCodes` → checkout is blocked with "Not available
  to order online yet: <bag>". A recoloured bag needs a `'size/colourId'`
  key; plain size keys only cover the original colour (`PUQITO.shoptetCode`).
- Checkout error on the live store → a code doesn't match a Shoptet
  product/variant, or `window.shoptet.cartShared` is missing on that page.
- `stitching`/`strap` id that doesn't match an entry in `PUQITO.stitches` /
  `PUQITO.straps` → craft.js cross-reference comes up empty for that bag,
  not an error.
- Confirm you're looking at the *base* `eur` price, not a sized one —
  `sizedPrice()` multiplies by `settings.sizes[sizeIdx]` (S=0.82, L=1.18) at
  render time; a "wrong price" report is often just S or L selected.

## 4. i18n — missing key vs. missing translation

Blank or English-leaking label: check which it is before touching code.

- **Blank/falls back** → the key is missing from one of the three
  `PUQITO.i18n.{en,sk,cz}` blocks. Run `puqito-i18n-audit` to diff key sets
  rather than eyeballing i18n.js.
- **Shows English on purpose** → product content (bag descriptions,
  yarn/stitch/strap copy) is English-only by design (see Known Limitations)
  — not a bug unless the user is asking to scope that in.
- A label that *was* correct but stays stale after switching language
  usually means a module isn't listening for `lang-changed` — check it's
  wired like shop.js/craft.js, not polling DOM text.

## 5. State/event issues (stale price, stale cart, stale language)

Cross-module state is event-driven (`lang-changed`, `currency-changed`,
`cart-changed` on `document` — see ARCHITECTURE.md "State & Events"). If
something updates in one place but not another:

- Check the other module actually has a listener for the relevant event,
  rather than re-deriving state from DOM text (that pattern was deliberately
  removed — don't reintroduce it as a "fix").
- Cart persistence bug → check `localStorage['puqito_cart']` shape directly;
  cart.js already drops malformed data rather than crashing, so a cart that
  silently resets on reload usually means the stored JSON failed the
  `Array.isArray` + shape check, not a parsing bug to patch.

## 6. Hero physics "feels wrong"

Before touching physics code, rule out it's actually a tuning value, not a
bug: every physics constant (`swing.arrival`, `squash.spring`, `wave.decay`,
etc.) is live-tweakable in the console via `PUQITO.settings.*` — see the
Tuning Parameters table in ARCHITECTURE.md. Try the tweak live first to
confirm which parameter is actually responsible before editing hero.js.

## 7. If it's genuinely visual/interactive

Don't debug a rendering/animation/layout claim by re-reading the code and
reasoning about what it *should* do — drive it. Use `playwright` MCP tools
(preferred per global conventions) or the `chrome-devtools-mcp` plugin skills
(`a11y-debugging`, `debug-optimize-lcp`) to actually click through the
reported flow and capture console output/screenshots, same as the "What to
actually check" list in `puqito-local-preview`.

## After fixing

Run `puqito-preship-check` before calling a UI fix done — a fix that
introduces a focus-trap or reduced-motion regression is exactly the kind of
silent breakage this skill exists to catch in the first place.

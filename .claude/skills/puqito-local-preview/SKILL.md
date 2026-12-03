---
name: puqito-local-preview
description: Start a local server to preview Puqito and verify a change actually works in the browser (not just reads correctly). Use whenever the user asks to run, preview, or check the site, or after any change to hero.js/shop.js/cart.js/craft.js/config.js that needs visual or interactive confirmation.
---

# Preview Puqito locally

Puqito is a static, no-build-step site — but it is **not** safe to open via
`file://`. Yarn recoloring reads bag pixels with `getImageData()`, which the
browser blocks under `file://` and cross-origin image loads (CORS). Without a
real HTTP origin, the hero still renders, but recoloring silently degrades to
"swatches don't visibly change anything" — easy to mistake for a real bug.

## Start a server

Any of these from the repo root work (no build step, nothing to install for
the first one):

```bash
python3 -m http.server 8080
# or
npx serve
```

Then open `http://localhost:8080`.

## What to actually check, not just "does it load"

- **Hero**: cycle bags with arrows/keyboard (←/→), click a yarn swatch on each
  bag and confirm the tint actually changes (this is the step that silently
  fails over `file://`), click S/M/L and confirm price + bottom-anchored
  rescale, click the bag itself for squash/wave.
- **Detail overlay**: "View details" from hero and from a shop grid card —
  both should land in the same state and Escape/Back should close cleanly
  without stacking (see `docs/ARCHITECTURE.md` "diving" state note).
- **Shop**: filter by Type/Color, sort by price, confirm currency switch
  updates grid prices without a reload.
- **Cart**: add an item, confirm badge pop animation, reload the page and
  confirm the cart persisted (`localStorage` key `puqito_cart`), empty the
  cart and confirm checkout becomes disabled.
- **Language switch**: confirm topbar/navbar/hero/shop labels all update, and
  that the choice survives a reload (`localStorage` key `puqito_lang`).
- **Console**: check for errors on load and on each interaction above — a
  missing/typo'd `shoptetCodes`, stitch/strap name mismatch, or bad image path
  fails silently in the UI but is usually visible in the console.

## When this isn't enough

For a change that needs a real screenshot or driven interaction (not just
manual eyeballing), use the `run` skill or the `playwright` MCP tools instead
of describing expected behavior from reading the code.

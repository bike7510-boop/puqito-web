---
name: puqito-add-product
description: Add or modify a bag product in Puqito's js/config.js. Use when the user wants to add a new bag, change a bag's price/dimensions/material/stitch/strap, or retire a product — walks through every field the rest of the site depends on so nothing silently breaks (craft.js cross-references, i18n, Shoptet checkout).
---

# Add or modify a Puqito product

Puqito has no backend or database — every bag is one object in `PUQITO.bags[]`
in `js/config.js`. This skill is the checklist for touching that array without
quietly breaking something that reads from it (`craft.js`, `hero.js`, `shop.js`,
`cart.js`'s Shoptet checkout).

Read `docs/ARCHITECTURE.md` ("Module Overview" + "Data Flow") first if you
haven't already internalized the data flow this session.

## Required fields per bag

```javascript
{
  id: 'navy-bucket',                   // stable lowercase slug. Saved carts reference
                                        // bags by id — NEVER rename it once live; to
                                        // retire a bag, delete the entry (carts drop it)
  name: 'Navy Bucket',                 // display name — also feeds shop.js's
                                        // auto-derived Type/Color filters, so
                                        // keep the type and a colour word in it
  eur: 78,                             // BASE (M-size) price; S = ×0.82, L = ×1.18
                                        // (PUQITO.settings.sizes) — don't pre-multiply
  image: 'assets/bags/navy.webp',      // transparent cut-out as WebP: keep navy.png as the
                                        // master and run scripts/make-webp.py; must be on the
                                        // served domain for yarn recoloring (CORS)
  shoptetCodes: { S:'PQ-NAVY-S', M:'PQ-NAVY-M', L:'PQ-NAVY-L',  // Shoptet admin →
                  'M/blush':'PQ-NAVY-M-BLUSH' },                 // Products → Code.
                                        // Size keys = original colour only; each
                                        // yarn colour sold needs 'size/colourId'.
                                        // {} = not orderable online (checkout is
                                        // blocked for it, with a message)
  desc: 'Deep, grounded, effortlessly put-together.',  // short emotional line,
                                        // warm/wry voice (see Copy voice below)
  dims: { S: '22 × 20 × 10 cm', M: '26 × 24 × 12 cm', L: '30 × 28 × 14 cm' },
  material: '100% natural cotton yarn · drawstring closure',
  stitching: 'Twisted',                // MUST exactly match a PUQITO.stitches[].name
  stitchingDesc: '...',
  strap: 'Simple',                     // MUST exactly match a PUQITO.straps[].name
  strapDesc: '...',
}
```

**The `stitching`/`strap` string match is not validated anywhere** — `craft.js`
cross-references bags to stitch/strap cards by exact string equality. A typo or
a name that drifted after editing `PUQITO.stitches`/`PUQITO.straps` makes the
bag silently fall out of the Craft page's "which bags use this" tags with no
error. Always grep the chosen name against `PUQITO.stitches`/`PUQITO.straps` in
the same file after writing it.

## Copy voice (for `desc`/`stitchingDesc`/`strapDesc`)

Warm, specific, slightly wry — not generic e-commerce copy. Reference tone from
existing bags and `docs/puqito corporate identity.pdf`. If you're unsure whether
a line lands right, hand the copy question to the `designer` agent rather than
guessing.

## Image prep

- Transparent PNG, cutout silhouette (the mesh's `alpha` channel drives which
  vertices can flex — a bag photo without clean alpha edges won't wave right).
- Must be reachable over HTTP(S) from the page that serves it — `file://` and
  cross-origin image hosts break `getImageData()`-based yarn recoloring (see
  `puqito-local-preview` skill).

## Steps

1. Add/edit the object in `PUQITO.bags[]` (`js/config.js`), filling every field
   above — don't leave a field out "to fill in later"; several consumers assume
   full shape (see `data-architect` agent for the full consumer list).
2. If this introduces a new stitch or strap name, add it to `PUQITO.stitches[]`
   / `PUQITO.straps[]` first, then point `stitching`/`strap` at the exact name.
3. Confirm `shoptetCodes` — a size/colour without a code blocks checkout for
   that cart line (the drawer names it). Check with `PUQITO.shoptetCode(bag,
   'M', 'orig')` in the console. Rules in `docs/SHOPTET.md`.
4. Start a local server (`puqito-local-preview` skill) and visually check:
   hero cycle, yarn recolor, all three sizes, Craft page stitch/strap tags,
   shop grid filter (Type/Color auto-derived from `name`).
5. Run the `puqito-i18n-audit` skill if this product introduces any new
   UI-chrome string (it normally shouldn't — product copy itself is
   English-only by design, see Known Limitations in ARCHITECTURE.md).
6. For anything beyond mechanical data entry (new silhouette type, visual
   layout implications), hand off to `data-architect` (schema questions) or
   `designer` (brand/voice questions) rather than deciding alone.

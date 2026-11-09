---
name: puqito-shoptet-deploy
description: Walk through deploying or updating Puqito on Shoptet (FTP upload, HTML block embed, header/footer script wiring, checkout GUID config). Use when the user wants to publish Puqito to their Shoptet store, update already-deployed Shoptet assets, or debug a Shoptet checkout/image issue.
---

# Deploy Puqito to Shoptet

Shoptet is a hosted platform — the full static site can't be uploaded as-is.
Shoptet hosts the catalog/cart/checkout; this site's hero + shop get embedded
as custom HTML blocks that call out to CSS/JS uploaded via FTP. Full reference:
`docs/SHOPTET.md` — this skill is the condensed, actionable path through it.

## Preconditions — verify before touching Shoptet

1. `PUQITO.shoptet.storeUrl` in `js/config.js` is the real store domain, not a
   placeholder (`https://puqito.myshoptet.com` is a known placeholder still
   sitting in `index.html`'s canonical URL/OG/JSON-LD per Known Limitations —
   check those too if this is a production go-live, not just a content push).
2. Every bag in `PUQITO.bags[]` intended to be purchasable has a real
   `shoptetGuid` (Shoptet admin → Products → copy the GUID). A bag without one
   is silently skipped in the checkout redirect chain — not an error, just
   missing from the cart.

## Deploy steps

1. **FTP upload** to `/user/documents/puqito/` on the Shoptet account:
   `css/style.css`, `js/*.js`, `assets/logo/`, `assets/bags/`. Images **must**
   end up on the Shoptet domain itself — cross-origin image hosting breaks
   yarn recoloring's `getImageData()` CORS requirement.
2. **Header CSS**: Shoptet admin → Appearance & Content → Editor → HTML Code →
   Header →
   `<link rel="stylesheet" href="/user/documents/puqito/css/style.css">`
3. **Homepage HTML block**: embed the hero/shop/overlay markup (see
   `docs/SHOPTET.md` for the exact block skeleton) — note Shoptet's HTML block
   editor caps at ~8192 characters, which is why CSS/JS load externally rather
   than inline. Update every `assets/bags/*.png` path to the uploaded
   `/user/documents/puqito/assets/bags/*.png` path inside this block.
4. **Footer scripts**: Shoptet admin → Appearance & Content → Editor → HTML
   Code → Footer → the PixiJS CDN `<script>` (keep its pinned SRI
   `integrity`/`crossorigin` attributes — don't drop them when copying) then
   `config.js`, `i18n.js`, `hero.js`, `shop.js`, `pages.js`, `cart.js` in that
   order from `/user/documents/puqito/js/`.

## Checkout mechanics (for debugging, not just deploying)

Checkout builds one `{storeUrl}/action/CartContent/add?productGuid=...&count=...`
URL per cart item and chains them via redirects (last item → ... → first item
→ `{storeUrl}/cart/`). If checkout lands on the store homepage instead of a
pre-filled cart, `storeUrl` is unset; if an item is missing from the Shoptet
cart, that item's `shoptetGuid` is unset or wrong.

## Verification checklist (don't call this done until each is checked)

- [ ] `storeUrl` set to the real domain (not a placeholder)
- [ ] Every sellable bag has a correct `shoptetGuid`
- [ ] CSS/JS/assets uploaded to the exact FTP path referenced by the header
      link and script tags
- [ ] Homepage HTML block's image paths point at the uploaded asset path, not
      the repo-relative `assets/bags/...` path
- [ ] Open browser console while clicking "Checkout" — confirm the generated
      redirect chain has the right product GUIDs and count
- [ ] Place a real test order through to Shoptet checkout at least once
- [ ] Mobile check: hamburger menu, 2-column shop grid
- [ ] Yarn recoloring still works post-deploy (confirms images are same-origin)

If this is a first production go-live rather than a content update, also flag
the canonical URL / OG image / JSON-LD placeholder in `index.html` to the user
— it's a known gap, not something to silently leave as-is.

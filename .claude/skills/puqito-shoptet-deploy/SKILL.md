---
name: puqito-shoptet-deploy
description: Walk through deploying or updating Puqito on Shoptet (FTP upload, HTML block embed, header/footer script wiring, checkout product-code config). Use when the user wants to publish Puqito to their Shoptet store, update already-deployed Shoptet assets, or debug a Shoptet checkout/image issue.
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
2. Every bag in `PUQITO.bags[]` intended to be purchasable has
   `shoptetCodes` for every size (and every `size/colourId` combination sold)
   — Shoptet admin → Products → Code. A missing code blocks checkout for that
   line with a visible message. Set `PUQITO.shoptet.cartPath` (`/kosik/` for
   CZ/SK stores).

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
   than inline. Update every `assets/bags/*.webp` path to the uploaded
   `/user/documents/puqito/assets/bags/*.webp` path (upload the .png masters too — og:image uses them) inside this block.
4. **Footer scripts**: Shoptet admin → Appearance & Content → Editor → HTML
   Code → Footer → the PixiJS CDN `<script>` (keep its pinned SRI
   `integrity`/`crossorigin` attributes — don't drop them when copying) then
   `config.js`, `i18n.js`, `a11y.js`, `hero.js`, `shop.js`, `pages.js`,
   `cart.js`, `craft.js` in that order from `/user/documents/puqito/js/`
   (`a11y.js` must load before hero/pages/cart — they register overlays with it).

## Checkout mechanics (for debugging, not just deploying)

Checkout calls Shoptet's front-end API `shoptet.cartShared.addToCart({
productCode, amount }, true)` once per cart line, sequentially, waiting for
`ShoptetCartAddCartItem` / `ShoptetCartAddCartItemFailed` (8 s timeout), then
navigates to `PUQITO.shoptet.cartPath`. Accepted lines leave the Puqito cart.
If the page is opened outside Shoptet (no `window.shoptet`), it only opens
`storeUrl`. A wrong variant in Shoptet's cart = wrong code in `shoptetCodes`.

## Verification checklist (don't call this done until each is checked)

- [ ] `storeUrl` set to the real domain (not a placeholder)
- [ ] Every sellable bag/size/colour has a correct `shoptetCodes` entry
- [ ] CSS/JS/assets uploaded to the exact FTP path referenced by the header
      link and script tags
- [ ] Homepage HTML block's image paths point at the uploaded asset path, not
      the repo-relative `assets/bags/...` path
- [ ] On the live store, click "Checkout" with 2+ lines (one recoloured) —
      Shoptet's cart must show each variant with the right amount
- [ ] Place a real test order through to Shoptet checkout at least once
- [ ] Mobile check: hamburger menu, 2-column shop grid
- [ ] Yarn recoloring still works post-deploy (confirms images are same-origin)

If this is a first production go-live rather than a content update, also flag
the canonical URL / OG image / JSON-LD placeholder in `index.html` to the user
— it's a known gap, not something to silently leave as-is.

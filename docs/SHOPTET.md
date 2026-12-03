# Shoptet Deployment

Shoptet is a hosted platform — the full static site cannot be uploaded as-is, but the hero and shop can be embedded as custom blocks on your Shoptet homepage, while Shoptet handles the catalog, cart, and checkout.

## Quick Integration

### 1. Configure Store URL
In `js/config.js`, set your Shoptet store domain:

```javascript
PUQITO.shoptet = {
  storeUrl: 'https://yourdomain.myshoptet.com',  // Replace with your actual domain
};
```

### 2. Set Product Codes
Checkout adds items with Shoptet's product **code** (the "Code" column in Shoptet admin → Products;
each variant has its own). For each bag in `PUQITO.bags`, map sizes — and any yarn colours you sell — to codes:

```javascript
{
  id: 'navy-bucket',
  name: 'Navy Bucket',
  eur: 78,
  image: 'assets/bags/navy.webp',
  shoptetCodes: {                      // Shoptet product/variant codes
    S: 'PQ-NAVY-S', M: 'PQ-NAVY-M', L: 'PQ-NAVY-L',   // original photo colour
    'M/blush': 'PQ-NAVY-M-BLUSH',                     // size M in yarn colour 'blush'
  },
  ...
}
```

- `'S'` / `'M'` / `'L'` keys apply **only to the original photo colour**.
- A recoloured bag needs an exact `'<size>/<colour id>'` key (colour ids are in `PUQITO.colors`).
  There is deliberately no fallback to the plain size code, so a wrong colour is never shipped.
- A cart line without a code blocks checkout and tells the customer which bag it is.
- Set `PUQITO.shoptet.cartPath` to your cart page (`/kosik/` on CZ/SK stores, `/cart/` on EN).

### 3. Upload Files to Shoptet
Use FTP to upload to your Shoptet account:

```
/user/documents/puqito/
├─ css/style.css
├─ js/
│  ├─ config.js
│  ├─ i18n.js
│  ├─ a11y.js
│  ├─ hero.js
│  ├─ shop.js
│  ├─ pages.js
│  ├─ cart.js
│  └─ craft.js
└─ assets/
   ├─ logo/
   └─ bags/
```

**Important:** Images must be on your domain (not external hosting) for yarn recoloring to work.

### 4. Add CSS to Site Header
Shoptet admin → Appearance & Content → Editor → HTML Code → Header:

```html
<link rel="stylesheet" href="/user/documents/puqito/css/style.css">
```

The header is **site-wide**, so `style.css` is scoped: every rule starts with `#puqito`
and only matches inside the Puqito block. Theme pages (product, cart, checkout) are not
affected, and a reset (`all: revert`) keeps most theme rules out of the Puqito block.
Theme rules that use ids or `!important` can still leak in — check the homepage after
switching themes.

### 5. Embed Hero on Homepage
Create an HTML block on your Shoptet homepage. Copy the following and insert into a custom block:

Everything **must** sit inside one `<div id="puqito">` wrapper (copy it from `index.html`,
from `<div id="puqito">` to `</div><!-- /#puqito -->`); without it nothing is styled.

```html
<div id="puqito">
<div id="topbar"><!-- topbar content --></div>
<div id="navbar"><!-- navbar content --></div>
<div id="hero"><!-- hero section --></div>
<div id="shop"><!-- shop overlay --></div>
<div id="story"><!-- our story overlay --></div>
<div id="pg-help"><!-- help overlay --></div>
<div id="pg-detail"><!-- product detail overlay --></div>
</div><!-- /#puqito -->
<!-- Update image paths: assets/bags/*.webp → /user/documents/puqito/assets/bags/*.webp -->
```

**Note:** Shoptet's HTML block editor has a ~8192 character limit, so CSS/JS are loaded externally (see step 4).

### 6. Add Scripts to Footer
Shoptet admin → Appearance & Content → Editor → HTML Code → Footer:

```html
<script src="https://cdnjs.cloudflare.com/ajax/libs/pixi.js/7.4.2/pixi.min.js" integrity="sha384-9oZ4NtPN/IdabMfsgMnEAm+FTH+xpnGN/C33Kz3OdcRyh9aaO2N6PuIONCebF1jh" crossorigin="anonymous"></script>
<script src="/user/documents/puqito/js/config.js"></script>
<script src="/user/documents/puqito/js/i18n.js"></script>
<script src="/user/documents/puqito/js/a11y.js"></script>
<script src="/user/documents/puqito/js/hero.js"></script>
<script src="/user/documents/puqito/js/shop.js"></script>
<script src="/user/documents/puqito/js/pages.js"></script>
<script src="/user/documents/puqito/js/cart.js"></script>
<script src="/user/documents/puqito/js/craft.js"></script>
```

## Links and the Back button

Views have hash URLs (`/#shop`, `/#shop/navy-bucket`, `/#craft`, …), so the browser's Back
button moves between them and a product can be linked to directly. Check after embedding that
the Shoptet theme doesn't use the same hashes for its own features (its `#content`-style skip
links are fine — unknown hashes are ignored).

## How Checkout Works

The Puqito blocks run on the Shoptet storefront itself, so checkout uses Shoptet's front-end cart API
([docs](https://developers.shoptet.com/templates/add-to-cart-javascript/)) instead of URL redirects:

1. `cart.js` looks up a Shoptet code for every cart line (`PUQITO.shoptetCode`). If any line has
   none, nothing is sent and the drawer lists the bags that can't be ordered yet.
2. Lines are added **one at a time** with `shoptet.cartShared.addToCart({ productCode, amount }, true)`,
   waiting for Shoptet's `ShoptetCartAddCartItem` (success) or `ShoptetCartAddCartItemFailed` event
   (8 s timeout = failure).
3. Every line Shoptet accepted is removed from the Puqito cart, so a retry never doubles an item.
4. If all lines were added, the customer is sent to `PUQITO.shoptet.cartPath`; otherwise the drawer
   shows an error and keeps the remaining lines.
5. Shoptet handles prices, shipping, payment and order confirmation. **Shoptet's price is binding** —
   keep `eur` in `config.js` in sync with the Shoptet price list.

Outside the Shoptet storefront (local preview) there is no `shoptet` object: checkout shows a message
and opens `storeUrl` in a new tab, keeping the Puqito cart.

## Testing Locally

Locally, mock the Shoptet API in the browser console before clicking Checkout:

```javascript
window.shoptet = { cartShared: { addToCart(p) { console.log('addToCart', p);
  setTimeout(() => document.dispatchEvent(new CustomEvent('ShoptetCartAddCartItem')), 50); } } };
```

On the real store, test once with a real product: the item must appear in Shoptet's cart with the
right variant and amount.

## Troubleshooting

### Images not loading
- Check FTP upload path: `/user/documents/puqito/assets/bags/*.webp` (plus the `.png` masters, used for og:image)
- Verify image URLs in HTML blocks match the upload path
- Shoptet must host images for yarn recoloring (getImageData CORS requirement)

### Yarn recoloring not working
- Ensure all images are on your Shoptet domain (not external CDN)
- Check browser console for CORS errors
- Load site over HTTPS (Shoptet default)

### Checkout not working
- "Not available to order online yet" → that bag/size/colour has no entry in `shoptetCodes`
- Error after clicking → a code doesn't match a Shoptet product/variant (check the console and
  Shoptet's own error message)
- Nothing happens on the live store → the `shoptet` front-end object isn't on the page (check the
  console for `window.shoptet.cartShared`)

## Full Setup Checklist

- [ ] Set `storeUrl` in `config.js`
- [ ] Set `shoptetCodes` for each product (and each colour you sell) in `config.js`
- [ ] Set `PUQITO.shoptet.cartPath` for your store language
- [ ] Upload CSS/JS/assets via FTP to `/user/documents/puqito/`
- [ ] Add stylesheet link to Shoptet header
- [ ] Embed HTML block on homepage (update image paths)
- [ ] Add PixiJS CDN and JS scripts to Shoptet footer
- [ ] Test locally with `python3 -m http.server 8080`
- [ ] Test checkout flow with a real Shoptet order
- [ ] Verify cart persists across page reloads
- [ ] Check mobile responsiveness (hamburger menu, 2-col grid)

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

### 2. Set Product GUIDs
For each bag in `PUQITO.bags`, add the Shoptet product GUID:

```javascript
{
  name: 'Navy Bucket',
  eur: 78,
  image: 'assets/bags/navy.png',
  shoptetGuid: 'abc123def456-xyz789',  // From Shoptet admin
  desc: 'Deep, grounded, effortlessly put-together.',
  dims: { S: '22 × 20 × 10 cm', M: '26 × 24 × 12 cm', L: '30 × 28 × 14 cm' },
  material: '100% natural cotton yarn · drawstring closure',
}
```

**To find the GUID:**
1. Shoptet admin → Products → select product
2. In the URL or product details, copy the product GUID (UUID format)

### 3. Upload Files to Shoptet
Use FTP to upload to your Shoptet account:

```
/user/documents/puqito/
├─ css/style.css
├─ js/
│  ├─ config.js
│  ├─ i18n.js
│  ├─ hero.js
│  ├─ shop.js
│  ├─ pages.js
│  └─ cart.js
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

### 5. Embed Hero on Homepage
Create an HTML block on your Shoptet homepage. Copy the following and insert into a custom block:

```html
<div id="topbar"><!-- topbar content --></div>
<div id="navbar"><!-- navbar content --></div>
<div id="hero"><!-- hero section --></div>
<div id="shop"><!-- shop overlay --></div>
<div id="story"><!-- our story overlay --></div>
<div id="pg-help"><!-- help overlay --></div>
<div id="pg-detail"><!-- product detail overlay --></div>
<!-- Update image paths: assets/bags/*.png → /user/documents/puqito/assets/bags/*.png -->
```

**Note:** Shoptet's HTML block editor has a ~8192 character limit, so CSS/JS are loaded externally (see step 4).

### 6. Add Scripts to Footer
Shoptet admin → Appearance & Content → Editor → HTML Code → Footer:

```html
<script src="https://cdnjs.cloudflare.com/ajax/libs/pixi.js/7.4.2/pixi.min.js"></script>
<script src="/user/documents/puqito/js/config.js"></script>
<script src="/user/documents/puqito/js/i18n.js"></script>
<script src="/user/documents/puqito/js/hero.js"></script>
<script src="/user/documents/puqito/js/shop.js"></script>
<script src="/user/documents/puqito/js/pages.js"></script>
<script src="/user/documents/puqito/js/cart.js"></script>
```

## How Checkout Works

When a customer clicks "Checkout" in the cart drawer:

1. `cart.js` validates that `PUQITO.shoptet.storeUrl` is configured
2. For each item in the cart, it constructs a Shoptet add-to-cart URL:
   ```
   {storeUrl}/action/CartContent/add?productGuid={guid}&count={qty}
   ```
3. URLs are **chained** with redirects (last item → first item → cart page):
   - Item N adds to Shoptet cart → redirects to Item N-1 add URL
   - Item N-1 adds → redirects to Item N-2 add URL
   - ... → final redirect to `{storeUrl}/cart/`
4. Customer lands on Shoptet checkout with pre-filled cart
5. Shoptet handles payment, shipping, order confirmation

**Example chain for 2 items:**
```
Item 2 add → (redirectTo) Item 1 add → (redirectTo) /cart/
```

If a product has no GUID set, that item is skipped in the chain.

## Testing Locally

To test without a real Shoptet domain:

1. Set a fake URL in `config.js`: `storeUrl: 'https://test.myshoptet.com'`
2. Open browser console when clicking "Checkout" to see the redirect chain
3. Once you have a real Shoptet account, replace the URL and add real product GUIDs

## Troubleshooting

### Images not loading
- Check FTP upload path: `/user/documents/puqito/assets/bags/*.png`
- Verify image URLs in HTML blocks match the upload path
- Shoptet must host images for yarn recoloring (getImageData CORS requirement)

### Yarn recoloring not working
- Ensure all images are on your Shoptet domain (not external CDN)
- Check browser console for CORS errors
- Load site over HTTPS (Shoptet default)

### Checkout not redirecting
- Verify `PUQITO.shoptet.storeUrl` is set to your Shoptet domain
- Check that product GUIDs match actual Shoptet products
- Open browser console to see the generated redirect URLs

## Full Setup Checklist

- [ ] Set `storeUrl` in `config.js`
- [ ] Set `shoptetGuid` for each product in `config.js`
- [ ] Upload CSS/JS/assets via FTP to `/user/documents/puqito/`
- [ ] Add stylesheet link to Shoptet header
- [ ] Embed HTML block on homepage (update image paths)
- [ ] Add PixiJS CDN and JS scripts to Shoptet footer
- [ ] Test locally with `python3 -m http.server 8080`
- [ ] Test checkout flow with a real Shoptet order
- [ ] Verify cart persists across page reloads
- [ ] Check mobile responsiveness (hamburger menu, 2-col grid)

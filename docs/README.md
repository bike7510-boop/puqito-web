# Puqito — web

Vanilla JS + CSS + PixiJS 7 static site featuring an interactive handmade crochet bag viewer. The hero uses WebGL (PixiJS `SimplePlane` mesh) with swing physics, yarn recoloring, and size selection. The site includes a shop overlay with filters, product detail view, cart system with Shoptet integration, and brand story/help pages.

## Quick Start

### Local Development
Since the code reads image pixels for yarn recoloring (`getImageData`), it requires a local server (not `file://`):

```bash
python3 -m http.server 8080
# or
npx serve
# or use Live Server extension in VS Code
```

Then visit `http://localhost:8080`.

### File Structure
```
puqito-web/
├─ index.html               # page skeleton (navbar, hero, overlays, detail)
├─ css/style.css            # all styles, theme colors in :root, overlay system
├─ js/
│  ├─ config.js             # PRODUCTS, yarn palette, tuning, Shoptet config ← edit this
│  ├─ i18n.js               # translations (EN/SK/CZ for UI, shop filters, pages)
│  ├─ hero.js               # WebGL mesh, physics (swing, wave, squash), animations
│  ├─ shop.js               # Shop overlay (product grid, sidebar filters, currency)
│  ├─ pages.js              # page navigation (Our Story, Help) and FAQ accordion
│  └─ cart.js               # cart persistence, drawer UI, Shoptet checkout redirect
├─ assets/
│  ├─ logo/puqito.png
│  └─ bags/*.png            # transparent PNG cutouts of bags
└─ docs/                    # documentation
```

## Common Tasks

### Add or Modify a Product
Edit `js/config.js`, array `PUQITO.bags`:
- `name` — display name
- `eur` — base price (CZK auto-converts via `settings.rate`)
- `image` — path to transparent PNG
- `id` — stable slug; saved carts reference it, never change once live
- `shoptetCodes` — Shoptet product/variant codes per size (and `size/colour`), see `docs/SHOPTET.md`
- `desc` — short emotional description
- `dims` — dimensions for S/M/L sizes
- `material` — material description

```javascript
{
  id: 'navy-bucket',
  name: 'Navy Bucket',
  eur: 78,
  image: 'assets/bags/navy.png',
  shoptetCodes: { M: 'PQ-NAVY-M' },  // from Shoptet
  desc: 'Deep, grounded, effortlessly put-together.',
  dims: { S: '22 × 20 × 10 cm', M: '26 × 24 × 12 cm', L: '30 × 28 × 14 cm' },
  material: '100% natural cotton yarn · drawstring closure',
}
```

### Customize the Yarn Palette
Edit `js/config.js`, array `PUQITO.colors`. First entry (id:'orig') is the real photo; others recolor via luminance tinting.

### Tune Physics and Motion
Edit `js/config.js`, object `PUQITO.settings`. All values are frame-rate independent (DT normalized). See `ARCHITECTURE.md` for detailed parameter reference.

### Configure Shoptet Integration
Edit `js/config.js`, object `PUQITO.shoptet`:
```javascript
PUQITO.shoptet = {
  storeUrl: 'https://yourdomain.myshoptet.com',  // replace with your store URL
};
```

Then set `shoptetCodes` for each bag (Shoptet admin → Products → Code). Checkout adds the items to Shoptet's own cart via `shoptet.cartShared.addToCart`.

### Change Theme Colors
Edit `css/style.css`, `:root` variables: `--bg`, `--brown`, `--accent`, etc.

### Add Translations
Edit `js/i18n.js`. Strings for shop filters, page content, and buttons are keyed by language (EN/SK/CZ).

## How It Works (Brief)

- **Hero section:** PixiJS renders a texture-mapped mesh with physics. Interact by swiping/arrows to change bags, clicking to open detail, colors to recolor, sizes to rescale.
- **Shop:** Sidebar filters (Type, Color, Sort) with 3-column product grid. Clicking a card opens the product detail.
- **Detail overlay:** Large image, specs, size selector, "Add to cart" button. Smooth fade+slide-up animation from hero.
- **Cart:** localStorage persistence with drawer UI. Checkout chains Shoptet add-to-cart redirects.
- **Pages:** Our Story (brand values), Help (FAQ + contact), Privacy/Terms/Shipping (static).

## Tech Stack

- **Vanilla JS** (no framework)
- **PixiJS 7** (WebGL rendering, CDN-loaded)
- **CSS Grid/Flexbox** (no Tailwind)
- **localStorage** (cart state)
- **Google Fonts** (Satoshi for body, Cormorant Garamond for headings)
- **No build step** — all files are served directly

## Documentation

- **FUNCTIONALITY.md** — user-facing features and page behavior
- **ARCHITECTURE.md** — technical deep-dive: mesh system, physics, data flow
- **SHOPTET.md** — deployment steps for Shoptet platform

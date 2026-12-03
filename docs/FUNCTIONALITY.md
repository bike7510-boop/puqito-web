# Functionality

## Topbar
Dark brown banner with free-shipping message (translated per language).

## Navbar (Persistent)
Visible on all pages, including detail and overlay modals.

- **Puqito Logo** (left) → click to reset (close all overlays, return to hero)
- **Navigation Links:** Home · Shop · **Craft** · Our Story · Help (translated)
- **Language Switcher:** English / Slovenčina / Čeština
  - Updates topbar, navbar, hero text, all UI labels
  - Choice persists across reloads (`localStorage`, key `puqito_lang`)
- **Currency Switcher:** EUR € / CZK Kč
  - Recalculates all prices using `settings.rate` from config.js
- **Icons:** Account, Search, Cart (cart icon shows badge with item count)
- **Mobile:** Menu collapses into hamburger; sidebar slides in/out

## Hero Section (Interactive Bag Viewer)
Visible when overlays are closed (homepage).

### Bag Navigation
- **Arrow buttons** (left/right) or **keyboard** (←/→) to cycle through bags
- **Swipe** on touch devices to slide between bags
- **Smooth entry animation:** new bag swings in from side and settles

### Yarn Recoloring Palette
Vertical column of color swatches (fixed, **right side, above right arrow**):
- **"Original"** — real photo colors
- **Color swatches** — recolor the same bag in different yarn, preserving stitch shading
- Click to apply; smooth tint transition

### Size Selector
Buttons for S / M / L (fixed, **bottom-right, below product meta**):
- Smoothly rescales bag — **bottom of bag stays fixed, grows upward**
- **Price updates per size** using multipliers (S×0.82, M×1.0, L×1.18)
- Available in detail overlay too — the hero and detail-overlay pickers share one size value, so whichever one you touch last is what gets added to the cart at the price shown

### Interactions
- **Click on bag** → squash bounce + flag wave ripples from contact point
- **Meta info** (name, size-aware price, index like "01/04") → fixed bottom-right, above size buttons

## Detail Overlay
Accessible from hero ("View details" button) or shop grid cards.

- **Large bag image** with:
  - **Stitch & Strap circles** (top-left of image) — clickable, reveal a tooltip with description
  - **Dimension annotations** — freehand-style (Caveat font) showing W/H/D on the bag image
- **Name, price** (in selected currency)
- **Emotional description** (e.g., "For days you want to be noticed")
- **Material** description (e.g., "100% natural cotton yarn")
- **Size selector** (S/M/L buttons) — updates displayed dimensions
- **"Add to Cart"** button (adds to localStorage)
- **"Back"** button or **Esc key** to close (smooth fade + slide-down)

### Stitch & Strap Circles
Two circular buttons overlaid on the product image (top-left):
- **Stitch** — shows stitching pattern name; click to reveal description tooltip
- **Strap** — shows strap type; click to reveal description tooltip
- Data sourced from `stitching`, `stitchingDesc`, `strap`, `strapDesc` fields in config.js

### Dimension Annotations
Freehand-style measurements overlaid on the bag photo (Caveat handwriting font):
- **Height** (H) — top-left small tick mark
- **Body height** (D) — left bracket spanning bag body
- **Width** (W) — bottom bracket spanning bag width
- Updates live when S/M/L size is changed
- Positions tunable via `DIM` constants in `placeDims()` (hero.js)

### Transition Animation
Clicking "View details" triggers:
1. Hero fades out and slides up
2. Detail overlay fades in from bottom
3. Navbar stays visible throughout
(Reverse on close)

## Shop Overlay
Click "Shop" in navbar to open filter + product grid.

### Sidebar (Left)
- **Type Filter:** All, Crossbody, Bucket, Tote, Clutch, etc. (auto-derived from product names)
- **Color Filter:** All, Mocha, Red, Navy, etc. (auto-derived from product names)
- **Sort:** Default, Price (low-to-high), Price (high-to-low)

### Product Grid (Right)
3-column layout on desktop, 2-column on mobile. Each card shows:
- **Roman numeral** (I, II, III, IV, …) — product index
- **Bag image** with soft shadow
- **Brand header** "P U Q I T O"
- **Product name** and **price** (currency-aware)
- **Description** ("Handmade crochet bag · natural cotton yarn")
- Click to open product detail

## Craft Page
Click "Craft" in navbar. Three sections:

### Yarn & Material
- 4 quality cards: Natural cotton · Colourfast dye · Hand-washable · EU quality
- Data from `PUQITO.yarn.quality` in config.js

### Stitch Patterns
Cards for each stitch (Twisted, Back loop, Back loop H, Classy):
- Name, description, which bags use this stitch (shown as tags)
- Data from `PUQITO.stitches` in config.js

### Strap Styles
Cards for each strap type (Simple, Snap shoulder, Bold shoulder, Tusk, Fuse, Chunk):
- Name, description, available as Shoulder / Crossbody (shown as pills)
- Data from `PUQITO.straps` in config.js

## Our Story Page
Brand storytelling overlay.

- **Header tag:** "Est. 2023 · Handmade"
- **Title:** "Made with hands, worn with heart."
- **Body:** 3 paragraphs about Puqito's heritage, handmade values, materials
- **Value Cards:** 3 cards (Handmade, Sustainable, Unique) with icons and descriptive text

## Help & Support Page
FAQ and contact information.

- **Title:** "How can we help?"
- **Subtitle:** "We're a small team — we read every message personally."

### FAQ Accordion
- Questions with expand/collapse icons
- Click to reveal answer; only one expands at a time
- Topics: shipping, returns, custom orders, care instructions

### Contact
- **Email** — direct link
- **Instagram** — social link

## Static Pages
Accessible via footer or menu:
- **Privacy Policy**
- **Terms & Conditions**
- **Shipping & Returns**

## Cart System

### Cart Drawer (Toggle from navbar)
- **Item list:** bag image, name, size, color, price, quantity controls (+/−/×)
- **Total:** sum of all items (currency-aware)
- **Empty state:** message when cart is empty; **checkout button is disabled** (visually muted) whenever the cart is empty
- **Cart icon:** badge does a quick spring-pop and the icon bumps when an item is added
- **Checkout button** → chains Shoptet add-to-cart redirects (opens in a new tab with `noopener`)

### Cart Persistence
- All items saved to `localStorage` (key: `puqito_cart`) as `{ bagId, size, colorId, qty }` only — name, image and price are resolved from `config.js` at render time, so price changes and catalog reordering apply to existing carts
- Persists across page reloads and browser sessions, and syncs between open tabs
- Old-format carts are migrated by bag name; items whose bag no longer exists, or with invalid quantities, are dropped
- If `localStorage` is blocked or full, the cart still works for the current page (it just isn't saved)
- In CZK each line is rounded to 10 Kč first and the total is the sum of the displayed lines
- Cart badge in navbar shows item count

### Add to Cart Flow
1. Open product detail (from hero or shop)
2. Select size and yarn color
3. Click "Add to Cart"
4. Item added to localStorage; drawer updates; badge increments
5. Dispatch `CustomEvent('cart-changed')` so UI components re-render

## Shoptet Checkout

When user clicks "Checkout" in cart drawer:

1. **Validate:** every cart line needs a Shoptet code for its size/colour; otherwise checkout is blocked and the drawer names the bag(s)
2. **Add:** lines are added one by one via Shoptet's `shoptet.cartShared.addToCart({ productCode, amount })`, waiting for Shoptet's success/failure event
3. **Hand over:** accepted lines leave the Puqito cart; on full success the user goes to Shoptet's cart page (`PUQITO.shoptet.cartPath`)
4. **Errors:** on failure the drawer shows a message and keeps the remaining lines

Outside the Shoptet storefront (local preview) checkout shows a message and opens the store in a new tab. Details: `docs/SHOPTET.md`.

## Micro-interactions

Small, deliberately subtle motion added throughout the main page and navbar (soft easing / gentle spring-overshoot, not snappy):

- Nav links get an underline that sweeps in on hover; the logo tilts slightly.
- Language/currency dropdowns fade + scale in instead of snapping open.
- Chevron arrows nudge their icon toward the direction of travel on hover.
- Size pills and yarn swatches lift/pop on hover and compress on press.
- The cart icon and badge do a quick spring-pop when an item is actually added.
- The bag's name/price/count fade briefly when switching bags with the arrows.

## Accessibility & Performance

- **Overlay transitions:** swipe and arrow navigation locked during animations to prevent overlap
- **Mobile optimizations:** bag is smaller, swing reduced (keeps bag in frame)
- **Escape key:** closes the topmost open overlay — a product detail opened from the shop grid closes on its own without also closing the shop page behind it
- **Back buttons:** on all overlay pages for consistent navigation
- **Keyboard navigation:** size pickers and yarn swatches are proper `radiogroup`/`radio` controls — reachable by Tab, selectable with arrow keys or Enter/Space
- **Reduced motion:** the topbar marquee stops scrolling under `prefers-reduced-motion`
- **Third-party script integrity:** the PixiJS CDN script is pinned with a Subresource Integrity hash
- **No build step:** all files served directly; instant local dev with any HTTP server

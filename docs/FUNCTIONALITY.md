# Functionality

## Topbar
Dark brown banner with free-shipping message (translated per language).

## Navbar (Persistent)
Visible on all pages, including detail and overlay modals.

- **Puqito Logo** (left) → click to reset (close all overlays, return to hero)
- **Navigation Links:** Home · Shop · Our Story · Help (translated)
- **Language Switcher:** English / Slovenčina / Čeština
  - Updates topbar, navbar, hero text, all UI labels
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
Vertical strip of color swatches (fixed, left-center):
- **"Original"** — real photo colors
- **Color swatches** — recolor the same bag in different yarn, preserving stitch shading
- Click to apply; smooth tint transition

### Size Selector
Buttons for S / M / L (fixed, bottom-left):
- Smoothly rescale bag
- Available in detail overlay too

### Interactions
- **Click on bag** → squash bounce + flag wave ripples from contact point
- **Meta info** (name, price in selected currency, index like "01/04") → fixed bottom-right

## Detail Overlay
Accessible from hero ("View details" button) or shop grid cards.

- **Large bag image**
- **Name, price** (in selected currency)
- **Emotional description** (e.g., "For days you want to be noticed")
- **Dimensions** for S/M/L (e.g., "24 × 19 × 8 cm")
- **Material** description (e.g., "100% natural cotton yarn")
- **Size selector** (S/M/L buttons)
- **"Add to Cart"** button (adds to localStorage)
- **"Back"** button or **Esc key** to close (smooth fade + slide-down)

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
- **Empty state:** message when cart is empty
- **Checkout button** → chains Shoptet add-to-cart redirects

### Cart Persistence
- All items saved to `localStorage` (key: `puqito_cart`)
- Persists across page reloads and browser sessions
- Cart badge in navbar shows item count

### Add to Cart Flow
1. Open product detail (from hero or shop)
2. Select size and yarn color
3. Click "Add to Cart"
4. Item added to localStorage; drawer updates; badge increments
5. Dispatch `CustomEvent('cart-changed')` so UI components re-render

## Shoptet Checkout

When user clicks "Checkout" in cart drawer:

1. **Validate:** cart.js checks if Shoptet store URL is configured
2. **Build chain:** for each item, create an add-to-cart URL with product GUID and quantity
3. **Redirect sequence:** item 1 adds → redirects to item 2 add → … → final redirect to Shoptet `/cart/`
4. **Open Shoptet:** user lands on pre-filled cart, completes checkout

If no product GUIDs are set, checkout goes to store homepage only.

## Accessibility & Performance

- **Overlay transitions:** swipe and arrow navigation locked during animations to prevent overlap
- **Mobile optimizations:** bag is smaller, swing reduced (keeps bag in frame)
- **Escape key:** closes any open overlay
- **Back buttons:** on all overlay pages for consistent navigation
- **No build step:** all files served directly; instant local dev with any HTTP server

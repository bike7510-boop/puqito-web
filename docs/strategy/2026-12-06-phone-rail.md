# Phone hero: the swipeable bag rail

**Date:** 2026-12-06 · **Status:** built, tested in emulation, not yet tried on a real phone · **Branch:** `concept/real-photos`

## Why

The wardrobe hero is a wide 16:9 scene. On a phone it became a sideways strip of a picture: small bags, hard to read.
The idea comes from an Instagram reel ("Shopify Peaked", velvetica.studio): a store whose phone home page is a
clothes rail you swipe. Tap a garment to get a sheet with size and "Add to cart". The reel also showed shoppable
story videos (good later, needs short vertical clips of the bags) and "try the look" hotspots (skip — that's for outfits).

## What it does (≤780px only — desktop keeps the wardrobe)

- A curved brass rod with the bags hanging on S-hooks. Each hook has a small paper price tag.
- **Swipe** to slide the bags along the rod. It snaps to one bag, whose name, line and price show below.
- **The bags react to the rail.** They swing from the rail's acceleration (about 4–6° on a normal swipe, capped
  softly at ~12°). They also turn on the hook with the rail's speed (about 9–13°), using the 25 rendered turn frames
  that the desktop wardrobe uses. `prefers-reduced-motion` turns both off.
- **"Choose size & color"** (or tap the centred bag) opens a bottom sheet: photo, S/M/L with dimensions and price,
  the yarn colours, **Add to cart** (the real `PUQITO.cart`) and **View details** (the normal product page,
  `#bag/<id>`, with the chosen size and colour).
- The sheet is part of the site's overlay stack (`PUQITO.a11y`): focus moves in and back, Escape closes it,
  the rest of the page is inert. You can also drag it down or tap outside.
- EN/SK/CZ and EUR/CZK switches re-label the rail and an open sheet.
- With 3+ bags the rail starts on the 2nd bag (a bag either side). With 1–2 it starts on the first, so the next
  one peeks in from the right.

### Trade-offs taken

- On phones the hero **sub-line and the two buttons ("Shop the rail", "How they're made") are hidden** to give the
  bags room. Without that, the bags were ~95 px tall on an iPhone 15. Now ~216 px. Both pages are still in the menu.
- On short phones (≤620 px tall, e.g. iPhone SE) the bag's one-line description is hidden too.
- While the first-visit localStorage notice shows, the rail leaves room under the button so the notice doesn't
  cover it.

## How it's built

| File | What |
|---|---|
| `js/rail.js` | Everything: builds the rail, layout, physics, the sheet. Loads after `cart.js`. |
| `css/style.css` | The "phone hero: the swipeable rail" block at the end, all under `#puqito`. |
| `js/i18n.js` | `railSwipe`, `railChoose`, `railAdded` (EN/SK/CZ). Reuses `heroRail`, `sizeLbl`, `filterColor`, `addcart`, `detail`, `ariaClose`. |
| `index.html` | `<script src="js/rail.js?v=4">` after `cart.js`. |
| `docs/SHOPTET.md` | `rail.js` added to the file list and the footer scripts (after `cart.js`). |
| `scripts/phone-test-hero.js` | The phone test (below). |

- **Images:** the same per-bag sprites and `assets/hero/wr-layers.json` as the desktop wardrobe. For the photo bags
  they come from `scripts/photo/make-photo-hero.py`. A new bag that's on the wardrobe is on the rail automatically.
- **Hook point** = `pivot` in `wr-layers.json`. The bag rotates around it and it sits on the rod.
- **Physics** (per bag, damped springs, in `tick()`):
  swing `θ'' = −34θ − 2.4θ' − 0.05·a` (a = rail acceleration, px/s²), shown as `12·tanh(θ/12)`;
  twist `τ'' = −15(τ − 0.035·v) − 3.2τ'` (v = rail speed, px/s) → picks one of the 25 frames.
  A small per-bag gain keeps them from moving in lockstep. The loop stops when everything is still.
- **Fallback:** the rail only replaces the strip (`#hero.rail-on`) after `wr-layers.json` loads **and** every
  sprite sheet has decoded. If anything fails, the old strip stays. (Decoded, each sheet is ~17 MB. Showing the rail
  earlier gave an empty rod with floating tags in Safari.)
- `PUQITO._railState()` is a read-only hook for the test: current swing and twist per bag.

## Testing

Emulated phones with Playwright (already on this Mac in the npx cache; WebKit v2359 was downloaded for it):

```bash
python3 -m http.server 8766 --bind 127.0.0.1      # from the repo root
node scripts/phone-test-hero.js ~/.npm/_npx/e41f203b7505f1fb/node_modules/playwright http://127.0.0.1:8766 /tmp/rail-test
```

67 checks across iPhone 15 and iPhone SE (WebKit = Safari's engine), Pixel 7 (Chromium, real touch swipes) and
desktop 1280px: layout and fit above the fold, swing and turn actually happen and settle, snapping, sheet opens /
fits / prices change by size, the item lands in the real cart, View details opens the right product, SK labels,
the first-visit notice doesn't cover the button, reduced motion, no JS errors, desktop unchanged. Screenshots and a
video land in the output folder. Last run: **67/67**.

Limits: Playwright can't drag a finger in mobile WebKit, so on the iPhones the swipe is a stepped scroll then
release. Real Safari momentum and how it *feels* still need a real phone.

## Open

- [ ] Try it on a real iPhone and Android phone (swipe feel, momentum, any Safari flicker as bags slide in).
- [ ] Native-speaker check of the new SK/CZ strings: "Potiahni tyč", "Vyber veľkosť a farbu", "Pridané do košíka ✓"
      / "Přejeď tyč", "Vyber velikost a barvu", "Přidáno do košíku ✓".
- [ ] Owner: S/L dimensions and real names/prices for Plum Hobo and Navy Crossbody (the sheet shows what config has).
- [ ] Choosing a colour in the sheet doesn't recolour the photo yet (the product page does).
- [ ] Decide if hiding the hero sub-line and buttons on phones is OK.
- [ ] Later: shoppable story videos from the same reel, once there are vertical clips of the bags.

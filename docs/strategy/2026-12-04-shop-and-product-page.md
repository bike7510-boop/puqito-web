# Shop + product page — strategy

**Date:** 2026-12-04 · **Status:** proposal (revised after Codex challenge) · **Owner:** Andrej

## 1. Question
How should the **Shop** (listing) and the **product detail** page work so Puqito reaches its
short-term goal — **10 bags a month in SK + CZ** — while feeling like the brand ("delight",
quiet luxury, real life; sell the feeling, minimum hard sell)? In scope: layout, information,
imagery, purchase box, mobile. Out of scope: hero/rail (done), checkout (Shoptet, later),
Story/Craft pages (next).
Constraints: 4 products (2 silhouettes × 2), €68–80, no real product photos yet (renders v4),
no Shoptet yet, informal "ty", English product names, never another brand's imagery.

## 2. Context
- Brand: the customer wants "something that's mine… not everyone has it… part of my moments";
  competitors sell a product, Puqito sells a feeling (docs/BRAND.md).
- Today (screenshots 2026-12-04): Shop = sidebar filters (type/colour/sort) for 4 products,
  small cards, small images in beige frames, identical description on every card.
  Detail = **one image**, price, description, yarn swatches (live recolour), size + dims,
  trust ticks, Add to cart. **On a 390 px phone the Add-to-cart button sits at 1,181 px —
  below the fold.** Nothing about production time, shipping cost, what fits, care.
- Decisions already taken: tykanie; English names + tagline; Shoptet last; no imagery of
  techniques that aren't modelled.

## 3. Research (Codex, web, 2026-12-04 — full notes in the session; key points)
| Source | What they do | Take / avoid |
|---|---|---|
| **adolphinata** (CZ, strongest competitor) | ~20-image gallery, "2–3 weeks made to order" by the price, everyday *what fits* list, 15 named colours, strap-length field | take *what fits*; avoid mixing production time with delivery time |
| **Loose Ends** (Montréal) | "3 hours of labour", up to 7 business days to make + 72 h to dispatch | take one concrete fact about the work; avoid shipping cost only at checkout |
| **The Pokora** (Kraków) | shipping/processing (7–14 days) right under the button; opening width as a fit measure | take both |
| **LU·LO** (SK, €85 handbags) | production estimate in the buy box; "*Tento kus ešte neexistuje. Vznikne v našom ateliéri presne pre vás*"; names the makers (Ľudka & Milica) | closest local benchmark — take the plain-language wait explanation + maker names |
| **DEVA DE SAAT** (CZ) | 4-card listing, maker named, size-comparison image | take maker + size comparison; avoid hiding production time below the gallery |
| **Polène**, **Liffner**, **Bembien** (bags) | front + angled packshots; worn / open / interior / scale shots; strap-drop diagram; craft caption on a close-up | take the gallery order and one captioned close-up |
| **Babaà**, **Wol Hide**, **Tekla**, **Paloma Wool**, **Christy Dawn** | tactile material sentence first, facts after; one card per silhouette; real-occasion copy; customer photos | take the material sentence + occasion line; avoid unprovable eco claims, colour-per-card grids, discount codes |
| **Baymard / NN/g** | 64 % look for shipping cost before adding to cart; 60 % look for returns on the product page; on-model/scale images matter for bags; group colour variants on one card; DTC shoppers look for maker/origin | the evidence behind the plan below |

Sources: baymard.com/research-articles/show-shipping-costs-on-product-pages ·
…/current-state-ecommerce-product-page-ux · …/human-model · …/combine-variations-one-list-item ·
…/dtc-users-informational-needs · nngroup.com/articles/ecommerce-product-pages/ ·
adolphinata.com/products/crossbody-mini-bag · lulobags.sk/products/kabelka-mila-minimal-bezova ·
devadesaat.com/collection/p/kera-shopper-bag · euro.polene-paris.com/products/numero-dix-textured-black ·
bembien.com/products/venera-bag · thepokora.com/products/bag-1 · loosendscrochet.com/products/duskshoulderbag

## 4. Options

### A — Quiet catalogue (Polène · Typology · DEVA DE SAAT)
All four bags visible at once, large and comparable; the product page answers every practical
question beside the button.
```
SHOP                                   PRODUCT
┌────────┬────────┬────────┬────────┐  ┌──────────────┬───────────────────────┐
│ still  │ still  │ still  │ still  │  │ gallery:      │ Navy Bucket   €78     │
│ (tap → │ worn / │ detail)│        │  │ front · 3/4 · │ "how it feels" line   │
│ Mocha  │ Red    │ Navy   │ Denim  │  │ stitch macro ·│ colour ● ● ● ●  size  │
│ €68 ●●●│ €68    │ €78    │ €76    │  │ on the rail   │ What fits · dims      │
│ Every- │        │ Roomier│        │  │               │ [ Pridať do košíka ]  │
│ day    │        │ carry  │        │  │               │ Ušijeme do X dní ·    │
└────────┴────────┴────────┴────────┘  │               │ doprava SK/CZ · 14 dní│
  one "moment" strip after the grid    └──────────────┴───────────────────────┘
```
Brand: quiet, product-led, editorial still life. Journey: compare 4 → tap → decide with all
facts at hand. Build: small (CSS/JS in shop.js, hero.js detail, a few renders). Gives up:
emotion is carried by imagery/copy only.

### B — Moments lookbook (Christy Dawn · Paloma Wool "shop by look" · the brand's own comms concept)
The shop is an editorial scroll: each bag introduced by a full-width *moment* (morning coffee,
city day, evening) with the product card inside it. Brand: strongest *feeling*. Journey: slower
to compare; emotion first. Build: medium code, **heavy content** — needs a real-life photo per
bag/moment (renders would look staged). Gives up: quick comparison on mobile.

### C — Made for you (LU·LO · DEVA DE SAAT · the "something that's mine" insight)
Product page centred on making *your* bag: big live recolour, size, (later) strap length, then a
3-step timeline "objednáš → háčkujeme X dní → odošleme", the maker's name and hands. Shop groups
by silhouette (Crossbody · Bucket) with "vyber si farbu". Brand: personal, honest about the wait.
Build: medium; recolour already exists. Gives up: depends on a reliable production time and on
the recolour looking real for every colour.

| Criterion | A | B | C |
|---|---|---|---|
| Brand fit (feeling) | ●●○ | ●●● | ●●● |
| Path to purchase / comparison | ●●● | ●○○ | ●●○ |
| Mobile | ●●● | ●●○ | ●●○ |
| Build effort here | low | medium | medium |
| Content the user must supply | numbers (time, shipping) | photo shoot | numbers + maker story |
| Works before a photo shoot | yes | no | mostly |
| Reversibility | high | medium | high |

## 5. Second opinion (Codex gpt-6.2-sol, asked to challenge — verdict **revise**, confidence 0.9)
- **Strongest objection:** Phase 1 left shipping/dispatch as placeholders, but the site *already*
  states €4.90 SK/CZ shipping and 3–5 business days to dispatch (Help → Shipping, index.html
  ~l.326). Verify those and put them beside the price now — 64 % look for shipping cost before
  adding to cart (Baymard).
- **Inconsistency found:** the "14-day returns" tick on the product page omits the custom-colour
  exception stated in Shipping & Returns (index.html ~l.414) — fix the claim, don't amplify it.
- **Missing:** size × yarn combinations vs. what can really be made/shipped at launch (Shoptet
  blocks unmapped variants); maker capacity vs 10 orders/month; one real *worn* phone photo per
  silhouette is the cheapest big trust win.
- **Bug:** opening a bag resets the yarn colour but not the size (hero.js ~l.240).
- **Scope:** cut card colour dots, tap-to-swap images, extra rail renders and the sticky bar;
  instead move the purchase controls up on phones.
**Resolution:** accepted — the plan below is revised accordingly. (Claude's view: colour dots
would also imply stock that is really made-to-order; agreed to cut.)

## 6. Recommendation
**A as the structure, with C's honesty and personalisation in the buy box; B later, when real
photos exist.** A fixes the evidence-backed basics that cost sales today (one image, facts
missing beside the button, button below the fold on phones). C's made-to-order timeline and
"vznikne pre teba" turn the wait — Puqito's biggest objection — into the brand's strongest
promise, at no content cost beyond a number we must measure. B needs a camera; doing it with
renders would undercut "real life".

### Information architecture / flow
- **Shop:** no sidebar for 4 products (keep filters code for when the range grows past ~8);
  4 large cards in one row (desktop) / 2×2 (phone), consistent still;
  card = name · price · one cue line (*Na každý deň* / *Zmestí sa viac*) · "vyrobené na objednávku";
  one quiet "moment" strip after the grid linking to Story.
- **Product:** gallery (front · stitch close-up with a craft caption · worn photo when supplied);
  buy box: name, price, one tactile sentence, colour (live), size + dims, **What fits**,
  Add to cart, then **3 short lines: dispatch time · shipping SK/CZ €4.90 (free over €100) ·
  returns (with the custom-colour exception stated honestly)**;
  below: made-to-order timeline + maker, care, the other bags.
  **Phone: purchase controls moved up** (compact image, buy box within the first screen).

### Art direction
Renders v4 for front/3-4/close-up/on-rail (consistent, honest — every one shows the real
model). No worn/lifestyle images until the photo shoot (Phase 3). Cormorant for names,
Satoshi for facts; colour dots in the real yarn colours; no badges, no countdowns, no discounts.

### Content the user must supply
- [ ] Real production time per bag (measured), and dispatch time
- [ ] Shipping: carrier(s) and price for SK and CZ (free over €100 is already promised)
- [ ] What fits each bag (test with phone, wallet, keys, A5 notebook, water bottle)
- [ ] Yarn composition + tested care instructions
- [ ] Who crochets the bags — a first name and one sentence (optional, but strong)
- [ ] **One worn phone photo per silhouette** (crossbody + bucket) — cheapest big trust win
- [ ] Which size × colour combinations can really be made at launch, and monthly capacity
- [ ] Later: a full photo shoot (worn, open with contents, hands at work)

### Success metrics
| Metric | Baseline | Target | How measured |
|---|---|---|---|
| Shop → product click-through | unknown | > 40 % | analytics (to set up) |
| Product → add to cart | unknown | > 8 % | analytics |
| Phone add-to-cart share | unknown | ≥ desktop rate | analytics |
| Orders / month | 0 (pre-launch) | 10 | Shoptet |
Analytics isn't set up yet — it's on the brand's short-term list; add it with Shoptet.

## 7. Plan
| Phase | Tasks | Owner | Effort | Depends on |
|---|---|---|---|---|
| **1 — basics** | shop: drop sidebar, big cards, cue line; product: small gallery (front + stitch macro), buy-box lines with the **existing** shipping/dispatch facts (user verifies), honest returns line, purchase controls up on phones, size resets to M, care block; i18n SK/CZ/EN | Codex builds, Claude reviews + tests | ~1 day | user confirms €4.90 / 3–5 days / returns rule |
| 2 — made for you | real numbers in config; timeline "objednáš → háčkujeme → odošleme"; maker block; "vznikne pre teba" copy | user data → Codex/Claude | ~½ day | content list above |
| 3 — real life | photo shoot → worn/open/contents images, moment strip, optional lookbook (B) | user + Claude | shoot + ~1 day | photos |

## 8. Risks & open questions
- Promising a production time we can't keep is worse than not promising — measure first.
- Live recolour must look right for every colour (label stays cream now; check light colours).
- If the range grows past ~8 bags, filters come back (code kept).
- Free shipping threshold (€100) vs €68–80 prices: consider whether it nudges a second item
  or just reads as "you'll pay shipping" — needs the real shipping price.

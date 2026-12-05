# Puqito site audit — 2026-12-05

**Build** `87d9f26`, with the audited HTML, CSS and JavaScript matching the commit. **Preview** [puqito-web.vercel.app](https://puqito-web.vercel.app/). **Evidence date** 5 December 2026, Prague time. Source and DOM checks continued after midnight on 6 December.

**Scope** Home and the wardrobe rail, Shop, all four product details, cart, Story, Craft, Help, Privacy, Terms, Shipping & Returns, and the share image. The visual review uses all 17 supplied Slovak screenshots at 1440 × 900 and 390 × 844. `d-cart.png` shows the product page after Add, with the badge incremented and the drawer closed. The supplied set has no Privacy screenshot. The work follows the [site audit skill](../../.claude/skills/puqito-site-audit/SKILL.md), its [checklist](../../.claude/skills/puqito-site-audit/references/checklist.md) and [realism guide](../../.claude/skills/puqito-site-audit/references/realism.md), the [brand brief](../BRAND.md), [backlog](../BACKLOG.md), and all four [strategy files](../strategy/).

**Verification** A local DOM run of the actual page scripts covered EN and SK with both viewport configurations and a CZ mobile spot check. It exercised routes, Story and Craft links, all four product defaults and L/Blush selection, a two-line cart, quantity changes, EUR/CZK totals, empty state and the offsite checkout branch with a stubbed destination. It also checked the collapsed FAQ markup and generated offers. The preview browser was unavailable for a fresh walkthrough. Visual evidence is limited to the supplied SK captures and repository assets. Live touch, hover, canvas recolour fidelity, keyboard and screen-reader behavior, desktop Lighthouse, and payment remain unverified. Shop filters are intentionally hidden for the four-product catalogue.

## Launch readiness verdict

**Ready for an explicitly labelled catalogue preview. Hold the SK/CZ sales launch.** The rail gives Puqito an identifiable first impression, Shop makes the four bags easy to compare, and the main action is visible on the 390 px Navy detail. The preview currently signals that shoppers can place an order even though it hands over no cart lines. Launch also needs approved, localized purchase policies, recoverable checkout handoff, and a final check that the offered variants and customer-facing promises match what Puqito can deliver.

## Scorecard

Scores are audit judgments on a five-point scale. The Lighthouse scores below are measured separately.

| Area | Score | Evidence |
|---|---:|---|
| Brand and emotion | 4/5 | Window light, brass and restrained colour give the wardrobe its own character. `d-home.png`, `d-story.png` |
| First impression | 4/5 | Handmade bags and the path to Shop read quickly. The phone crop conceals part of the range. `m-home.png` |
| Journey to purchase | 2/5 | Variant selection and cart arithmetic work locally. Shipping breaks the return path and the preview has no cart handoff. |
| Product presentation | 3/5 | Silhouettes read well in the grid. A single rendered front view leaves the closure, texture and scale uncertain. `d-shop.png`, `d-bag-navy-bucket.png` |
| Copy and tone | 4/5 | Story's short, everyday scenarios fit the brand. Purchase and care commitments need a shared source. `m-story.png`, `js/i18n.js:102` |
| Trust | 2/5 | Help surfaces email and Instagram. The seller and policy text are incomplete for launch, and return instructions conflict. `d-help.png`, `index.html:266` |
| Mobile | 4/5 | The 2 × 2 catalogue and compact buy box are visible in the supplied shots. Some controls are small and the rail hides its scrollbar. `m-shop.png`, `m-bag-navy-bucket.png`, `css/style.css:634` |
| Performance | 4/5 | Supplied mobile Lighthouse gives 92 and 3.0 s LCP, with CLS 0, TBT 10 ms and 309 KiB transferred. |
| Accessibility | 3/5 | A visible focus style, radio keyboard handler and reduced-motion branch exist. Modal boundaries, collapsed answers and the moving bar need attention. |
| SEO and sharing | 2/5 | The 1200 × 630 share asset is usable. The preview advertises stock, a placeholder domain and unconfirmed copy. |
| Localization | 3/5 | All 126 dictionary keys match across EN/SK/CZ, including placeholders. Three policy bodies stay English in SK/CZ. |

## Prioritized findings

Impact is 3 for a blocked sale or material trust issue, 2 for purchase friction or loss of clarity, and 1 for polish. Effort is S for a focused change, M for coordinated edits and verification, and L for work spanning deployment or multiple surfaces.

| ID | Finding | Lead evidence | Impact | Effort | Who can act |
|---|---|---|---:|---|---|
| P1.1 | Preview checkout promises an order and transfers zero items | `js/cart.js:317` | 3 | S preview · L launch | Engineering + owner |
| P1.2 | Policies are partly English and give conflicting return instructions | `m-shipping.png`, `m-terms.png`, `index.html:234` | 3 | M | Owner approval + engineering |
| P2.1 | Checking returns loses the shopper's chosen variant | `index.html:408`, `js/pages.js:118` | 3 | M | Engineering |
| P2.2 | The cart shows the wrong colour and labels merchandise as the total | `js/cart.js:95`, `index.html:444` | 3 | M | Engineering + owner currency decision |
| P2.3 | Unconfirmed product and fulfillment claims still appear outside Story and Craft | `m-bag-navy-bucket.png`, `js/config.js:53`, `js/i18n.js:102` | 3 | S to hide · M to verify and publish | Engineering + owner |
| P2.4 | Preview metadata advertises unconfirmed in-stock offers | `index.html:7`, `index.html:525`, `sitemap.xml:5` | 2 | S preview · M production | Engineering |
| P2.5 | Modal and disclosure states diverge from the visible interface | `js/hero.js:223`, `js/a11y.js:15`, `css/style.css:429` | 2 | M | Engineering |
| P2.6 | Product imagery reads as a render at decision scale | `d-bag-navy-bucket.png`, `d-craft.png` | 2 | S for labels | Engineering |
| P3.1 | The mobile rail suggests tapping and leaves swiping implicit | `m-home.png`, `css/style.css:634` | 1 | S | Engineering |
| P3.2 | The announcement moves continuously without a pause control | `css/style.css:53` | 2 | S | Engineering |
| P3.3 | The phone downloads the 2560 px wardrobe image and waits on font CSS | `lh-mobile.json`, `index.html:29` | 2 | M | Engineering |

### P1.1 Preview checkout promises an order and transfers zero items

**Evidence.** A populated SK cart enables “Pokračovať k objednávke” and says payment finishes securely in Shoptet. The standalone branch opens the configured placeholder homepage and keeps all items in local storage. All four variant-code maps are empty. The local DOM run confirmed the destination and an isolated mock confirmed that a partial Shoptet success removes accepted lines locally while the remaining lines get only a generic failure message. [CTA and copy](../../js/i18n.js#L120) · [Checkout branches](../../js/cart.js#L314) · [Store config](../../js/config.js#L308)

**Why it matters.** A shopper can spend time configuring a bag and reach an enabled purchase action with no equivalent order waiting. During a partial transfer, they may be unsure which items reached the store.

**Fix.** On the preview, replace the enabled purchase action with a localized catalogue status. Keep Shoptet as the already-planned final release step. Enable checkout on the selling build only when approved combinations map to the real destination and pass a SK and CZ smoke order. Test a mixed success/failure, including timeout, and show which lines reached Shoptet, which remain local and how to open the store cart. [Planned handoff](../BACKLOG.md#L69)

### P1.2 Policies are partly English and give conflicting return instructions

**Evidence.** Shipping, Terms and Privacy translate their titles while keeping English body text under the selected SK/CZ document language, a documented gap. Terms and Privacy identify the seller/controller with a brand label and contact email, without a full legal identity or address. Shipping says “No questions asked” and then asks for the return reason. Terms says no reason is required. The copy also leaves the boundary between a standard selectable yarn colour and a bespoke colourway unclear. The 48-hour damaged-item instruction reads as a deadline, alongside a separate warranty section. [Known language scope](../ARCHITECTURE.md#L187) · [Privacy](../../index.html#L230) · [Terms](../../index.html#L268) · [Returns](../../index.html#L331) · [Live language setting](../../js/hero.js#L28)

**Why it matters.** Buyers in both target markets need to understand who takes their order, what they can return and what to do if a bag arrives damaged.

**Fix.** Get owner-approved seller, privacy and return details for SK/CZ and publish complete policy bodies in both languages, with EN aligned. Give Help, the product return link and checkout the same policy wording. Remove the request for a reason from the standard withdrawal instructions, explain how catalogue swatches and bespoke requests are treated, and have the refund and defect wording reviewed. Apply `lang="en"` to any English fallback before the translations are available. [EU pre-contract and withdrawal guidance](https://europa.eu/youreurope/business/selling-in-eu/selling-goods-services/ecommerce-distance-selling/index_en.htm)

### P2.1 Checking returns loses the shopper's chosen variant

**Evidence.** In the local DOM run, Navy Bucket L / Blush at €92 → “Vrátenie a výmena” → page Back went to Home. Browser Back instead reopened the same bag at M / Original, €78. Help → Privacy → page Back also went to Home. The product link skips the route-aware handler and Help's legal buttons use a different navigation path. [Product link](../../index.html#L408) · [Help links](../../index.html#L211) · [Router](../../js/pages.js#L118) · [Variant reset](../../js/hero.js#L268)

**Why it matters.** Checking a policy interrupts the buying path and can silently change the configuration and price.

**Fix.** Use route-aware links for product and Help policies. Store the variant, scroll and invoking link in the source history entry and restore them on Back, Escape and browser Back. Keep M / Original for a fresh product visit. Verify the return to each Help link and at least one product variant from both Home and Shop.

### P2.2 The cart shows the wrong colour and labels merchandise as the total

**Evidence.** The local test row for Navy Bucket L / “Púdrovo ružová” at €92 still loaded `navy.webp`. The detail's “Originál” swatch also uses the same brown/burgundy chip for all four bags, including the navy bag in `m-bag-navy-bucket.png`. With Red Crossbody M at €68, the cart correctly summed €160 and 4,050 Kč, but labelled the items-only amount “Spolu.” Terms alone says CZK is indicative and EUR is binding. [Original swatch](../../js/config.js#L188) · [Row renderer](../../js/cart.js#L168) · [Subtotal markup](../../index.html#L444) · [Currency terms](../../index.html#L280)

**Why it matters.** The image can cast doubt on an otherwise correct selection. The summary can also look like the amount due before shipping and checkout currency are resolved.

**Fix.** Show each bag's actual base colour in its “Originál” chip and use the selected variant thumbnail where one is available. If the image falls back to the original, identify it as a preview and show the chosen colour and swatch prominently. Include size and colour in quantity and removal labels. Use “Medzisúčet” or its language equivalent and disclose where shipping is calculated. Once the checkout currency is confirmed, label any estimate next to the CZK amount and use the same locale-aware formatting on the rail, listing, detail and cart.

### P2.3 Unconfirmed product and fulfillment claims still appear outside Story and Craft

**Evidence.** The source marks “What fits” as provisional yet renders the same list for every size. Navy Bucket advertises an A5 notebook and a water bottle across S/M/L. Its size, opening and load may affect what fits. The product and Help publish wash instructions, Help also asserts natural colours and a 2–4-week custom lead time, and the hero and buy box repeat shipping and dispatch commitments whose confirmation is still called for in strategy. Help's general EU delivery range differs in scope from Shipping's separate SK/CZ range. [Provisional data](../../js/config.js#L53) · [Navy listing](../../js/config.js#L125) · [Rendering](../../js/hero.js#L128) · [SK FAQ](../../js/i18n.js#L102) · [Owner requirements](../strategy/2026-12-05-story-and-craft.md#L149)

**Why it matters.** The cautious Story/Craft treatment can coexist with precise, decision-changing claims elsewhere. A visitor sees a clear promise about fit, care or delivery before buying.

**Fix.** Apply the existing confirmation rule to all public surfaces. Suppress unverified specifics, then publish tested capacity by size and approved material and care copy. Drive Help, product and the shipping page from the same confirmed dispatch window, country-specific delivery/rate table, and customization rules. Keep production, dispatch and transit distinct.

### P2.4 Preview metadata advertises unconfirmed in-stock offers

**Evidence.** The default metadata still says 8–14 hours and promotes EU shipping. The DOM check found 12 offers, each marked `InStock` and pointing to the same placeholder root, although the grid says made to order and the preview cannot transfer orders. Canonical and social images use the placeholder host, and the sitemap's EN/SK/CS alternates share one URL. The deployment guide copies the body block and external scripts without the standalone head or inline JSON-LD. The local `assets/og-image.jpg` itself has a legible logo and all four bags. [Head metadata](../../index.html#L6) · [Offer generator](../../index.html#L509) · [Sitemap](../../sitemap.xml#L5) · [Embed steps](../SHOPTET.md#L78)

**Why it matters.** Search and share surfaces can show obsolete claims, a stock status Puqito has not confirmed, and URLs that fail to identify the product or language.

**Fix.** Remove unconfirmed claims and commercial offers from the preview and make it `noindex` while it serves as a preview. At the already-planned domain handoff, wire canonical and social metadata to real public URLs, submit language alternates when distinct pages exist, and generate offer URLs, prices and availability from the sellable catalogue. Verify the head and structured data rendered by Shoptet and fetch the social image from its actual public URL. [Google product variant guidance](https://developers.google.com/search/docs/appearance/structured-data/product-variants)

### P2.5 Modal and disclosure states diverge from the visible interface

**Evidence.** The product detail declares itself modal while global navigation remains interactive. The first-visit storage notice stays active outside the cart modal and sits above it at z-index 200. Its default outline matches the notice background. In Help, FAQ answers are visually clipped while remaining present without `hidden` when `aria-expanded="false"`. Product stitch and strap popups lack an announced expanded state or their own Escape handling. [Detail behavior](../../js/hero.js#L148) · [Overlay stack](../../js/a11y.js#L15) · [FAQ styling](../../css/style.css#L429) · [Notice styling](../../css/style.css#L712)

**Why it matters.** Keyboard and assistive-technology users can encounter different boundaries, controls and answers from sighted touch users during product selection.

**Fix.** Give the detail a labelled nonmodal region that matches the usable header. Make the cart genuinely modal by deferring the notice while it is open and keeping focus inside the cart. Give the notice a contrasting focus ring. Sync FAQ panel visibility with its expanded state. Make the stitch and strap controls disclosures that close first on Escape and restore focus to the opener. Retest the full path with keyboard and a screen reader. [WAI modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)

### P2.6 Product imagery reads as a render at decision scale

**Evidence.** The wardrobe scores **3/5** on the skill's realism scale. Warm light, coherent wall shadows and the visible hooks make it convincing at a glance. Product stills score **3/5 in the grid, 2/5 at detail scale**. At a comparable apparent size, the private reference photos show more distinct yarn folds, uneven openings and more variation in how the handles settle. The rendered Navy and Denim handles form very even arches. The Craft macro's close crop exposes smooth, rounded loops and a sharply defined label. The front-only Navy view gives little evidence of the claimed drawstring closure. Story and Craft already label the 3D images. [Product image markup](../../index.html#L353) · [Navy closure data](../../js/config.js#L125) · [Private reference provenance](../../assets/3d/src/reference/stand-in-photos/README.md)

**Why it matters.** The rail communicates feeling. At the buy box a viewer also needs evidence of the bag's construction, shade and scale. The same image cannot answer all three.

**Fix.** Extend the existing render disclosure to the product image and mark recolouring as an illustrative shade preview. Use the approved shot list and gallery strategy when owner originals arrive. For the buckets, compare the labelled closure against the real bag and use the planned open/interior frame to show where it is. [Photo shot list](../strategy/2026-12-05-photo-shot-list.md) · [Imagery workflow](../strategy/2026-12-05-product-imagery-tools.md)

### P3.1 The mobile rail suggests tapping and leaves swiping implicit

**Evidence.** In `m-home.png`, Mocha and Navy are partly clipped and Denim is outside the viewport. The snap strip hides its scrollbar and the hint only mentions tapping. The primary Shop button is visible and the shop grid exposes all four products. [Mobile rail CSS](../../css/style.css#L629) · [Localized hint](../../js/i18n.js#L71)

**Why it matters.** Someone who explores directly from the rail may miss the last bag.

**Fix.** Make the existing mobile hint explicit about swiping and tapping, and verify that both end bags can be fully brought into view at 375–430 px. In the same phone pass, increase the hit areas of the 26 px cart controls and swatches, and the unpadded page Back button, toward the checklist's 44 px target. Wrap the swatches if needed. [Swatch size](../../css/style.css#L188) · [Back control](../../css/style.css#L239) · [Cart controls](../../css/style.css#L533)

### P3.2 The announcement moves continuously without a pause control

**Evidence.** The marquee begins automatically and loops every 34 seconds alongside the rest of the site. The reduced-motion rule stops it for users who set that preference. There is no on-page pause, stop or hide control. [Animation](../../css/style.css#L53) · [Text rendering](../../js/hero.js#L26)

**Why it matters.** Continuous movement competes with reading and with the slower, more tactile movement of the wardrobe. A visible control or static treatment addresses the behavior described by WCAG 2.2.2.

**Fix.** Make the bar static with a short, confirmed message that fits at 390 px, or give its moving form a keyboard-operable pause control. [W3C pause, stop and hide guidance](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html)

### P3.3 The phone downloads the 2560 px wardrobe image and waits on font CSS

**Evidence.** The supplied 5 December Lighthouse 12.8.2 mobile run recorded **92 performance / 100 accessibility / 100 best practices / 100 SEO**, with **3.0 s LCP**, **0 CLS**, **10 ms TBT** and **309 KiB** transferred. The capture notes report no console errors or failed requests. The LCP node was `.wr-img`, at about 969 CSS px wide, using the 2560 px file at about 97 KiB transferred. The mobile `sizes` hint is `190vh`, and the two external font stylesheets were flagged as render-blocking. The font requests account for roughly 115 KiB. [Source for preload and font stylesheets](../../index.html#L29)

**Why it matters.** LCP is about 0.5 s over the checklist target in this lab run. The same result shows good stability and little script blocking.

**Fix.** Match mobile `sizes` in the preload and image to the width of the actual 16:9 rail frame. Compare the 1280 and 1920 candidates at representative phone densities against the 2560 original, including zoomed yarn edges. Test font delivery with the needed weights and character coverage for SK/CZ. Caveat is used only for the desktop dimension labels, so it is a candidate for removal when those labels move to Satoshi. Rerun the same mobile profile and collect a desktop baseline. [Dimension font](../../css/style.css#L170) · [LCP guidance](https://web.dev/articles/optimize-lcp)

## What works

- The rail's warm light, brass and shadows give the collection a recognizable setting. Shop is a straightforward four-card comparison, and Navy Bucket's Add button is visible at 390 × 844. `d-home.png`, `m-shop.png`, `m-bag-navy-bucket.png`
- Story leads to Shop before the main image on mobile. Craft names the models under each relevant stitch and labels the macro as 3D. Both changes implement the first-phase strategy. `m-story.png`, `m-craft.png`. [Craft links](../../js/craft.js#L36)
- The local cart run kept distinct variants and updated quantities and totals correctly. Help makes the two contact paths easy to find. `d-help.png`. [Cart arithmetic](../../js/cart.js#L101)

## Only the owner can supply or approve

- **Store and assortment.** The selling domain and Shoptet store access, approved SKU/variant mappings for each saleable size × yarn combination, payments and checkout currency, and who can complete the authorized SK/CZ order checks.
- **Seller and policies.** Legal seller and controller identity, address and business/contact details, return address and workflow, actual processors and retention, terms for standard and bespoke orders, and review of the final SK/CZ policy text.
- **Fulfillment.** Measured making and dispatch windows, realistic capacity, carriers, served destinations, delivery estimates, rates and free-shipping qualification.
- **Product verification.** Per-variant material and supplier specifications, tested care and colour behavior, dimensions, strap drop, opening and actual capacity by size, and confirmation of each closure and available yarn.
- **Brand originals.** The existing shot-list originals with usage permission and, when ready, a confirmed origin detail or documented making step for Story and Craft. [Photo shot list](../strategy/2026-12-05-photo-shot-list.md) · [Story and Craft inputs](../strategy/2026-12-05-story-and-craft.md#L142)

## 12-line summary

1. Ready for a labelled catalogue preview. Hold the SK/CZ sales launch.
2. The preview checkout opens the configured Shoptet homepage and transfers zero cart items.
3. Publish approved SK/CZ policies with consistent seller, return and defect information.
4. Preserve size and colour when shoppers return from Shipping & Returns.
5. Match cart imagery to the selected yarn and label merchandise subtotal and currency clearly.
6. Confirm fit, material, care and fulfillment facts before publishing them across purchase surfaces.
7. Remove preview stock claims and validate metadata on the actual selling domain.
8. Align modal boundaries, FAQ visibility and focus with the controls people can use.
9. Keep the wardrobe, four-card Shop and current Story/Craft paths.
10. Label product renders and recoloured previews while the existing photo plan proceeds.
11. The supplied mobile Lighthouse run scored 92 for performance with 3.0 s LCP, zero CLS and 309 KiB transferred.
12. All 17 SK screenshots were reviewed. Fresh browser, assistive-technology and live payment checks remain open.

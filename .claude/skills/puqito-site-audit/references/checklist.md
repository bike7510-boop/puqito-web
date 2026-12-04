# Audit checklist

Ordered by what matters most to Puqito's business. Each item: a question to answer with
evidence. Skip items that don't apply; add ones the site obviously needs.

## 1. Brand & emotion (does it feel like Puqito?)
- Does the first view communicate *delight* / quiet luxury / real life — or a generic shop?
- Palette: are the brand colours (docs/BRAND.md) present and used with restraint
  (monochrome + a pastel accent), not a rainbow?
- Type: Cormorant Garamond for editorial headlines, Satoshi for UI/body, Beth Ellen only in the
  logo/handwritten accents. Any stray fonts, weights, letter-spacing that feel off-brand?
- Is the brand *character* carrying the page (not a person, not discounts) — the stated way to
  differ from adolphinata?
- Imagery: real-life moments, textures, process — or isolated product shots only?
- Would this hold up next to the deck's references (Coral, September, Rhode, Nøra, Typology)?

## 2. First impression (5-second test)
- Within 5 s on a phone: what is sold, for whom, why it's special, what to do next?
- Is there one obvious primary action? Do secondary actions compete?
- Above-the-fold on 375–430 px phones: anything cut off, overlapped (notices, tags), or empty?

## 3. Journey to purchase
Walk it as a first-time SK buyer: rail/shop → detail → choose colour/size → cart → checkout.
- Is every step reachable in ≤ 2 obvious taps? Any dead ends (e.g. checkout not wired)?
- Detail page: price, size→price change, dimensions, material, care, delivery/returns visible
  *before* the decision? Recolour believable?
- Cart: edit qty/remove, totals, currency, clear next step, empty state.
- Friction: modals stacking, menus hidden behind overlays, lost state on reload/back.
- What would make someone hesitate at €68–80 for a handmade bag? (trust, see §6)

## 4. Product presentation
- Do products look real and desirable? Apply `realism.md`.
- Are there enough views (front, side/3-4, detail, worn/in use, scale)? One studio angle per
  product is thin for a fashion item.
- Consistency of lighting, background and framing across products and pages.
- Any imagery that misleads (techniques/colours not actually offered, another brand's labels)?

## 5. Copy & tone
- Sells the feeling, not specs ("minimum hard sell, maximum feeling")?
- SK/CZ: informal "ty" everywhere; natural, not translated-sounding; crochet terms correct.
- English leaking into SK/CZ (outside the deliberate exceptions: product names, tagline)?
- Microcopy: buttons, empty states, errors — clear and on-voice.

## 6. Trust
- Who makes these bags — is there a human/process story (without making it about one person)?
- Shipping cost & time, returns (14 days), payment methods, contact — easy to find?
- Social proof: Instagram, reviews/UGC, press — present or planned?
- Legal pages present and in the buyer's language; company identity visible.

## 7. Mobile
- Tap targets ≥ 44 px, no horizontal scroll, sticky elements not covering content.
- Swipe/scroll behaviours discoverable; nothing hover-only without a touch equivalent.

## 8. Performance
- LCP ≤ 2.5 s on throttled 4G phone; heavy assets lazy/deferred; no layout shift on load.
- Total transfer on first view; anything loaded that the page doesn't use.

## 9. Accessibility
- Contrast (AA), focus visible, keyboard path through the purchase, reduced-motion honoured,
  alt text meaningful and translated, landmarks, accessible names = visible labels.
- Run Lighthouse (chrome-devtools MCP `lighthouse_audit`, mobile + desktop) for a baseline.

## 10. SEO & sharing
- Title/description per language, og:image quality, structured data (Product/Offer) valid and
  matching on-page prices, canonical/hreflang once the real domain exists.

## 11. i18n hygiene
- Every visible string switches EN/SK/CZ live (including dynamic: cart lines, filters, alts).
- Currency switch: every price and the structured data agree.

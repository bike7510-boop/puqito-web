---
name: puqito-preship-check
description: Pre-ship checklist for any UI/interaction change to Puqito — accessibility, reduced-motion, and brand-motion-feel consistency. Use before considering a frontend change to index.html/css/style.css/js/hero.js (or any UI-affecting module) done.
---

# Pre-ship check for Puqito UI changes

Puqito already has documented, deliberate conventions for accessibility and
motion feel (see `docs/ARCHITECTURE.md`'s "Accessibility" and "Motion /
Micro-interactions" sections). New UI work regresses silently if it doesn't
match them — nothing throws an error for a snappy transition or an
unreachable control. Run this checklist before calling frontend work done;
for a build you didn't just write yourself, read the diff first.

## Accessibility

- [ ] Any new custom control that behaves like a radio group (size pickers,
      swatches, pills) uses `role="radiogroup"`/`role="radio"` +
      `aria-checked` + `tabindex="0"` + arrow-key/Enter/Space handling —
      follow the existing `wireRadioGroup()` pattern in `hero.js`, don't
      reinvent it as a plain `<div>` with a click handler.
- [ ] New headings follow the existing hierarchy: one visually-hidden `<h1>`
      for the whole page, `<h2>` for secondary page/overlay titles — don't
      introduce a second `<h1>`.
- [ ] Any new `innerHTML` usage is checked against the `HTML_I18N_KEYS`
      allowlist pattern (`hero.js`) and never fed user-writable data
      (`localStorage` cart contents must stay on `createElement`/`textContent`
      — see `cart.js`'s existing rows for the pattern).
- [ ] New animated/auto-scrolling elements (marquees, carousels) respect
      `prefers-reduced-motion`, following the topbar marquee's existing
      fallback (disable animation, scrollable strip instead).
- [ ] Any new third-party `<script src>` gets a pinned Subresource Integrity
      hash (`integrity`/`crossorigin`), matching the PixiJS CDN tag.
- [ ] New interactive elements are reachable by Tab and have a visible focus
      state — don't ship a click-only control.

## Motion feel (brand-specific — this is a judgment call, not just a lint)

Puqito's motion language is **handmade/premium**: soft ease-out or gentle
spring-overshoot. Explicitly *not* snappy/Material-style and *not*
bouncy/cartoon. Before shipping a new transition, hover state, or micro-
interaction, check it against the existing examples (nav underline sweep,
dropdown fade+scale, chevron nudge, size-pill/swatch hover-lift with springy
overshoot, cart badge spring-pop, hero text cross-fade) rather than reaching
for a default CSS transition. If a new interaction's timing/easing doesn't
obviously match this feel, hand the judgment call to the `designer` agent
instead of guessing — "feels nice" in isolation isn't the bar here.

## Cross-module correctness (things that silently drift)

- [ ] If the change touches shared state (language, currency, cart), confirm
      it goes through the existing event contract (`lang-changed`,
      `currency-changed`, `cart-changed` on `document`) rather than re-reading
      DOM text or polling — see `docs/ARCHITECTURE.md`'s "State & Events"
      table for current owners/consumers.
- [ ] If the change adds a new overlay, confirm it participates correctly in
      the existing close/Escape stacking behavior (a detail view opened from
      the shop grid should close on its own, not also close the shop page
      behind it).

- [ ] If `css/style.css` changed: run `python3 scripts/scope-css.py --check`
      (every rule must start with `#puqito`; run the script without `--check`
      to add missing prefixes). New markup must live inside `<div id="puqito">`.
      Rely on explicit styles, not browser defaults overridden by attributes:
      `#puqito *` is reset with `all: revert`, which ignores presentational
      attributes like `width=`/`align=` on HTML elements (SVG is exempt).

## Before calling it done

- Run `puqito-local-preview` to confirm the change actually works in a
  browser, not just reads correctly.
- If any UI-chrome string was added or changed, run `puqito-i18n-audit`.

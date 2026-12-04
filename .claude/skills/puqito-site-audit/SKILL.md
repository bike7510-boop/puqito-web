---
name: puqito-site-audit
description: Holistic audit of the whole Puqito website concept — walks every page on desktop and phone in EN/SK, then judges it against the brand brief, the buyer's journey (rail → detail → cart → checkout), product-image realism, copy/tone, trust, performance, accessibility and SEO, and returns a prioritised, evidence-backed findings report. Use whenever the user asks what's wrong with / what's missing on the site, whether it "feels right", looks premium or artificial, is ready to launch or show people, or wants a review, critique, audit or "fresh eyes" on the web — even if they only say "pozri sa na web" or "čo ešte treba dokončiť". Not for single-bug debugging (puqito-debug) or a pre-merge UI check of one change (puqito-preship-check).
---

# Puqito site audit

The goal is a **decision-ready picture of the whole site**: what works, what undermines the
brand or the sale, and what to do next in what order. One audit replaces a dozen ad-hoc
"looks fine?" checks, and its findings feed `puqito-concept-strategy` when bigger changes are
needed.

## 0. Ground yourself (5 min)

1. Read `docs/BRAND.md` — the brand promise, audience insight, competitors, visual direction,
   palette and goals. Every judgement below is relative to *this* brand, not generic best
   practice: Puqito sells a feeling ("delight", quiet luxury, real life), so a technically
   perfect but cold page is a finding.
2. Skim `docs/BACKLOG.md` (open items, known limits, decisions already taken) so you don't
   re-report known/decided things as new — mention them only if their impact changed.
3. Note what's live: `git log --oneline -5`, and whether a preview URL exists
   (`https://puqito-web.vercel.app`) or you need `puqito-local-preview`.

## 1. Capture (evidence first, opinions later)

Walk the site with the Playwright MCP (fall back to claude-in-chrome). For each of
**desktop 1440×900** and **phone 390×844**, in **EN and SK** (spot-check CZ):

| Surface | Capture |
|---|---|
| Home / hero rail | first view, after the cookie notice is dismissed, hover/tap a bag |
| Shop | grid, a filter applied |
| Product detail | each bag type once: default + one recoloured swatch + size L |
| Cart | with 2 items, then empty state |
| Craft, Story, Help, legal pages | first view + scrolled |
| Link preview | `assets/og-image.jpg` |

Save screenshots to the scratchpad as `audit-<surface>-<device>-<lang>.png`. While capturing,
also record: console errors, failed requests (≥400), LCP on a throttled phone profile, and
anything that *feels* off — write it down immediately with the screenshot name, judging later.

Navigation gotcha: `page.goto(sameUrl#hash)` does not reload the document; add `?r=<time>`
when you need a fresh load (e.g. after a CSS change).

## 2. Evaluate

Go through `references/checklist.md` section by section. It's organised by what matters most
for this business (the brand feeling and the path to a sale first, hygiene last). For anything
involving rendered products or 3D, also use `references/realism.md` — "looks artificial" is the
most damaging thing a handmade brand's site can communicate.

Rules that keep the audit honest:
- **Evidence or it didn't happen**: every finding cites a screenshot, a selector/file:line, a
  measured number, or a quote of the copy.
- **Separate observation from interpretation**: "the hero headline is English on the SK page
  (audit-home-mobile-sk.png)" vs. "this breaks trust for SK buyers".
- **Don't pad.** Ten real findings beat forty nitpicks. If an area is fine, say so in one line.
- Things the user already decided (see backlog/memory — e.g. product names and the tagline stay
  English, informal "ty", Shoptet comes last) are not findings.

## 3. Prioritise

Score each finding **Impact** (1–3: does it cost sales/trust/brand?) × **Effort** (S/M/L) and
sort: high impact + small effort first. Mark who can act: *Claude can do* vs. *needs the user*
(content, photos, legal data, accounts, decisions).

## 4. Report

Write the report to `docs/audits/<YYYY-MM-DD>-site-audit.md` (create the folder) using this
structure, then give the user a short summary in their language (Slovak by default):

```markdown
# Puqito site audit — <date>
**Scope:** <pages × devices × languages> · **Build:** <commit> · **URL:** <local/preview>

## Verdict
3–5 sentences: does the site deliver the brand promise and a smooth path to buy? Biggest risk.

## Scorecard
| Area | 1–5 | One-line why |
(brand & emotion · first impression · journey to purchase · product presentation · copy & tone ·
trust · mobile · performance · accessibility · SEO & sharing · i18n)

## Top findings (prioritised)
| # | Finding | Evidence | Impact | Effort | Owner |

## Details
### <finding> — what we saw, why it matters for Puqito, recommended fix

## What works (keep it)
## Open questions for the user
```

When the findings point at a bigger rethink (layout, navigation, new sections, art direction),
end by offering to run `puqito-concept-strategy` on the top 1–2 themes rather than designing
the redesign inside the audit.

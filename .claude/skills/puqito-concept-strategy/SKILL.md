---
name: puqito-concept-strategy
description: Strategy and concept design for the Puqito website — turns a direction question ("how should the homepage/shop/product page work", "redesign", "what should the site do next", "how do we get to 10 bags a month", "new section/feature/art direction") into a researched, options-based recommendation with information architecture, user journey, art direction, success metrics and a phased build plan, written to docs/strategy/. Use whenever the user wants to plan, rethink, redesign or decide the direction of the site or a major part of it — before building — and after a puqito-site-audit surfaces a bigger theme. Not for small UI tweaks (just build them) or for judging the current site (puqito-site-audit).
---

# Puqito concept strategy

Big website decisions are expensive to undo and easy to make on taste alone. This skill makes
them deliberate: grounded in the brand and the business goals, informed by what competitors and
references actually do, with real alternatives on the table, and challenged before we build.

## 1. Frame the question

Restate in one paragraph: what decision is being made, why now, what's in and out of scope,
and the constraint set. Always load:
- `docs/BRAND.md` — promise ("delight", quiet luxury, real life), insight, competitors, visual
  direction, palette/type, goals (short-term: 10 bags/month, 1,000 IG followers, SK+CZ).
- `docs/BACKLOG.md` + memory — decisions already taken (don't relitigate silently: tykanie,
  English product names + tagline, Shoptet last, pre-rendered 3D hero, no fake imagery of
  unmodelled techniques, never another brand's branding).
- The latest `docs/audits/*` if one exists — its findings are inputs.

If the goal is genuinely ambiguous (e.g. "more premium" vs "sell more" pull in different
directions), ask the user one focused question before researching. Otherwise proceed.

## 2. Research (evidence, not vibes)

Pick what the question needs; don't do all of it every time.
- **Current state**: how the site handles this today (screenshots via Playwright, code paths).
- **Competitors** from the brand brief — adolphinata (strongest, CZ), loosends, the.pokora —
  plus the deck's web references (Coral, September, Rhode, Nøra, Typology). Use firecrawl
  (`firecrawl_scrape` with a focused `query`, or `firecrawl_search`) to see how they solve the
  same problem: structure, copy, imagery, purchase flow. Note what to borrow and what to
  avoid — differentiation matters as much as best practice.
- **Patterns/data**: when a claim depends on numbers (conversion patterns, mobile share,
  checkout drop-off), find a credible source and cite it; label unsourced claims as judgement.

Keep a source list; it goes in the doc.

## 3. Options (at least two real ones)

Develop **2–3 genuinely different concepts**, not one idea and two strawmen. For each:
- the core idea in one sentence + a rough sketch (ASCII wireframe or bullet IA),
- how it expresses the brand (feeling, palette, imagery, voice),
- the buyer journey through it (first view → decision → cart),
- cost to build here (what changes in index.html / css / js / renders), risks, what it gives up.

Score them in a table against criteria that come from §1 (e.g. brand fit, path to purchase,
mobile, build effort, content the user must supply, performance, reversibility).

## 4. Challenge before recommending

For decisions that are costly or hard to reverse, get an independent second opinion — two
models from different labs catch different blind spots, and Codex runs on a separate
subscription. Use the router (`~/.ai-router`, docs/ARCHITECTURE-v2.md):

```bash
node ~/.ai-router/ai.js --dual --tier frontier "<the decision + the options table + constraints>"
```

It answers independently; agreement raises confidence, disagreement surfaces the trade-off to
resolve (with evidence) or to put to the user. Record the outcome in the doc. Skip this for
small or easily reversible choices.

## 5. Recommend and plan

- **Recommendation**: which option (or hybrid) and *why*, in plain language; what we give up.
- **Information architecture / flow**: pages/sections and the primary path, before → after.
- **Art direction**: imagery (renders vs. real photos — be honest about what needs a camera),
  type/colour use, motion; tie each to the brand brief.
- **Content needs**: copy, photos, data the user must provide — list them early, they're
  usually the critical path.
- **Success metrics**: how we'll know it worked (e.g. detail-page → add-to-cart rate, LCP,
  bounce on mobile, IG → site clicks). Measurable, with today's baseline where possible.
- **Phased plan**: Phase 1 = smallest shippable slice that tests the core idea; later phases
  build on it. Each phase: tasks, owner (Claude / user), rough effort, dependencies.
- **Risks & open questions** — what would make us change course.

## 6. Write it down

Save to `docs/strategy/<YYYY-MM-DD>-<slug>.md` using `references/template.md`. Then give the
user a short summary in their language (Slovak by default): the recommendation, the 2–3 things
they need to decide or supply, and the first phase. Offer to start Phase 1 — don't start
building until they agree, since strategy decisions are theirs to make.

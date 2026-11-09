---
name: puqito-i18n-audit
description: Audit Puqito's js/i18n.js for translation key parity across en/sk/cz, and flag English-only content that should be translated or explicitly scoped out. Use before shipping any new UI-chrome string, after editing i18n.js, or when asked to check/add translations.
---

# Audit Puqito translations (en / sk / cz)

Puqito's UI chrome is translated via flat key/value blocks in `js/i18n.js`:
`PUQITO.i18n.en`, `PUQITO.i18n.sk`, `PUQITO.i18n.cz`. All three blocks must
carry **exactly the same key set** — a missing key doesn't error, it just
silently falls back/renders blank for that language, so this has to be
checked by diffing keys, not by skimming.

## 1. Diff the key sets

Keys are flat (`key:"value"`, comma-separated, one block per language,
occasional `// comment` lines for sections) — no nesting. Extract and diff
them, e.g.:

```bash
python3 -c "
import re
src = open('js/i18n.js').read()
blocks = {}
for lang in ['en','sk','cz']:
    m = re.search(r'\b'+lang+r'\s*:\s*\{', src)
    start = m.end()
    depth, i = 1, start
    while depth > 0:
        if src[i] == '{': depth += 1
        elif src[i] == '}': depth -= 1
        i += 1
    body = src[start:i-1]
    blocks[lang] = set(re.findall(r'^\s*([A-Za-z0-9_]+)\s*:', body, re.M))
en, sk, cz = blocks['en'], blocks['sk'], blocks['cz']
print('counts:', {l: len(blocks[l]) for l in blocks})
print('missing in sk:', sorted(en - sk))
print('missing in cz:', sorted(en - cz))
print('extra in sk (not in en):', sorted(sk - en))
print('extra in cz (not in en):', sorted(cz - en))
"
```

Any non-empty "missing"/"extra" line is a real bug — fix it before moving on.

## 2. Check every key is actually consumed

A key that's defined but never read by `data-i18n="..."` in `index.html` or by
name in `hero.js`/`shop.js`/`craft.js`/`pages.js` is dead weight (or a sign a
rename left a stale key behind). Spot-check new/changed keys with:

```bash
grep -rn "KEYNAME" index.html js/
```

## 3. Flag the HTML-injection allowlist if touching `innerHTML` keys

Only `storyH2`, `craftYarnIntro`, and `craftStrapIntro` are applied via
`innerHTML` (they carry `<br>`/`<strong>`) — everything else must go through
`textContent`. This list lives as `HTML_I18N_KEYS` in `hero.js`. If you add a
new key that needs markup, add it there explicitly; don't let a new key fall
into `innerHTML` by default — that reopens the injection surface the allowlist
exists to close.

## 4. English-only content is a known, accepted gap — don't "fix" it silently

Per `docs/ARCHITECTURE.md`'s Known Limitations: product copy (`desc`,
`stitchingDesc`, `strapDesc` in `config.js`), yarn/stitch/strap blurbs, and the
legal pages (Privacy/Terms/Shipping) are English-only by design — only UI
chrome (`i18n.js`) is fully translated. Don't translate these as a drive-by
fix without the user asking; if you notice new English-only content was added
where translated content already exists for similar fields, flag it rather
than translating it yourself (translation quality/tone needs a human or
`designer` sign-off, not a mechanical pass).

## 5. Report format

State: key-set diff result (parity or not), any dead/unused keys found, any
`innerHTML` allowlist concerns, and a one-line note on English-only content
status if relevant. Don't silently auto-fix a parity gap by inventing a
translation — SK/CZ strings need to read naturally, not be transliterated;
either translate carefully and flag it for review, or hand off and report the
gap.

#!/usr/bin/env python3
"""Scope css/style.css under #puqito so it can be loaded site-wide on Shoptet
without touching the theme's own pages.

    python3 scripts/scope-css.py            # rewrite css/style.css in place
    python3 scripts/scope-css.py --check    # exit 1 if any rule is unscoped

Rules:
  :root, body        -> #puqito                (tokens + app container)
  *                  -> #puqito, #puqito *
  html, body (pair)  -> html.pq-standalone...  (only the standalone index.html)
  every other selector gets the "#puqito " prefix (uniform +1 id specificity,
  so the cascade inside Puqito is unchanged)
  @keyframes NAME    -> @keyframes pq-NAME     (keyframe names are global)
Idempotent: already-scoped selectors are left alone.
"""
import re
import sys
from pathlib import Path

ROOT = '#puqito'
CSS = Path(__file__).resolve().parent.parent / 'css' / 'style.css'
STANDALONE = 'html.pq-standalone'


def split_top(s, sep=','):
    """split on sep outside (), [] and strings"""
    out, depth, cur, q = [], 0, '', None
    for ch in s:
        if q:
            cur += ch
            if ch == q:
                q = None
            continue
        if ch in '"\'':
            q = ch
        elif ch in '([':
            depth += 1
        elif ch in ')]':
            depth -= 1
        if ch == sep and depth == 0:
            out.append(cur)
            cur = ''
        else:
            cur += ch
    out.append(cur)
    return out


def scope_selector(sel):
    lead = sel[: len(sel) - len(sel.lstrip())]
    s = sel.strip()
    if not s:
        return sel
    if s == ROOT or s.startswith(ROOT + ' ') or s.startswith(ROOT + ':') or s.startswith(STANDALONE):
        return sel
    if s in (':root', 'body'):
        return lead + ROOT
    if s == '*':
        return lead + ROOT + ', ' + ROOT + ' *'
    if s == 'html':
        return lead + STANDALONE
    if re.match(r'^(body|html)\b', s):
        raise SystemExit(f'unhandled html/body selector: {s!r}')
    return lead + ROOT + ' ' + s


def scope_prelude(prelude):
    parts = [p.strip() for p in split_top(prelude)]
    if sorted(parts) == ['body', 'html']:
        # document-level sizing only matters for the standalone page
        return f'{STANDALONE},{STANDALONE} body'
    return ','.join(scope_selector(p).strip() for p in parts)


def find_block_end(css, i):
    """css[i] == '{' -> index of matching '}'"""
    depth, q = 0, None
    j = i
    while j < len(css):
        ch = css[j]
        if q:
            if ch == q:
                q = None
        elif ch in '"\'':
            q = ch
        elif css.startswith('/*', j):
            j = css.index('*/', j) + 2
            continue
        elif ch == '{':
            depth += 1
        elif ch == '}':
            depth -= 1
            if depth == 0:
                return j
        j += 1
    raise SystemExit('unbalanced braces')


def process(css, keyframes):
    out, i = [], 0
    while i < len(css):
        # copy comments / whitespace verbatim
        if css.startswith('/*', i):
            j = css.index('*/', i) + 2
            out.append(css[i:j])
            i = j
            continue
        if css[i].isspace():
            out.append(css[i])
            i += 1
            continue
        brace = css.find('{', i)
        semi = css.find(';', i)
        if brace < 0:
            out.append(css[i:])
            break
        if 0 <= semi < brace and css[i] == '@':          # @import/@charset
            out.append(css[i:semi + 1])
            i = semi + 1
            continue
        prelude = css[i:brace]
        end = find_block_end(css, brace)
        body = css[brace + 1:end]
        p = prelude.strip()
        if p.startswith('@keyframes') or p.startswith('@-webkit-keyframes'):
            name = p.split()[1]
            new = name if name.startswith('pq-') else 'pq-' + name
            keyframes[name] = new
            out.append(prelude.replace(name, new, 1) + '{' + body + '}')
        elif p.startswith('@media') or p.startswith('@supports') or p.startswith('@layer'):
            out.append(prelude + '{' + process(body, keyframes) + '}')
        elif p.startswith('@'):                            # @font-face, @page …
            out.append(css[i:end + 1])
        else:
            ws = prelude[: len(prelude) - len(prelude.lstrip())]
            out.append(ws + scope_prelude(prelude) + '{' + body + '}')
        i = end + 1
    return ''.join(out)


def rename_animations(css, keyframes):
    def fix(m):
        val = m.group(2)
        for old, new in keyframes.items():
            val = re.sub(r'(?<![\w-])' + re.escape(old) + r'(?![\w-])', new, val)
        return m.group(1) + val
    return re.sub(r'(animation(?:-name)?\s*:)([^;}]*)', fix, css)


def unscoped(css):
    bad = []
    def walk(c):
        i = 0
        while True:
            c2 = re.sub(r'/\*.*?\*/', lambda m: ' ' * len(m.group(0)), c, flags=re.S)
            b = c2.find('{', i)
            if b < 0:
                return
            pre = c2[i:b].strip().split(';')[-1].strip()
            e = find_block_end(c2, b)
            if pre.startswith('@media') or pre.startswith('@supports'):
                walk(c[b + 1:e])
            elif not pre.startswith('@'):
                for s in split_top(pre):
                    s = s.strip()
                    if s and not (s.startswith(ROOT) or s.startswith(STANDALONE)):
                        bad.append(s)
            i = e + 1
    walk(css)
    return bad


def main():
    css = CSS.read_text()
    if '--check' in sys.argv:
        bad = unscoped(css)
        for s in bad:
            print('unscoped:', s)
        sys.exit(1 if bad else 0)
    keyframes = {}
    out = process(css, keyframes)
    out = rename_animations(out, {k: v for k, v in keyframes.items() if k != v})
    CSS.write_text(out)
    bad = unscoped(out)
    print(f'scoped {CSS.name}; keyframes: {keyframes}; unscoped left: {bad}')
    sys.exit(1 if bad else 0)


if __name__ == '__main__':
    main()

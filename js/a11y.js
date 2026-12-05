/* ==========================================================================
   Puqito — overlay stack + accessibility helpers (PUQITO.a11y)
   Every overlay (pages, product detail, cart drawer, mobile menu) reports
   open/close here. The stack then:
     - moves focus into the overlay and back to whatever opened it,
     - makes everything behind the top overlay `inert` (no Tab, no clicks,
       hidden from screen readers) — closed overlays are inert too,
     - closes only the TOP overlay on Escape,
     - dispatches `overlay-changed` on document ({ detail: { open, top } }).
   Load after i18n.js, before hero.js.
   ========================================================================== */
(() => {
  const P = window.PUQITO = window.PUQITO || {};
  const root = () => document.getElementById('puqito') || document.body;
  const NONMODAL_LIVE = ['storage-notice', 'pq-live'];
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]),'
                  + ' textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

  const registry = new Map();   // el -> { keep: [ids], modal, initial: selector|fn }
  const stack = [];             // [{ el, close, opener }]
  let focusRequest = 0;

  function visible(el) {
    return !!(el.offsetWidth || el.offsetHeight || el.getClientRects().length)
      && getComputedStyle(el).visibility === 'visible';
  }

  function sync() {
    const top = stack[stack.length - 1];
    const topConfig = top && registry.get(top.el);
    const keep = new Set(topConfig?.modal ? [] : NONMODAL_LIVE.map(id => document.getElementById(id)).filter(Boolean));
    if (top) {
      keep.add(top.el);
      (topConfig?.keep || []).forEach(id => { const k = document.getElementById(id); if (k) keep.add(k); });
    }
    [...root().children].forEach(ch => {
      if (ch.tagName === 'SCRIPT' || ch.tagName === 'NOSCRIPT') return;
      const isOverlay = registry.has(ch);
      const inStack = stack.some(s => s.el === ch);
      // closed overlays are always inert; with an overlay open, only it (+ its keep list) stays live
      const live = keep.has(ch) || (!top && (!isOverlay || inStack));
      ch.inert = !live;
    });
    document.dispatchEvent(new CustomEvent('overlay-changed', {
      detail: { open: stack.length > 0, top: top ? top.el.id : null },
    }));
  }

  /* focus() is silently ignored while an element is still visibility:hidden (overlays fade in
     via a visibility transition) — retry for a few frames until it sticks */
  function focusSoon(target) {
    const request = ++focusRequest;
    function attempt(tries) {
      if (request !== focusRequest || !target?.isConnected || target.closest('[inert]')) return;
      target.focus({ preventScroll: true });
      if (document.activeElement === target || tries <= 0) return;
      requestAnimationFrame(() => attempt(tries - 1));
    }
    attempt(30);
  }

  function tabStops(el) {
    return [...el.querySelectorAll(FOCUSABLE)].filter(node =>
      node.tabIndex >= 0 && !node.matches(':disabled') && !node.closest('[inert]') && visible(node)
    );
  }

  function focusInto(el) {
    const cfg = registry.get(el) || {};
    let target = typeof cfg.initial === 'function' ? cfg.initial(el)
               : cfg.initial ? el.querySelector(cfg.initial) : null;
    if (!target) target = [...el.querySelectorAll(FOCUSABLE)].find(visible);
    if (!target) target = [...el.querySelectorAll(FOCUSABLE)][0];
    if (!target) { el.setAttribute('tabindex', '-1'); target = el; }
    focusSoon(target);
  }

  const a11y = {
    /* register(el, { keep: ['nav', …], modal: true, initial: '.selector' | (el) => node }) */
    register(el, cfg = {}) { if (el) { registry.set(el, cfg); el.inert = true; } },

    /* an overlay just became visible; close() is how Escape dismisses it */
    opened(el, close, { opener = document.activeElement } = {}) {
      if (!el) return;
      const i = stack.findIndex(s => s.el === el);
      const prev = i >= 0 ? stack.splice(i, 1)[0] : null;
      const source = opener && opener !== document.body && !el.contains(opener) ? opener : null;
      stack.push({ el, close, opener: prev ? prev.opener : source });
      sync();
      focusInto(el);
    },

    /* an overlay just closed (call even if it wasn't open — it's a no-op) */
    closed(el, { restoreFocus = true } = {}) {
      const i = stack.findIndex(s => s.el === el);
      if (i < 0) return;
      const [entry] = stack.splice(i, 1);
      const wasTop = i === stack.length;
      sync();
      if (!wasTop || !restoreFocus) return;
      const back = entry.opener;
      if (back && back.isConnected && !back.closest('[inert]') && visible(back)) focusSoon(back);
      else if (stack.length) focusInto(stack[stack.length - 1].el);
    },

    focus: focusSoon,

    isOpen(el) { return el ? stack.some(s => s.el === el) : stack.length > 0; },
    top() { const t = stack[stack.length - 1]; return t ? t.el : null; },

    /* polite screen-reader announcement */
    announce(text) {
      let live = document.getElementById('pq-live');
      if (!live) {
        live = document.createElement('div');
        live.id = 'pq-live'; live.className = 'sr-only';
        live.setAttribute('aria-live', 'polite'); live.setAttribute('role', 'status');
        live.inert = !!registry.get(a11y.top())?.modal;
        root().appendChild(live);
      }
      live.textContent = '';
      setTimeout(() => { live.textContent = text; }, 60);   // re-announce identical text
    },

    /* translated string for the current <html lang> */
    t(key, vars) {
      const l = document.documentElement.lang === 'cs' ? 'cz' : document.documentElement.lang;
      const T = P.i18n || {};
      let s = (T[l] && T[l][key]) || (T.en && T.en[key]) || '';
      if (vars) Object.keys(vars).forEach(k => { s = s.replace('{' + k + '}', vars[k]); });
      return s;
    },
  };

  // Keep the modal's focus boundary even if something outside Puqito tries to take focus.
  document.addEventListener('focusin', e => {
    const top = a11y.top();
    if (registry.get(top)?.modal && !top.contains(e.target)) focusInto(top);
  });

  window.addEventListener('keydown', e => {
    const top = stack[stack.length - 1];
    if (!top || e.defaultPrevented) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      if (typeof top.close === 'function') top.close();
      else a11y.closed(top.el);
    } else if (e.key === 'Tab' && registry.get(top.el)?.modal) {
      const stops = tabStops(top.el);
      const current = stops.indexOf(document.activeElement);
      const edge = e.shiftKey ? 0 : stops.length - 1;
      if (current >= 0 && current !== edge) return;
      e.preventDefault();
      const next = e.shiftKey ? stops[stops.length - 1] : stops[0];
      if (next) focusSoon(next);
      else focusInto(top.el);
    }
  });

  P.a11y = a11y;
})();

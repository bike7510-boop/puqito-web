/* ==========================================================================
   Puqito — page navigation (Shop, Our Story, Help)
   ========================================================================== */
(() => {
  if (!document.getElementById('puqito')) return;
  const A = window.PUQITO.a11y;

  /* every page is an overlay: nav + topbar stay usable, the hero behind goes inert */
  document.querySelectorAll('.pg').forEach(pg => {
    A.register(pg, { keep: ['topbar', 'nav'], initial: '.pg-back' });
    const title = pg.querySelector('.pg-title');
    if (title) {
      if (!title.id) title.id = pg.id + '-title';
      pg.setAttribute('role', 'region'); pg.setAttribute('aria-labelledby', title.id);
    }
  });

  /* ── open / close ── */
  function open(id) {
    closeMobile(false);
    // close any other open page first (no focus bounce — the new page takes focus)
    document.querySelectorAll('.pg.show').forEach(el => {
      if (el.id !== id) { el.classList.remove('show'); A.closed(el, { restoreFocus: false }); }
    });
    // a product detail overlay open on top of a different page no longer applies
    const detail = document.getElementById('detail');
    if (detail && detail.classList.contains('show') && typeof window._puqitoCloseDetail === 'function') {
      window._puqitoCloseDetail({ restoreFocus: false });
    }
    const el = document.getElementById(id);
    if (el) {
      if (id === 'shop' && typeof window._shopRender === 'function') window._shopRender();
      el.classList.add('show');
      A.opened(el, () => router.close());
    }
  }

  function close(id) {
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.remove('show');
    A.closed(el);
  }

  function closeAll() {
    document.querySelectorAll('.pg.show').forEach(el => { el.classList.remove('show'); A.closed(el, { restoreFocus: false }); });
  }

  /* ── URL routing (hash) ──
     #shop  #craft  #story  #help  #privacy  #terms  #shipping   a page
     #bag/<bagId>                                                 product detail over the hero
     #shop/<bagId>                                                product detail over the shop
     The URL is the source of truth: Back/Forward and typed URLs are applied by apply();
     UI navigation records a history entry; Back buttons and Escape return to a followed
     link's source, or to the view underneath when that matches the previous entry.
     Hashes that aren't ours (e.g. a Shoptet theme's #content skip link) are ignored. */
  const P = window.PUQITO;
  const ROUTE_OF = { shop: 'shop', 'pg-craft': 'craft', story: 'story', 'pg-help': 'help',
                     'pg-privacy': 'privacy', 'pg-terms': 'terms', 'pg-shipping': 'shipping' };
  const PAGE_OF = Object.fromEntries(Object.entries(ROUTE_OF).map(([id, r]) => [r, id]));
  const baseUrl = () => location.pathname + location.search;
  const openPageId = () => { const el = document.querySelector('.pg.show'); return el ? el.id : null; };
  const detailBag = () => (typeof window._puqitoDetailBag === 'function' ? window._puqitoDetailBag() : null);

  function hashFor(pageId, bagId) {
    const r = pageId ? ROUTE_OF[pageId] : (bagId ? 'bag' : '');
    return r ? '#' + r + (bagId ? '/' + bagId : '') : '';
  }
  function parse(h) {
    if (!h || h === '#') return { page: null, bag: null };
    const m = /^#([a-z]+)(?:\/([a-z0-9-]+))?$/.exec(h);
    if (!m) return null;
    if (m[1] === 'bag') return m[2] ? { page: null, bag: m[2] } : null;
    return PAGE_OF[m[1]] ? { page: PAGE_OF[m[1]], bag: m[2] || null } : null;
  }

  let applying = false;
  function restoreLink(view) {
    const saved = history.state?.returnTo;
    if (!saved || saved.route !== location.hash) return;
    const link = [...view.querySelectorAll('a[data-route-link]')].find(a => a.hash === saved.link);
    if (!link) return;
    view.scrollTop = saved.scrollTop;
    A.focus(link);
  }

  function apply() {
    const want = parse(location.hash);
    if (!want) return;                                       // not one of ours
    applying = true;
    try {
      // The drawer sits above every route visually, so dismiss it before changing the stack.
      if (typeof window._puqitoCloseCart === 'function') window._puqitoCloseCart();
      let idx = -1;
      if (want.bag) {
        idx = P.bags.findIndex(b => P.bagId(b) === want.bag);
        if (idx < 0) {                                       // unknown/retired bag: drop it from the URL
          want.bag = null;
          history.replaceState(history.state, '', hashFor(want.page, null) || baseUrl());
        }
      }
      if (want.page) {
        if (openPageId() !== want.page) {
          open(want.page);
          if (!want.bag) restoreLink(document.getElementById(want.page));
        }
      } else if (openPageId()) close(openPageId());         // one page at a time; restores focus to its opener
      const shown = detailBag();
      if (want.bag && shown !== want.bag) {
        const saved = history.state?.variant;
        window._puqitoOpenDetail(idx, saved?.bag === want.bag ? saved : undefined);
        restoreLink(document.getElementById('detail'));
      }
      else if (!want.bag && shown) window._puqitoCloseDetail();
    } finally { applying = false; }
  }

  const router = {
    saveVariant(sizeIdx, colorId) {
      const bag = detailBag();
      if (!bag || hashFor(openPageId(), bag) !== location.hash) return;
      history.replaceState({ ...history.state, variant: { bag, sizeIdx, colorId } }, '');
    },
    /* the UI just changed what's open: record it as a new history entry */
    sync() {
      if (applying) return;
      const h = hashFor(openPageId(), detailBag());
      if (h === location.hash || (!h && !location.hash)) return;
      history.pushState({ pq: 1, under: location.hash }, '', h || baseUrl());
    },
    /* the UI wants to close the top routed layer (detail first, then the page) */
    close() {
      const target = detailBag() ? hashFor(openPageId(), null) : '';
      const st = history.state;
      if (st?.pq && (st.fromLink || (st.under || '') === target)) { history.back(); return; }
      history.replaceState(null, '', target || baseUrl());
      apply();
    },
  };
  P.router = router;
  window.addEventListener('popstate', apply);
  window.addEventListener('hashchange', apply);
  // deep links (e.g. /#shop/navy-bucket): apply once every module has loaded
  document.addEventListener('DOMContentLoaded', apply);

  /* In-page links keep native anchor behavior for opening in another tab. */
  document.getElementById('puqito').addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[data-route-link]');
    if (!link || link.hash === location.hash || !parse(link.hash)) return;
    event.preventDefault();
    const view = link.closest('.pg, #detail');
    if (view) {
      const returnTo = { route: location.hash, link: link.hash, scrollTop: view.scrollTop };
      history.replaceState({ ...history.state, returnTo }, '');
    }
    history.pushState({ pq: 1, fromLink: true }, '', link.hash);
    apply();
  });

  /* ── mobile menu (burger) ── */
  const mobile = document.getElementById('mobile');
  const burger = document.getElementById('burger');
  A.register(mobile, { keep: ['topbar', 'nav'] });
  mobile.dataset.i18nAria = 'ariaMenu';                    // hero.js applyLang keeps it translated
  mobile.setAttribute('aria-label', A.t('ariaMenu') || 'Menu');
  burger.setAttribute('aria-controls', 'mobile');
  burger.setAttribute('aria-expanded', 'false');
  function openMobile() {
    mobile.classList.add('open'); burger.setAttribute('aria-expanded', 'true');
    A.opened(mobile, () => closeMobile(true));
  }
  function closeMobile(restoreFocus) {
    if (!mobile.classList.contains('open')) return;
    mobile.classList.remove('open'); burger.setAttribute('aria-expanded', 'false');
    A.closed(mobile, { restoreFocus });
  }
  burger.addEventListener('click', () => mobile.classList.contains('open') ? closeMobile(true) : openMobile());
  window.PUQITO.mobileMenu = { open: openMobile, close: closeMobile };

  /* expose globally so shop.js card clicks can call close() */
  window._puqitoPages = { open, close, closeAll };

  /* ── navbar links ── */
  const NAV_MAP = {
    'shop':  'shop',
    'craft': 'pg-craft',
    'story': 'story',
    'help':  'pg-help',
  };

  // desktop nav
  function nav(id, pgId) {
    const el = document.getElementById(id);
    if (el) el.addEventListener('click', e => { e.preventDefault(); open(pgId); router.sync(); });
  }
  nav('t-shop',  'shop');
  nav('t-craft', 'pg-craft');
  nav('t-story', 'story');
  nav('t-help',  'pg-help');

  // home link — close all pages
  document.getElementById('t-home').addEventListener('click', e => {
    e.preventDefault();
    closeAll();
    if (typeof window._puqitoCloseDetail === 'function') window._puqitoCloseDetail({ restoreFocus: false });
    router.sync();
  });

  // mobile nav
  document.querySelectorAll('#mobile a[data-k]').forEach(a => {
    a.addEventListener('click', e => {
      e.preventDefault();
      closeMobile(false);
      const k = a.dataset.k;
      if (k === 'home') {
        closeAll();
        if (typeof window._puqitoCloseDetail === 'function') window._puqitoCloseDetail({ restoreFocus: false });
        burger.focus({ preventScroll: true });
      } else {
        const id = NAV_MAP[k];
        if (id) open(id);
      }
      router.sync();
    });
  });

  /* ── back buttons (data-close attribute) ── */
  document.querySelectorAll('.pg-back[data-close]').forEach(btn => {
    btn.addEventListener('click', () => router.close());
  });

  /* Escape is handled centrally by PUQITO.a11y (closes the top overlay only) */

  /* ── FAQ accordion ── */
  const faq = document.getElementById('pg-help');
  function setAnswer(btn, open) {
    btn.setAttribute('aria-expanded', open);
    document.getElementById(btn.getAttribute('aria-controls')).hidden = !open;
  }
  faq.addEventListener('click', e => {
    const btn = e.target.closest('.faq-q');
    if (!btn) return;
    const active = faq.querySelector('.faq-q[aria-expanded="true"]');
    if (active) setAnswer(active, false);
    if (active !== btn) setAnswer(btn, true);
  });
  faq.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const btn = e.target.closest('.faq-item')?.querySelector('.faq-q[aria-expanded="true"]');
    if (!btn) return;
    e.preventDefault();
    setAnswer(btn, false);
    A.focus(btn);
  });
})();

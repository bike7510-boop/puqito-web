/* ==========================================================================
   Puqito — page navigation (Shop, Our Story, Help)
   ========================================================================== */
(() => {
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
      A.opened(el, () => close(id));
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
    if (el) el.addEventListener('click', e => { e.preventDefault(); open(pgId); });
  }
  nav('t-shop',  'shop');
  nav('t-craft', 'pg-craft');
  nav('t-story', 'story');
  nav('t-help',  'pg-help');

  // home link — close all pages
  document.getElementById('t-home').addEventListener('click', e => {
    e.preventDefault();
    closeAll();
  });

  // mobile nav
  document.querySelectorAll('#mobile a[data-k]').forEach(a => {
    a.addEventListener('click', e => {
      e.preventDefault();
      closeMobile(false);
      const k = a.dataset.k;
      if (k === 'home') {
        closeAll();
        burger.focus({ preventScroll: true });
      } else {
        const id = NAV_MAP[k];
        if (id) open(id);
      }
    });
  });

  /* ── back buttons (data-close attribute) ── */
  document.querySelectorAll('.pg-back[data-close]').forEach(btn => {
    btn.addEventListener('click', () => close(btn.dataset.close));
  });

  /* Escape is handled centrally by PUQITO.a11y (closes the top overlay only) */

  /* ── Legal page links ── */
  document.querySelectorAll('.legal-link[data-page]').forEach(btn => {
    btn.addEventListener('click', () => open(btn.dataset.page));
  });

  /* ── FAQ accordion ── */
  document.querySelectorAll('.faq-q').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const wasOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item.open').forEach(i => {
        i.classList.remove('open');
        i.querySelector('.faq-q').setAttribute('aria-expanded', 'false');
      });
      if (!wasOpen) { item.classList.add('open'); btn.setAttribute('aria-expanded', 'true'); }
    });
  });
})();

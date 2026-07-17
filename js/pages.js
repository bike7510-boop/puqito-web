/* ==========================================================================
   Puqito — page navigation (Shop, Our Story, Help)
   ========================================================================== */
(() => {
  /* ── open / close ── */
  function open(id) {
    // close any other open page first
    document.querySelectorAll('.pg.show').forEach(el => {
      if (el.id !== id) el.classList.remove('show');
    });
    const el = document.getElementById(id);
    if (el) {
      el.classList.add('show');
      if (id === 'shop' && typeof window._shopRender === 'function') {
        window._shopRender();
      }
    }
  }

  function close(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('show');
  }

  /* expose globally so shop.js card clicks can call close() */
  window._puqitoPages = { open, close };

  /* ── navbar links ── */
  const NAV_MAP = {
    'shop':  'shop',
    'story': 'story',
    'help':  'pg-help',
  };

  // desktop nav
  document.getElementById('t-shop') .addEventListener('click', e => { e.preventDefault(); open('shop'); });
  document.getElementById('t-story').addEventListener('click', e => { e.preventDefault(); open('story'); });
  document.getElementById('t-help') .addEventListener('click', e => { e.preventDefault(); open('pg-help'); });

  // home link — close all pages
  document.getElementById('t-home').addEventListener('click', e => {
    e.preventDefault();
    document.querySelectorAll('.pg.show').forEach(el => el.classList.remove('show'));
  });

  // mobile nav
  document.querySelectorAll('#mobile a[data-k]').forEach(a => {
    a.addEventListener('click', e => {
      e.preventDefault();
      document.getElementById('mobile').classList.remove('open');
      const k = a.dataset.k;
      if (k === 'home') {
        document.querySelectorAll('.pg.show').forEach(el => el.classList.remove('show'));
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

  /* ── Escape key ── */
  window.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.pg.show').forEach(el => el.classList.remove('show'));
    }
  });

  /* ── Legal page links ── */
  document.querySelectorAll('.legal-link[data-page]').forEach(btn => {
    btn.addEventListener('click', () => open(btn.dataset.page));
  });

  /* ── FAQ accordion ── */
  document.querySelectorAll('.faq-q').forEach(btn => {
    btn.addEventListener('click', () => {
      const item = btn.closest('.faq-item');
      const wasOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item.open').forEach(i => i.classList.remove('open'));
      if (!wasOpen) item.classList.add('open');
    });
  });
})();

/* ==========================================================================
   Puqito — cart
   Persists to localStorage. Dispatches 'cart-changed' on document on every
   mutation so the drawer and badge can react without polling.
   ========================================================================== */
(() => {
  if (!document.getElementById('puqito')) return;
  const KEY = 'puqito_cart';
  const P = window.PUQITO;
  const SIZES = ['S', 'M', 'L'];
  const MAX_QTY = 99;
  let checkingOut = false;

  /* Stored item shape (v2): { bagId, size: 'S'|'M'|'L', colorId, qty }.
     Name, image and price are NEVER stored — they are resolved from config.js at
     render time, so reordering PUQITO.bags or changing a price can't corrupt saved carts. */
  const bagById   = id => P.bags.find(b => P.bagId(b) === id) || null;
  const colorById = id => P.colors.find(c => c.id === id) || P.colors[0];
  const sameVariant = (a, b) => a.bagId === b.bagId && a.size === b.size && a.colorId === b.colorId;

  function normalize(raw) {
    if (!raw || typeof raw !== 'object') return null;
    let { bagId, size, colorId, qty } = raw;
    // migrate v1 items ({ bagIndex, bagName, eur, colorName, … }) by name, not by index
    if (!bagId && typeof raw.bagName === 'string') {
      const b = P.bags.find(x => x.name === raw.bagName); bagId = b && P.bagId(b);
    }
    if (!colorId && typeof raw.colorName === 'string') {
      const c = P.colors.find(x => x.name === raw.colorName); colorId = c && c.id;
    }
    if (!bagById(bagId)) return null;                    // product no longer exists
    if (!SIZES.includes(size)) size = 'M';
    if (typeof colorId !== 'string' || !P.colors.some(c => c.id === colorId)) colorId = P.colors[0].id;
    qty = Number(qty);
    if (!Number.isInteger(qty) || qty < 1) return null;   // rejects 1.5, Infinity, NaN, '3'
    qty = Math.min(MAX_QTY, qty);
    return { bagId, size, colorId, qty };
  }
  function load() {
    let v;
    try { v = JSON.parse(localStorage.getItem(KEY)); } catch { return []; }
    if (!Array.isArray(v)) return [];
    // re-merge lines that collapse to the same product after migration
    const out = [];
    v.map(normalize).filter(Boolean).forEach(i => {
      const same = out.find(o => sameVariant(o, i));
      if (same) same.qty = Math.min(MAX_QTY, same.qty + i.qty); else out.push(i);
    });
    return out;
  }
  // storage can be blocked (privacy mode, policy) or full: the cart keeps working in memory
  function save(items) {
    try { localStorage.setItem(KEY, JSON.stringify(items)); }
    catch (e) { console.warn('[Puqito] cart not persisted:', e && e.message); }
  }
  function notify() { document.dispatchEvent(new CustomEvent('cart-changed')); }

  /* unit price in EUR for a size, same rounding as the hero/detail page */
  function unitEur(bag, size) {
    return Math.round(bag.eur * P.settings.sizes[Math.max(0, SIZES.indexOf(size))]);
  }

  const cart = {
    items: load(),

    /* add({ bagId, size, colorId }) */
    add(item) {
      const n = normalize({ ...item, qty: 1 });
      if (!n) { console.warn('[Puqito] cart.add: unknown product', item); return; }
      if (item.colorId !== n.colorId) console.warn('[Puqito] cart.add: unknown colour', item.colorId, '→ Original');
      const existing = this.items.find(i => sameVariant(i, n));
      if (existing) existing.qty = Math.min(MAX_QTY, existing.qty + 1);
      else this.items.push(n);
      save(this.items); notify();
    },

    remove(idx) {
      if (checkingOut || !this.items[idx]) return;
      this.items.splice(idx, 1);
      save(this.items); notify();
    },

    updateQty(idx, qty) {
      if (checkingOut || !this.items[idx]) return;
      qty = Number(qty);
      if (!Number.isInteger(qty)) return;
      if (qty < 1) { this.remove(idx); return; }
      this.items[idx].qty = Math.min(MAX_QTY, qty);
      save(this.items); notify();
    },

    clear() { this.items = []; save(this.items); notify(); },

    /* resolve a stored item against the current catalog (null if the bag vanished) */
    resolve(item) {
      const bag = bagById(item.bagId); if (!bag) return null;
      const color = colorById(item.colorId);
      return { ...item, bag, color, name: bag.name, image: bag.image, colorName: P.tr(color, 'name'), unitEur: unitEur(bag, item.size) };
    },

    getCount() { return this.items.reduce((s, i) => s + i.qty, 0); },

    /* line total in the CURRENT currency: unit price rounded first, then × qty */
    lineAmount(item) { const r = this.resolve(item); return r ? P.convert(r.unitEur) * item.qty : 0; },

    /* total in the CURRENT currency = sum of the displayed line totals */
    getTotalAmount() { return this.items.reduce((s, i) => s + this.lineAmount(i), 0); },

    /* total in EUR (e.g. for analytics) */
    getTotal() { return this.items.reduce((s, i) => { const r = this.resolve(i); return s + (r ? r.unitEur * i.qty : 0); }, 0); },
  };

  P.cart = cart;

  // keep several open tabs in sync (another tab saved the cart)
  window.addEventListener('storage', e => {
    if (e.key !== KEY && e.key !== null) return;
    cart.items = load(); notify();
  });

  /* ── helpers ──────────────────────────────────────────────────────────── */
  const fmtPrice = window.PUQITO.fmtPrice;

  /* ── elements ─────────────────────────────────────────────────────────── */
  const drawer  = document.getElementById('cart-drawer');
  const overlay = document.getElementById('cart-overlay');
  const iconWrap = document.getElementById('cart-icon-btn');
  const badge   = document.getElementById('cart-badge');
  const itemsEl = document.getElementById('cart-items');
  const totalEl = document.getElementById('cart-total');
  const emptyEl = document.getElementById('cart-empty');
  const checkoutBtn = document.getElementById('cart-checkout');

  /* ── open / close ─────────────────────────────────────────────────────── */
  const A = P.a11y;
  // modal: everything else goes inert; the dimmed backdrop stays clickable to close
  A.register(drawer, { modal: true, keep: ['cart-overlay'], initial: '#cart-close' });
  function openDrawer() {
    renderDrawer();
    drawer.classList.add('open');
    overlay.classList.add('open');
    iconWrap.setAttribute('aria-expanded', 'true');
    A.opened(drawer, closeDrawer, { opener: iconWrap });
  }
  function closeDrawer() {
    if (!drawer.classList.contains('open')) return;
    drawer.classList.remove('open');
    overlay.classList.remove('open');
    iconWrap.setAttribute('aria-expanded', 'false');
    A.closed(drawer);
  }
  window._puqitoCloseCart = closeDrawer;

  /* ── render ───────────────────────────────────────────────────────────── */
  function renderDrawer() {
    // remember which row control had focus so a rebuild doesn't drop keyboard users on <body>
    const f = document.activeElement;
    const had = f && itemsEl.contains(f) ? { idx: +f.dataset.idx, kind: f.classList.contains('cart-rm') ? 'rm' : 'qty' + f.dataset.delta } : null;
    renderRows();
    if (!had) return;
    const rows = itemsEl.querySelectorAll('.cart-item');
    const row = rows[Math.min(had.idx, rows.length - 1)];
    const sel = had.kind === 'rm' ? '.cart-rm' : '.cart-qty-btn[data-delta="' + had.kind.slice(3) + '"]';
    const target = (row && row.querySelector(sel + ':not(:disabled)')) || (row && row.querySelector('button:not(:disabled)')) || document.getElementById('cart-close');
    if (target) target.focus({ preventScroll: true });
  }
  function renderRows() {
    totalEl.textContent = P.fmtAmount(cart.getTotalAmount());
    checkoutBtn.disabled = checkingOut || cart.items.length === 0;

    itemsEl.innerHTML = '';
    if (cart.items.length === 0) {
      emptyEl.style.display = 'flex';
      return;
    }
    emptyEl.style.display = 'none';

    cart.items.forEach((stored, idx) => {
      const item = cart.resolve(stored); if (!item) return;
      const row = document.createElement('div');
      row.className = 'cart-item';

      const thumb = document.createElement('div');
      thumb.className = 'cart-item-thumb';
      thumb.setAttribute('aria-hidden', 'true');
      if (item.color.hex) {
        const swatch = document.createElement('span');
        swatch.className = 'cart-item-swatch';
        swatch.style.backgroundColor = item.color.hex;
        thumb.appendChild(swatch);
      } else {
        const img = document.createElement('img');
        img.className = 'cart-item-img';
        img.src = P.assetUrl(item.image);
        img.alt = '';
        thumb.appendChild(img);
      }

      const info = document.createElement('div');
      info.className = 'cart-item-info';
      const name = document.createElement('div');
      name.className = 'cart-item-name'; name.textContent = item.name;
      info.appendChild(name);
      const meta = item.size + ' \u00b7 ' + item.colorName;
      const metaEl = document.createElement('div');
      metaEl.className = 'cart-item-meta'; metaEl.textContent = meta;
      info.appendChild(metaEl);
      const variant = { item: item.name + ' \u00b7 ' + meta };
      const price = document.createElement('div');
      price.className = 'cart-item-price'; price.textContent = P.fmtAmount(cart.lineAmount(stored));
      if (item.qty > 1) price.title = item.qty + ' \u00d7 ' + fmtPrice(item.unitEur);
      info.appendChild(price);

      const ctrl = document.createElement('div');
      ctrl.className = 'cart-item-ctrl';
      const dec = document.createElement('button');
      dec.className = 'cart-qty-btn'; dec.dataset.idx = idx; dec.dataset.delta = '-1'; dec.textContent = '\u2212';
      dec.setAttribute('aria-label', A.t('cartLess', variant));
      const qty = document.createElement('span');
      qty.className = 'cart-qty'; qty.textContent = item.qty;
      const inc = document.createElement('button');
      inc.className = 'cart-qty-btn'; inc.dataset.idx = idx; inc.dataset.delta = '1'; inc.textContent = '+';
      inc.setAttribute('aria-label', A.t('cartMore', variant));
      const rm = document.createElement('button');
      rm.className = 'cart-rm'; rm.dataset.idx = idx; rm.textContent = '\u00d7';
      rm.setAttribute('aria-label', A.t('cartRemove', variant));
      // Rebuilds must keep edits locked while Shoptet owns the submitted quantities.
      dec.disabled = inc.disabled = rm.disabled = checkingOut;
      ctrl.append(dec, qty, inc, rm);

      row.append(thumb, info, ctrl);
      itemsEl.appendChild(row);
    });
  }

  let lastCount = cart.getCount();
  function renderBadge() {
    const n = cart.getCount();
    badge.textContent = n;
    badge.style.display = n > 0 ? 'flex' : 'none';
    badge.setAttribute('aria-hidden', 'true');           // the count is in the button's name instead
    iconWrap.setAttribute('aria-label', n > 0 ? A.t('cartAriaCount', { n }) : A.t('cartAria'));
    if (n > lastCount) A.announce(A.t('cartAdded', { n }));
    if (n > lastCount) {
      badge.classList.remove('pop'); void badge.offsetWidth; badge.classList.add('pop');
      iconWrap.classList.remove('bump'); void iconWrap.offsetWidth; iconWrap.classList.add('bump');
    }
    lastCount = n;
  }

  /* ── events ───────────────────────────────────────────────────────────── */
  iconWrap.addEventListener('click', openDrawer);
  document.getElementById('cart-close').addEventListener('click', closeDrawer);
  overlay.addEventListener('click', closeDrawer);

  document.addEventListener('click', e => {
    if (e.target.matches('.cart-qty-btn')) {
      const idx   = +e.target.dataset.idx;
      const delta = +e.target.dataset.delta;
      if (!cart.items[idx]) return;
      cart.updateQty(idx, cart.items[idx].qty + delta);
    }
    if (e.target.matches('.cart-rm')) {
      cart.remove(+e.target.dataset.idx);
    }
  });

  document.addEventListener('cart-changed', () => {
    renderBadge();
    if (drawer.classList.contains('open')) renderDrawer();
  });

  // the button's accessible name is translated
  document.addEventListener('lang-changed', () => {
    renderBadge();
    if (drawer.classList.contains('open')) renderDrawer();   // colour names are translated
  });

  // re-render prices when currency switches
  document.addEventListener('currency-changed', () => {
    if (drawer.classList.contains('open')) renderDrawer();
  });

  renderBadge();

  /* ── Shoptet checkout ─────────────────────────────────────────────────── */
  /* The page runs ON the Shoptet storefront, so items go straight into Shoptet's
     real cart via its front-end API, one at a time, waiting for Shoptet's own
     success/failure events. All-or-nothing up front: if any line has no product
     code, nothing is sent and the customer is told which bag is the problem.
     https://developers.shoptet.com/templates/add-to-cart-javascript/ */
  const SHOPTET = P.shoptet || {};
  const ADD_TIMEOUT_MS = 8000;

  function t(key) {
    const l = document.documentElement.lang === 'cs' ? 'cz' : document.documentElement.lang;
    const T = P.i18n || {};
    return (T[l] && T[l][key]) || (T.en && T.en[key]) || '';
  }

  // status line under the checkout button (created once, announced to screen readers)
  const msgEl = document.createElement('div');
  msgEl.className = 'cart-msg'; msgEl.setAttribute('role', 'status'); msgEl.hidden = true;
  checkoutBtn.insertAdjacentElement('afterend', msgEl);
  function showMsg(text, isError) {
    msgEl.textContent = text; msgEl.hidden = !text;
    msgEl.classList.toggle('is-error', !!isError);
  }
  document.addEventListener('cart-changed', () => { if (!checkingOut) showMsg(''); });

  const shoptetApi = () => {
    const s = window.shoptet;
    return s && s.cartShared && typeof s.cartShared.addToCart === 'function' ? s.cartShared : null;
  };

  /* Add one product and resolve true/false on Shoptet's events (or timeout). */
  function addOne(api, productCode, amount) {
    return new Promise(resolve => {
      let done = false;
      const finish = ok => {
        if (done) return; done = true; clearTimeout(timer);
        document.removeEventListener('ShoptetCartAddCartItem', onOk);
        document.removeEventListener('ShoptetCartAddCartItemFailed', onFail);
        resolve(ok);
      };
      const onOk = () => finish(true), onFail = () => finish(false);
      const timer = setTimeout(() => finish(false), ADD_TIMEOUT_MS);
      document.addEventListener('ShoptetCartAddCartItem', onOk);
      document.addEventListener('ShoptetCartAddCartItemFailed', onFail);
      try { api.addToCart({ productCode, amount }, true); }
      catch (e) { console.warn('[Puqito] shoptet addToCart threw:', e); finish(false); }
    });
  }

  async function checkout() {
    if (checkingOut || cart.items.length === 0) return;

    const api = shoptetApi();
    if (!api) {
      // The offsite link sends no items, so it works without variant codes.
      const base = (SHOPTET.storeUrl || '').replace(/\/$/, '');
      showMsg(t('coOffsite'), false);
      if (base) window.open(base, '_blank', 'noopener');
      return;
    }

    const lines = cart.items.map(i => {
      const r = cart.resolve(i);
      return { item: { ...i }, r, code: r ? P.shoptetCode(r.bag, i.size, i.colorId) : null };
    });
    const missing = lines.filter(l => !l.code);
    if (missing.length) {
      const names = missing.map(l => l.r ? [l.r.name, l.item.size, l.item.colorId !== P.colors[0].id ? l.r.colorName : ''].filter(Boolean).join(' \u00b7 ') : l.item.bagId);
      console.warn('[Puqito] checkout blocked, no Shoptet code for:', names);
      showMsg(t('coMissing') + ' ' + names.join(', ') + '. ' + t('coMissingHint'), true);
      return;
    }

    checkingOut = true;
    if (document.activeElement === checkoutBtn) document.getElementById('cart-close').focus();
    renderDrawer();
    showMsg(t('coBusy'));
    let added = 0;
    try {
      for (const l of lines) {
        if (!await addOne(api, l.code, l.item.qty)) break;
        added++;
        // Match by variant because another tab can replace the cart during the request.
        // Only subtract what Shoptet accepted so any extra units stay in the local cart.
        const idx = cart.items.findIndex(item => sameVariant(item, l.item));
        if (idx < 0) continue;
        cart.items[idx].qty -= l.item.qty;
        if (cart.items[idx].qty <= 0) cart.items.splice(idx, 1);
        save(cart.items); notify();
      }
    } finally {
      checkingOut = false;
      renderDrawer();
    }

    if (added === lines.length) {
      showMsg('');
      window.location.href = SHOPTET.cartPath || '/kosik/';
    } else {
      showMsg(t('coFailed'), true);
    }
  }

  checkoutBtn.addEventListener('click', checkout);
})();

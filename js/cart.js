/* ==========================================================================
   Puqito — cart
   Persists to localStorage. Dispatches 'cart-changed' on document on every
   mutation so the drawer and badge can react without polling.
   ========================================================================== */
(() => {
  const KEY = 'puqito_cart';

  function isValidItem(i) {
    return i && typeof i === 'object' &&
      typeof i.bagName === 'string' && typeof i.eur === 'number' &&
      typeof i.qty === 'number' && i.qty > 0;
  }
  function load() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY));
      return Array.isArray(v) ? v.filter(isValidItem) : [];
    } catch { return []; }
  }
  function save(items) { localStorage.setItem(KEY, JSON.stringify(items)); }
  function notify()    { document.dispatchEvent(new CustomEvent('cart-changed')); }

  const cart = {
    items: load(),

    add(item) {
      const existing = this.items.find(i =>
        i.bagIndex === item.bagIndex && i.size === item.size && i.colorName === item.colorName
      );
      if (existing) { existing.qty++; }
      else           { this.items.push({ ...item, qty: 1 }); }
      save(this.items); notify();
    },

    remove(idx) {
      this.items.splice(idx, 1);
      save(this.items); notify();
    },

    updateQty(idx, qty) {
      if (qty < 1) { this.remove(idx); return; }
      this.items[idx].qty = qty;
      save(this.items); notify();
    },

    clear() { this.items = []; save(this.items); notify(); },

    getCount() { return this.items.reduce((s, i) => s + i.qty, 0); },

    getTotal() {
      return this.items.reduce((s, i) => s + i.eur * i.qty, 0);
    },
  };

  window.PUQITO.cart = cart;

  /* ── helpers ──────────────────────────────────────────────────────────── */
  const fmtPrice = window.PUQITO.fmtPrice;

  /* ── elements ─────────────────────────────────────────────────────────── */
  const drawer  = document.getElementById('cart-drawer');
  const overlay = document.getElementById('cart-overlay');
  const badge   = document.getElementById('cart-badge');
  const itemsEl = document.getElementById('cart-items');
  const totalEl = document.getElementById('cart-total');
  const emptyEl = document.getElementById('cart-empty');
  const checkoutBtn = document.getElementById('cart-checkout');

  /* ── open / close ─────────────────────────────────────────────────────── */
  function openDrawer()  { drawer.classList.add('open'); overlay.classList.add('open'); renderDrawer(); }
  function closeDrawer() { drawer.classList.remove('open'); overlay.classList.remove('open'); }

  /* ── render ───────────────────────────────────────────────────────────── */
  function renderDrawer() {
    totalEl.textContent = fmtPrice(cart.getTotal());
    checkoutBtn.disabled = cart.items.length === 0;

    itemsEl.innerHTML = '';
    if (cart.items.length === 0) {
      emptyEl.style.display = 'flex';
      return;
    }
    emptyEl.style.display = 'none';

    cart.items.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'cart-item';

      const img = document.createElement('img');
      img.className = 'cart-item-img'; img.src = item.bagImage; img.alt = item.bagName;

      const info = document.createElement('div');
      info.className = 'cart-item-info';
      const name = document.createElement('div');
      name.className = 'cart-item-name'; name.textContent = item.bagName;
      info.appendChild(name);
      const meta = [item.size, item.colorName !== 'Original' ? item.colorName : ''].filter(Boolean).join(' \u00b7 ');
      if (meta) {
        const metaEl = document.createElement('div');
        metaEl.className = 'cart-item-meta'; metaEl.textContent = meta;
        info.appendChild(metaEl);
      }
      const price = document.createElement('div');
      price.className = 'cart-item-price'; price.textContent = fmtPrice(item.eur);
      info.appendChild(price);

      const ctrl = document.createElement('div');
      ctrl.className = 'cart-item-ctrl';
      const dec = document.createElement('button');
      dec.className = 'cart-qty-btn'; dec.dataset.idx = idx; dec.dataset.delta = '-1'; dec.textContent = '\u2212';
      const qty = document.createElement('span');
      qty.className = 'cart-qty'; qty.textContent = item.qty;
      const inc = document.createElement('button');
      inc.className = 'cart-qty-btn'; inc.dataset.idx = idx; inc.dataset.delta = '1'; inc.textContent = '+';
      const rm = document.createElement('button');
      rm.className = 'cart-rm'; rm.dataset.idx = idx; rm.textContent = '\u00d7';
      ctrl.append(dec, qty, inc, rm);

      row.append(img, info, ctrl);
      itemsEl.appendChild(row);
    });
  }

  let lastCount = cart.getCount();
  const iconWrap = document.getElementById('cart-icon-btn');
  function renderBadge() {
    const n = cart.getCount();
    badge.textContent = n;
    badge.style.display = n > 0 ? 'flex' : 'none';
    if (n > lastCount) {
      badge.classList.remove('pop'); void badge.offsetWidth; badge.classList.add('pop');
      iconWrap.classList.remove('bump'); void iconWrap.offsetWidth; iconWrap.classList.add('bump');
    }
    lastCount = n;
  }

  /* ── events ───────────────────────────────────────────────────────────── */
  document.getElementById('cart-icon-btn').addEventListener('click', openDrawer);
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

  // re-render prices when currency switches
  document.addEventListener('currency-changed', () => {
    if (drawer.classList.contains('open')) renderDrawer();
  });

  renderBadge();

  /* ── Shoptet checkout ─────────────────────────────────────────────────── */
  const SHOPTET = window.PUQITO.shoptet || {};
  const BAGS    = window.PUQITO.bags;

  /**
   * Build a Shoptet add-to-cart URL for one item.
   * Format: {storeUrl}/action/CartContent/add?productGuid={guid}&count={qty}
   * If no GUID is set for this product, falls back to the store homepage.
   */
  function shoptetAddUrl(item, redirectUrl) {
    const base = (SHOPTET.storeUrl || '').replace(/\/$/, '');
    const bag  = BAGS[item.bagIndex];
    const guid = bag && bag.shoptetGuid;
    if (!base) return null;
    if (!guid) return base; // no GUID yet → go to store homepage
    let url = base + '/action/CartContent/add?productGuid=' + encodeURIComponent(guid) +
              '&count=' + item.qty;
    if (redirectUrl) url += '&redirectTo=' + encodeURIComponent(redirectUrl);
    return url;
  }

  /**
   * Redirect to Shoptet, pre-filling the cart with all items.
   * Shoptet doesn't support batch add, so we chain add-to-cart redirects:
   * item[n] adds to cart → redirects to item[n-1] add → … → final checkout page.
   * Items are chained last-to-first so the redirect resolves in order.
   */
  function goToShoptet() {
    const base = (SHOPTET.storeUrl || '').replace(/\/$/, '');
    if (!base) {
      alert('Our store link isn’t available right now. Please try again shortly or email hello@puqito.com.');
      return;
    }

    const items = cart.items;
    if (items.length === 0) return;

    // Check if any item has a GUID — if not, just go to store
    const anyGuid = items.some(i => BAGS[i.bagIndex] && BAGS[i.bagIndex].shoptetGuid);
    if (!anyGuid) {
      window.open(base, '_blank', 'noopener');
      return;
    }

    // Chain redirects from last item to first
    const checkout = base + '/cart/';
    let nextUrl = checkout;
    for (let i = items.length - 1; i >= 0; i--) {
      nextUrl = shoptetAddUrl(items[i], nextUrl) || nextUrl;
    }
    window.open(nextUrl, '_blank', 'noopener');
  }

  document.getElementById('cart-checkout').addEventListener('click', () => {
    if (cart.items.length > 0) goToShoptet();
  });
})();

/* ==========================================================================
   Puqito — cart
   Persists to localStorage. Dispatches 'cart-changed' on document on every
   mutation so the drawer and badge can react without polling.
   ========================================================================== */
(() => {
  const KEY  = 'puqito_cart';
  const RATE = window.PUQITO.settings.rate;

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; }
    catch { return []; }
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
  function getCur() {
    const lbl = document.getElementById('curLbl');
    return lbl && lbl.textContent.includes('CZK') ? 'CZK' : 'EUR';
  }
  function fmtPrice(eur) {
    if (getCur() === 'EUR') return '\u20AC' + eur;
    const k = Math.round(eur * RATE / 10) * 10;
    return k.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f') + '\u00a0K\u010d';
  }

  /* ── elements ─────────────────────────────────────────────────────────── */
  const drawer  = document.getElementById('cart-drawer');
  const overlay = document.getElementById('cart-overlay');
  const badge   = document.getElementById('cart-badge');
  const itemsEl = document.getElementById('cart-items');
  const totalEl = document.getElementById('cart-total');
  const emptyEl = document.getElementById('cart-empty');

  /* ── open / close ─────────────────────────────────────────────────────── */
  function openDrawer()  { drawer.classList.add('open'); overlay.classList.add('open'); renderDrawer(); }
  function closeDrawer() { drawer.classList.remove('open'); overlay.classList.remove('open'); }

  /* ── render ───────────────────────────────────────────────────────────── */
  function renderDrawer() {
    const cur   = getCur();
    const total = cart.getTotal();
    const disp  = cur === 'EUR'
      ? fmtPrice(total) + ' EUR'
      : fmtPrice(total);

    totalEl.textContent = disp;

    if (cart.items.length === 0) {
      itemsEl.innerHTML = '';
      emptyEl.style.display = 'flex';
      return;
    }
    emptyEl.style.display = 'none';
    itemsEl.innerHTML = '';

    cart.items.forEach((item, idx) => {
      const row = document.createElement('div');
      row.className = 'cart-item';
      const meta = [item.size, item.colorName !== 'Original' ? item.colorName : ''].filter(Boolean).join(' · ');
      row.innerHTML =
        '<img class="cart-item-img" src="' + item.bagImage + '" alt="' + item.bagName + '">' +
        '<div class="cart-item-info">' +
          '<div class="cart-item-name">' + item.bagName + '</div>' +
          (meta ? '<div class="cart-item-meta">' + meta + '</div>' : '') +
          '<div class="cart-item-price">' + fmtPrice(item.eur) + '</div>' +
        '</div>' +
        '<div class="cart-item-ctrl">' +
          '<button class="cart-qty-btn" data-idx="' + idx + '" data-delta="-1">\u2212</button>' +
          '<span class="cart-qty">' + item.qty + '</span>' +
          '<button class="cart-qty-btn" data-idx="' + idx + '" data-delta="1">+</button>' +
          '<button class="cart-rm" data-idx="' + idx + '">\u00d7</button>' +
        '</div>';
      itemsEl.appendChild(row);
    });
  }

  function renderBadge() {
    const n = cart.getCount();
    badge.textContent = n;
    badge.style.display = n > 0 ? 'flex' : 'none';
  }

  /* ── events ───────────────────────────────────────────────────────────── */
  document.getElementById('cart-icon-btn').addEventListener('click', openDrawer);
  document.getElementById('cart-close').addEventListener('click', closeDrawer);
  overlay.addEventListener('click', closeDrawer);

  document.addEventListener('click', e => {
    if (e.target.matches('.cart-qty-btn')) {
      const idx   = +e.target.dataset.idx;
      const delta = +e.target.dataset.delta;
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
  const curLbl = document.getElementById('curLbl');
  if (curLbl) {
    new MutationObserver(() => {
      if (drawer.classList.contains('open')) renderDrawer();
    }).observe(curLbl, { childList: true, characterData: true, subtree: true });
  }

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
      alert('Shoptet store URL is not configured yet. Add it to js/config.js.');
      return;
    }

    const items = cart.items;
    if (items.length === 0) return;

    // Check if any item has a GUID — if not, just go to store
    const anyGuid = items.some(i => BAGS[i.bagIndex] && BAGS[i.bagIndex].shoptetGuid);
    if (!anyGuid) {
      window.open(base, '_blank');
      return;
    }

    // Chain redirects from last item to first
    const checkout = base + '/cart/';
    let nextUrl = checkout;
    for (let i = items.length - 1; i >= 0; i--) {
      nextUrl = shoptetAddUrl(items[i], nextUrl) || nextUrl;
    }
    window.open(nextUrl, '_blank');
  }

  document.getElementById('cart-checkout').addEventListener('click', () => {
    if (cart.items.length > 0) goToShoptet();
  });
})();

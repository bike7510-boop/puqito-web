/* ==========================================================================
   Puqito — shop page
   ========================================================================== */
(() => {
  if (!document.getElementById('puqito')) return;
  const P = window.PUQITO;
  const BAGS    = P.bags;
  const ROMAN   = ['I','II','III','IV','V','VI','VII','VIII','IX','X'];
  const fmtPrice = P.fmtPrice;
  function t(){ const T=window.PUQITO.i18n, l=document.documentElement.lang==='cs'?'cz':document.documentElement.lang; return (T&&T[l])||T.en; }

  /* ── derive filter options from product names ── */
  function parseType(name) {
    const n = name.toLowerCase();
    if (n.includes('crossbody')) return 'Crossbody';
    if (n.includes('bucket'))   return 'Bucket';
    if (n.includes('tote'))     return 'Tote';
    if (n.includes('clutch'))   return 'Clutch';
    return 'Bag';
  }

  function parseColor(name) {
    return name.split(' ')[0];
  }

  // parseType() returns a stable English id; the button label is translated
  const TYPE_KEY = { Crossbody: 'craftCrossbody', Bucket: 'typeBucket', Tote: 'typeTote', Clutch: 'typeClutch', Bag: 'typeBag' };
  const typeLabel = (ty, T) => T[TYPE_KEY[ty]] || ty;
  // "4 items" with real plural forms (sk/cz: 1 kabelka · 2–4 kabelky · 5+ kabeliek/kabelek)
  function itemCount(n, T) {
    const l = document.documentElement.lang || 'en';
    let form = 'other';
    try { form = new Intl.PluralRules(l).select(n); } catch (e) {}
    const tpl = form === 'one' ? T.itemsOne : form === 'few' ? T.itemsFew : T.itemsMany;
    return (tpl || '{n}').replace('{n}', n);
  }

  const allTypes  = [...new Set(BAGS.map(b => parseType(b.name)))];
  const allColors = [...new Set(BAGS.map(b => parseColor(b.name)))];

  let activeType  = null;
  let activeColor = null;
  let sortMode    = 'default';

  /* ── filter buttons ── */
  function makeBtn(label, active, onClick, key) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'shop-filter-btn' + (active ? ' active' : '');
    b.textContent = label;
    b.setAttribute('aria-pressed', active ? 'true' : 'false');
    b.dataset.key = key;             // stable id so focus survives the re-render
    b.onclick = onClick;
    return b;
  }

  /* ── shared filter (sort is applied separately, only to the rendered grid) ── */
  function filtered() {
    let list = BAGS.map((b, i) => ({ ...b, _i: i }));
    if (activeType)  list = list.filter(b => parseType(b.name)  === activeType);
    if (activeColor) list = list.filter(b => parseColor(b.name) === activeColor);
    return list;
  }

  function renderFilters() {
    const typeWrap  = document.getElementById('shop-type-filters');
    const colorWrap = document.getElementById('shop-color-filters');
    const sortWrap  = document.getElementById('shop-sort-opts');
    const T = t();

    typeWrap.innerHTML = '';
    typeWrap.appendChild(makeBtn(T.filterAll, activeType === null, () => { activeType = null; render(); }, 'type:*'));
    allTypes.forEach(ty => typeWrap.appendChild(makeBtn(typeLabel(ty, T), activeType === ty, () => { activeType = ty; render(); }, 'type:' + ty)));

    colorWrap.innerHTML = '';
    colorWrap.appendChild(makeBtn(T.filterAll, activeColor === null, () => { activeColor = null; render(); }, 'color:*'));
    allColors.forEach(c => colorWrap.appendChild(makeBtn(T['col' + c] || c, activeColor === c, () => { activeColor = c; render(); }, 'color:' + c)));

    sortWrap.innerHTML = '';
    [['default',T.sortDefault],['asc',T.sortPriceAsc],['desc',T.sortPriceDesc]].forEach(([key, lbl]) => {
      sortWrap.appendChild(makeBtn(lbl, sortMode === key, () => { sortMode = key; render(); }, 'sort:' + key));
    });
  }

  /* ── product grid ── */
  function renderGrid() {
    const list = filtered();
    if (sortMode === 'asc')  list.sort((a, b) => a.eur - b.eur);
    if (sortMode === 'desc') list.sort((a, b) => b.eur - a.eur);

    const grid = document.getElementById('shop-grid');
    grid.innerHTML = '';

    const T = t();
    list.forEach((bag, idx) => {
      // a real keyboard control: Tab-reachable, Enter/Space open it, named "Navy Bucket, €78"
      const card = document.createElement('div');
      card.className = 'shop-card';
      card.dataset.bag = bag._i;
      card.tabIndex = 0;
      card.setAttribute('role', 'button');
      card.setAttribute('aria-label', bag.name + ', ' + fmtPrice(bag.eur));
      card.style.animationDelay = (Math.min(idx, 10) * 0.045) + 's'; // cascading reveal, capped so a long catalog doesn't drag

      const el = (tag, cls, text) => { const e = document.createElement(tag); e.className = cls; if (text != null) e.textContent = text; return e; };
      const num = el('div', 'shop-card-num', ROMAN[bag._i] || String(bag._i + 1));
      const wrap = el('div', 'shop-card-img-wrap');
      const img = el('img', 'shop-card-img'); img.src = P.assetUrl(bag.image); img.alt = ''; img.loading = 'lazy';
      wrap.appendChild(img);
      const body = el('div', 'shop-card-body');
      const row = el('div', 'shop-card-row');
      row.append(el('span', 'shop-card-name', bag.name), el('span', 'shop-card-price', fmtPrice(bag.eur)));
      body.append(el('div', 'shop-card-brand', 'P U Q I T O'), row,
                  el('div', 'shop-card-desc', T.shopCardDesc || 'Handmade crochet bag \u00b7 natural cotton yarn'));
      [num, wrap, body].forEach(n => n.setAttribute('aria-hidden', 'true'));
      card.append(num, wrap, body);

      const openIt = () => { if (typeof window._puqitoOpenDetail === 'function') window._puqitoOpenDetail(bag._i); };
      card.addEventListener('click', openIt);
      card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openIt(); }
      });

      grid.appendChild(card);
    });
  }

  /* re-rendering replaces the buttons/cards — put keyboard focus back on the equivalent one */
  function keepFocus(fn) {
    const f = document.activeElement;
    const key = f && f.dataset ? (f.dataset.key ? '[data-key="' + CSS.escape(f.dataset.key) + '"]'
                                : f.classList.contains('shop-card') ? '.shop-card[data-bag="' + f.dataset.bag + '"]' : null) : null;
    fn();
    if (!key) return;
    const again = document.querySelector('#shop ' + key) || document.querySelector('#shop .shop-card');
    if (again) again.focus({ preventScroll: true });
  }

  function render() { keepFocus(renderNow); }
  function renderNow() {
    renderFilters();
    renderGrid();
    // update mobile item count
    const countEl = document.getElementById('shop-count');
    if (countEl) {
      const n = filtered().length;
      countEl.textContent = itemCount(n, t());
    }
  }


  /* mobile filter toggle */
  const filterToggle = document.getElementById('shop-filter-toggle');
  const sidebar      = document.getElementById('shop-sidebar');
  if (filterToggle && sidebar) {
    filterToggle.setAttribute('aria-controls', 'shop-sidebar');
    filterToggle.setAttribute('aria-expanded', 'false');
    filterToggle.addEventListener('click', () => {
      const open = sidebar.classList.toggle('mobile-open');
      filterToggle.setAttribute('aria-expanded', String(open));
      filterToggle.querySelector('svg').style.opacity = open ? '.5' : '1';
    });
  }

  /* expose so pages.js can call render() when shop opens */
  window._shopRender = render;

  /* re-render prices/labels when currency or language changes, but only if the shop is open */
  document.addEventListener('currency-changed', () => {
    if (document.getElementById('shop').classList.contains('show')) keepFocus(renderGrid);
  });
  document.addEventListener('lang-changed', () => {
    if (document.getElementById('shop').classList.contains('show')) render();
  });
})();

/* ==========================================================================
   Puqito — shop page
   ========================================================================== */
(() => {
  const BAGS    = window.PUQITO.bags;
  const ROMAN   = ['I','II','III','IV','V','VI','VII','VIII','IX','X'];
  const fmtPrice = window.PUQITO.fmtPrice;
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

  const allTypes  = [...new Set(BAGS.map(b => parseType(b.name)))];
  const allColors = [...new Set(BAGS.map(b => parseColor(b.name)))];

  let activeType  = null;
  let activeColor = null;
  let sortMode    = 'default';

  /* ── filter buttons ── */
  function makeBtn(label, active, onClick) {
    const b = document.createElement('button');
    b.className = 'shop-filter-btn' + (active ? ' active' : '');
    b.textContent = label;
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
    typeWrap.appendChild(makeBtn(T.filterAll, activeType === null, () => { activeType = null; render(); }));
    allTypes.forEach(ty => typeWrap.appendChild(makeBtn(ty, activeType === ty, () => { activeType = ty; render(); })));

    colorWrap.innerHTML = '';
    colorWrap.appendChild(makeBtn(T.filterAll, activeColor === null, () => { activeColor = null; render(); }));
    allColors.forEach(c => colorWrap.appendChild(makeBtn(c, activeColor === c, () => { activeColor = c; render(); })));

    sortWrap.innerHTML = '';
    [['default',T.sortDefault],['asc',T.sortPriceAsc],['desc',T.sortPriceDesc]].forEach(([key, lbl]) => {
      sortWrap.appendChild(makeBtn(lbl, sortMode === key, () => { sortMode = key; render(); }));
    });
  }

  /* ── product grid ── */
  function renderGrid() {
    const list = filtered();
    if (sortMode === 'asc')  list.sort((a, b) => a.eur - b.eur);
    if (sortMode === 'desc') list.sort((a, b) => b.eur - a.eur);

    const grid = document.getElementById('shop-grid');
    grid.innerHTML = '';

    list.forEach((bag, idx) => {
      const card = document.createElement('div');
      card.className = 'shop-card';
      card.style.animationDelay = (Math.min(idx, 10) * 0.045) + 's'; // cascading reveal, capped so a long catalog doesn't drag
      card.innerHTML =
        '<div class="shop-card-num">' + (ROMAN[bag._i] || bag._i + 1) + '</div>' +
        '<div class="shop-card-img-wrap">' +
          '<img class="shop-card-img" src="' + bag.image + '" alt="' + bag.name + '" loading="lazy">' +
        '</div>' +
        '<div class="shop-card-body">' +
          '<div class="shop-card-brand">P U Q I T O</div>' +
          '<div class="shop-card-row">' +
            '<span class="shop-card-name">' + bag.name + '</span>' +
            '<span class="shop-card-price">' + fmtPrice(bag.eur) + '</span>' +
          '</div>' +
          '<div class="shop-card-desc">Handmade crochet bag \u00b7 natural cotton yarn</div>' +
        '</div>';

      card.addEventListener('click', () => {
        if (typeof window._puqitoOpenDetail === 'function') {
          window._puqitoOpenDetail(bag._i);
        } else {
          // fallback: populate detail manually if hero not ready
          const b = BAGS[bag._i];
          document.getElementById('d-img').src = b.image;
          document.getElementById('d-name').textContent = b.name;
          document.getElementById('d-price').textContent = fmtPrice(b.eur);
          document.getElementById('detail').classList.add('show');
        }
      });

      grid.appendChild(card);
    });
  }

  function render() {
    renderFilters();
    renderGrid();
    // update mobile item count
    const countEl = document.getElementById('shop-count');
    if (countEl) {
      const n = filtered().length;
      countEl.textContent = n + ' item' + (n !== 1 ? 's' : '');
    }
  }


  /* mobile filter toggle */
  const filterToggle = document.getElementById('shop-filter-toggle');
  const sidebar      = document.getElementById('shop-sidebar');
  if (filterToggle && sidebar) {
    filterToggle.addEventListener('click', () => {
      const open = sidebar.classList.toggle('mobile-open');
      filterToggle.querySelector('svg').style.opacity = open ? '.5' : '1';
    });
  }

  /* expose so pages.js can call render() when shop opens */
  window._shopRender = render;

  /* re-render prices/labels when currency or language changes, but only if the shop is open */
  document.addEventListener('currency-changed', () => {
    if (document.getElementById('shop').classList.contains('show')) renderGrid();
  });
  document.addEventListener('lang-changed', () => {
    if (document.getElementById('shop').classList.contains('show')) render();
  });
})();

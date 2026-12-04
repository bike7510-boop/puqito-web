/* ==========================================================================
   Puqito — Craft / Details page renderer
   ========================================================================== */
(() => {
  const Y = window.PUQITO.yarn;
  const STITCHES = window.PUQITO.stitches;
  const STRAPS   = window.PUQITO.straps;
  function t(){ const T=window.PUQITO.i18n, l=document.documentElement.lang==='cs'?'cz':document.documentElement.lang; return (T&&T[l])||T.en; }

  function render(){
    const T = t();
    const tr = window.PUQITO.tr;

    /* ── Yarn quality cards ── */
    const qGrid = document.getElementById('craft-quality-grid');
    if (qGrid) {
      qGrid.innerHTML = '';
      Y.quality.forEach(q => {
        const card = document.createElement('div');
        card.className = 'craft-quality-card';
        card.innerHTML =
          '<div class="craft-quality-card-label">' + tr(q, 'label') + '</div>' +
          '<div class="craft-quality-card-desc">'  + tr(q, 'desc')  + '</div>';
        qGrid.appendChild(card);
      });
    }

    /* ── Stitch pattern cards ── */
    const sGrid = document.getElementById('craft-stitch-grid');
    if (sGrid) {
      sGrid.innerHTML = '';
      STITCHES.forEach(s => {
        const card = document.createElement('div');
        card.className = 'craft-stitch-card';
        const bagsHtml = s.bags.length
          ? s.bags.map(b => '<span class="craft-stitch-bag-tag">' + b + '</span>').join('')
          : '<span class="craft-stitch-no-bags">' + T.craftNoBags + '</span>';
        card.innerHTML =
          '<div class="craft-stitch-name">' + tr(s, 'name') + '</div>' +
          '<div class="craft-stitch-desc">'  + tr(s, 'desc')  + '</div>' +
          '<div class="craft-stitch-bags">'  + bagsHtml + '</div>';
        sGrid.appendChild(card);
      });
    }

    /* ── Strap cards ── */
    const rGrid = document.getElementById('craft-strap-grid');
    if (rGrid) {
      rGrid.innerHTML = '';
      STRAPS.forEach(r => {
        const card = document.createElement('div');
        card.className = 'craft-strap-card';
        const variantsHtml = r.variants.map(v =>
          '<span class="craft-strap-variant ' + v + '">' + (v === 'crossbody' ? T.craftCrossbody : T.craftShoulder) + '</span>'
        ).join('');
        card.innerHTML =
          '<div class="craft-strap-name">' + tr(r, 'name') + '</div>' +
          '<div class="craft-strap-desc">'  + tr(r, 'desc')  + '</div>' +
          '<div class="craft-strap-variants">' + variantsHtml + '</div>';
        rGrid.appendChild(card);
      });
    }
  }

  render();
  window._craftRender = render;
  document.addEventListener('lang-changed', render);
})();

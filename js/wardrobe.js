/* ==========================================================================
   Puqito — landing hero: the wardrobe
   A pre-rendered rail of bags (assets/hero/wardrobe-*.webp, rendered by
   scripts/blender-wardrobe-scene.py). Every bag gets a real <button> over its
   spot in the picture: hover/focus hangs a paper tag with name + price on it,
   click opens the product detail (hero.js). On phones the rail is a sideways
   scroll strip that snaps bag to bag.
   Load after hero.js and pages.js (uses _puqitoOpenDetail and the router).
   ========================================================================== */
(() => {
  const P = window.PUQITO;
  const $ = id => document.getElementById(id);
  const spotsEl = $('wr-spots'), scroller = $('wr-scroll');
  if (!spotsEl) return;

  /* Where each bag sits in the render, in % of the image (0,0 = top-left).
     Projected from the Blender camera — re-run the projection in
     scripts/blender-wardrobe-scene.py and update these whenever the scene changes.
       l/r/t/b  hook + bag (the clickable area)
       bodyT    top of the bag body (where the tag hangs) */
  const SPOTS = {
    'mocha-crossbody': { l: 18.69, r: 29.80, t: 31.3, b: 80.07, bodyT: 62.54 },
    'red-crossbody':   { l: 35.58, r: 47.14, t: 31.3, b: 80.07, bodyT: 62.58 },
    'navy-bucket':     { l: 52.39, r: 64.81, t: 31.3, b: 71.62, bodyT: 49.86 },
    'denim-bucket':    { l: 69.59, r: 81.88, t: 31.3, b: 71.63, bodyT: 49.83 },
  };

  const items = [];
  P.bags.forEach((bag, i) => {
    const s = SPOTS[P.bagId(bag)];
    if (!s) return;                                   // a bag that isn't on the rail (yet)
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'wr-spot';
    btn.style.left = s.l + '%';
    btn.style.top = s.t + '%';
    btn.style.width = (s.r - s.l) + '%';
    btn.style.height = (s.b - s.t) + '%';
    btn.style.setProperty('--tag-y', ((s.bodyT - s.t) / (s.b - s.t) * 100).toFixed(1) + '%');
    btn.innerHTML = '<span class="wr-tag" aria-hidden="true"><span class="wr-tag-name"></span><span class="wr-tag-price"></span></span>';
    btn.addEventListener('click', () => {
      if (typeof window._puqitoOpenDetail === 'function') window._puqitoOpenDetail(i);
    });
    // keyboard users on the phone strip: bring the focused bag into view
    btn.addEventListener('focus', () => {
      if (scroller.scrollWidth > scroller.clientWidth) btn.scrollIntoView({ block: 'nearest', inline: 'center' });
    });
    spotsEl.appendChild(btn);
    items.push({ btn, bag });
  });

  function label() {
    items.forEach(({ btn, bag }) => {
      const price = P.fmtPrice(bag.eur);
      btn.querySelector('.wr-tag-name').textContent = bag.name;
      btn.querySelector('.wr-tag-price').textContent = price;
      btn.setAttribute('aria-label', bag.name + ', ' + price);
    });
  }
  label();
  document.addEventListener('lang-changed', label);
  document.addEventListener('currency-changed', label);

  /* CTAs go through the same pages + router as the navbar, so URL/Back work */
  function openPage(id) {
    if (!window._puqitoPages) return;
    window._puqitoPages.open(id);
    if (P.router) P.router.sync();
  }
  $('wr-shop').addEventListener('click', () => openPage('shop'));
  $('wr-craft').addEventListener('click', () => openPage('pg-craft'));

  /* phone strip: start in the middle of the rail rather than on the bare left wall */
  function centreStrip() {
    const over = scroller.scrollWidth - scroller.clientWidth;
    if (over > 0) scroller.scrollLeft = over / 2;
  }
  const img = scroller.querySelector('.wr-img');
  if (img.complete) centreStrip(); else img.addEventListener('load', centreStrip, { once: true });
})();

/* ==========================================================================
   Puqito — landing hero: the wardrobe
   A pre-rendered rail of bags (assets/hero/wardrobe-*.webp, rendered by
   scripts/blender-wardrobe-scene.py). Every bag gets a real <button> over its
   spot in the picture: hover/focus hangs a paper tag with name + price on it,
   click opens the product detail (hero.js). Bags swing and twist on their hooks
   when touched (pre-rendered layers, composited live). On phones the rail is a
   sideways scroll strip that snaps bag to bag.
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
    'mocha-crossbody': { l: 17.59, r: 29.11, t: 31.3, b: 87.85, bodyT: 69.83 },
    'red-crossbody':   { l: 35.83, r: 48.24, t: 31.3, b: 85.98, bodyT: 67.63 },
    'navy-bucket':     { l: 52.12, r: 65.19, t: 31.3, b: 71.88, bodyT: 49.39 },
    'denim-bucket':    { l: 69.75, r: 82.49, t: 31.3, b: 72.86, bodyT: 49.48 },
  };

  const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  const still = () => !!(RM && RM.matches);
  let pendingOpen;
  const cancelOpen = () => clearTimeout(pendingOpen);
  // An overlay or history navigation takes precedence over a delayed bag click.
  document.addEventListener('overlay-changed', cancelOpen);
  window.addEventListener('popstate', cancelOpen);
  window.addEventListener('hashchange', cancelOpen);
  const items = [];
  P.bags.forEach((bag, i) => {
    const s = SPOTS[P.bagId(bag)];
    if (!s) return;                                   // a bag that isn't on the rail (yet)
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'wr-spot';
    btn.dataset.bag = i;
    btn.style.left = s.l + '%';
    btn.style.top = s.t + '%';
    btn.style.width = (s.r - s.l) + '%';
    btn.style.height = (s.b - s.t) + '%';
    btn.style.setProperty('--tag-y', ((s.bodyT - s.t) / (s.b - s.t) * 100).toFixed(1) + '%');
    // the tag's own text is the button's accessible name (name + price, exactly what's shown)
    btn.innerHTML = '<span class="wr-tag"><span class="wr-tag-name"></span> <span class="wr-tag-price"></span></span>';
    const item = { btn, bag, i };
    const open = () => { if (typeof window._puqitoOpenDetail === 'function') window._puqitoOpenDetail(i); };
    // pick: the bag swings and turns on its hook, the detail opens as it moves
    btn.addEventListener('click', e => {
      cancelOpen();
      if (!push(item, sideOf(btn, e), 26, 62)) return open();
      pendingOpen = setTimeout(open, 420);
    });
    // brushing past a bag pushes it the way the pointer moves
    btn.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || !e.movementX) return;
      ensure();
      brush(item, e.movementX);
    });
    btn.addEventListener('pointerenter', ensure);
    // keyboard users on the phone strip: bring the focused bag into view
    btn.addEventListener('focus', () => {
      ensure();
      if (scroller.scrollWidth > scroller.clientWidth) btn.scrollIntoView({ block: 'nearest', inline: 'center' });
    });
    spotsEl.appendChild(btn);
    items.push(item);
  });

  /* ---------- swinging on the hook ----------
     Rendered by scripts/render-wardrobe-layers.py → make-layer-sheets.py (assets/hero/wr-*):
       plate  the rail with every bag removed (just the area the bags can reach)
       bag    each bag + its S-hook as a transparent sprite, one frame per twist angle
       shade  how much each bag darkens the wall, per twist angle (multiply layer)
     At rest the page shows the full-quality still. While a bag moves, its region is
     composited on a canvas over the still: plate × every shade, then every bag — so
     neighbours can swing at the same time. Swing (side to side, parallel to the wall) is a
     live 2-D rotation, the bag about the hook's pivot on the rail, the shadow about that
     pivot's shadow on the wall; twist cross-fades between the rendered frames.
     Physics: two damped oscillators per bag — a pendulum (period ~ the bag's hang length)
     and a slow torsion on the hook. */
  const SWING = { bucket: 1.05, crossbody: 1.32 };    // pendulum period, s
  const TWIST_T = 2.4, SWING_Z = 0.085, TWIST_Z = 0.16;   // torsion period; damping ratios
  let L = null, loading = false, canvas = null, ctx = null, plateImg = null;
  const RAD = Math.PI / 180;

  const loadImg = src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = P.assetUrl(src); });
  const off = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  function ensure() {
    // Hover and focus use the same gate as the idle preload for optional layers.
    if (L || loading || still() || navigator.connection?.saveData) return;
    loading = true;
    fetch(P.assetUrl('assets/hero/wr-layers.json'), { cache: 'no-cache' }).then(r => r.ok ? r.json() : Promise.reject(r.status)).then(meta => {
      const list = items.filter(it => meta.bags[P.bagId(it.bag)]);
      return Promise.all([loadImg(meta.plate.src)].concat(list.map(it => {
        const m = meta.bags[P.bagId(it.bag)];
        return Promise.all([loadImg(m.bag.src), loadImg(m.shade.src)]).then(([b, sh]) => {
          it.m = m;
          it.s = {
            bagImg: b, shadeImg: sh, phi: 0, w: 0, th: 0, v: 0, on: false,
            period: SWING[/bucket/.test(P.bagId(it.bag)) ? 'bucket' : 'crossbody'],
            bc: off(m.bag.w, m.bag.h), sc: off(m.shade.w, m.shade.h), mask: feather(m.w, m.h),
          };
        });
      }))).then(([p]) => {
        plateImg = p;
        L = meta;
        canvas = document.createElement('canvas');
        canvas.className = 'wr-live';
        canvas.setAttribute('aria-hidden', 'true');
        canvas.width = meta.plate.w; canvas.height = meta.plate.h;
        const [RW, RH] = meta.size;
        Object.assign(canvas.style, {
          left: meta.plate.x / RW * 100 + '%', top: meta.plate.y / RH * 100 + '%',
          width: meta.plate.w / RW * 100 + '%', height: meta.plate.h / RH * 100 + '%',
        });
        spotsEl.parentNode.insertBefore(canvas, spotsEl);
        ctx = canvas.getContext('2d');
        items.forEach(it => { if (it.s) it.s.rc = off(it.m.w, it.m.h); });
      });
    }).catch(() => { loading = false; });
  }
  /* The layers (~2.5 MB) are warmed up only after the page has fully loaded and gone idle,
     so they never compete with the hero image (never on Save-Data / reduced motion —
     ensure() checks that). With a mouse they load on idle; on touch screens a little later
     (or on the first touch of the rail), and slow cellular links skip them — a tap then
     just opens the bag. */
  const FINE = !window.matchMedia || matchMedia('(hover: hover) and (pointer: fine)').matches;
  const slow = () => /(^|-)2g$/.test(navigator.connection?.effectiveType || '');
  const warm = () => { if (!slow()) (window.requestIdleCallback || (f => setTimeout(f, 1500)))(ensure, { timeout: FINE ? 4000 : 6000 }); };
  if (document.readyState === 'complete') warm(); else window.addEventListener('load', warm, { once: true });
  if (!FINE) scroller.addEventListener('touchstart', () => { if (!slow()) ensure(); }, { passive: true, once: true });

  /* phones: swiping the rail sets the bags swinging with the swipe (inertia of the hooks) */
  let lastX = scroller.scrollLeft, lastT = 0;
  scroller.addEventListener('scroll', () => {
    const now = performance.now(), x = scroller.scrollLeft, dx = x - lastX;
    const fresh = now - lastT < 120; lastX = x; lastT = now;
    if (!L || !fresh || !dx) return;
    const v = Math.max(-14, Math.min(14, -dx * 0.6));   // content moves opposite to the scroll
    items.forEach(it => brush(it, v));
  }, { passive: true });

  /* soft-edged alpha mask for a region, so the composite melts into the still */
  function feather(w, h, F = 28) {
    const c = off(w, h), g = c.getContext('2d'), d = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const e = Math.min(x, y, w - 1 - x, h - 1 - y) / F;
      const a = e >= 1 ? 1 : e * e * (3 - 2 * e);
      d.data[(y * w + x) * 4 + 3] = a * 255;
    }
    g.putImageData(d, 0, 0);
    return c;
  }

  const sideOf = (btn, e) => {
    const r = btn.getBoundingClientRect();
    return (e && e.clientX && e.clientX < r.left + r.width / 2) ? 1 : -1;
  };
  /* a push: dw = swing speed (deg/s), dv = twist speed (deg/s). false = can't animate */
  function push(item, dir, dw, dv) {
    const s = item.s;
    if (!L || !s || still()) return false;
    s.w += dir * dw; s.v += dir * dv;
    wake(item);
    return true;
  }
  function brush(item, dx) {
    const s = item.s;
    if (!L || !s || still()) return;
    const cap = 2 * Math.PI / s.period * 5;              // ~5° of swing at most from brushing
    s.w = Math.max(-cap, Math.min(cap, s.w + dx * 0.9));
    s.v = Math.max(-40, Math.min(40, s.v + dx * 0.7));
    wake(item);
  }

  let raf = 0, last = 0;
  function wake(item) {
    item.s.on = true;
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
  }
  function tick(now) {
    const dt = Math.min(0.033, (now - last) / 1000); last = now;
    let any = false;
    items.forEach(it => {
      const s = it.s;
      if (!s || !s.on) return;
      const w0 = 2 * Math.PI / s.period, t0 = 2 * Math.PI / TWIST_T, R = it.m.range * 0.97;
      // semi-implicit Euler, a few sub-steps for stability
      for (let k = 0; k < 3; k++) {
        const h = dt / 3;
        s.w += (-w0 * w0 * s.phi - 2 * SWING_Z * w0 * s.w) * h; s.phi += s.w * h;
        s.v += (-t0 * t0 * s.th - 2 * TWIST_Z * t0 * s.v) * h; s.th += s.v * h;
        if (Math.abs(s.th) > R) { s.th = Math.sign(s.th) * R; s.v *= -0.3; }
      }
      if (Math.abs(s.phi) < 0.07 && Math.abs(s.w) < 0.4 && Math.abs(s.th) < 0.35 && Math.abs(s.v) < 0.8) {
        s.phi = s.w = s.th = s.v = 0; s.on = false;
      } else any = true;
    });
    paint();
    raf = any ? requestAnimationFrame(tick) : 0;
  }

  /* draw the regions of the bags that are moving; everything else stays the still */
  function paint() {
    const P0 = L.plate;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const live = items.filter(it => it.s && it.s.on);
    live.forEach(it => {
      const m = it.m, s = it.s, rc = s.rc, g = rc.getContext('2d');
      const ox = m.x, oy = m.y;                          // region origin (render px)
      g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      g.drawImage(plateImg, ox - P0.x, oy - P0.y, m.w, m.h, 0, 0, m.w, m.h);
      const near = items.filter(o => o.s && o.m && overlaps(o.m, m));
      g.globalCompositeOperation = 'multiply';
      near.forEach(o => layer(g, o, 'shade', ox, oy));
      g.globalCompositeOperation = 'source-over';
      near.forEach(o => layer(g, o, 'bag', ox, oy));
      g.globalCompositeOperation = 'destination-in';
      g.drawImage(s.mask, 0, 0);
      ctx.drawImage(rc, ox - P0.x, oy - P0.y);
    });
  }
  const overlaps = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

  /* one bag's bag/shade layer at its current twist + swing, drawn into region context g */
  function layer(g, it, kind, ox, oy) {
    const m = it.m, s = it.s, d = m[kind], n = m.frames;
    const pos = (s.th + m.range) / (2 * m.range) * (n - 1);
    const k0 = Math.max(0, Math.min(n - 1, Math.floor(pos))), k1 = Math.min(n - 1, k0 + 1), f = pos - k0;
    const c = kind === 'bag' ? s.bc : s.sc, cg = c.getContext('2d'), im = kind === 'bag' ? s.bagImg : s.shadeImg;
    const sx = k => (k % m.cols) * d.w, sy = k => Math.floor(k / m.cols) * d.h;
    if (kind === 'bag') cg.clearRect(0, 0, d.w, d.h);
    cg.globalAlpha = 1;
    cg.drawImage(im, sx(k0), sy(k0), d.w, d.h, 0, 0, d.w, d.h);
    if (f > 0.01 && k1 !== k0) { cg.globalAlpha = f; cg.drawImage(im, sx(k1), sy(k1), d.w, d.h, 0, 0, d.w, d.h); }
    const pv = kind === 'bag' ? m.pivot : m.shadowPivot;
    g.save();
    g.translate(pv[0] - ox, pv[1] - oy);
    g.rotate(s.phi * RAD);
    g.translate(-(pv[0] - ox), -(pv[1] - oy));
    g.drawImage(c, d.x - ox, d.y - oy);
    g.restore();
  }

  function label() {
    items.forEach(({ btn, bag }) => {
      const price = P.fmtPrice(bag.eur);
      btn.querySelector('.wr-tag-name').textContent = bag.name;
      btn.querySelector('.wr-tag-price').textContent = price;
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

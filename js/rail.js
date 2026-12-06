/* ==========================================================================
   Puqito — phone hero: the swipeable rail (≤780px)
   On phones the wardrobe render is too wide to read, so the hero becomes a
   curved brass rail of bags you swipe through. The bags lag, swing and turn
   on their hooks as the rail moves (the same pre-rendered twist sprites as the
   desktop wardrobe: assets/hero/wr-*-bag.webp, 25 frames −36°…+36°, described
   in wr-layers.json). Tap the centred bag → a bottom sheet with size, colour
   and Add to cart (PUQITO.cart); "View details" opens the full product page.
   Desktop keeps js/wardrobe.js untouched. If this script or its assets fail,
   #hero never gets .rail-on and the old sideways strip stays.
   Load after hero.js, a11y.js and cart.js.
   ========================================================================== */
(() => {
  const P = window.PUQITO;
  const hero = document.getElementById('hero');
  const root = document.getElementById('puqito');
  if (!hero || !root || !P || !window.matchMedia) return;

  const PHONE = matchMedia('(max-width:780px)');
  const RM = matchMedia('(prefers-reduced-motion: reduce)');
  const A = P.a11y;
  const t = k => (A ? A.t(k) : (P.i18n.en[k] || ''));
  const SIZES = ['S', 'M', 'L'];
  const sizePrice = (bag, s) => Math.round(bag.eur * P.settings.sizes[SIZES.indexOf(s)]);
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

  let built = false;
  const start = () => { if (!built && PHONE.matches) { built = true; load(); } };
  PHONE.addEventListener ? PHONE.addEventListener('change', start) : PHONE.addListener(start);
  start();

  /* The sprite sheets are big (decoded ~17 MB each): fetch AND decode them all before the rail
     replaces the strip, so it never shows an empty rod with floating price tags. */
  const decoded = src => new Promise((ok, no) => {
    const im = new Image(); im.decoding = 'async';
    im.onload = () => (im.decode ? im.decode().catch(() => {}) : Promise.resolve()).then(ok);
    im.onerror = no; im.src = src;
  });
  function load() {
    fetch(P.assetUrl('assets/hero/wr-layers.json'))
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(meta => Promise.all(Object.values(meta.bags).map(b => decoded(P.assetUrl(b.bag.src)))).then(() => meta))
      .then(build)
      .catch(e => { built = false; console.warn('[Puqito] rail: layers unavailable, keeping the strip', e); });
  }

  function build(meta) {
    const items = P.bags.map((bag, i) => ({ bag, i, m: meta.bags[P.bagId(bag)] })).filter(it => it.m);
    if (!items.length) return;
    const tallest = Math.max(...items.map(it => it.m.bag.h));
    const widest  = Math.max(...items.map(it => it.m.bag.w));

    /* ---------- DOM ---------- */
    const rail = el('div', 'wr-rail');
    const stage = el('div', 'rl-stage');
    const rod = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    rod.setAttribute('class', 'rl-rod'); rod.setAttribute('aria-hidden', 'true');
    const scroller = el('div', 'rl-scroll');
    scroller.setAttribute('role', 'group');
    scroller.setAttribute('aria-roledescription', 'carousel');
    const hint = el('div', 'rl-hint');
    hint.setAttribute('aria-hidden', 'true');
    stage.append(rod, scroller, hint);
    const cap = el('div', 'rl-cap');
    const dots = el('div', 'rl-dots');
    const capName = el('div', 'rl-name rl-swap'), capCue = el('div', 'rl-cue rl-swap'), capPrice = el('div', 'rl-price rl-swap');
    const capCta = el('button', 'wr-cta rl-cta'); capCta.type = 'button';
    cap.append(dots, capName, capCue, capPrice, capCta);
    rail.append(stage, cap);

    scroller.append(el('div', 'rl-pad'));
    items.forEach((it, k) => {
      const b = it.m.bag;
      const slot = el('button', 'rl-slot', '<span class="rl-along"><span class="rl-hang"><span class="rl-sprite"></span><span class="rl-tag" aria-hidden="true"></span></span></span>');
      slot.type = 'button'; slot.dataset.bag = it.i;
      it.slot = slot; it.along = slot.firstChild; it.hang = it.along.firstChild;
      it.sprite = it.hang.firstChild; it.tag = it.hang.lastChild;
      it.sprite.style.backgroundImage = 'url("' + P.assetUrl(b.src) + '")';
      it.px = (it.m.pivot[0] - b.x) / b.w;                    // the hook, in the frame (0–1)
      it.py = (it.m.pivot[1] - b.y) / b.h;
      it.th = it.om = it.tw = it.tv = 0; it.frame = -1;       // swing θ, twist τ (deg) + their velocities
      it.gain = 1 + ((k * 37) % 10) / 40;                     // small differences so they don't move in lockstep
      slot.addEventListener('click', () => { if (current() === k) openSheet(it, slot); else goTo(k); });
      scroller.append(slot);
      const d = el('button'); d.type = 'button';
      d.addEventListener('click', () => goTo(k));
      it.dot = d; dots.append(d);
    });
    scroller.append(el('div', 'rl-pad'));
    hero.append(rail);
    hero.classList.add('rail-on');

    function texts() {
      scroller.setAttribute('aria-label', t('heroRail'));
      hint.textContent = t('railSwipe');
      capCta.textContent = t('railChoose');
      items.forEach((it, k) => {
        const name = P.tr(it.bag, 'name'), price = P.fmtPrice(it.bag.eur);
        it.tag.textContent = price;
        it.slot.setAttribute('aria-label', name + ', ' + price + ' (' + (k + 1) + '/' + items.length + ')');
        it.dot.setAttribute('aria-label', name);
      });
      shown = -1; caption();
    }

    /* ---------- layout: bag scale, the curve of the rod ---------- */
    let S = 1, slotW = 0, rodY = 22, SAG = 0, vw = 0, H = 0;
    function layout() {
      if (!PHONE.matches || !rail.offsetParent) return;
      vw = stage.clientWidth; H = stage.clientHeight;
      if (!vw || !H) return;
      slotW = Math.round(Math.min(vw * 0.35, 170));          // ~2.6 bags on screen: the centred one + neighbours
      SAG = Math.min(34, vw * 0.075);                         // how far the rod dips at the screen edges
      S = Math.min(slotW * 0.9 / widest, (H - rodY - SAG - 34) / tallest);
      rail.style.setProperty('--rl-slot', slotW + 'px');
      rail.style.setProperty('--rl-rod', rodY + 'px');
      const pts = `M-20 ${rodY + SAG * 1.2} Q ${vw / 2} ${rodY - SAG * 1.2} ${vw + 20} ${rodY + SAG * 1.2}`;   // y = rodY + SAG·d²
      rod.setAttribute('viewBox', `0 0 ${vw} ${rodY + SAG * 2}`);
      rod.innerHTML =
        '<defs><linearGradient id="rl-brass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E2C690"/><stop offset=".45" stop-color="#B08A4E"/><stop offset="1" stop-color="#6E5228"/></linearGradient></defs>' +
        `<path d="${pts}" fill="none" stroke="rgba(59,42,29,.16)" stroke-width="5" transform="translate(3 7)"/>` +
        `<path d="${pts}" fill="none" stroke="url(#rl-brass)" stroke-width="5" stroke-linecap="round"/>`;
      items.forEach(it => {
        const b = it.m.bag, w = b.w * S, h = b.h * S;
        it.w = w; it.h = h;
        Object.assign(it.sprite.style, { width: w + 'px', height: h + 'px', backgroundSize: (it.m.cols * w) + 'px auto' });
        Object.assign(it.hang.style, {
          left: (slotW / 2 - it.px * w) + 'px', top: (-it.py * h) + 'px', width: w + 'px', height: h + 'px',
          transformOrigin: (it.px * 100) + '% ' + (it.py * 100) + '%',
        });
        it.tag.style.left = (it.px * w + 10) + 'px';
        it.tag.style.top = (it.py * h + 0.11 * h) + 'px';
        it.frame = -1;
      });
      lastX = scroller.scrollLeft;
      kick();
    }

    /* ---------- physics: rail acceleration swings the bags, its speed turns them ---------- */
    let lastX = 0, lastT = 0, v = 0, lastV = 0, raf = 0, idle = 0;
    function tick(now) {
      raf = 0;
      if (!slotW) return;
      const dt = lastT ? Math.min(0.05, (now - lastT) / 1000) : 1 / 60;
      lastT = now;
      const x = scroller.scrollLeft;
      v += ((x - lastX) / dt - v) * Math.min(1, dt * 18); lastX = x;   // smoothed rail speed, px/s
      const a = (v - lastV) / dt; lastV = v;
      const still = RM.matches;
      let moving = Math.abs(v) > 2;
      const mid = x + vw / 2;
      items.forEach(it => {
        if (still) it.th = it.om = it.tw = it.tv = 0;
        else {
          it.om += (-34 * it.th - 2.4 * it.om - 0.05 * a * it.gain) * dt;            // θ'' = −Kθ − Cθ' − A·a
          it.th = Math.max(-30, Math.min(30, it.th + it.om * dt));   // shown through a soft limit (≤12°)
          it.tv += (-15 * (it.tw - 0.035 * v * it.gain) - 3.2 * it.tv) * dt;           // τ'' = −K(τ − V·v) − Cτ'
          it.tw = Math.max(-36, Math.min(36, it.tw + it.tv * dt));
          if (Math.abs(it.om) > 0.05 || Math.abs(it.th) > 0.05 || Math.abs(it.tv) > 0.05 || Math.abs(it.tw) > 0.1) moving = true;
        }
        const d = (it.slot.offsetLeft + slotW / 2 - mid) / (vw / 2);                 // −1…1 across the screen
        const dc = Math.max(-1, Math.min(1, d));
        it.along.style.transform = `translate3d(0,${(SAG * d * d).toFixed(2)}px,0)`;   // ride the curve of the rod
        it.hang.style.transform = `rotate(${(12 * Math.tanh(it.th / 12) + dc * 2.5).toFixed(2)}deg) scale(${(1 - 0.13 * Math.min(1.6, d * d)).toFixed(3)})`;
        it.slot.style.zIndex = 10 - Math.round(Math.abs(d) * 4);
        it.sprite.style.opacity = (1 - 0.28 * Math.abs(dc)).toFixed(3);
        const n = it.m.frames, R = it.m.range;
        const f = Math.round((Math.max(-R, Math.min(R, it.tw)) + R) / (2 * R) * (n - 1));
        if (f !== it.frame) {
          it.frame = f;
          it.sprite.style.backgroundPosition = `${-(f % it.m.cols) * it.w}px ${-Math.floor(f / it.m.cols) * it.h}px`;
        }
      });
      idle = moving ? 0 : idle + 1;
      if (idle < 20) raf = requestAnimationFrame(tick); else lastT = 0;
    }
    function kick() { idle = 0; if (!raf) raf = requestAnimationFrame(tick); }
    // read-only probe for scripts/phone-test-hero.js: current swing θ and twist τ per bag (degrees)
    P._railState = () => items.map(it => ({ th: it.th, tw: it.tw }));

    /* ---------- the centred bag ---------- */
    const current = () => slotW ? Math.max(0, Math.min(items.length - 1, Math.round(scroller.scrollLeft / slotW))) : 0;
    const goTo = k => scroller.scrollTo({ left: k * slotW, behavior: RM.matches ? 'auto' : 'smooth' });
    let shown = -1, capTimer;
    function caption() {
      const k = current();
      if (k === shown) return;
      const first = shown < 0; shown = k;
      const it = items[k];
      items.forEach((x, j) => x.dot.setAttribute('aria-current', j === k ? 'true' : 'false'));
      const fill = () => {
        capName.textContent = P.tr(it.bag, 'name');
        capCue.textContent = P.tr(it.bag, 'shopCue');
        capPrice.textContent = P.fmtPrice(it.bag.eur);
        cap.classList.remove('rl-changing');
      };
      clearTimeout(capTimer);
      if (first || RM.matches) fill();
      else { cap.classList.add('rl-changing'); capTimer = setTimeout(fill, 180); }
    }
    // start on the 2nd bag when there are 3+ (a bag either side reads as a rail); with 1–2 bags start on the first,
    // so the next one peeks in from the right and invites the swipe
    const home = () => (items.length >= 3 ? 1 : 0) * slotW;
    scroller.addEventListener('scroll', () => {
      kick(); caption();
      if (Math.abs(scroller.scrollLeft - home()) > slotW * 0.6) hint.classList.add('rl-off');
    }, { passive: true });
    scroller.addEventListener('keydown', e => {
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(Math.min(items.length - 1, current() + 1)); }
      if (e.key === 'ArrowLeft')  { e.preventDefault(); goTo(Math.max(0, current() - 1)); }
    });
    capCta.addEventListener('click', () => openSheet(items[current()], capCta));

    let resizeRaf = 0;
    const relayout = () => {
      cancelAnimationFrame(resizeRaf);
      resizeRaf = requestAnimationFrame(() => { const k = current(); layout(); if (slotW) scroller.scrollLeft = k * slotW; });
    };
    if (window.ResizeObserver) new ResizeObserver(relayout).observe(stage); else addEventListener('resize', relayout);
    PHONE.addEventListener ? PHONE.addEventListener('change', relayout) : PHONE.addListener(relayout);

    // the one-time localStorage notice is fixed to the bottom: while it shows, keep the CTA clear of it
    const notice = document.getElementById('storage-notice');
    const clearNotice = () => {
      const on = notice && notice.style.display !== 'none' && notice.offsetHeight;
      cap.style.paddingBottom = on ? Math.ceil(innerHeight - notice.getBoundingClientRect().top + 8) + 'px' : '';
    };
    if (notice && window.MutationObserver) new MutationObserver(clearNotice).observe(notice, { attributes: true, attributeFilter: ['style'] });
    if (notice && window.ResizeObserver) new ResizeObserver(clearNotice).observe(notice);   // re-wraps when fonts arrive
    clearNotice();

    layout();
    scroller.scrollLeft = home(); lastX = scroller.scrollLeft;
    texts();
    document.addEventListener('lang-changed', () => { texts(); if (sheetOpen()) renderSheet(); });
    document.addEventListener('currency-changed', () => { texts(); if (sheetOpen()) renderSheet(); });

    // warm the product photos so the sheet never opens on an empty box
    const warm = () => items.forEach(it => { const im = new Image(); im.decoding = 'async'; im.src = P.assetUrl(it.bag.image); });
    if ('requestIdleCallback' in window) requestIdleCallback(warm, { timeout: 2500 }); else setTimeout(warm, 1500);

    // one small nudge so you see the rail moves (only when the hero is actually in view)
    if (!RM.matches) setTimeout(() => {
      if (!slotW || (A && A.isOpen()) || hint.classList.contains('rl-off')) return;
      scroller.scrollTo({ left: home() + slotW * 0.35, behavior: 'smooth' });
      setTimeout(() => scroller.scrollTo({ left: home(), behavior: 'smooth' }), 420);
    }, 1100);

    /* ---------- bottom sheet ---------- */
    const wrap = el('div', 'rl-sheet-wrap');
    wrap.id = 'rail-sheet'; wrap.hidden = true;
    wrap.innerHTML =
      '<div class="rl-scrim"></div>' +
      '<div class="rl-sheet" role="dialog" aria-modal="true" aria-labelledby="rl-s-name">' +
        '<button class="rl-grab" type="button"></button>' +
        '<button class="rl-x" type="button">×</button>' +
        '<div class="rl-s-top"><div class="rl-s-img"><img alt=""></div>' +
          '<div><h2 class="rl-s-name" id="rl-s-name"></h2><p class="rl-s-cue"></p><div class="rl-s-price"></div></div></div>' +
        '<div class="rl-lbl rl-lbl-size"></div><div class="rl-sizes" role="radiogroup"></div>' +
        '<div class="rl-lbl"><span class="rl-lbl-col"></span><b class="rl-col-name"></b></div><div class="rl-swatches" role="radiogroup"></div>' +
        '<button class="rl-add" type="button"></button>' +
        '<button class="rl-more" type="button"></button>' +
      '</div>';
    root.append(wrap);
    if (A) A.register(wrap, { modal: true, initial: '.rl-x' });
    const q = s => wrap.querySelector(s);
    const sheet = q('.rl-sheet'), grab = q('.rl-grab'), addBtn = q('.rl-add');
    let cur = null, size = 'M', colour = 'orig', closeTimer, addTimer;
    const sheetOpen = () => !wrap.hidden && wrap.classList.contains('rl-open');

    function renderSheet() {
      const bag = cur.bag;
      const img = q('.rl-s-img img');
      if (img.getAttribute('src') !== P.assetUrl(bag.image)) img.src = P.assetUrl(bag.image);
      img.alt = P.tr(bag, 'name');
      q('.rl-s-name').textContent = P.tr(bag, 'name');
      q('.rl-s-cue').textContent = P.tr(bag, 'shopCue');
      q('.rl-s-price').textContent = P.fmtPrice(sizePrice(bag, size));
      q('.rl-lbl-size').textContent = t('sizeLbl');
      q('.rl-lbl-col').textContent = t('filterColor');
      q('.rl-sizes').setAttribute('aria-label', t('sizeLbl'));
      q('.rl-swatches').setAttribute('aria-label', t('filterColor'));
      q('.rl-sizes').innerHTML = SIZES.map(s =>
        `<button type="button" role="radio" data-s="${s}" aria-checked="${s === size}"><b>${s}</b><span>${(bag.dims || {})[s] || ''}</span><span>${P.fmtPrice(sizePrice(bag, s))}</span></button>`).join('');
      q('.rl-swatches').innerHTML = P.colors.map(c =>
        `<button type="button" role="radio" data-c="${c.id}" aria-checked="${c.id === colour}" aria-label="${P.tr(c, 'name')}" style="background:${c.hex || bag.originalHex || '#ccc'}"></button>`).join('');
      q('.rl-col-name').textContent = P.tr(P.colors.find(c => c.id === colour) || P.colors[0], 'name');
      if (!addBtn.dataset.busy) addBtn.textContent = t('addcart');
      q('.rl-more').textContent = t('detail');
      q('.rl-x').setAttribute('aria-label', t('ariaClose'));
      grab.setAttribute('aria-label', t('ariaClose'));
    }
    // radio groups: click + arrow keys
    function radio(group, attr, set) {
      const g = q(group);
      g.addEventListener('click', e => { const b = e.target.closest('[' + attr + ']'); if (b) { set(b.getAttribute(attr)); renderSheet(); g.querySelector('[aria-checked="true"]').focus(); } });
      g.addEventListener('keydown', e => {
        const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!dir) return;
        e.preventDefault();
        const bs = [...g.querySelectorAll('[' + attr + ']')], i = bs.findIndex(b => b.getAttribute('aria-checked') === 'true');
        set(bs[(i + dir + bs.length) % bs.length].getAttribute(attr)); renderSheet();
        g.querySelector('[aria-checked="true"]').focus();
      });
    }
    radio('.rl-sizes', 'data-s', v => { size = v; });
    radio('.rl-swatches', 'data-c', v => { colour = v; });

    addBtn.addEventListener('click', () => {
      if (addBtn.dataset.busy || !P.cart) return;
      P.cart.add({ bagId: P.bagId(cur.bag), size, colorId: colour });
      addBtn.dataset.busy = '1'; addBtn.classList.add('rl-done'); addBtn.textContent = t('railAdded');
      if (A) A.announce(t('railAdded'));
      clearTimeout(addTimer); addTimer = setTimeout(closeSheet, 900);
    });
    q('.rl-more').addEventListener('click', () => {
      const it = cur, sizeIdx = SIZES.indexOf(size), colorId = colour;
      closeSheet({ restoreFocus: false, instant: true });
      if (typeof window._puqitoOpenDetail === 'function') window._puqitoOpenDetail(it.i, { sizeIdx, colorId });
    });

    function openSheet(it, opener) {
      clearTimeout(closeTimer); clearTimeout(addTimer);
      cur = it; size = 'M'; colour = 'orig';
      delete addBtn.dataset.busy; addBtn.classList.remove('rl-done');
      renderSheet();
      wrap.hidden = false; sheet.style.setProperty('--rl-drag', '0px');
      void sheet.offsetWidth;                                  // commit the closed position so it slides up
      wrap.classList.add('rl-open');
      if (A) A.opened(wrap, closeSheet, { opener });
    }
    function closeSheet(opts = {}) {
      if (wrap.hidden) return;
      clearTimeout(addTimer);
      wrap.classList.remove('rl-open');
      if (A) A.closed(wrap, { restoreFocus: opts.restoreFocus !== false });
      const done = () => { if (!wrap.classList.contains('rl-open')) wrap.hidden = true; };
      clearTimeout(closeTimer);
      if (RM.matches || opts.instant) done(); else closeTimer = setTimeout(done, 450);
    }
    q('.rl-x').addEventListener('click', () => closeSheet());
    q('.rl-scrim').addEventListener('click', () => closeSheet());
    // drag the handle down to close; a plain tap on it closes too
    let y0 = null, dragged = false;
    grab.addEventListener('click', () => { if (!dragged) closeSheet(); });
    grab.addEventListener('pointerdown', e => { y0 = e.clientY; dragged = false; sheet.classList.add('rl-dragging'); grab.setPointerCapture(e.pointerId); });
    grab.addEventListener('pointermove', e => {
      if (y0 === null) return;
      const dy = Math.max(0, e.clientY - y0); if (dy > 6) dragged = true;
      sheet.style.setProperty('--rl-drag', dy + 'px');
    });
    const release = e => {
      if (y0 === null) return;
      const dy = e.clientY - y0; y0 = null; sheet.classList.remove('rl-dragging');
      if (dy > 90) closeSheet(); else sheet.style.setProperty('--rl-drag', '0px');
    };
    grab.addEventListener('pointerup', release);
    grab.addEventListener('pointercancel', release);
    // leaving phone width with the sheet open: close it
    PHONE.addEventListener ? PHONE.addEventListener('change', () => { if (!PHONE.matches) closeSheet({ instant: true }); })
                           : PHONE.addListener(() => { if (!PHONE.matches) closeSheet({ instant: true }); });
  }
})();

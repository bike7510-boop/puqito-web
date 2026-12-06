// Phone emulation test for the rail hero in index.html (js/rail.js).
//   node scripts/phone-test-hero.js <playwright-module-dir> <base-url> <out-dir>
// Needs a local server on the repo root (python3 -m http.server). ONLY=iphone|pixel|se|desktop runs one.
const [,, PW, BASE, OUT] = process.argv;
const { webkit, chromium, devices } = require(PW);
const fs = require('fs');

const RUNS_ALL = [
  { name: 'iphone15-webkit', type: webkit,   device: devices['iPhone 15'] },
  { name: 'pixel7-chromium', type: chromium, device: devices['Pixel 7'] },
  { name: 'se-webkit',       type: webkit,   device: devices['iPhone SE'] },
  { name: 'desktop-chromium', type: chromium, device: { viewport: { width: 1280, height: 800 } }, desktop: true },
];
const RUNS = RUNS_ALL.filter(r => !process.env.ONLY || r.name.startsWith(process.env.ONLY));
const rot = t => Math.abs(parseFloat((/rotate\(([-\d.]+)deg/.exec(t || '') || [0, 0])[1]));

(async () => {
  const results = [];
  for (const r of RUNS) {
    const dir = `${OUT}/${r.name}`; fs.mkdirSync(dir, { recursive: true });
    const browser = await r.type.launch();
    const ctx = await browser.newContext({ ...r.device, recordVideo: r.desktop ? undefined : { dir, size: r.device.viewport } });
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push('pageerror: ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.location().url || '')) errors.push('console: ' + m.text()); });
    const check = (label, ok, detail = '') => results.push({ run: r.name, label, ok: !!ok, detail });
    // fresh cart every run
    await page.addInitScript(() => { try { localStorage.removeItem('puqito_cart'); } catch {} });
    await page.goto(`${BASE}/index.html`);
    if (!r.desktop) {
      await page.waitForSelector('#hero.rail-on', { timeout: 15000 }).catch(() => {});
      // the first-visit storage notice sits over the bottom of the screen — note it, then dismiss it like a visitor would
      const notice = await page.locator('#storage-notice-close').isVisible().catch(() => false);
      if (notice) {
        const nb = await page.locator('#storage-notice').boundingBox(), cb = await page.locator('.rl-cta').boundingBox();
        check('first-visit notice clears the CTA', !(nb && cb && nb.y < cb.y + cb.height), `notice top ${nb && Math.round(nb.y)}, CTA bottom ${cb && Math.round(cb.y + cb.height)}`);
        await page.locator('#storage-notice-close').tap();
      }
    }
    await page.waitForTimeout(2500);

    if (r.desktop) {
      check('desktop: rail not shown', !(await page.isVisible('.wr-rail')));
      check('desktop: wardrobe strip shown', await page.isVisible('.wr-img'));
      const nBags = await page.evaluate(() => PUQITO.bags.length);
      check('desktop: bag spots present', (await page.locator('.wr-spot').count()) === nBags, `${await page.locator('.wr-spot').count()} spots / ${nBags} bags`);
      await page.screenshot({ path: `${dir}/desktop.png` });
      check('no JS errors', errors.length === 0, errors.join(' | '));
      await ctx.close(); await browser.close(); continue;
    }

    check('rail built (#hero.rail-on)', await page.$('#hero.rail-on'));
    check('old strip hidden', !(await page.isVisible('.wr-scroll')));
    await page.screenshot({ path: `${dir}/1-rest.png` });
    const cap = () => page.textContent('.rl-name');
    // data-driven: works for any number of bags (start = 2nd bag, or the only one)
    const names = await page.evaluate(() => PUQITO.bags.map(b => PUQITO.tr(b, 'name')));
    const startName = names[names.length >= 3 ? 1 : 0];
    check('starts on the right bag', (await cap()) === startName, `${await cap()} (bags: ${names.join(', ')})`);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    check('no horizontal page overflow', overflow <= 0, `overflow ${overflow}px`);
    // everything important visible without scrolling the page
    const fit = await page.evaluate(() => {
      const vh = innerHeight, b = s => document.querySelector(s).getBoundingClientRect();
      const centre = [...document.querySelectorAll('.rl-sprite')][1].getBoundingClientRect();
      return { vh, cta: Math.round(b('.rl-cta').bottom), bagTop: Math.round(centre.top), bagBottom: Math.round(centre.bottom), stage: Math.round(b('.rl-stage').bottom), bagH: Math.round(centre.height) };
    });
    check('CTA above the fold', fit.cta <= fit.vh, JSON.stringify(fit));
    check('centred bag inside the stage', fit.bagBottom <= fit.stage + 2 && fit.bagH > 120, `bag ${fit.bagTop}–${fit.bagBottom} (h ${fit.bagH}), stage ends ${fit.stage}`);

    // swipe
    // probe: peak |swing θ| and |twist τ| straight from the physics (PUQITO._railState), every animation frame
    const startProbe = (pg) => pg.evaluate(() => {
      window.__swing = 0; window.__twist = 0; window.__swingNow = 0;
      (function f() {
        const st = PUQITO._railState ? PUQITO._railState() : [];
        const th = Math.max(0, ...st.map(x => Math.abs(x.th))), tw = Math.max(0, ...st.map(x => Math.abs(x.tw)));
        window.__swingNow = th; window.__swing = Math.max(window.__swing, th); window.__twist = Math.max(window.__twist, tw);
        requestAnimationFrame(f);
      })();
    });
    await startProbe(page);
    const box = await page.locator('.rl-scroll').boundingBox();
    // swipe toward a bag that exists: left (next) unless we're on the last one
    const toNext = names.indexOf(startName) < names.length - 1, dirSign = toNext ? 1 : -1;
    const y = box.y + box.height * 0.5, x0 = box.x + box.width * (toNext ? 0.8 : 0.15), x1 = box.x + box.width * (toNext ? 0.15 : 0.8);
    let how;
    if (r.type === chromium) {
      const cdp = await ctx.newCDPSession(page);
      const tp = x => [{ x, y, id: 1 }];
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: tp(x0) });
      for (let i = 1; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: tp(x0 + (x1 - x0) * i / 12) }); await page.waitForTimeout(12); }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      how = 'touch swipe';
    } else {
      await page.evaluate(async dirSign => {     // mobile WebKit in Playwright: no touch-drag → step the rail, then release
        const s = document.querySelector('.rl-scroll'), w = document.querySelector('.rl-slot').offsetWidth;
        s.style.scrollSnapType = 'none';
        for (let i = 0; i < 12; i++) { s.scrollLeft += 26 * dirSign; await new Promise(r => setTimeout(r, 16)); }
        s.style.scrollSnapType = '';
        s.scrollTo({ left: Math.round(s.scrollLeft / w) * w, behavior: 'smooth' });
      }, dirSign);
      how = 'stepped scroll + release';
    }
    await page.waitForTimeout(900);
    const swing = await page.evaluate(() => window.__swing), twist = await page.evaluate(() => window.__twist);
    await page.screenshot({ path: `${dir}/2-mid-swipe.png` });
    check('bags swing while the rail moves', swing > 2.5 && twist > 7, `peak swing ${swing.toFixed(1)}°, twist ${twist.toFixed(1)}° (${how})`);
    await page.waitForTimeout(2200);
    check('swipe moved to another bag', (await cap()) !== startName, await cap());
    const settle = await page.evaluate(() => window.__swingNow);
    check('bags settle', settle < 0.3, `swing now ${settle.toFixed(2)}°`);

    // sheet → real cart
    await page.locator('.rl-cta').tap();
    await page.waitForTimeout(600);
    check('CTA opens sheet', await page.evaluate(() => document.getElementById('rail-sheet').classList.contains('rl-open')));
    check('focus moved into sheet', await page.evaluate(() => document.getElementById('rail-sheet').contains(document.activeElement)));
    const img = await page.$eval('.rl-s-img img', i => ({ ok: i.complete && i.naturalWidth > 0, h: Math.round(i.getBoundingClientRect().height) }));
    check('sheet photo loaded and fits', img.ok && img.h <= 120, JSON.stringify(img));
    await page.screenshot({ path: `${dir}/3-sheet.png` });
    const sb = await page.locator('.rl-sheet').boundingBox();
    check('sheet fits on screen', sb.y >= 0 && sb.y + sb.height <= r.device.viewport.height + 1, `top ${Math.round(sb.y)} h ${Math.round(sb.height)}`);
    const pM = await page.textContent('.rl-s-price');
    await page.locator('.rl-sizes [data-s="L"]').tap();
    check('size L changes price', (await page.textContent('.rl-s-price')) !== pM, `${pM} → ${await page.textContent('.rl-s-price')}`);
    await page.locator('.rl-swatches [data-c="dark-green"]').tap();
    const capName = await cap();
    await page.locator('.rl-add').tap();
    await page.waitForTimeout(1300);
    const cart = await page.evaluate(() => PUQITO.cart.items);
    check('added to the REAL cart', cart.length === 1 && cart[0].size === 'L' && cart[0].colorId === 'dark-green', JSON.stringify(cart));
    check('sheet closed after add', !(await page.evaluate(() => document.getElementById('rail-sheet').classList.contains('rl-open'))));
    await page.screenshot({ path: `${dir}/4-added.png` });

    // "View details" → the real product page, same bag
    await page.locator('.rl-cta').tap(); await page.waitForTimeout(500);
    await page.locator('.rl-more').tap(); await page.waitForTimeout(900);
    const det = await page.evaluate(() => ({ bag: window._puqitoDetailBag && window._puqitoDetailBag(), hash: location.hash }));
    const wantId = await page.evaluate(n => { const b = PUQITO.bags.find(x => PUQITO.tr(x, 'name') === n); return b && PUQITO.bagId(b); }, capName);
    check('View details opens product page', det.bag && det.bag === wantId, JSON.stringify(det) + ' for ' + capName);
    await page.screenshot({ path: `${dir}/5-detail.png` });
    await page.keyboard.press('Escape'); await page.waitForTimeout(600);

    // language switch re-labels the rail
    await page.evaluate(() => { document.documentElement.lang = 'sk'; document.dispatchEvent(new CustomEvent('lang-changed', { detail: { lang: 'sk' } })); });
    const sk = await page.textContent('.rl-cta');
    check('SK labels', sk.startsWith('Vyber'), sk);

    check('no JS errors', errors.length === 0, errors.join(' | '));
    await ctx.close();

    // reduced motion
    const ctx2 = await browser.newContext({ ...r.device, reducedMotion: 'reduce' });
    const p2 = await ctx2.newPage();
    await p2.goto(`${BASE}/index.html`); await p2.waitForSelector('.rl-slot'); await p2.waitForTimeout(600);
    await startProbe(p2);
    await p2.evaluate(() => { document.querySelector('.rl-scroll').style.scrollSnapType = 'none'; });
    for (let i = 0; i < 6; i++) { await p2.evaluate(() => document.querySelector('.rl-scroll').scrollLeft += 40); await p2.waitForTimeout(20); }
    await p2.waitForTimeout(300);
    const rm = await p2.evaluate(() => window.__swing);
    check('reduced motion: no swing', rm < 0.05, `peak swing ${rm.toFixed(2)}°`);
    await ctx2.close();
    await browser.close();
  }
  for (const x of results) console.log(`${x.ok ? 'PASS' : 'FAIL'}  ${x.run.padEnd(17)} ${x.label}${x.detail ? '  — ' + x.detail : ''}`);
  console.log(`\n${results.filter(x => x.ok).length}/${results.length} passed`);
  process.exitCode = results.some(x => !x.ok) ? 1 : 0;
})().catch(e => { console.error(e); process.exit(2); });
setTimeout(() => { console.error('TIMEOUT after 240s'); process.exit(3); }, 240000).unref();

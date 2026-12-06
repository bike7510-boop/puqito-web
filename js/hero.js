/* ==========================================================================
   Puqito — site chrome + product detail
   Language / currency, navbar dropdowns, and the product detail overlay
   (size, yarn colour, add to cart). The landing hero itself — the wardrobe
   render with one button per bag — lives in wardrobe.js and opens the detail
   through window._puqitoOpenDetail().
   Reads products/palette from config.js and strings from i18n.js.
   ========================================================================== */
(() => {
  if (!document.getElementById('puqito')) return;   // Shoptet's footer also loads on pages without the embed
  const C = window.PUQITO;
  const A = C.a11y;
  const T = C.i18n, S = C.settings;
  const BAGS = C.bags, COLORS = C.colors;

  let savedLang = null;
  try{ savedLang = localStorage.getItem('puqito_lang'); }catch(e){}
  let lang = (savedLang && T[savedLang]) ? savedLang : C.defaultLang, cur = C.defaultCurrency;
  const $ = id => document.getElementById(id);

  let curBag=0, colorSel=0, sizeIdx=1;

  /* ---------- currency + i18n ---------- */
  const fmtPrice = C.fmtPrice;
  const tickerPause = $('ticker-pause');
  const HTML_I18N_KEYS = { storyH2: true, craftYarnIntro: true, craftStrapIntro: true }; // only these keys are trusted to contain markup
  function setMarquee(txt){ const wrap=$('marquee'); wrap.textContent='';
    for(let i=0;i<12;i++){ const s=document.createElement('span'); s.textContent=txt; if(i>0) s.setAttribute('aria-hidden','true'); wrap.appendChild(s); } }
  tickerPause.addEventListener('click', () => {
    const paused = tickerPause.getAttribute('aria-pressed') !== 'true';
    tickerPause.setAttribute('aria-pressed', paused);
    $('topbar').classList.toggle('ticker-paused', paused);
    $('ticker-viewport').scrollLeft = 0;
  });
  function applyLang(l){
    lang=l; const t=T[l]; document.documentElement.lang = (l==='cz') ? 'cs' : l;
    try{ localStorage.setItem('puqito_lang', l); }catch(e){}
    setMarquee(t.ship);
    $('t-home').textContent=t.home; $('t-shop').textContent=t.shop; $('t-craft').textContent=t.craft; $('t-story').textContent=t.story; $('t-help').textContent=t.help;
    $('langLbl').textContent=t.lang;
    $('d-desc').textContent=t.desc; $('d-matlbl').textContent=t.materials; $('d-matval').textContent=t.matval;
    $('d-sizelbl').textContent=t.sizeLbl; $('d-back').textContent=t.back;
    const da=$('d-add'); da.dataset.label=t.addcart; if(!da.dataset.busy) da.textContent=t.addcart;
    document.querySelectorAll('#mobile a').forEach(a=>a.textContent=t[a.dataset.k]);
    if(t) document.querySelectorAll('[data-i18n]').forEach(el=>{ const v=t[el.dataset.i18n]; if(v===undefined) return;
      if(HTML_I18N_KEYS[el.dataset.i18n]) el.innerHTML=v; else el.textContent=v; });
    // accessible names (icon buttons, radiogroups) translate too
    document.querySelectorAll('[data-i18n-aria]').forEach(el=>{ const v=t[el.dataset.i18nAria]; if(v) el.setAttribute('aria-label',v); });
    document.querySelectorAll('[data-i18n-alt]').forEach(el=>{ const v=t[el.dataset.i18nAlt]; if(v) el.alt=v; });
    document.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.lang===l));
    document.dispatchEvent(new CustomEvent('lang-changed',{detail:{lang:l}}));
    syncMeta(); labelSwatches(); syncPurchaseNotes();
  }
  function applyCur(c){
    cur=c; C.currentCurrency=c; $('curLbl').textContent=c==='EUR'?'EUR €':'CZK Kč';
    document.querySelectorAll('[data-cur]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.cur===c));
    document.dispatchEvent(new CustomEvent('currency-changed',{detail:{currency:c}}));
    syncMeta(); syncPurchaseNotes();
  }

  /* ---------- navbar dropdowns (the mobile menu lives in pages.js) ---------- */
  function setDrop(d,open){ d.classList.toggle('open',open); d.querySelector('button').setAttribute('aria-expanded',open); }
  function closeDrops(except){ document.querySelectorAll('.drop').forEach(x=>{ if(x!==except) setDrop(x,false); }); }
  function wireDrop(id){ const d=$(id), trig=d.querySelector('button'), menu=d.querySelector('.menu');
    menu.id=menu.id||id+'-menu'; trig.setAttribute('aria-controls',menu.id); trig.setAttribute('aria-expanded','false');
    trig.addEventListener('click',e=>{ e.stopPropagation(); closeDrops(d); setDrop(d,!d.classList.contains('open'));
      if(d.classList.contains('open')){ const cur=menu.querySelector('[aria-pressed="true"]')||menu.querySelector('button'); A.focus(cur); } });
    d.addEventListener('keydown',e=>{ if(e.key==='Escape'&&d.classList.contains('open')){ e.preventDefault(); e.stopPropagation(); setDrop(d,false); trig.focus(); } });
    // closing when focus leaves the dropdown keeps Tab order sane
    d.addEventListener('focusout',e=>{ if(!d.contains(e.relatedTarget)) setDrop(d,false); }); }
  wireDrop('langDrop'); wireDrop('curDrop');
  document.addEventListener('click',()=>closeDrops());
  const afterPick=(b)=>{ const inDrop=b.closest('.drop'); closeDrops(); if(inDrop) inDrop.querySelector('button').focus();
    if(b.closest('#mobile') && C.mobileMenu) C.mobileMenu.close(true); };
  document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',()=>{ applyLang(b.dataset.lang); afterPick(b); }));
  document.querySelectorAll('[data-cur]').forEach(b=>b.addEventListener('click',()=>{ applyCur(b.dataset.cur); afterPick(b); }));

  /* ---------- yarn colour preview on the detail photo ----------
     Same idea the old WebGL hero used: a luminance copy of the photo (brightened so dark
     yarn can take a light colour) multiplied by the swatch colour, edges kept from the
     PNG's alpha. The luminance comes from bag.tint (a neutral grey render) when there is one;
     bag.labelMask keeps the woven label untinted. Done once per bag+colour on a canvas and swapped in as the <img> src,
     so the dimension annotations keep measuring a plain <img>. */
  const pxCache=new Map(), tintCache=new Map();
  /* raw RGBA pixels of an image (cached); throws on file:// (tainted canvas) */
  function loadPixels(src){
    if(pxCache.has(src)) return pxCache.get(src);
    const p=new Promise((res,rej)=>{ const img=new Image();
      img.onload=()=>{ try{
        const w=img.naturalWidth, h=img.naturalHeight, c=document.createElement('canvas'); c.width=w; c.height=h;
        const x=c.getContext('2d'); x.drawImage(img,0,0);
        res({w,h,data:x.getImageData(0,0,w,h).data});
      }catch(e){ rej(e); } };
      img.onerror=rej; img.src=src; });
    pxCache.set(src,p); p.catch(()=>pxCache.delete(src)); return p;
  }
  /* luminance copy of the tint source, brightened so dark yarn can take a light colour */
  function lumaOf({w,h,data}){
    const px=new Uint8ClampedArray(data.length);
    for(let i=0;i<data.length;i+=4){ const L=(0.299*data[i]+0.587*data[i+1]+0.114*data[i+2])/255; const g=Math.min(255,(0.55+L*0.6)*255);
      px[i]=px[i+1]=px[i+2]=g; px[i+3]=data[i+3]; }
    return {w,h,data:px};
  }
  function tintedUrl(bag,color){
    const key=bag.image+'|'+color.id;
    if(tintCache.has(key)) return tintCache.get(key);
    // the woven label keeps its own colours: blend back the untinted photo where the mask says so
    const label=bag.labelMask ? Promise.all([loadPixels(C.assetUrl(bag.labelMask)), loadPixels(C.assetUrl(bag.image))]) : Promise.resolve(null);
    const p=Promise.all([loadPixels(C.assetUrl(bag.tint||bag.image)).then(lumaOf), label]).then(([{w,h,data},lab])=>new Promise((res,rej)=>{
      const r=parseInt(color.hex.slice(1,3),16)/255, g=parseInt(color.hex.slice(3,5),16)/255, b=parseInt(color.hex.slice(5,7),16)/255;
      const c=document.createElement('canvas'); c.width=w; c.height=h; const x=c.getContext('2d');
      const out=x.createImageData(w,h), o=out.data;
      const mask=lab&&lab[0].w===w&&lab[0].h===h ? lab[0].data : null, orig=mask ? lab[1].data : null;
      for(let i=0;i<data.length;i+=4){
        let R=data[i]*r, G=data[i+1]*g, B=data[i+2]*b;
        if(mask){ const m=mask[i]/255; if(m>0){ R+=(orig[i]-R)*m; G+=(orig[i+1]-G)*m; B+=(orig[i+2]-B)*m; } }
        o[i]=R; o[i+1]=G; o[i+2]=B; o[i+3]=data[i+3];
      }
      x.putImageData(out,0,0);
      c.toBlob(bl=>bl?res(URL.createObjectURL(bl)):rej(new Error('toBlob failed')),'image/png');
    }));
    tintCache.set(key,p); p.catch(()=>tintCache.delete(key)); return p;
  }
  let imgToken=0;
  function showDetailImage(){
    const bag=BAGS[curBag], color=COLORS[colorSel], img=$('d-img'), token=++imgToken;
    img.alt=bag.name;
    if(color.id==='orig' || !color.hex){ img.src=C.assetUrl(bag.image); return; }
    tintedUrl(bag,color).then(url=>{ if(token===imgToken) img.src=url; })
      .catch(()=>{ if(token===imgToken) img.src=C.assetUrl(bag.image); });   // no pixel access: show the real photo
  }

  /* ---------- detail meta ---------- */
  function sizedPrice(baseEur){ return Math.round(baseEur*S.sizes[sizeIdx]); }
  function syncPurchaseNotes(){
    const locale = document.documentElement.lang;
    $('d-dispatch').textContent = A.t('detailDispatch', { days: S.dispatchDays });
    $('d-shipping').textContent = A.t('detailShipping', {
      shipping: fmtPrice(S.shippingEUR, locale),
      threshold: fmtPrice(S.freeShippingEUR, locale),
    });
  }
  function syncMeta(){ const b=BAGS[curBag];
    $('d-name').textContent=b.name; $('d-price').textContent=fmtPrice(sizedPrice(b.eur));
    const fit = C.bagText(b, 'whatFits');
    $('d-fit-text').textContent = fit;
    $('d-fit').hidden = !fit;
    // per-bag description (fallback to i18n generic)
    const descEl=$('d-desc'); if(descEl) descEl.textContent=C.bagText(b,'desc')||T[lang]&&T[lang].desc||'';
    // per-bag material
    const matEl=$('d-matval'); if(matEl&&b.material) matEl.textContent=C.bagText(b,'material');
    // per-bag stitch & strap circles
    const stitchEl=$('d-stitch-val'); if(stitchEl) stitchEl.textContent=C.bagText(b,'stitching');
    const strapEl=$('d-strap-val');   if(strapEl)  strapEl.textContent=C.bagText(b,'strap');
    // a bag without confirmed stitch/strap info shows no empty badge
    [['d-stitch-circle','stitching'],['d-strap-circle','strap']].forEach(([id,k])=>{ const g=$(id)?.closest('.d-attr-group'); if(g) g.hidden=!C.bagText(b,k); });
    if (attrOpener) renderAttr();
    // selected yarn colour, named next to the label
    const yn=$('d-yarnname'); if(yn) yn.textContent=C.tr(COLORS[colorSel],'name');
    // per-bag dimensions for selected size
    const dimEl=$('d-dims'); if(dimEl&&b.dims){
      const szKey=['S','M','L'][sizeIdx]||'M';
      dimEl.textContent=b.dims[szKey]||'';
    }
    // dimension annotations — parse "W × H × D cm"
    if(b.dims){
      const szKey=['S','M','L'][sizeIdx]||'M';
      const parts=(b.dims[szKey]||'').replace(/\s/g,'').split('×');
      const wEl=$('d-dim-w'); if(wEl) wEl.textContent=parts[0]?parts[0]+' cm':'';
      const hEl=$('d-dim-h'); if(hEl) hEl.textContent=parts[1]?parts[1]+' cm':'';
    }
    // position annotations after image renders
    const imgEl=$('d-img');
    function placeDims(){
      const cnt=imgEl.closest('.dimg');
      if(!cnt||!imgEl.naturalWidth) return;
      const cr=cnt.getBoundingClientRect(), ir=imgEl.getBoundingClientRect();
      // ── Tune these to move annotations ─────────────────────────────
      // All values are fractions of the rendered image (0 = top/left, 1 = bottom/right)
      const box=b.dimBox;               // measured per bag (render-product-photos.py) when known
      const DIM = box ? { leftX:box.left, leftTop:box.top, leftBot:box.bottom,
                          botY:Math.min(0.985,box.bottom+0.01), botLeft:box.left, botRight:box.right } : {
        // left bracket: spans bag body height (below strap attachment → bottom of bag)
        leftX:   0.03,   // offset from left edge of image
        leftTop: 0.62,   // top of bag body (just below strap attachment)
        leftBot: 0.94,   // bottom of bag body
        // bottom bracket: spans bag body width
        botY:    0.965,  // vertical position below bag
        botLeft: 0.22,   // left edge of bag body
        botRight:0.83,   // right edge of bag body
      };
      // ───────────────────────────────────────────────────────────────
      const ox=ir.left-cr.left, oy=ir.top-cr.top, iw=ir.width, ih=ir.height;
      const l=$('d-dim-left');
      if(l){ l.style.left=(ox+iw*DIM.leftX-28)+'px'; l.style.top=(oy+ih*DIM.leftTop)+'px'; l.style.height=(ih*(DIM.leftBot-DIM.leftTop))+'px'; }
      const bm=$('d-dim-bottom');
      if(bm){ bm.style.left=(ox+iw*DIM.botLeft)+'px'; bm.style.top=(oy+ih*DIM.botY+8)+'px'; bm.style.width=(iw*(DIM.botRight-DIM.botLeft))+'px'; }
    }
    if(imgEl.complete && imgEl.naturalWidth) placeDims();
    imgEl.onload=placeDims;
  }

  /* ---------- yarn swatches (detail page) ---------- */
  function setColor(i){
    colorSel=i;
    document.querySelectorAll('#d-swatches .dsw').forEach((e,j)=>{
      e.setAttribute('aria-checked',j===colorSel);
      e.tabIndex=j===colorSel?0:-1;
    });
    showDetailImage(); syncMeta();
  }
  function buildSwatches(){ const wrap=$('d-swatches'); if(!wrap) return; wrap.innerHTML='';
    COLORS.forEach((c,i)=>{ const s=document.createElement('div'); s.className='dsw'; s.style.backgroundColor=c.hex || BAGS[curBag].originalHex; s.title=C.tr(c,'name');
      s.setAttribute('role','radio'); s.setAttribute('tabindex', i===colorSel?'0':'-1'); s.setAttribute('aria-label',C.tr(c,'name'));
      s.setAttribute('aria-checked', i===colorSel);
      s.addEventListener('click',()=>{
        setColor(i);
        C.router?.saveVariant(sizeIdx, c.id);
      });
      wrap.appendChild(s); });
    wireRadioGroup('d-swatches','.dsw'); }
  /* swatch names follow the language */
  function labelSwatches(){ document.querySelectorAll('#d-swatches .dsw').forEach((s,i)=>{ const n=C.tr(COLORS[i],'name'); s.title=n; s.setAttribute('aria-label',n); }); }

  /* ---------- product detail overlay ---------- */
  const detailEl=$('detail');
  const attrPanel = $('d-attr-tip'), stitch = $('d-stitch-circle'), strap = $('d-strap-circle');
  let attrOpener = null;
  function renderAttr() {
    const bag = BAGS[curBag];
    const field = attrOpener === stitch ? 'stitching' : 'strap';
    const label = attrOpener === stitch ? 'stitchLbl' : 'strapLbl';
    $('d-attr-tip-title').textContent = C.bagText(bag, field) || T[lang][label];
    $('d-attr-tip-body').textContent = C.bagText(bag, field + 'Desc');
  }
  function closeAttr(restoreFocus) {
    const opener = attrOpener;
    if (!opener) return;
    attrOpener = null;
    opener.setAttribute('aria-expanded', 'false');
    attrPanel.hidden = true;
    if (restoreFocus) A.focus(opener);
  }
  [stitch, strap].forEach(btn => btn.addEventListener('click', () => {
    if (attrOpener === btn) { closeAttr(true); return; }
    closeAttr(false);
    attrOpener = btn;
    renderAttr();
    btn.setAttribute('aria-expanded', 'true');
    attrPanel.hidden = false;
    A.focus(attrPanel);
  }));
  $('d-attr-tip-close').addEventListener('click', () => closeAttr(true));

  A.register(detailEl,{ keep:['topbar','nav'], initial:'#dback' });
  /* user-initiated close (Back button, Escape) goes through the router so the URL/history follow */
  function closeDetailUI(){ if(C.router) C.router.close(); else closeDetail(); }
  function closeDetail(opts){
    if(!detailEl.classList.contains('show')) return;
    closeAttr(false);
    detailEl.classList.remove('show'); A.closed(detailEl, opts);
  }
  /* the size picker drives the displayed price, which must equal the cart price */
  function setSizeIdx(idx){
    sizeIdx=idx;
    document.querySelectorAll('#d-sizes .dsz').forEach(e=>{
      const selected = +e.dataset.s === sizeIdx;
      e.setAttribute('aria-checked', selected);
      e.tabIndex = selected ? 0 : -1;
    });
    syncMeta();
  }
  function wireRadioGroup(containerId, itemSelector){
    const c=$(containerId); if(!c) return;
    c.addEventListener('keydown', e=>{
      const items=[...c.querySelectorAll(itemSelector)];
      const i=items.indexOf(document.activeElement);
      if(i<0) return;
      if(e.key==='Enter'||e.key===' '){ e.preventDefault(); document.activeElement.click(); }
      else if(e.key==='ArrowRight'||e.key==='ArrowDown'){ e.preventDefault(); e.stopPropagation(); const n=items[(i+1)%items.length]; n.focus(); n.click(); }
      else if(e.key==='ArrowLeft'||e.key==='ArrowUp'){ e.preventDefault(); e.stopPropagation(); const p=items[(i-1+items.length)%items.length]; p.focus(); p.click(); }
    });
  }
  $('dback').addEventListener('click',closeDetailUI);
  document.querySelectorAll('#d-sizes .dsz').forEach(el=>el.addEventListener('click',()=>{
    setSizeIdx(+el.dataset.s);
    C.router?.saveVariant(sizeIdx, COLORS[colorSel].id);
  }));
  wireRadioGroup('d-sizes','.dsz');
  $('d-add').addEventListener('click',()=>{
    const szLabel = ['S','M','L'][sizeIdx] || 'M';
    const bag   = BAGS[curBag];
    const color = COLORS[colorSel];
    if (window.PUQITO && window.PUQITO.cart) {
      // reference only — cart.js resolves name/image/price from config at render time
      window.PUQITO.cart.add({ bagId: C.bagId(bag), size: szLabel, colorId: color.id });
    }
    const b=$('d-add'); b.dataset.busy='1'; b.textContent='✓';
    setTimeout(()=>{ b.textContent=b.dataset.label||'Add to cart'; delete b.dataset.busy; },1100);
  });

  /* expose: open the detail for a bag (wardrobe hero, shop cards, router deep links) */
  window._puqitoOpenDetail = function(idx, variant) {
    curBag = ((idx % BAGS.length) + BAGS.length) % BAGS.length;
    const size = variant?.sizeIdx;
    const color = COLORS.findIndex(c => c.id === variant?.colorId);
    closeAttr(false);
    $('d-swatches').firstElementChild.style.backgroundColor = BAGS[curBag].originalHex || 'transparent';
    setSizeIdx(Number.isInteger(size) && size >= 0 && size < S.sizes.length ? size : 1);
    setColor(Math.max(0, color));
    const openerSelector = $('shop').classList.contains('show') ? '.shop-card' : '.wr-spot';
    const opener = document.querySelector(openerSelector + '[data-bag="' + curBag + '"]');
    detailEl.classList.add('show');
    detailEl.scrollTop = 0;
    A.opened(detailEl, () => {
      if (attrOpener) closeAttr(true);
      else closeDetailUI();
    }, { opener });
    if(C.router) C.router.sync();                               // no-op while the router itself is applying a URL
  };
  /* which bag the detail overlay shows (null when closed) — read by the router */
  window._puqitoDetailBag = () => detailEl.classList.contains('show') ? C.bagId(BAGS[curBag]) : null;

  /* expose: close the detail overlay (used by pages.js when navigating to another page) */
  window._puqitoCloseDetail = closeDetail;

  /* expose: current selection for cart.js to read on add-to-cart */
  window._puqitoState = {
    getBag:      () => BAGS[curBag],
    getBagIndex: () => curBag,
    getColor:    () => COLORS[colorSel],
    getSizeIdx:  () => sizeIdx,
  };

  buildSwatches();
  applyLang(lang); applyCur(cur);
})();

/* ==========================================================================
   Puqito — hero (PixiJS mesh viewer + dive-to-detail)
   Reads products/palette/tuning from config.js and strings from i18n.js.
   See docs/ARCHITECTURE.md for how the warp / physics work.
   ========================================================================== */
(() => {
  if(!window.PIXI){
    const load=document.getElementById('load');
    load.innerHTML='<img src="assets/bags/mocha.png" alt="Puqito handmade crochet bag" style="max-height:60vh;object-fit:contain;">';
    return;
  }
  const C = window.PUQITO;
  const T = C.i18n, S = C.settings;
  const BAGS = C.bags, COLORS = C.colors;
  const SIZE = S.sizes, VX = S.mesh.vx, VY = S.mesh.vy, RATE = S.rate;

  let savedLang = null;
  try{ savedLang = localStorage.getItem('puqito_lang'); }catch(e){}
  let lang = (savedLang && T[savedLang]) ? savedLang : C.defaultLang, cur = C.defaultCurrency;
  const $ = id => document.getElementById(id);

  /* ---------- currency + i18n ---------- */
  const fmtPrice = C.fmtPrice;
  const HTML_I18N_KEYS = { storyH2: true, craftYarnIntro: true, craftStrapIntro: true }; // only these keys are trusted to contain markup
  function setMarquee(txt){ const wrap=$('marquee'); wrap.innerHTML='';
    for(let i=0;i<12;i++){ const s=document.createElement('span'); s.textContent=txt; if(i>0) s.setAttribute('aria-hidden','true'); wrap.appendChild(s); } }
  function applyLang(l){
    lang=l; const t=T[l]; document.documentElement.lang = (l==='cz') ? 'cs' : l;
    try{ localStorage.setItem('puqito_lang', l); }catch(e){}
    setMarquee(t.ship);
    $('t-home').textContent=t.home; $('t-shop').textContent=t.shop; $('t-craft').textContent=t.craft; $('t-story').textContent=t.story; $('t-help').textContent=t.help;
    $('t-yarn').textContent=t.yarn; $('t-hint').textContent=t.hint; $('langLbl').textContent=t.lang;
    $('add').textContent=t.detail;
    $('d-desc').textContent=t.desc; $('d-matlbl').textContent=t.materials; $('d-matval').textContent=t.matval;
    $('d-sizelbl').textContent=t.sizeLbl; $('d-back').textContent=t.back;
    const da=$('d-add'); da.dataset.label=t.addcart; if(!da.dataset.busy) da.textContent=t.addcart;
    document.querySelectorAll('#mobile a').forEach(a=>a.textContent=t[a.dataset.k]);
    if(t) document.querySelectorAll('[data-i18n]').forEach(el=>{ const v=t[el.dataset.i18n]; if(v===undefined) return;
      if(HTML_I18N_KEYS[el.dataset.i18n]) el.innerHTML=v; else el.textContent=v; });
    document.querySelectorAll('#langDrop .menu button').forEach(b=>b.setAttribute('aria-checked',b.dataset.lang===l));
    document.dispatchEvent(new CustomEvent('lang-changed',{detail:{lang:l}}));
    syncMeta();
  }
  function applyCur(c){
    cur=c; C.currentCurrency=c; $('curLbl').textContent=c==='EUR'?'EUR €':'CZK Kč';
    document.querySelectorAll('#curDrop .menu button').forEach(b=>b.setAttribute('aria-checked',b.dataset.cur===c));
    document.dispatchEvent(new CustomEvent('currency-changed',{detail:{currency:c}}));
    syncMeta();
  }

  /* ---------- navbar dropdowns / mobile menu ---------- */
  function wireDrop(id){ const d=$(id);
    d.querySelector('button').addEventListener('click',e=>{ e.stopPropagation();
      document.querySelectorAll('.drop').forEach(x=>{ if(x!==d) x.classList.remove('open'); }); d.classList.toggle('open'); }); }
  wireDrop('langDrop'); wireDrop('curDrop');
  document.addEventListener('click',()=>document.querySelectorAll('.drop').forEach(x=>x.classList.remove('open')));
  document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',()=>{ applyLang(b.dataset.lang);
    document.querySelectorAll('.drop').forEach(x=>x.classList.remove('open')); $('mobile').classList.remove('open'); }));
  document.querySelectorAll('[data-cur]').forEach(b=>b.addEventListener('click',()=>{ applyCur(b.dataset.cur);
    document.querySelectorAll('.drop').forEach(x=>x.classList.remove('open')); $('mobile').classList.remove('open'); }));
  $('burger').addEventListener('click',()=>$('mobile').classList.toggle('open'));

  /* ---------- PixiJS setup ---------- */
  const heroEl=$('hero');
  const app=new PIXI.Application({resizeTo:heroEl, backgroundAlpha:0, antialias:true,
    resolution:Math.min(window.devicePixelRatio||1,2), autoDensity:true});
  $('stage').appendChild(app.view); app.view.style.touchAction='none';

  let plane=null, posBuf=null;
  let rest=new Float32Array(VX*VY*2), flex=new Float32Array(VX*VY), strap=new Float32Array(VX*VY);
  // per-vertex organic jitter (phase + amplitude multiplier), fixed once for the vertex grid so the
  // ambient edge/strap breathing de-syncs across the silhouette instead of moving in perfect unison
  const vJit=new Float32Array(VX*VY*2);
  for(let k=0;k<VX*VY;k++){
    const h1=((k*374761393+907633515)^(k<<13))>>>0, r1=(h1%1000)/1000;
    const h2=((k*668265263+2246822519)^(k>>7))>>>0, r2=(h2%1000)/1000;
    vJit[k*2]=r1*Math.PI*2; vJit[k*2+1]=0.7+r2*0.6;
  }
  let curBag=0, colorSel=0, sizeIdx=1, ready=false, time=0;
  let texW=1, texH=1, baseScale=1;
  let squash=1, squashVel=0, posX=0, posVX=0, posTargetX=0, sizeCur=1, arrivalT=0;
  let theta=0, thetaVel=0, hangY=0, swingScale=1;
  let diving=false, diveActive=false, diveStart=0;
  let waveT=-1, waveLX=0, waveLY=0, lastYBase=0; // contact-point ripple ("flag wave") state

  const Wd=()=>app.screen.width, Hd=()=>app.screen.height;

  /* pre-blend semi-transparent edge pixels against the bg colour to kill WebGL fringe */
  const BG=[0xE9,0xDC,0xC6]; // #E9DCC6
  function defringe(data,w,h){
    for(let i=0;i<w*h;i++){
      const a=data[i*4+3];
      if(a>0&&a<255){ const t=(255-a)/255;
        data[i*4  ]=Math.round(data[i*4  ]+t*BG[0]);
        data[i*4+1]=Math.round(data[i*4+1]+t*BG[1]);
        data[i*4+2]=Math.round(data[i*4+2]+t*BG[2]); }
    }
  }

  /* load a bag: colour texture + luminance texture (recolour) + small alpha map (edges) */
  function prep(bag){ return new Promise(res=>{ const img=new Image();
    img.onload=()=>{ const w=img.naturalWidth,h=img.naturalHeight;
      const cc=document.createElement('canvas'); cc.width=w; cc.height=h; const cx=cc.getContext('2d'); cx.drawImage(img,0,0);
      bag.colorTex=PIXI.Texture.from(cc);
      let d;
      try{ d=cx.getImageData(0,0,w,h).data; }
      catch(e){ /* file:// taint — recolour disabled, bag still shows */ bag.lumaTex=bag.colorTex; bag.alpha=null; bag.IW=w; bag.IH=h; res(); return; }
      defringe(d,w,h); cx.putImageData(new ImageData(d,w,h),0,0); bag.colorTex=PIXI.Texture.from(cc);
      const lc=document.createElement('canvas'); lc.width=w; lc.height=h; const lx=lc.getContext('2d'); const lid=lx.createImageData(w,h); const ld=lid.data;
      for(let i=0;i<w*h;i++){ const a=d[i*4+3]; const L=(0.299*d[i*4]+0.587*d[i*4+1]+0.114*d[i*4+2])/255; const g=Math.max(0,Math.min(255,(0.55+L*0.6)*255)); ld[i*4]=ld[i*4+1]=ld[i*4+2]=g; ld[i*4+3]=a; }
      defringe(ld,w,h); lx.putImageData(lid,0,0); bag.lumaTex=PIXI.Texture.from(lc);
      const aw=180, ah=Math.max(1,Math.round(180*h/w)); const ac=document.createElement('canvas'); ac.width=aw; ac.height=ah; const axx=ac.getContext('2d'); axx.drawImage(img,0,0,aw,ah);
      bag.alpha=axx.getImageData(0,0,aw,ah).data; bag.aw=aw; bag.ah=ah; bag.IW=w; bag.IH=h; res(); };
    img.onerror=()=>{ bag.failed=true; res(); };
    img.src=bag.image; }); }

  /* per-bag vertex metadata: rest grid + edge flag + strap flag + hang point */
  function buildMeta(bag){ texW=bag.IW; texH=bag.IH;
    if(!bag.alpha){ // no pixel access -> plain rectangle mesh
      for(let iy=0;iy<VY;iy++)for(let ix=0;ix<VX;ix++){const k=iy*VX+ix; rest[k*2]=(ix/(VX-1))*texW; rest[k*2+1]=(iy/(VY-1))*texH;
        flex[k]=(ix===0||iy===0||ix===VX-1||iy===VY-1)?1:0; strap[k]=(iy<VY*0.35)?flex[k]:0;} hangY=0; return; }
    const aw=bag.aw, ah=bag.ah, A=bag.alpha;
    const al=(x,y)=> (x<0||y<0||x>=aw||y>=ah)?0:A[(y*aw+x)*4+3];
    const band=Math.max(2,Math.round(aw*0.025)); let vmin=1,vmax=0, iy,ix,u,v;
    for(iy=0;iy<VY;iy++)for(ix=0;ix<VX;ix++){u=ix/(VX-1);v=iy/(VY-1); if(al(Math.round(u*(aw-1)),Math.round(v*(ah-1)))>100){ if(v<vmin)vmin=v; if(v>vmax)vmax=v; } }
    hangY=vmin*texH;
    const dirs=[[band,0],[-band,0],[0,band],[0,-band],[band,band],[-band,-band],[band,-band],[-band,band]];
    for(iy=0;iy<VY;iy++)for(ix=0;ix<VX;ix++){ const k=iy*VX+ix; u=ix/(VX-1); v=iy/(VY-1);
      rest[k*2]=u*texW; rest[k*2+1]=v*texH; const ax=Math.round(u*(aw-1)), ay=Math.round(v*(ah-1)); let edge=false;
      if(al(ax,ay)>100){ for(const[dx,dy] of dirs){ if(al(ax+dx,ay+dy)<=100){edge=true;break;} } }
      flex[k]=edge?1:0; strap[k]=(edge && v<vmin+0.42*(vmax-vmin))?1:0; } }

  function layout(){ const sw=Wd(), sh=Hd(), mob=sw<=780;
    baseScale=Math.min(sw,sh)*(mob?0.5:0.62)/Math.max(texW,texH); swingScale=mob?S.swing.mobileScale:1; posTargetX=sw/2; positionChrome(); }
  function positionChrome(){ /* positions handled by CSS */ }
  function applyColor(){ const c=COLORS[colorSel], bag=BAGS[curBag];
    if(c.id==='orig'){ plane.texture=bag.colorTex; plane.tint=0xFFFFFF; } else { plane.texture=bag.lumaTex; plane.tint=parseInt(c.hex.slice(1),16); }
    posBuf=plane.geometry.getBuffer('aVertexPosition'); }
  function showBag(dir){ const bag=BAGS[curBag]; buildMeta(bag); applyColor(); layout();
    const d=dir||1; posX=posTargetX+d*Wd()*1.1; posVX=0; theta=-d*S.swing.arrival*swingScale; thetaVel=0; arrivalT=1; syncMeta(); }


  /* main loop */
  function update(){
    if(!ready) return;
    const dt=Math.min(40, app.ticker.deltaMS)/1000; time+=dt;
    const s=dt*60; // frame-rate normalisation (1.0 at 60 fps)
    squashVel+=(1-squash)*S.squash.spring*s; squashVel*=Math.pow(S.squash.damp,s); squash+=squashVel*s;
    posVX+=(posTargetX-posX)*0.05*s; posVX*=Math.pow(0.86,s); posX+=posVX*s;
    // true pendulum restoring force (sin(theta), not theta) — negligibly different at small angles,
    // but lets the bag hang fractionally longer near the top of a big swing instead of snapping back linearly
    thetaVel+=-Math.sin(theta)*S.swing.gravity*s; thetaVel+=-posVX*0.00018*swingScale*s; thetaVel+=Math.sin(time*0.5)*S.swing.idle*swingScale;
    thetaVel*=Math.pow(S.swing.damp,s); theta+=thetaVel*s; const maxT=S.swing.maxAngle*swingScale; if(theta>maxT)theta=maxT; else if(theta<-maxT)theta=-maxT;
    sizeCur+=(SIZE[sizeIdx]-sizeCur)*0.15*s; arrivalT=Math.max(0,arrivalT-dt*1.3);

    let eff=baseScale*sizeCur; const sh=Hd();
    const Hx=texW*0.5, Hy=hangY, Bx=texW*0.5, By=texH;
    const sX=1+(1-squash)*S.squash.widen, sY=squash, cosT=Math.cos(theta), sinT=Math.sin(theta);
    // anchor bottom of bag — grows upward when size increases
    let yBase=sh*0.5+baseScale*texH*0.5-(texH-Hy)*eff, zoom=1, alpha=1;
    if(diveActive){ const p=Math.min(1,(time-diveStart)/S.dive.duration); zoom=1+p*p*S.dive.zoom; yBase+=p*sh*S.dive.drop; alpha=1-p*0.7; if(p>=1) diveActive=false; }
    plane.scale.set(eff*zoom); plane.pivot.set(Hx,Hy); plane.x=posX; plane.y=yBase; plane.alpha=alpha;
    lastYBase=yBase;

    // contact-point ripple ("flag wave"): self-scaling so it crosses the whole bag in S.wave.life
    // seconds regardless of texture size, instead of needing hand-tuned pixel speeds
    const waveOn=waveT>=0, waveAge=waveOn?time-waveT:0;
    const waveSpeedPx=waveOn?Math.hypot(texW,texH)/S.wave.life:0;

    const d=posBuf.data, aT=arrivalT;
    for(let k=0;k<VX*VY;k++){
      let x=rest[k*2], y=rest[k*2+1];
      if(flex[k]>0){
        const ph=vJit[k*2], am=vJit[k*2+1];
        x+=Math.sin(time*1.2+x*0.02+y*0.02+ph)*4*am;
        y+=Math.cos(time*1.05+x*0.02+ph*0.6)*3*am;
        if(strap[k]) x+=Math.sin(time*1.0+ph)*6*am;
      }
      if(waveOn && waveAge<=S.wave.life){
        const dist=Math.hypot(x-waveLX,y-waveLY), since=waveAge-dist/waveSpeedPx;
        if(since>=0){
          const env=Math.exp(-S.wave.decay*since), amp=S.wave.amp*texW*0.12*env;
          x+=Math.sin(since*S.wave.freq*600)*amp;
        }
      }
      x=Bx+(x-Bx)*sX; y=By+(y-By)*sY;
      const ddx=x-Hx, ddy=y-Hy; x=Hx+ddx*cosT-ddy*sinT; y=Hy+ddx*sinT+ddy*cosT;
      if(aT>0){ x+=Math.sin(y*0.03+time*6)*8*aT; }
      d[k*2]=x; d[k*2+1]=y;
    }
    posBuf.update();
    if(waveOn && waveAge>S.wave.life) waveT=-1; // retire a finished ripple
  }

  /* ---------- UI ---------- */
  function sizedPrice(baseEur){ return Math.round(baseEur*S.sizes[sizeIdx]); }
  function syncMeta(){ const b=BAGS[curBag];
    $('bname').textContent=b.name; $('bprice').textContent=fmtPrice(sizedPrice(b.eur));
    $('bcount').textContent=String(curBag+1).padStart(2,'0')+' / '+String(BAGS.length).padStart(2,'0');
    $('d-name').textContent=b.name; $('d-price').textContent=fmtPrice(sizedPrice(b.eur));
    // per-bag description (fallback to i18n generic)
    const descEl=$('d-desc'); if(descEl) descEl.textContent=b.desc||T[lang]&&T[lang].desc||'';
    // per-bag material
    const matEl=$('d-matval'); if(matEl&&b.material) matEl.textContent=b.material;
    // per-bag stitch & strap circles
    const stitchEl=$('d-stitch-val'); if(stitchEl) stitchEl.textContent=b.stitching||'';
    const strapEl=$('d-strap-val');   if(strapEl)  strapEl.textContent=b.strap||'';
    // wire up circle tooltips (re-attach on each bag change)
    const tip=$('d-attr-tip'), tipTitle=$('d-attr-tip-title'), tipBody=$('d-attr-tip-body');
    function showTip(title,desc){ tipTitle.textContent=title; tipBody.textContent=desc; tip.hidden=false; }
    function hideTip(){ tip.hidden=true; }
    const sc=$('d-stitch-circle'); if(sc){ sc.onclick=()=>showTip(b.stitching||'Stitch',b.stitchingDesc||''); }
    const rc=$('d-strap-circle');  if(rc){ rc.onclick=()=>showTip(b.strap||'Strap',b.strapDesc||''); }
    const cl=$('d-attr-tip-close'); if(cl){ cl.onclick=hideTip; }
    hideTip();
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
      const DIM = {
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
    else imgEl.onload=placeDims;
  }
  function buildSwatches(){ const wrap=$('swatches'); wrap.innerHTML='';
    COLORS.forEach((c,i)=>{ const s=document.createElement('div'); s.className='sw'; s.style.background=c.css||c.hex; s.title=c.name;
      s.setAttribute('role','radio'); s.setAttribute('tabindex','0'); s.setAttribute('aria-label',c.name);
      s.setAttribute('aria-checked', i===colorSel);
      s.addEventListener('click',()=>{ colorSel=i; document.querySelectorAll('.sw').forEach((e,j)=>e.setAttribute('aria-checked',j===colorSel)); applyColor(); if(ready) squashVel-=S.squash.impulse; });
      wrap.appendChild(s); });
    wireRadioGroup('swatches','.sw'); }
  function go(dir){ let n=curBag; do{ n=(n+dir+BAGS.length)%BAGS.length; }while(BAGS[n].failed && n!==curBag);
    curBag=n;
    const metaEl=document.querySelector('.meta');
    if(metaEl) metaEl.style.opacity=0;
    showBag(dir);
    if(metaEl) requestAnimationFrame(()=>requestAnimationFrame(()=>{ metaEl.style.opacity=1; }));
  }

  /* fade + slide transition -> open product detail */
  function enterDetail(){
    if(diving||!ready) return; diving=true;
    document.querySelector('.ui').style.opacity=0;
    $('d-img').src=BAGS[curBag].image; $('d-img').alt=BAGS[curBag].name; syncMeta();
    $('detail').classList.add('show');
  }
  function closeDetail(){
    $('detail').classList.remove('show');
    setTimeout(()=>{ diving=false; diveActive=false; document.querySelector('.ui').style.opacity=1; }, 300);
  }
  /* keep the detail-page size picker and hero size in sync so displayed price === cart price */
  function setSizeIdx(idx){
    sizeIdx=idx;
    document.querySelectorAll('.sz').forEach(e=>e.setAttribute('aria-checked',+e.dataset.s===sizeIdx));
    document.querySelectorAll('#d-sizes .dsz').forEach(e=>e.setAttribute('aria-checked',+e.dataset.s===sizeIdx));
    if(ready) squashVel-=S.squash.impulse;
    syncMeta();
  }

  $('next').addEventListener('click',()=>go(1));
  $('prev').addEventListener('click',()=>go(-1));
  window.addEventListener('keydown',e=>{
    if(e.key==='Escape'&&diving){ e.stopImmediatePropagation(); closeDetail(); return; }
    if(diving)return; if(e.key==='ArrowRight')go(1); else if(e.key==='ArrowLeft')go(-1);
  });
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
  document.querySelectorAll('.sz').forEach(el=>el.addEventListener('click',()=>setSizeIdx(+el.dataset.s)));
  wireRadioGroup('sizes','.sz');
  $('sizes').querySelector('.sz[data-s="1"]').setAttribute('aria-checked','true');
  $('add').addEventListener('click',enterDetail);
  $('dback').addEventListener('click',closeDetail);
  document.querySelectorAll('#d-sizes .dsz').forEach(el=>el.addEventListener('click',()=>setSizeIdx(+el.dataset.s)));
  wireRadioGroup('d-sizes','.dsz');
  $('d-add').addEventListener('click',()=>{
    // sizeIdx is kept in sync between the hero and detail-page pickers (see setSizeIdx)
    const szLabel = ['S','M','L'][sizeIdx] || 'M';
    const bag   = BAGS[curBag];
    const color = COLORS[colorSel];
    if (window.PUQITO && window.PUQITO.cart) {
      window.PUQITO.cart.add({
        bagIndex:  curBag,
        bagName:   bag.name,
        bagImage:  bag.image,
        eur:       sizedPrice(bag.eur),
        size:      szLabel,
        colorName: color.name,
        colorHex:  color.hex || null,
      });
    }
    const b=$('d-add'); b.dataset.busy='1'; b.textContent='\u2713';
    setTimeout(()=>{ b.textContent=b.dataset.label||'Add to cart'; delete b.dataset.busy; },1100);
  });

  let swS=null;
  app.view.addEventListener('pointerdown',e=>{ if(diving)return; swS={x:e.clientX,y:e.clientY}; });
  window.addEventListener('pointerup',e=>{ if(!ready||!swS||diving) return; const dx=e.clientX-swS.x, dy=e.clientY-swS.y; swS=null;
    if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.4) go(dx<0?1:-1);
    else if(Math.abs(dx)<12 && Math.abs(dy)<12){
      squashVel-=S.squash.impulse;
      // pendulum impulse: swing away from the tapped side, like a real hanger
      const tapDir = e.clientX > posX ? 1 : -1;
      thetaVel += tapDir * 0.05 * swingScale;
      // flag-wave ripple originating from the actual tap point (approx local/rest-space coords,
      // ignoring the current small squash/rotation — close enough for a ripple origin)
      const rect=app.view.getBoundingClientRect(), effNow=baseScale*sizeCur;
      waveLX=texW*0.5+(e.clientX-rect.left-posX)/effNow;
      waveLY=hangY+(e.clientY-rect.top-lastYBase)/effNow;
      waveT=time;
    } });
  window.addEventListener('pointercancel',()=>{ swS=null; });
  window.addEventListener('resize',()=>{ if(ready) layout(); });

  /* expose: open detail for a specific bag index directly (no dive animation) */
  window._puqitoOpenDetail = function(idx) {
    curBag = ((idx % BAGS.length) + BAGS.length) % BAGS.length;
    diving = true;
    $('d-img').src = BAGS[curBag].image; $('d-img').alt = BAGS[curBag].name;
    syncMeta();
    $('detail').classList.add('show');
  };

  /* expose: close the detail overlay (used by pages.js when navigating to another page) */
  window._puqitoCloseDetail = closeDetail;

  /* expose: current hero state for cart.js to read on add-to-cart */
  window._puqitoState = {
    getBag:      () => BAGS[curBag],
    getBagIndex: () => curBag,
    getColor:    () => COLORS[colorSel],
    getSizeIdx:  () => sizeIdx,
  };

  applyLang(lang); applyCur(cur);

  function degradeToStatic(){
    const load=$('load'); const b=BAGS.find(x=>x.colorTex) || BAGS[0];
    load.innerHTML='<img src="'+b.image+'" alt="Puqito handmade crochet bag" style="max-height:60vh;object-fit:contain;">';
    load.style.display='flex';
  }

  Promise.all(BAGS.map(prep)).then(()=>{
    const firstOk=BAGS.findIndex(b=>b.colorTex);
    if(firstOk<0){ degradeToStatic(); return; }
    curBag=firstOk;
    try{
      plane=new PIXI.SimplePlane(BAGS[curBag].colorTex, VX, VY); app.stage.addChild(plane);
      posBuf=plane.geometry.getBuffer('aVertexPosition');
      buildSwatches(); ready=true; showBag(1); app.ticker.add(update); $('load').style.display='none';
    }catch(e){ degradeToStatic(); }
  }).catch(degradeToStatic);
})();

/* ==========================================================================
   Puqito — hero (PixiJS mesh viewer + dive-to-detail)
   Reads products/palette/tuning from config.js and strings from i18n.js.
   See docs/ARCHITECTURE.md for how the warp / physics work.
   ========================================================================== */
(() => {
  if(!window.PIXI){ document.getElementById('load').textContent='PixiJS failed to load'; return; }
  const C = window.PUQITO;
  const T = C.i18n, S = C.settings;
  const BAGS = C.bags, COLORS = C.colors;
  const SIZE = S.sizes, VX = S.mesh.vx, VY = S.mesh.vy, RATE = S.rate;

  let lang = C.defaultLang, cur = C.defaultCurrency;
  const $ = id => document.getElementById(id);

  /* ---------- currency + i18n ---------- */
  function fmtPrice(eur){
    if(cur==='EUR') return '€ '+eur;
    const k=Math.round(eur*RATE/10)*10;
    return k.toString().replace(/\B(?=(\d{3})+(?!\d))/g,' ')+' Kč';
  }
  function setMarquee(txt){ let s=''; for(let i=0;i<12;i++) s+='<span>'+txt+'</span>'; $('marquee').innerHTML=s; }
  function applyLang(l){
    lang=l; const t=T[l]; document.documentElement.lang=l;
    setMarquee(t.ship);
    $('t-home').textContent=t.home; $('t-shop').textContent=t.shop; $('t-story').textContent=t.story; $('t-help').textContent=t.help;
    $('t-yarn').textContent=t.yarn; $('t-hint').textContent=t.hint; $('langLbl').textContent=t.lang;
    $('add').textContent=t.detail;
    $('d-desc').textContent=t.desc; $('d-matlbl').textContent=t.materials; $('d-matval').textContent=t.matval;
    $('d-sizelbl').textContent=t.sizeLbl; $('d-back').textContent=t.back;
    const da=$('d-add'); da.dataset.label=t.addcart; if(!da.dataset.busy) da.textContent=t.addcart;
    document.querySelectorAll('#mobile a').forEach(a=>a.textContent=t[a.dataset.k]);
    document.querySelectorAll('#langDrop .menu button').forEach(b=>b.setAttribute('aria-checked',b.dataset.lang===l));
    syncMeta();
  }
  function applyCur(c){
    cur=c; $('curLbl').textContent=c==='EUR'?'EUR €':'CZK Kč';
    document.querySelectorAll('#curDrop .menu button').forEach(b=>b.setAttribute('aria-checked',b.dataset.cur===c));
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
  let curBag=0, colorSel=0, sizeIdx=1, ready=false, time=0;
  let texW=1, texH=1, baseScale=1;
  let squash=1, squashVel=0, posX=0, posVX=0, posTargetX=0, sizeCur=1, arrivalT=0;
  let theta=0, thetaVel=0, hangY=0, swingScale=1;
  let wave={on:false,t:0,cx:0};
  let diving=false, diveActive=false, diveStart=0;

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
    img.onerror=()=>{ res(); };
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
  function waveAt(clientX){ if(!ready) return; const r=app.view.getBoundingClientRect();
    const lx=((clientX-r.left)-plane.x)/plane.scale.x + texW*0.5; wave.cx=Math.max(0,Math.min(texW,lx)); wave.t=0; wave.on=true; }

  /* main loop */
  function update(){
    if(!ready) return;
    const dt=Math.min(40, app.ticker.deltaMS)/1000; time+=dt;
    const s=dt*60; // frame-rate normalisation (1.0 at 60 fps)
    squashVel+=(1-squash)*S.squash.spring*s; squashVel*=Math.pow(S.squash.damp,s); squash+=squashVel*s;
    posVX+=(posTargetX-posX)*0.05*s; posVX*=Math.pow(0.86,s); posX+=posVX*s;
    thetaVel+=-theta*S.swing.gravity*s; thetaVel+=-posVX*0.00018*swingScale*s; thetaVel+=Math.sin(time*0.5)*S.swing.idle*swingScale;
    thetaVel*=Math.pow(S.swing.damp,s); theta+=thetaVel*s; const maxT=S.swing.maxAngle*swingScale; if(theta>maxT)theta=maxT; else if(theta<-maxT)theta=-maxT;
    sizeCur+=(SIZE[sizeIdx]-sizeCur)*0.15*s; arrivalT=Math.max(0,arrivalT-dt*1.3);
    if(wave.on){ wave.t+=dt; if(wave.t>S.wave.life) wave.on=false; }

    let eff=baseScale*sizeCur; const sh=Hd();
    const Hx=texW*0.5, Hy=hangY, Bx=texW*0.5, By=texH;
    const sX=1+(1-squash)*S.squash.widen, sY=squash, cosT=Math.cos(theta), sinT=Math.sin(theta);
    let yBase=sh*0.5-(texH*0.5-Hy)*eff, zoom=1, alpha=1;
    if(diveActive){ const p=Math.min(1,(time-diveStart)/S.dive.duration); zoom=1+p*p*S.dive.zoom; yBase+=p*sh*S.dive.drop; alpha=1-p*0.7; if(p>=1) diveActive=false; }
    plane.scale.set(eff*zoom); plane.pivot.set(Hx,Hy); plane.x=posX; plane.y=yBase; plane.alpha=alpha;

    const d=posBuf.data, aT=arrivalT;
    for(let k=0;k<VX*VY;k++){
      let x=rest[k*2], y=rest[k*2+1];
      if(flex[k]>0){ x+=Math.sin(time*1.2+x*0.02+y*0.02)*4; y+=Math.cos(time*1.05+x*0.02)*3; if(strap[k]) x+=Math.sin(time*1.0)*6; }
      if(wave.on){ const dxl=x-wave.cx, dist=Math.abs(dxl)/texW; const env=Math.min(1,wave.t*6)*Math.exp(-wave.t*S.wave.decay); y+=Math.sin(wave.t*S.wave.speed-dxl*S.wave.freq)*(texH*S.wave.amp*dist)*env; }
      x=Bx+(x-Bx)*sX; y=By+(y-By)*sY;
      const ddx=x-Hx, ddy=y-Hy; x=Hx+ddx*cosT-ddy*sinT; y=Hy+ddx*sinT+ddy*cosT;
      if(aT>0){ x+=Math.sin(y*0.03+time*6)*8*aT; }
      d[k*2]=x; d[k*2+1]=y;
    }
    posBuf.update();
  }

  /* ---------- UI ---------- */
  function syncMeta(){ const b=BAGS[curBag];
    $('bname').textContent=b.name; $('bprice').textContent=fmtPrice(b.eur);
    $('bcount').textContent=String(curBag+1).padStart(2,'0')+' / '+String(BAGS.length).padStart(2,'0');
    $('d-name').textContent=b.name; $('d-price').textContent=fmtPrice(b.eur);
    // per-bag description (fallback to i18n generic)
    const descEl=$('d-desc'); if(descEl) descEl.textContent=b.desc||T[lang]&&T[lang].desc||'';
    // per-bag material
    const matEl=$('d-matval'); if(matEl&&b.material) matEl.textContent=b.material;
    // per-bag dimensions for selected size
    const dimEl=$('d-dims'); if(dimEl&&b.dims){
      const szKey=['S','M','L'][sizeIdx]||'M';
      dimEl.textContent=b.dims[szKey]||'';
    }
  }
  function buildSwatches(){ const wrap=$('swatches'); wrap.innerHTML='';
    COLORS.forEach((c,i)=>{ const s=document.createElement('div'); s.className='sw'; s.style.background=c.css||c.hex; s.title=c.name;
      s.setAttribute('aria-checked', i===colorSel);
      s.addEventListener('click',()=>{ colorSel=i; document.querySelectorAll('.sw').forEach((e,j)=>e.setAttribute('aria-checked',j===colorSel)); applyColor(); if(ready) squashVel-=S.squash.impulse; });
      wrap.appendChild(s); }); }
  function go(dir){ curBag=(curBag+dir+BAGS.length)%BAGS.length; showBag(dir); }

  /* fade + slide transition -> open product detail */
  function enterDetail(){
    if(diving||!ready) return; diving=true;
    document.querySelector('.ui').style.opacity=0;
    $('d-img').src=BAGS[curBag].image; syncMeta();
    $('detail').classList.add('show');
  }
  function closeDetail(){
    $('detail').classList.remove('show');
    // if shop is open, just return to it — no void reset needed
    if(document.getElementById('shop').classList.contains('show')){
      return;
    }
    setTimeout(()=>{ diving=false; diveActive=false; document.querySelector('.ui').style.opacity=1; }, 300);
  }

  $('next').addEventListener('click',()=>go(1));
  $('prev').addEventListener('click',()=>go(-1));
  window.addEventListener('keydown',e=>{ if(e.key==='Escape'&&diving){closeDetail();return;} if(diving)return; if(e.key==='ArrowRight')go(1); else if(e.key==='ArrowLeft')go(-1); });
  document.querySelectorAll('.sz').forEach(el=>el.addEventListener('click',()=>{ sizeIdx=+el.dataset.s;
    document.querySelectorAll('.sz').forEach(e=>e.setAttribute('aria-checked',+e.dataset.s===sizeIdx)); positionChrome(); if(ready) squashVel-=S.squash.impulse; }));
  $('sizes').querySelector('.sz[data-s="1"]').setAttribute('aria-checked','true');
  $('add').addEventListener('click',enterDetail);
  $('dback').addEventListener('click',closeDetail);
  document.querySelectorAll('#d-sizes .dsz').forEach(el=>el.addEventListener('click',()=>{
    document.querySelectorAll('#d-sizes .dsz').forEach(e=>e.setAttribute('aria-checked',e===el));
    // update displayed dimensions
    const dimEl=$('d-dims'); const b=BAGS[curBag];
    if(dimEl&&b&&b.dims){ const szKey=['S','M','L'][+el.dataset.s]||'M'; dimEl.textContent=b.dims[szKey]||''; }
  }));
  $('d-add').addEventListener('click',()=>{
    // read detail-page size picker (user may have changed it independently of hero)
    const szEl = document.querySelector('#d-sizes .dsz[aria-checked="true"]');
    const szIdx = szEl ? +szEl.dataset.s : (window._puqitoState ? window._puqitoState.getSizeIdx() : 1);
    const szLabel = ['S','M','L'][szIdx] || 'M';
    const state = window._puqitoState;
    const bag   = state ? state.getBag() : BAGS[curBag];
    const color = state ? state.getColor() : COLORS[0];
    if (window.PUQITO && window.PUQITO.cart) {
      window.PUQITO.cart.add({
        bagIndex:  state ? state.getBagIndex() : curBag,
        bagName:   bag.name,
        bagImage:  bag.image,
        eur:       bag.eur,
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
    else if(Math.abs(dx)<12 && Math.abs(dy)<12){ squashVel-=S.squash.impulse; waveAt(e.clientX); } });
  window.addEventListener('pointercancel',()=>{ swS=null; });
  window.addEventListener('resize',()=>{ if(ready) layout(); });

  /* expose: open detail for a specific bag index directly (no dive animation) */
  window._puqitoOpenDetail = function(idx) {
    curBag = ((idx % BAGS.length) + BAGS.length) % BAGS.length;
    $('d-img').src = BAGS[curBag].image;
    syncMeta();
    $('detail').classList.add('show');
  };

  /* expose: current hero state for cart.js to read on add-to-cart */
  window._puqitoState = {
    getBag:      () => BAGS[curBag],
    getBagIndex: () => curBag,
    getColor:    () => COLORS[colorSel],
    getSizeIdx:  () => sizeIdx,
  };

  applyLang(lang); applyCur(cur);

  Promise.all(BAGS.map(prep)).then(()=>{
    plane=new PIXI.SimplePlane(BAGS[0].colorTex, VX, VY); app.stage.addChild(plane);
    posBuf=plane.geometry.getBuffer('aVertexPosition');
    buildSwatches(); ready=true; showBag(1); app.ticker.add(update); $('load').style.display='none';
  });
})();

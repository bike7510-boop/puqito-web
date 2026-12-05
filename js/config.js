/* ==========================================================================
   Puqito — configuration
   Edit products, palette and tuning here. No other file needs touching to
   add/remove bags or change prices.
   ========================================================================== */
window.PUQITO = window.PUQITO || {};

// Runtime assets live alongside js/ even when the host page is a Shoptet embed.
PUQITO.assetUrl = (() => {
  const src = document.currentScript?.src;
  const base = src ? new URL('../', src) : document.baseURI;
  return path => new URL(path, base).href;
})();

/* Products shown in the hero.
   - id    : stable product id (lowercase-slug). NEVER change it once live — saved carts
             reference bags by id, not by position or name.
   - name  : display name
   - eur   : base price in EUR (CZK is auto-converted with settings.rate)
   - image : path to the TRANSPARENT cut-out (front view, whole bag + strap) as .webp —
             keep the .png master next to it and run scripts/make-webp.py.
             Rendered by scripts/render-product-photos.py from the Blender bag models.
   - tint  : the same cut-out in neutral grey yarn; the detail page recolours THIS for the
             yarn swatches (a grey source takes any colour cleanly; the coloured photo doesn't)
   - labelMask: (optional) greyscale image, white = the woven label; recolouring keeps those pixels
   - dimBox: where the bag BODY sits in the image (fractions 0–1), for the size annotations —
             from dims.json written by render-product-photos.py
   - shoptetCodes : Shoptet product/variant codes used by checkout (cart.js), see PUQITO.shoptetCode */
/* Localised product content: every object may carry t: { sk:{…}, cz:{…} } overriding its
   English fields. PUQITO.tr(obj, 'desc') picks the current language, English as fallback.
   Bags take their stitch/strap texts from PUQITO.stitches / PUQITO.straps (matched by the
   English name), so each technique is written — and translated — once. Product names stay
   English on purpose (brand names). */
PUQITO.lang = () => { const l = document.documentElement.lang; return l === 'cs' ? 'cz' : (l || 'en'); };
PUQITO.tr = (obj, key) => {
  if (!obj) return '';
  const o = obj.t && obj.t[PUQITO.lang()];
  return (o && o[key]) || obj[key] || '';
};
PUQITO.bagText = (bag, key) => {
  const find = (list, name) => (list || []).find(x => x.name === name);
  if (key === 'stitching' || key === 'stitchingDesc') {
    const st = find(PUQITO.stitches, bag.stitching);
    return st ? PUQITO.tr(st, key === 'stitching' ? 'name' : 'desc') : (bag[key] || '');
  }
  if (key === 'strap' || key === 'strapDesc') {
    const sp = find(PUQITO.straps, bag.strap);
    return sp ? PUQITO.tr(sp, key === 'strap' ? 'name' : 'desc') : (bag[key] || '');
  }
  return PUQITO.tr(bag, key);
};

// TODO: Check what fits in each size with real items. The whatFits copy is provisional.
PUQITO.bags = [
  {
    id:   'mocha-crossbody',
    name: 'Mocha Crossbody',
    eur:  68,
    image:'assets/bags/mocha.webp?v=3',
    originalHex:'#987868',
    tint: 'assets/bags/mocha-grey.webp?v=3',
    labelMask: 'assets/bags/mocha-label.png?v=1',   // where the woven label shows: the tint leaves it cream
    dimBox:{ left:0.0149, right:0.9851, top:0.655, bottom:0.9854 },
    shoptetCodes: {},   // Shoptet product codes per size[/colour] — see PUQITO.shoptetCode below
    desc: 'Your everyday companion. Goes from morning coffee to evening plans without overthinking it. The warm mocha tone works with everything — and gets better with every wear.',
    dims: { S:'20 × 16 × 7 cm', M:'24 × 19 × 8 cm', L:'28 × 22 × 10 cm' },
    material: '100% natural cotton yarn · adjustable strap',
    stitching: 'Twisted',
    stitchingDesc: 'Twisted stitches create a dense, rope-like texture with a structured look. Each stitch is worked through the back loop and twisted, giving the fabric exceptional durability and a distinctive raised pattern.',
    strap: 'Adjustable crossbody',
    strapDesc: 'Fully adjustable strap worn across the body. Distributes weight evenly — hands-free all day.',
    shopCue: 'Everyday crossbody',
    whatFits: 'Phone, wallet, keys, sunglasses',
    t: {
      sk: {
        desc: "Tvoja každodenná spoločníčka. Od rannej kávy po večerné plány bez rozmýšľania. Teplý mocha odtieň sa hodí ku všetkému — a s každým nosením je krajšia.",
        material: "100 % prírodná bavlnená priadza · nastaviteľný popruh",
        shopCue: 'Crossbody na každý deň',
        whatFits: 'Mobil, peňaženka, kľúče, slnečné okuliare',
      },
      cz: {
        desc: "Tvoje každodenní parťačka. Od ranní kávy po večerní plány bez přemýšlení. Teplý mocha odstín se hodí ke všemu — a s každým nošením je hezčí.",
        material: "100 % přírodní bavlněná příze · nastavitelný popruh",
        shopCue: 'Crossbody na každý den',
        whatFits: 'Mobil, peněženka, klíče, sluneční brýle',
      },
    },
  },
  {
    id:   'red-crossbody',
    name: 'Red Crossbody',
    eur:  68,
    image:'assets/bags/red.webp?v=3',
    originalHex:'#C83838',
    tint: 'assets/bags/red-grey.webp?v=3',
    labelMask: 'assets/bags/red-label.png?v=1',   // where the woven label shows: the tint leaves it cream
    dimBox:{ left:0.0147, right:0.9853, top:0.6324, bottom:0.9854 },
    shoptetCodes: {},   // Shoptet product codes per size[/colour] — see PUQITO.shoptetCode below
    desc: 'For days you want to be noticed — without trying too hard. The same crossbody silhouette, in a shade that makes the rest of the outfit irrelevant.',
    dims: { S:'20 × 16 × 7 cm', M:'24 × 19 × 8 cm', L:'28 × 22 × 10 cm' },
    material: '100% natural cotton yarn · adjustable strap',
    stitching: 'Twisted',
    stitchingDesc: 'Twisted stitches create a dense, rope-like texture with a structured look. Each stitch is worked through the back loop and twisted, giving the fabric exceptional durability and a distinctive raised pattern.',
    strap: 'Adjustable crossbody',
    strapDesc: 'Fully adjustable strap worn across the body. Distributes weight evenly — hands-free all day.',
    shopCue: 'A pop of red',
    whatFits: 'Phone, wallet, keys, sunglasses',
    t: {
      sk: {
        desc: "Na dni, keď chceš byť videná — bez veľkej námahy. Rovnaká crossbody silueta v odtieni, vedľa ktorého je zvyšok outfitu vedľajší.",
        material: "100 % prírodná bavlnená priadza · nastaviteľný popruh",
        shopCue: 'Keď máš chuť na červenú',
        whatFits: 'Mobil, peňaženka, kľúče, slnečné okuliare',
      },
      cz: {
        desc: "Na dny, kdy chceš být vidět — bez velké snahy. Stejná crossbody silueta v odstínu, vedle kterého je zbytek outfitu vedlejší.",
        material: "100 % přírodní bavlněná příze · nastavitelný popruh",
        shopCue: 'Když máš chuť na červenou',
        whatFits: 'Mobil, peněženka, klíče, sluneční brýle',
      },
    },
  },
  {
    id:   'navy-bucket',
    name: 'Navy Bucket',
    eur:  78,
    image:'assets/bags/navy.webp?v=3',
    originalHex:'#384868',
    tint: 'assets/bags/navy-grey.webp?v=3',
    dimBox:{ left:0.0146, right:0.9854, top:0.3686, bottom:0.9854 },
    shoptetCodes: {},   // Shoptet product codes per size[/colour] — see PUQITO.shoptetCode below
    desc: 'Deep, grounded, effortlessly put-together. Holds more than you expect and keeps its shape all day. A bag for people who know what they like.',
    dims: { S:'22 × 20 × 10 cm', M:'26 × 24 × 12 cm', L:'30 × 28 × 14 cm' },
    material: '100% natural cotton yarn · drawstring closure',
    stitching: 'Back loop',
    stitchingDesc: 'Working only into the back loop creates a ribbed, elastic texture with a clean horizontal line on the surface. Lightweight and flexible — perfect for bags that need to move with you.',
    strap: 'Drawstring',
    strapDesc: 'Cotton cord that cinches the bag opening securely. Pull to close, loosen to access — simple and reliable.',
    shopCue: 'Roomier carry',
    whatFits: 'Phone, wallet, keys, sunglasses, A5 notebook, water bottle',
    t: {
      sk: {
        desc: "Hlboká, pokojná a bez námahy upravená. Zmestí sa do nej viac, než čakáš, a celý deň drží tvar. Kabelka pre tých, čo vedia, čo chcú.",
        material: "100 % prírodná bavlnená priadza · sťahovacia šnúrka",
        shopCue: 'Zmestí sa ti viac',
        whatFits: 'Mobil, peňaženka, kľúče, slnečné okuliare, zápisník A5, fľaša na vodu',
      },
      cz: {
        desc: "Hluboká, klidná a bez námahy upravená. Vejde se do ní víc, než čekáš, a celý den drží tvar. Kabelka pro ty, kdo vědí, co chtějí.",
        material: "100 % přírodní bavlněná příze · stahovací šňůrka",
        shopCue: 'Vejde se ti víc',
        whatFits: 'Mobil, peněženka, klíče, sluneční brýle, zápisník A5, láhev na vodu',
      },
    },
  },
  {
    id:   'denim-bucket',
    name: 'Denim Bucket',
    eur:  76,
    image:'assets/bags/denim.webp?v=3',
    originalHex:'#7898B8',
    tint: 'assets/bags/denim-grey.webp?v=3',
    dimBox:{ left:0.0144, right:0.9856, top:0.3704, bottom:0.9854 },
    shoptetCodes: {},   // Shoptet product codes per size[/colour] — see PUQITO.shoptetCode below
    desc: 'Soft denim tones, structured bucket silhouette. Relaxed enough for weekends, refined enough for everything else. The bag you reach for without thinking.',
    dims: { S:'22 × 20 × 10 cm', M:'26 × 24 × 12 cm', L:'30 × 28 × 14 cm' },
    material: '100% natural cotton yarn · drawstring closure',
    stitching: 'Classy',
    stitchingDesc: 'Our signature stitch. Clean, even rows with a polished, refined surface. The classy stitch is the most versatile — it lets the yarn colour shine without distraction.',
    strap: 'Drawstring',
    strapDesc: 'Cotton cord that cinches the bag opening securely. Pull to close, loosen to access — simple and reliable.',
    shopCue: 'Room for weekend plans',
    whatFits: 'Phone, wallet, keys, sunglasses, A5 notebook, water bottle',
    t: {
      sk: {
        desc: "Jemné denimové tóny, pevná silueta vaku. Dosť uvoľnená na víkendy, dosť elegantná na všetko ostatné. Kabelka, po ktorej siahneš bez rozmýšľania.",
        material: "100 % prírodná bavlnená priadza · sťahovacia šnúrka",
        shopCue: 'Na tvoje víkendové plány',
        whatFits: 'Mobil, peňaženka, kľúče, slnečné okuliare, zápisník A5, fľaša na vodu',
      },
      cz: {
        desc: "Jemné denimové tóny, pevná silueta vaku. Dost uvolněná na víkendy, dost elegantní na všechno ostatní. Kabelka, po které sáhneš bez přemýšlení.",
        material: "100 % přírodní bavlněná příze · stahovací šňůrka",
        shopCue: 'Na tvoje víkendové plány',
        whatFits: 'Mobil, peněženka, klíče, sluneční brýle, zápisník A5, láhev na vodu',
      },
    },
  },
  // Add more bags here. shoptetCodes: Shoptet admin → Products → product/variant "Code" column.
];

/* Yarn palette. First entry (id:'orig') = the real photo colours.
   Every colour needs a stable id: saved carts and Shoptet variant codes ('M/blush')
   reference colours by id — never rename an id once live.
   The rest recolour the SAME bag by re-tinting its luminance (keeps stitch shading). */
PUQITO.colors = [
  { id:'orig',  name:'Original',      t:{"sk": {"name": "Originál"}, "cz": {"name": "Originál"}} },
  { id:'chocolate', hex:'#5C3317', name:'Hot Chocolate', t:{"sk": {"name": "Horúca čokoláda"}, "cz": {"name": "Horká čokoláda"}} },
  { id:'burgundy', hex:'#7B2035', name:'Burgundy'     , t:{"sk": {"name": "Bordová"}, "cz": {"name": "Vínová"}} },
  { id:'blush', hex:'#D4A8A8', name:'Blush Pink'   , t:{"sk": {"name": "Púdrovo ružová"}, "cz": {"name": "Pudrově růžová"}} },
  { id:'cream', hex:'#CDB78F', name:'Cream'        , t:{"sk": {"name": "Krémová"}, "cz": {"name": "Krémová"}} },
  { id:'baby-blue', hex:'#7AA8C8', name:'Baby Blue'    , t:{"sk": {"name": "Bledomodrá"}, "cz": {"name": "Světle modrá"}} },
  { id:'dark-green', hex:'#2A5C3A', name:'Dark Green'   , t:{"sk": {"name": "Tmavozelená"}, "cz": {"name": "Tmavě zelená"}} },
  { id:'butter', hex:'#D4B84A', name:'Butter Yellow', t:{"sk": {"name": "Maslovo žltá"}, "cz": {"name": "Máslově žlutá"}} },
];

/* Stitch patterns used across bags */
PUQITO.stitches = [
  {
    id: 'twisted',
    name: 'Twisted',
    desc: 'Twisted stitches create a dense, rope-like texture with a structured look. Each stitch is worked through the back loop and twisted, giving the fabric exceptional durability and a distinctive raised pattern.',
    t: {"sk": {"name": "Krútený", "desc": "Krútené stehy vytvárajú hustú textúru pripomínajúcu lano a pevný vzhľad. Každý steh sa háčkuje cez zadnú slučku a pretočí sa, takže látka je mimoriadne odolná a má výrazný plastický vzor."}, "cz": {"name": "Kroucený", "desc": "Kroucené sloupky vytvářejí hustou texturu připomínající lano a pevný vzhled. Každé očko se háčkuje za zadní smyčku a přetočí, takže látka je mimořádně odolná a má výrazný plastický vzor."}},
    bags: ['Mocha Crossbody', 'Red Crossbody'],
  },
  {
    id: 'back-loop',
    name: 'Back loop',
    desc: 'Working only into the back loop creates a ribbed, elastic texture with a clean horizontal line on the surface. Lightweight and flexible — perfect for bags that need to move with you.',
    t: {"sk": {"name": "Zadná slučka", "desc": "Háčkovanie len do zadnej slučky vytvára rebrovanú, pružnú textúru s čistou vodorovnou linkou na povrchu. Ľahká a ohybná — ideálna pre kabelky, ktoré sa majú hýbať s tebou."}, "cz": {"name": "Zadní smyčka", "desc": "Háčkování jen do zadní smyčky vytváří žebrovanou, pružnou texturu s čistou vodorovnou linkou na povrchu. Lehká a ohebná — ideální pro kabelky, které se mají hýbat s tebou."}},
    bags: ['Navy Bucket'],
  },
  {
    id: 'back-loop-h',
    name: 'Back loop H',
    desc: 'A half-stitch variation of the back loop technique. Creates a tighter, smoother surface with subtle horizontal ridges. More structured than the standard back loop — great for holding its shape.',
    t: {"sk": {"name": "Zadná slučka H", "desc": "Variant techniky zadnej slučky s polovičným stĺpikom. Povrch je hustejší a hladší, s jemnými vodorovnými rebrami. Pevnejší než klasická zadná slučka — dobre drží tvar."}, "cz": {"name": "Zadní smyčka H", "desc": "Varianta techniky zadní smyčky s polodlouhým sloupkem. Povrch je hustší a hladší, s jemnými vodorovnými žebry. Pevnější než klasická zadní smyčka — dobře drží tvar."}},
    bags: [],
  },
  {
    id: 'classy',
    name: 'Classy',
    desc: 'Our signature stitch. Clean, even rows with a polished, refined surface. The classy stitch is the most versatile — it lets the yarn colour shine without distraction.',
    t: {"sk": {"name": "Elegantný", "desc": "Náš typický steh. Čisté, rovnomerné rady s uhladeným, jemným povrchom. Najuniverzálnejší steh — nechá vyniknúť farbu priadze bez rušivých prvkov."}, "cz": {"name": "Elegantní", "desc": "Náš typický steh. Čisté, pravidelné řady s uhlazeným, jemným povrchem. Nejuniverzálnější steh — nechá vyniknout barvu příze bez rušivých prvků."}},
    bags: ['Denim Bucket'],
  },
];

/* Strap styles — each available as shoulder or crossbody */
PUQITO.straps = [
  {
    id: 'adjustable-crossbody',
    name: 'Adjustable crossbody',
    desc: 'Fully adjustable strap worn across the body. Distributes weight evenly — hands-free all day.',
    t: {"sk": {"name": "Nastaviteľný crossbody", "desc": "Plne nastaviteľný popruh nosený cez telo. Rovnomerne rozloží váhu — celý deň máš voľné ruky."}, "cz": {"name": "Nastavitelný crossbody", "desc": "Plně nastavitelný popruh nošený přes tělo. Rovnoměrně rozloží váhu — celý den máš volné ruce."}},
    variants: ['shoulder', 'crossbody'],
  },
  {
    id: 'drawstring',
    name: 'Drawstring',
    desc: 'Cotton cord that cinches the bag opening securely. Pull to close, loosen to access — simple and reliable.',
    t: {"sk": {"name": "Sťahovacia šnúrka", "desc": "Bavlnená šnúra, ktorá bezpečne stiahne otvor kabelky. Potiahni a zatvoríš, povoľ a otvoríš — jednoduché a spoľahlivé."}, "cz": {"name": "Stahovací šňůrka", "desc": "Bavlněná šňůra, která bezpečně stáhne otvor kabelky. Zatáhni a zavřeš, povol a otevřeš — jednoduché a spolehlivé."}},
    variants: ['shoulder', 'crossbody'],
  },
  {
    id: 'simple',
    name: 'Simple',
    desc: 'Clean, single-braid strap. The most lightweight option — minimal but sturdy. Works with any bag silhouette.',
    t: {"sk": {"name": "Jednoduchý", "desc": "Čistý popruh z jedného vrkoča. Najľahšia možnosť — minimalistický, no pevný. Hodí sa ku každej siluete kabelky."}, "cz": {"name": "Jednoduchý", "desc": "Čistý popruh z jednoho copu. Nejlehčí možnost — minimalistický, ale pevný. Hodí se ke každé siluetě kabelky."}},
    variants: ['shoulder', 'crossbody'],
  },
  {
    id: 'snap-shoulder',
    name: 'Snap shoulder',
    desc: 'A wide, flat strap with a snap closure detail at the shoulder. Stays in place all day and distributes weight evenly.',
    t: {"sk": {"name": "Ramenný s patentom", "desc": "Široký plochý popruh s patentom na ramene. Celý deň drží na mieste a rovnomerne rozkladá váhu."}, "cz": {"name": "Ramenní s patentkou", "desc": "Široký plochý popruh s patentkou na rameni. Celý den drží na místě a rovnoměrně rozkládá váhu."}},
    variants: ['shoulder', 'crossbody'],
  },
  {
    id: 'bold-shoulder',
    name: 'Bold shoulder',
    desc: 'Thick, chunky strap with a bold visual presence. The widest option — makes a statement and pads the shoulder for comfort.',
    t: {"sk": {"name": "Výrazný ramenný", "desc": "Hrubý, masívny popruh s výraznou prítomnosťou. Najširšia možnosť — upúta pozornosť a zároveň zmäkčí tlak na rameno."}, "cz": {"name": "Výrazný ramenní", "desc": "Silný, masivní popruh s výraznou přítomností. Nejširší možnost — upoutá pozornost a zároveň změkčí tlak na rameno."}},
    variants: ['shoulder', 'crossbody'],
  },
  {
    id: 'tusk-shoulder',
    name: 'Tusk shoulder',
    desc: 'Sculptural strap with a layered, organic texture. Each tusk element is individually crocheted and assembled — no two are exactly alike.',
    t: {"sk": {"name": "Ramenný Tusk", "desc": "Sochársky popruh s vrstvenou, organickou textúrou. Každý prvok sa ručne háčkuje a skladá — žiadne dva nie sú úplne rovnaké."}, "cz": {"name": "Ramenní Tusk", "desc": "Sochařský popruh s vrstvenou, organickou texturou. Každý prvek se ručně háčkuje a skládá — žádné dva nejsou úplně stejné."}},
    variants: ['shoulder', 'crossbody'],
  },
  {
    id: 'fuse-shoulder',
    name: 'Fuse shoulder',
    desc: 'Two strands of yarn fused together in an interlocking braid. Creates a wide, flat strap with a woven appearance and excellent strength.',
    t: {"sk": {"name": "Ramenný Fuse", "desc": "Dve vlákna priadze spojené do prepleteného vrkoča. Vznikne široký plochý popruh s tkaným vzhľadom a výbornou pevnosťou."}, "cz": {"name": "Ramenní Fuse", "desc": "Dvě vlákna příze spojená do propleteného copu. Vznikne široký plochý popruh s tkaným vzhledem a výbornou pevností."}},
    variants: ['shoulder', 'crossbody'],
  },
  {
    id: 'chunk-shoulder',
    name: 'Chunk shoulder',
    desc: 'Oversized, chunky loops knotted together. The boldest strap we make — a piece on its own that transforms even a simple bag.',
    t: {"sk": {"name": "Ramenný Chunk", "desc": "Veľké hrubé slučky uviazané k sebe. Náš najvýraznejší popruh — samostatný kúsok, ktorý premení aj jednoduchú kabelku."}, "cz": {"name": "Ramenní Chunk", "desc": "Velké silné smyčky svázané k sobě. Náš nejvýraznější popruh — samostatný kousek, který promění i jednoduchou kabelku."}},
    variants: ['shoulder', 'crossbody'],
  },
];

/* Yarn & material info */
PUQITO.yarn = {
  material: '100% natural cotton yarn',
  weight: 'Chunky (5mm–7mm hook)',
  origin: 'EU-sourced',
  quality: [
    { label: 'Natural cotton', desc: 'No synthetic fibres. Breathable, hypoallergenic, and gets softer with every use.', t: {"sk": {"label": "Prírodná bavlna", "desc": "Žiadne syntetické vlákna. Priedušná, hypoalergénna a s každým použitím jemnejšia."}, "cz": {"label": "Přírodní bavlna", "desc": "Žádná syntetická vlákna. Prodyšná, hypoalergenní a s každým použitím jemnější."}} },
    { label: 'Colourfast dye', desc: 'Yarn is dyed with colourfast pigments — vibrant colours that hold through regular use.', t: {"sk": {"label": "Stálofarebné farbenie", "desc": "Priadza je farbená stálofarebnými pigmentmi — živé farby vydržia aj pri bežnom nosení."}, "cz": {"label": "Stálobarevné barvení", "desc": "Příze je barvená stálobarevnými pigmenty — živé barvy vydrží i při běžném nošení."}} },
    { label: 'Hand-washable', desc: 'Gentle hand wash in cold water. Air dry flat to keep the shape.', t: {"sk": {"label": "Ručné pranie", "desc": "Jemne ručne v studenej vode. Suš naležato, aby si kabelka udržala tvar."}, "cz": {"label": "Ruční praní", "desc": "Jemně ručně ve studené vodě. Suš naležato, aby si kabelka udržela tvar."}} },
    { label: 'EU quality', desc: 'Sourced from European suppliers meeting OEKO-TEX® standards.', t: {"sk": {"label": "Kvalita z EÚ", "desc": "Od európskych dodávateľov, ktorí spĺňajú štandardy OEKO-TEX®."}, "cz": {"label": "Kvalita z EU", "desc": "Od evropských dodavatelů, kteří splňují standardy OEKO-TEX®."}} },
  ],
};

/* Shoptet store integration.
   The Puqito blocks run ON the Shoptet storefront, so checkout uses Shoptet's own
   front-end cart API: shoptet.cartShared.addToCart({ productCode, amount })
   (https://developers.shoptet.com/templates/add-to-cart-javascript/).
   - storeUrl : your Shoptet domain (used only when the page is opened outside Shoptet)
   - cartPath : Shoptet cart page the customer lands on after checkout
                ('/kosik/' on CZ/SK stores, '/cart/' on EN stores)               */
PUQITO.shoptet = {
  storeUrl: 'https://puqito.myshoptet.com',   // ← replace with your real Shoptet URL
  cartPath: '/kosik/',
};

/* Shoptet product code for one cart line, or null if it can't be ordered.
   bag.shoptetCodes keys, most specific first:
     'S/navy' : size S in yarn colour id 'navy' (ids from PUQITO.colors)
     'S'      : size S in the original photo colour ('orig') ONLY
   A recoloured bag never falls back to the plain size code — that would silently
   ship the wrong colour — so every custom colour you sell needs its own variant code.
   Example: shoptetCodes: { S:'PQ-MOCHA-S', M:'PQ-MOCHA-M', L:'PQ-MOCHA-L', 'M/navy':'PQ-MOCHA-M-NAVY' } */
PUQITO.shoptetCode = function(bag, size, colorId) {
  const codes = (bag && bag.shoptetCodes) || {};
  const exact = codes[size + '/' + colorId];
  if (exact) return String(exact);
  if (colorId === 'orig' && codes[size]) return String(codes[size]);
  return null;
};

/* Shared price formatter — used by hero.js, shop.js, cart.js */
PUQITO.currentCurrency = PUQITO.defaultCurrency || 'EUR';

/* convert(eur)   → amount in the current currency, rounded the way it is displayed
                    (CZK to the nearest 10 Kč). Sum converted amounts, never raw EUR,
                    so line items and totals always add up on screen.
   fmtAmount(n)   → format an already-converted amount in the current currency.
   fmtPrice(eur, euroLocale) → converted price, with optional locale-specific EUR formatting. */
PUQITO.convert = function(eur) {
  if (PUQITO.currentCurrency === 'EUR') return eur;
  return Math.round(eur * PUQITO.settings.rate / 10) * 10;
};
PUQITO.fmtAmount = function(n) {
  if (PUQITO.currentCurrency === 'EUR') return '\u20AC' + n;
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f') + '\u00a0K\u010d';
};
PUQITO.fmtPrice = function(eur, euroLocale) {
  const amount = PUQITO.convert(eur);
  if (PUQITO.currentCurrency === 'EUR' && euroLocale) {
    return new Intl.NumberFormat(euroLocale, {
      style: 'currency', currency: 'EUR',
      minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    }).format(amount);
  }
  return PUQITO.fmtAmount(amount);
};

/* Product id helper: explicit bag.id, else a slug of the name (safety net for a forgotten id). */
PUQITO.bagId = function(bag) {
  return bag.id || String(bag.name || '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
};

/* Tuning. See docs/ARCHITECTURE.md for what each value does. */
PUQITO.settings = {
  rate: 25.3,          // EUR -> CZK conversion
  sizes: [0.82, 1.0, 1.18], // S / M / L price multipliers
  dispatchDays: '3–5',
  shippingEUR: 4.90,
  freeShippingEUR: 100,
  // (the hero's swing physics live in js/wardrobe.js)
};

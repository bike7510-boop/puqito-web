/* ==========================================================================
   Puqito — configuration
   Edit products, palette and tuning here. No other file needs touching to
   add/remove bags or change prices.
   ========================================================================== */
window.PUQITO = window.PUQITO || {};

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
   - dimBox: where the bag BODY sits in the image (fractions 0–1), for the size annotations —
             from dims.json written by render-product-photos.py
   - shoptetCodes : Shoptet product/variant codes used by checkout (cart.js), see PUQITO.shoptetCode */
PUQITO.bags = [
  {
    id:   'mocha-crossbody',
    name: 'Mocha Crossbody',
    eur:  68,
    image:'assets/bags/mocha.webp?v=2',
    tint: 'assets/bags/mocha-grey.webp?v=2',
    dimBox:{ left:0.0137, right:0.9863, top:0.6553, bottom:0.9854 },
    shoptetCodes: {},   // Shoptet product codes per size[/colour] — see PUQITO.shoptetCode below
    desc: 'Your everyday companion. Goes from morning coffee to evening plans without overthinking it. The warm mocha tone works with everything — and gets better with every wear.',
    dims: { S:'20 × 16 × 7 cm', M:'24 × 19 × 8 cm', L:'28 × 22 × 10 cm' },
    material: '100% natural cotton yarn · adjustable strap',
    stitching: 'Twisted',
    stitchingDesc: 'Twisted stitches create a dense, rope-like texture with a structured look. Each stitch is worked through the back loop and twisted, giving the fabric exceptional durability and a distinctive raised pattern.',
    strap: 'Adjustable crossbody',
    strapDesc: 'Fully adjustable strap worn across the body. Distributes weight evenly — hands-free all day.',
  },
  {
    id:   'red-crossbody',
    name: 'Red Crossbody',
    eur:  68,
    image:'assets/bags/red.webp?v=2',
    tint: 'assets/bags/red-grey.webp?v=2',
    dimBox:{ left:0.0141, right:0.9859, top:0.6325, bottom:0.9854 },
    shoptetCodes: {},   // Shoptet product codes per size[/colour] — see PUQITO.shoptetCode below
    desc: 'For days you want to be noticed — without trying too hard. The same crossbody silhouette, in a shade that makes the rest of the outfit irrelevant.',
    dims: { S:'20 × 16 × 7 cm', M:'24 × 19 × 8 cm', L:'28 × 22 × 10 cm' },
    material: '100% natural cotton yarn · adjustable strap',
    stitching: 'Twisted',
    stitchingDesc: 'Twisted stitches create a dense, rope-like texture with a structured look. Each stitch is worked through the back loop and twisted, giving the fabric exceptional durability and a distinctive raised pattern.',
    strap: 'Adjustable crossbody',
    strapDesc: 'Fully adjustable strap worn across the body. Distributes weight evenly — hands-free all day.',
  },
  {
    id:   'navy-bucket',
    name: 'Navy Bucket',
    eur:  78,
    image:'assets/bags/navy.webp?v=2',
    tint: 'assets/bags/navy-grey.webp?v=2',
    dimBox:{ left:0.0141, right:0.9859, top:0.373, bottom:0.9854 },
    shoptetCodes: {},   // Shoptet product codes per size[/colour] — see PUQITO.shoptetCode below
    desc: 'Deep, grounded, effortlessly put-together. Holds more than you expect and keeps its shape all day. A bag for people who know what they like.',
    dims: { S:'22 × 20 × 10 cm', M:'26 × 24 × 12 cm', L:'30 × 28 × 14 cm' },
    material: '100% natural cotton yarn · drawstring closure',
    stitching: 'Back loop',
    stitchingDesc: 'Working only into the back loop creates a ribbed, elastic texture with a clean horizontal line on the surface. Lightweight and flexible — perfect for bags that need to move with you.',
    strap: 'Drawstring',
    strapDesc: 'Cotton cord that cinches the bag opening securely. Pull to close, loosen to access — simple and reliable.',
  },
  {
    id:   'denim-bucket',
    name: 'Denim Bucket',
    eur:  76,
    image:'assets/bags/denim.webp?v=2',
    tint: 'assets/bags/denim-grey.webp?v=2',
    dimBox:{ left:0.0151, right:0.9849, top:0.3681, bottom:0.9854 },
    shoptetCodes: {},   // Shoptet product codes per size[/colour] — see PUQITO.shoptetCode below
    desc: 'Soft denim tones, structured bucket silhouette. Relaxed enough for weekends, refined enough for everything else. The bag you reach for without thinking.',
    dims: { S:'22 × 20 × 10 cm', M:'26 × 24 × 12 cm', L:'30 × 28 × 14 cm' },
    material: '100% natural cotton yarn · drawstring closure',
    stitching: 'Classy',
    stitchingDesc: 'Our signature stitch. Clean, even rows with a polished, refined surface. The classy stitch is the most versatile — it lets the yarn colour shine without distraction.',
    strap: 'Drawstring',
    strapDesc: 'Cotton cord that cinches the bag opening securely. Pull to close, loosen to access — simple and reliable.',
  },
  // Add more bags here. shoptetCodes: Shoptet admin → Products → product/variant "Code" column.
];

/* Yarn palette. First entry (id:'orig') = the real photo colours.
   Every colour needs a stable id: saved carts and Shoptet variant codes ('M/blush')
   reference colours by id — never rename an id once live.
   The rest recolour the SAME bag by re-tinting its luminance (keeps stitch shading). */
PUQITO.colors = [
  { id:'orig',  name:'Original',      css:'linear-gradient(135deg,#5C3317 50%,#7B2035 50%)' },
  { id:'chocolate', hex:'#5C3317', name:'Hot Chocolate' },
  { id:'burgundy', hex:'#7B2035', name:'Burgundy'      },
  { id:'blush', hex:'#D4A8A8', name:'Blush Pink'    },
  { id:'cream', hex:'#CDB78F', name:'Cream'         },
  { id:'baby-blue', hex:'#7AA8C8', name:'Baby Blue'     },
  { id:'dark-green', hex:'#2A5C3A', name:'Dark Green'    },
  { id:'butter', hex:'#D4B84A', name:'Butter Yellow' },
];

/* Stitch patterns used across bags */
PUQITO.stitches = [
  {
    id: 'twisted',
    name: 'Twisted',
    desc: 'Twisted stitches create a dense, rope-like texture with a structured look. Each stitch is worked through the back loop and twisted, giving the fabric exceptional durability and a distinctive raised pattern.',
    bags: ['Mocha Crossbody', 'Red Crossbody'],
  },
  {
    id: 'back-loop',
    name: 'Back loop',
    desc: 'Working only into the back loop creates a ribbed, elastic texture with a clean horizontal line on the surface. Lightweight and flexible — perfect for bags that need to move with you.',
    bags: ['Navy Bucket'],
  },
  {
    id: 'back-loop-h',
    name: 'Back loop H',
    desc: 'A half-stitch variation of the back loop technique. Creates a tighter, smoother surface with subtle horizontal ridges. More structured than the standard back loop — great for holding its shape.',
    bags: [],
  },
  {
    id: 'classy',
    name: 'Classy',
    desc: 'Our signature stitch. Clean, even rows with a polished, refined surface. The classy stitch is the most versatile — it lets the yarn colour shine without distraction.',
    bags: ['Denim Bucket'],
  },
];

/* Strap styles — each available as shoulder or crossbody */
PUQITO.straps = [
  {
    id: 'adjustable-crossbody',
    name: 'Adjustable crossbody',
    desc: 'Fully adjustable strap worn across the body. Distributes weight evenly — hands-free all day.',
    variants: ['shoulder', 'crossbody'],
  },
  {
    id: 'drawstring',
    name: 'Drawstring',
    desc: 'Cotton cord that cinches the bag opening securely. Pull to close, loosen to access — simple and reliable.',
    variants: ['shoulder', 'crossbody'],
  },
  {
    id: 'simple',
    name: 'Simple',
    desc: 'Clean, single-braid strap. The most lightweight option — minimal but sturdy. Works with any bag silhouette.',
    variants: ['shoulder', 'crossbody'],
  },
  {
    id: 'snap-shoulder',
    name: 'Snap shoulder',
    desc: 'A wide, flat strap with a snap closure detail at the shoulder. Stays in place all day and distributes weight evenly.',
    variants: ['shoulder', 'crossbody'],
  },
  {
    id: 'bold-shoulder',
    name: 'Bold shoulder',
    desc: 'Thick, chunky strap with a bold visual presence. The widest option — makes a statement and pads the shoulder for comfort.',
    variants: ['shoulder', 'crossbody'],
  },
  {
    id: 'tusk-shoulder',
    name: 'Tusk shoulder',
    desc: 'Sculptural strap with a layered, organic texture. Each tusk element is individually crocheted and assembled — no two are exactly alike.',
    variants: ['shoulder', 'crossbody'],
  },
  {
    id: 'fuse-shoulder',
    name: 'Fuse shoulder',
    desc: 'Two strands of yarn fused together in an interlocking braid. Creates a wide, flat strap with a woven appearance and excellent strength.',
    variants: ['shoulder', 'crossbody'],
  },
  {
    id: 'chunk-shoulder',
    name: 'Chunk shoulder',
    desc: 'Oversized, chunky loops knotted together. The boldest strap we make — a piece on its own that transforms even a simple bag.',
    variants: ['shoulder', 'crossbody'],
  },
];

/* Yarn & material info */
PUQITO.yarn = {
  material: '100% natural cotton yarn',
  weight: 'Chunky (5mm–7mm hook)',
  origin: 'EU-sourced',
  quality: [
    { label: 'Natural cotton', desc: 'No synthetic fibres. Breathable, hypoallergenic, and gets softer with every use.' },
    { label: 'Colourfast dye', desc: 'Yarn is dyed with colourfast pigments — vibrant colours that hold through regular use.' },
    { label: 'Hand-washable', desc: 'Gentle hand wash in cold water. Air dry flat to keep the shape.' },
    { label: 'EU quality', desc: 'Sourced from European suppliers meeting OEKO-TEX® standards.' },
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
   fmtPrice(eur)  → fmtAmount(convert(eur)). */
PUQITO.convert = function(eur) {
  if (PUQITO.currentCurrency === 'EUR') return eur;
  return Math.round(eur * PUQITO.settings.rate / 10) * 10;
};
PUQITO.fmtAmount = function(n) {
  if (PUQITO.currentCurrency === 'EUR') return '\u20AC' + n;
  return n.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f') + '\u00a0K\u010d';
};
PUQITO.fmtPrice = function(eur) { return PUQITO.fmtAmount(PUQITO.convert(eur)); };

/* Product id helper: explicit bag.id, else a slug of the name (safety net for a forgotten id). */
PUQITO.bagId = function(bag) {
  return bag.id || String(bag.name || '').toLowerCase().normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
};

/* Tuning. See docs/ARCHITECTURE.md for what each value does. */
PUQITO.settings = {
  rate: 25.3,          // EUR -> CZK conversion
  sizes: [0.82, 1.0, 1.18], // S / M / L price multipliers
  // (the hero's swing physics live in js/wardrobe.js)
};

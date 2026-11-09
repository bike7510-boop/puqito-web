/* ==========================================================================
   Puqito — configuration
   Edit products, palette and tuning here. No other file needs touching to
   add/remove bags or change prices.
   ========================================================================== */
window.PUQITO = window.PUQITO || {};

/* Products shown in the hero.
   - name  : display name
   - eur   : base price in EUR (CZK is auto-converted with settings.rate)
   - image : path to a TRANSPARENT PNG cut-out of the bag (front view, whole bag + strap)
   - url   : link to the product detail page in your shop (used later for real cart) */
PUQITO.bags = [
  {
    name: 'Mocha Crossbody',
    eur:  68,
    image:'assets/bags/mocha.png',
    shoptetGuid: '',
    desc: 'Your everyday companion. Goes from morning coffee to evening plans without overthinking it. The warm mocha tone works with everything — and gets better with every wear.',
    dims: { S:'20 × 16 × 7 cm', M:'24 × 19 × 8 cm', L:'28 × 22 × 10 cm' },
    material: '100% natural cotton yarn · adjustable strap',
    stitching: 'Twisted',
    stitchingDesc: 'Twisted stitches create a dense, rope-like texture with a structured look. Each stitch is worked through the back loop and twisted, giving the fabric exceptional durability and a distinctive raised pattern.',
    strap: 'Adjustable crossbody',
    strapDesc: 'Fully adjustable strap worn across the body. Distributes weight evenly — hands-free all day.',
  },
  {
    name: 'Red Crossbody',
    eur:  68,
    image:'assets/bags/red.png',
    shoptetGuid: '',
    desc: 'For days you want to be noticed — without trying too hard. The same crossbody silhouette, in a shade that makes the rest of the outfit irrelevant.',
    dims: { S:'20 × 16 × 7 cm', M:'24 × 19 × 8 cm', L:'28 × 22 × 10 cm' },
    material: '100% natural cotton yarn · adjustable strap',
    stitching: 'Twisted',
    stitchingDesc: 'Twisted stitches create a dense, rope-like texture with a structured look. Each stitch is worked through the back loop and twisted, giving the fabric exceptional durability and a distinctive raised pattern.',
    strap: 'Adjustable crossbody',
    strapDesc: 'Fully adjustable strap worn across the body. Distributes weight evenly — hands-free all day.',
  },
  {
    name: 'Navy Bucket',
    eur:  78,
    image:'assets/bags/navy.png',
    shoptetGuid: '',
    desc: 'Deep, grounded, effortlessly put-together. Holds more than you expect and keeps its shape all day. A bag for people who know what they like.',
    dims: { S:'22 × 20 × 10 cm', M:'26 × 24 × 12 cm', L:'30 × 28 × 14 cm' },
    material: '100% natural cotton yarn · drawstring closure',
    stitching: 'Back loop',
    stitchingDesc: 'Working only into the back loop creates a ribbed, elastic texture with a clean horizontal line on the surface. Lightweight and flexible — perfect for bags that need to move with you.',
    strap: 'Drawstring',
    strapDesc: 'Cotton cord that cinches the bag opening securely. Pull to close, loosen to access — simple and reliable.',
  },
  {
    name: 'Denim Bucket',
    eur:  76,
    image:'assets/bags/denim.png',
    shoptetGuid: '',
    desc: 'Soft denim tones, structured bucket silhouette. Relaxed enough for weekends, refined enough for everything else. The bag you reach for without thinking.',
    dims: { S:'22 × 20 × 10 cm', M:'26 × 24 × 12 cm', L:'30 × 28 × 14 cm' },
    material: '100% natural cotton yarn · drawstring closure',
    stitching: 'Classy',
    stitchingDesc: 'Our signature stitch. Clean, even rows with a polished, refined surface. The classy stitch is the most versatile — it lets the yarn colour shine without distraction.',
    strap: 'Drawstring',
    strapDesc: 'Cotton cord that cinches the bag opening securely. Pull to close, loosen to access — simple and reliable.',
  },
  // Add more bags here. shoptetGuid: find in Shoptet admin → Products → product URL.
];

/* Yarn palette. First entry (id:'orig') = the real photo colours.
   The rest recolour the SAME bag by re-tinting its luminance (keeps stitch shading). */
PUQITO.colors = [
  { id:'orig',  name:'Original',      css:'linear-gradient(135deg,#5C3317 50%,#7B2035 50%)' },
  { hex:'#5C3317', name:'Hot Chocolate' },
  { hex:'#7B2035', name:'Burgundy'      },
  { hex:'#D4A8A8', name:'Blush Pink'    },
  { hex:'#CDB78F', name:'Cream'         },
  { hex:'#7AA8C8', name:'Baby Blue'     },
  { hex:'#2A5C3A', name:'Dark Green'    },
  { hex:'#D4B84A', name:'Butter Yellow' },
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
   1. Set storeUrl to your Shoptet domain (e.g. https://puqito.myshoptet.com).
   2. For each bag below, set shoptetGuid to the product GUID from Shoptet
      (found in Shoptet admin → Products → select product → URL or API).
   Checkout button will redirect customers to Shoptet with their cart pre-filled. */
PUQITO.shoptet = {
  storeUrl: 'https://puqito.myshoptet.com',   // ← replace with your real Shoptet URL
};

/* Shared price formatter — used by hero.js, shop.js, cart.js */
PUQITO.currentCurrency = PUQITO.defaultCurrency || 'EUR';

PUQITO.fmtPrice = function(eur) {
  if (PUQITO.currentCurrency === 'EUR') return '\u20AC' + eur;
  const k = Math.round(eur * PUQITO.settings.rate / 10) * 10;
  return k.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f') + '\u00a0K\u010d';
};

/* Tuning. See docs/ARCHITECTURE.md for what each value does. */
PUQITO.settings = {
  rate: 25.3,          // EUR -> CZK conversion
  sizes: [0.82, 1.0, 1.18], // S / M / L scale multipliers
  mesh: { vx: 40, vy: 30 }, // vertex grid resolution of the warp

  // motion (all safe to tweak live in the browser console via PUQITO.settings)
  swing: { arrival: 0.10, gravity: 0.02, damp: 0.97, idle: 0.00012, maxAngle: 0.22, mobileScale: 0.45 },
  wave:  { amp: 0.08, speed: 10, freq: 0.014, decay: 2.6, life: 1.3 },
  squash:{ impulse: 0.10, spring: 0.08, damp: 0.82, widen: 0.45 },
  dive:  { duration: 0.72, zoom: 7, drop: 0.18 }, // "view details" fly-through
};

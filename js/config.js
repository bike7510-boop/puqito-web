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
  },
  {
    name: 'Red Crossbody',
    eur:  68,
    image:'assets/bags/red.png',
    shoptetGuid: '',
    desc: 'For days you want to be noticed — without trying too hard. The same crossbody silhouette, in a shade that makes the rest of the outfit irrelevant.',
    dims: { S:'20 × 16 × 7 cm', M:'24 × 19 × 8 cm', L:'28 × 22 × 10 cm' },
    material: '100% natural cotton yarn · adjustable strap',
  },
  {
    name: 'Navy Bucket',
    eur:  78,
    image:'assets/bags/navy.png',
    shoptetGuid: '',
    desc: 'Deep, grounded, effortlessly put-together. Holds more than you expect and keeps its shape all day. A bag for people who know what they like.',
    dims: { S:'22 × 20 × 10 cm', M:'26 × 24 × 12 cm', L:'30 × 28 × 14 cm' },
    material: '100% natural cotton yarn · drawstring closure',
  },
  {
    name: 'Denim Bucket',
    eur:  76,
    image:'assets/bags/denim.png',
    shoptetGuid: '',
    desc: 'Soft denim tones, structured bucket silhouette. Relaxed enough for weekends, refined enough for everything else. The bag you reach for without thinking.',
    dims: { S:'22 × 20 × 10 cm', M:'26 × 24 × 12 cm', L:'30 × 28 × 14 cm' },
    material: '100% natural cotton yarn · drawstring closure',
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

/* Shoptet store integration.
   1. Set storeUrl to your Shoptet domain (e.g. https://puqito.myshoptet.com).
   2. For each bag below, set shoptetGuid to the product GUID from Shoptet
      (found in Shoptet admin → Products → select product → URL or API).
   Checkout button will redirect customers to Shoptet with their cart pre-filled. */
PUQITO.shoptet = {
  storeUrl: 'https://puqito.myshoptet.com',   // ← replace with your real Shoptet URL
};

/* Tuning. See docs/ARCHITECTURE.md for what each value does. */
PUQITO.settings = {
  rate: 25.3,          // EUR -> CZK conversion
  sizes: [0.82, 1.0, 1.18], // S / M / L scale multipliers
  mesh: { vx: 40, vy: 30 }, // vertex grid resolution of the warp

  // motion (all safe to tweak live in the browser console via PUQITO.settings)
  swing: { arrival: 0.10, gravity: 0.02, damp: 0.93, idle: 0.00012, maxAngle: 0.16, mobileScale: 0.45 },
  wave:  { amp: 0.08, speed: 10, freq: 0.014, decay: 2.6, life: 1.3 },
  squash:{ impulse: 0.10, spring: 0.08, damp: 0.82, widen: 0.45 },
  dive:  { duration: 0.72, zoom: 7, drop: 0.18 }, // "view details" fly-through
};

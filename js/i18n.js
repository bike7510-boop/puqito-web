/* ==========================================================================
   Puqito — translations
   Add a language by copying a block and translating the strings.
   Keys are referenced by element id (t-home, t-shop, …) and in hero.js.
   ========================================================================== */
window.PUQITO = window.PUQITO || {};

PUQITO.defaultLang = 'en';
PUQITO.defaultCurrency = 'EUR';

PUQITO.i18n = {
  en:{
    ship:"Made for your moments.\u00a0\u00a0·\u00a0\u00a0Handmade in Slovakia\u00a0\u00a0·\u00a0\u00a0Free shipping over \u20AC100\u00a0\u00a0·\u00a0\u00a0No two pieces alike",
    home:"Home", shop:"Shop", craft:"Craft", story:"Our Story", help:"Help",
    yarn:"yarn",
    heroEyebrow:"Handmade in Slovakia \u00b7 natural cotton", heroTitle:"Pick what fits the day.", heroSub:"Every bag crocheted by hand, one stitch at a time.", heroCta:"Shop the rail", heroCta2:"How they\u2019re made", heroRail:"Bags on the rail", heroPick:"Tap a bag to see it up close",
    detail:"View details", lang:"English",
    addcart:"Add to cart", back:"Back",
    shopMadeToOrder:"Made to order",
    detailDispatch:"Ships in {days} business days",
    detailShipping:"Shipping to SK and CZ {shipping} · free over {threshold}",
    detailReturns:"Returns and exchanges",
    detailFit:"What fits",
    detailCare:"Care",
    detailCareText:"Hand wash in cold water. Dry flat. Do not tumble dry.",
    materials:"Materials", matval:"100% natural cotton", sizeLbl:"Size",
    desc:"Crocheted by hand, one stitch at a time. Each bag takes 8\u201314 hours to make \u2014 yours will be part of your everyday moments.",
    filters:"Filters", filterType:"Type", filterColor:"Color", filterSort:"Sort by",
    filterAll:"All", sortDefault:"Default", sortPriceAsc:"Price \u2191", sortPriceDesc:"Price \u2193",
    // Our Story page
    storyTag:"Est. 2023 \u00b7 Handmade",
    storyH2:"Made with hands,<br>worn with heart.",
    storyP1:"Puqito was born in a small apartment with a single crochet hook and a stubborn love for slow fashion. Every bag is crocheted by hand \u2014 no factories, no shortcuts, no two pieces exactly alike.",
    storyP2:"We source thick cotton yarn from family-run suppliers in Portugal and Slovakia. Each stitch is deliberate. Each bag takes 8\u201314 hours to complete. We think that\u2019s worth knowing.",
    storyP3:"Our name comes from a childhood nickname. We kept it because it sounds like something you\u2019d whisper to a bag you really love \u2014 and we hope you will.",
    storyHandmadeTitle:"Handmade", storyHandmadeText:"Every bag crocheted by hand. No machines, no mass production.",
    storySustainableTitle:"Sustainable", storySustainableText:"Natural cotton yarn, minimal packaging, zero synthetic materials.",
    storyUniqueTitle:"Unique", storyUniqueText:"Small batches. No two pieces are identical. Yours is yours.",
    // Help / FAQ page
    helpH2:"How can we help?", helpSub:"We\u2019re a small team \u2014 we read every message personally.",
    faqTitle:"FAQ", contactTitle:"Get in touch",
    faqQ1:"How long does shipping take?", faqA1:"Orders ship within 3\u20135 business days. Delivery within the EU takes 3\u20137 days. Free shipping on orders over \u20AC100.",
    faqQ2:"Can I return or exchange?", faqA2:"Yes \u2014 within 14 days of delivery. The bag must be unused and in original condition. Contact us first and we\u2019ll sort it out.",
    faqQ3:"Do you take custom orders?", faqA3:"Sometimes! Drop us an email with your idea. Custom colorways take 2\u20134 weeks and are priced individually.",
    faqQ4:"How do I care for my bag?", faqA4:"Hand wash in cold water with mild soap. Lay flat to dry. Avoid prolonged sun exposure \u2014 the colours are natural and can fade.",
    legalPrivacy:"Privacy Policy", legalTerms:"Terms & Conditions", legalShipping:"Shipping & Returns",
    // Craft page
    craftYarnH:"Yarn & Material", craftYarnIntro:"Every Puqito bag is crocheted from <strong>100% natural cotton yarn</strong> — chunky, colourfast, and EU-sourced. No synthetic fibres.",
    craftStitchH:"Stitch Patterns", craftStitchIntro:"Each bag is made with one of four signature stitch patterns. The stitch defines the texture, weight, and feel of the finished piece.",
    craftStrapH:"Strap Styles", craftStrapIntro:"Every strap is available as a <strong>shoulder</strong> or <strong>crossbody</strong> length. Choose your style when ordering.",
    craftNoBags:"Not yet assigned to a bag", craftCrossbody:"Crossbody", craftShoulder:"Shoulder",
    // Checkout
    coBusy:"Adding to cart\u2026", coMissing:"Not available to order online yet:", coMissingHint:"Remove it, or email hello@puqito.com to order it.", coFailed:"We couldn\u2019t add everything to the cart. Please try again or email hello@puqito.com.", coOffsite:"Checkout works on our Shoptet store. Opening it now \u2014 your bags are saved here.", cartAria:"Cart", cartAriaCount:"Cart, {n} in cart", cartAdded:"Added to cart. {n} in cart.", cartLess:"One less: {item}", cartMore:"One more: {item}", cartRemove:"Remove {item}", h1:"Puqito \u2014 handmade crochet bags", contactEmail:"Email", stitchLbl:"Stitch", strapLbl:"Strap", trust1:"Handmade in Slovakia", trust4:"No two pieces alike", cartTitle:"Your cart", cartEmpty:"Your cart is empty.", cartTotal:"Total", cartCheckout:"Checkout on Shoptet", cartNote:"You\u2019ll be redirected to our Shoptet store to complete payment securely.", noticeText:"This site uses localStorage to remember your cart and language preference. No tracking cookies.", ariaMenu:"Menu", ariaYarn:"Yarn colour", ariaStitchDetail:"Stitch detail", ariaStrapDetail:"Strap detail", ariaClose:"Close", ariaCloseCart:"Close cart", ariaDismiss:"OK, dismiss", colMocha:"Mocha", colRed:"Red", colNavy:"Navy", colDenim:"Denim", storyImgAlt:"A red Puqito crossbody hanging on a brass hook in window light", craftYarnAlt:"Close-up of chunky crocheted cotton yarn with the woven Puqito label", typeBucket:"Bucket", typeTote:"Tote", typeClutch:"Clutch", typeBag:"Bag", itemsOne:"{n} item", itemsFew:"{n} items", itemsMany:"{n} items"
  },
  sk:{
    ship:"Made for your moments.\u00a0\u00a0\u00b7\u00a0\u00a0Ru\u010dn\u00e1 v\u00fdroba na Slovensku\u00a0\u00a0\u00b7\u00a0\u00a0Doprava zdarma nad 100\u00a0\u20AC\u00a0\u00a0\u00b7\u00a0\u00a0Ka\u017ed\u00fd kus je origin\u00e1l",
    home:"Domov", shop:"Obchod", craft:"Remeslo", story:"N\u00e1\u0161 pr\u00edbeh", help:"Pomoc",
    yarn:"priadza",
    heroEyebrow:"Ru\u010dn\u00e1 v\u00fdroba na Slovensku \u00b7 pr\u00edrodn\u00e1 bavlna", heroTitle:"Vyber si, \u010do sa hod\u00ed k tvojmu d\u0148u.", heroSub:"Ka\u017ed\u00e1 kabelka je h\u00e1\u010dkovan\u00e1 ru\u010dne, steh po stehu.", heroCta:"Pozrie\u0165 obchod", heroCta2:"Ako vznikaj\u00fa", heroRail:"Kabelky na ty\u010di", heroPick:"\u0164ukni na kabelku a pozri si ju zbl\u00edzka",
    detail:"Zobrazi\u0165 detail", lang:"Sloven\u010dina",
    addcart:"Prida\u0165 do ko\u0161\u00edka", back:"Sp\u00e4\u0165",
    shopMadeToOrder:"Vyrobené na objednávku",
    detailDispatch:"Odošleme do {days} pracovných dní",
    detailShipping:"Doprava na SK a CZ {shipping} · zadarmo nad {threshold}",
    detailReturns:"Vrátenie a výmena",
    detailFit:"Čo sa ti zmestí",
    detailCare:"Starostlivosť",
    detailCareText:"Per ručne v studenej vode. Suš naležato. Nedávaj do sušičky.",
    materials:"Materi\u00e1l", matval:"100% pr\u00edrodn\u00e1 bavlna", sizeLbl:"Ve\u013ekos\u0165",
    desc:"H\u00e1\u010dkovan\u00e9 ru\u010dne, steh po stehu. Ka\u017ed\u00e1 kabelka trv\u00e1 8\u201314 hod\u00edn \u2014 t\u00e1to bude s\u00fa\u010das\u0165ou tvojich ka\u017edodenn\u00fdch momentov.",
    filters:"Filtre", filterType:"Typ", filterColor:"Farba", filterSort:"Zoradi\u0165",
    filterAll:"V\u0161etko", sortDefault:"Predvolen\u00e9", sortPriceAsc:"Cena \u2191", sortPriceDesc:"Cena \u2193",
    // Our Story page
    storyTag:"Est. 2023 \u00b7 Ru\u010dn\u00e1 v\u00fdroba",
    storyH2:"Vyroben\u00e9 rukami,<br>nosen\u00e9 srdcom.",
    storyP1:"Puqito vzniklo v malom byte s jedin\u00fdm h\u00e1\u010dikom a tvrdohlavou l\u00e1skou k pomalej m\u00f3de. Ka\u017ed\u00e1 kabelka je h\u00e1\u010dkovan\u00e1 ru\u010dne \u2014 bez tov\u00e1rn\u00ed, bez skratiek, \u017eiadne dva kusy nie s\u00fa rovnak\u00e9.",
    storyP2:"Hrub\u00fa bavlnen\u00fa priadzu nakupujeme od rodinn\u00fdch dod\u00e1vate\u013eov v Portugalsku a na Slovensku. Ka\u017ed\u00fd steh je z\u00e1mern\u00fd. Ka\u017ed\u00e1 kabelka trv\u00e1 8\u201314 hod\u00edn. Mysl\u00edme si, \u017ee to stoj\u00ed za zmienku.",
    storyP3:"Na\u0161e meno poch\u00e1dza z detskej prez\u00fdvky. Nechali sme si ho, lebo znie ako nie\u010do, \u010do by si za\u0161epkala kabelke, ktor\u00fa naozaj miluje\u0161 \u2014 a d\u00fafame, \u017ee tak bude.",
    storyHandmadeTitle:"Ru\u010dn\u00e1 pr\u00e1ca", storyHandmadeText:"Ka\u017ed\u00e1 kabelka h\u00e1\u010dkovan\u00e1 ru\u010dne. \u017diadne stroje, \u017eiadna hromadn\u00e1 v\u00fdroba.",
    storySustainableTitle:"Udr\u017eate\u013en\u00e9", storySustainableText:"Pr\u00edrodn\u00e1 bavlnen\u00e1 priadza, minim\u00e1lne balenie, nula syntetick\u00fdch materi\u00e1lov.",
    storyUniqueTitle:"Unik\u00e1tne", storyUniqueText:"Mal\u00e9 s\u00e9rie. \u017diadne dva kusy nie s\u00fa rovnak\u00e9. Tvoja kabelka je len tvoja.",
    // Help / FAQ page
    helpH2:"Ako ti m\u00f4\u017eeme pom\u00f4c\u0165?", helpSub:"Sme mal\u00fd t\u00edm \u2014 ka\u017ed\u00fa spr\u00e1vu \u010d\u00edtame osobne.",
    faqTitle:"FAQ", contactTitle:"Nap\u00ed\u0161 n\u00e1m",
    faqQ1:"Ako dlho trv\u00e1 doru\u010denie?", faqA1:"Objedn\u00e1vky odosielame do 3\u20135 pracovn\u00fdch dn\u00ed. Doru\u010denie v r\u00e1mci E\u00da trv\u00e1 3\u20137 dn\u00ed. Doprava zdarma pri objedn\u00e1vke nad 100\u00a0\u20AC.",
    faqQ2:"M\u00f4\u017eem kabelku vr\u00e1ti\u0165 alebo vymeni\u0165?", faqA2:"\u00c1no \u2014 do 14 dn\u00ed od doru\u010denia. Kabelka mus\u00ed by\u0165 nepou\u017eit\u00e1 a v p\u00f4vodnom stave. Najprv n\u00e1m nap\u00ed\u0161 a vyrie\u0161ime to.",
    faqQ3:"Rob\u00edte aj kabelky na z\u00e1kazku?", faqA3:"Niekedy! Nap\u00ed\u0161 n\u00e1m e-mail so svoj\u00edm n\u00e1padom. Z\u00e1kazkov\u00e9 farby trvaj\u00fa 2\u20134 t\u00fd\u017edne a cenu dohodneme individu\u00e1lne.",
    faqQ4:"Ako sa stara\u0165 o kabelku?", faqA4:"Ru\u010dne v studenej vode s jemn\u00fdm mydlom. Su\u0161 ju nale\u017eato. Nenech\u00e1vaj ju dlho na slnku \u2014 farby s\u00fa pr\u00edrodn\u00e9 a m\u00f4\u017eu vybledn\u00fa\u0165.",
    legalPrivacy:"Ochrana s\u00fakromia", legalTerms:"Obchodn\u00e9 podmienky", legalShipping:"Doprava & vr\u00e1tenie",
    // Craft page
    craftYarnH:"Priadza a materi\u00e1l", craftYarnIntro:"Ka\u017ed\u00e1 kabelka Puqito je h\u00e1\u010dkovan\u00e1 zo <strong>100% pr\u00edrodnej bavlnenej priadze</strong> \u2014 hrubej, farbostálej a zo zdrojov z E\u00da. \u017diadne syntetick\u00e9 vl\u00e1kna.",
    craftStitchH:"Vzory stehov", craftStitchIntro:"Ka\u017ed\u00e1 kabelka je vyroben\u00e1 jedn\u00fdm zo \u0161tyroch typick\u00fdch vzorov stehu. Steh ur\u010duje tex\u00faru, hmotnos\u0165 aj pocit z hotov\u00e9ho v\u00fdrobku.",
    craftStrapH:"\u0160t\u00fdly popruhu", craftStrapIntro:"Ka\u017ed\u00fd popruh je dostupn\u00fd v <strong>ramennej</strong> alebo <strong>crossbody</strong> d\u013a\u017eke. Vyber si svoj \u0161t\u00fdl pri objedn\u00e1vke.",
    craftNoBags:"Zatia\u013e nepriraden\u00e9 k \u017eiadnej kabelke", craftCrossbody:"Cez telo", craftShoulder:"Na rameno",
    // Checkout
    coBusy:"Prid\u00e1vam do ko\u0161\u00edka\u2026", coMissing:"Zatia\u013e nie je mo\u017en\u00e9 objedna\u0165 online:", coMissingHint:"Odstr\u00e1\u0148 ju alebo n\u00e1m nap\u00ed\u0161 na hello@puqito.com.", coFailed:"Nepodarilo sa prida\u0165 v\u0161etko do ko\u0161\u00edka. Sk\u00fas to znova alebo n\u00e1m nap\u00ed\u0161 na hello@puqito.com.", coOffsite:"Objedn\u00e1vka funguje v na\u0161om obchode Shoptet. Otv\u00e1ram ho \u2014 tvoje kabelky ost\u00e1vaj\u00fa ulo\u017een\u00e9 tu.", cartAria:"Ko\u0161\u00edk", cartAriaCount:"Ko\u0161\u00edk, v ko\u0161\u00edku: {n}", cartAdded:"Pridan\u00e9 do ko\u0161\u00edka. V ko\u0161\u00edku: {n}.", cartLess:"O jeden menej: {item}", cartMore:"O jeden viac: {item}", cartRemove:"Odstr\u00e1ni\u0165 {item}", h1:"Puqito \u2014 ru\u010dne h\u00e1\u010dkovan\u00e9 kabelky", contactEmail:"E-mail", stitchLbl:"Steh", strapLbl:"Popruh", trust1:"Ru\u010dn\u00e1 v\u00fdroba na Slovensku", trust4:"Ka\u017ed\u00fd kus je origin\u00e1l", cartTitle:"Tvoj ko\u0161\u00edk", cartEmpty:"Tvoj ko\u0161\u00edk je pr\u00e1zdny.", cartTotal:"Spolu", cartCheckout:"Pokra\u010dova\u0165 k objedn\u00e1vke", cartNote:"Platbu bezpe\u010dne dokon\u010d\u00ed\u0161 v na\u0161om obchode Shoptet.", noticeText:"T\u00e1to str\u00e1nka pou\u017e\u00edva localStorage na zapam\u00e4tanie ko\u0161\u00edka a jazyka. \u017diadne sledovacie cookies.", ariaMenu:"Menu", ariaYarn:"Farba priadze", ariaStitchDetail:"Detail stehu", ariaStrapDetail:"Detail popruhu", ariaClose:"Zavrie\u0165", ariaCloseCart:"Zavrie\u0165 ko\u0161\u00edk", ariaDismiss:"OK, zavrie\u0165", colMocha:"Mocha", colRed:"\u010cerven\u00e1", colNavy:"Tmavomodr\u00e1", colDenim:"Denim", storyImgAlt:"\u010cerven\u00e1 crossbody kabelka Puqito visiaca na mosadznom h\u00e1\u010diku vo svetle z okna", craftYarnAlt:"Detail hrubej h\u00e1\u010dkovanej bavlnenej priadze s tkan\u00fdm \u0161t\u00edtkom Puqito", typeBucket:"Vak", typeTote:"Ta\u0161ka", typeClutch:"Listov\u00e1 kabelka", typeBag:"Kabelka", itemsOne:"{n} kabelka", itemsFew:"{n} kabelky", itemsMany:"{n} kabeliek"
  },
  cz:{
    ship:"Made for your moments.\u00a0\u00a0\u00b7\u00a0\u00a0Ru\u010dn\u00ed v\u00fdroba na Slovensku\u00a0\u00a0\u00b7\u00a0\u00a0Doprava zdarma nad 100\u00a0\u20AC\u00a0\u00a0\u00b7\u00a0\u00a0Ka\u017ed\u00fd kus je origin\u00e1l",
    home:"Dom\u016f", shop:"Obchod", craft:"\u0158emeslo", story:"N\u00e1\u0161 p\u0159\u00edb\u011bh", help:"N\u00e1pov\u011bda",
    yarn:"p\u0159\u00edze",
    heroEyebrow:"Ru\u010dn\u00ed v\u00fdroba na Slovensku \u00b7 p\u0159\u00edrodn\u00ed bavlna", heroTitle:"Vyber si, co se hod\u00ed k tv\u00e9mu dni.", heroSub:"Ka\u017ed\u00e1 kabelka je h\u00e1\u010dkovan\u00e1 ru\u010dn\u011b, steh po stehu.", heroCta:"Prohl\u00e9dnout obchod", heroCta2:"Jak vznikaj\u00ed", heroRail:"Kabelky na ty\u010di", heroPick:"Klepni na kabelku a prohl\u00e9dni si ji zbl\u00edzka",
    detail:"Zobrazit detail", lang:"\u010ce\u0161tina",
    addcart:"P\u0159idat do ko\u0161\u00edku", back:"Zp\u011bt",
    shopMadeToOrder:"Vyrobeno na objednávku",
    detailDispatch:"Odešleme do {days} pracovních dnů",
    detailShipping:"Doprava na SK a CZ {shipping} · zdarma nad {threshold}",
    detailReturns:"Vrácení a výměna",
    detailFit:"Co se ti vejde",
    detailCare:"Péče",
    detailCareText:"Per ručně ve studené vodě. Suš naležato. Nedávej do sušičky.",
    materials:"Materi\u00e1l", matval:"100% p\u0159\u00edrodn\u00ed bavlna", sizeLbl:"Velikost",
    desc:"H\u00e1\u010dkovan\u00e9 ru\u010dn\u011b, steh po stehu. Ka\u017ed\u00e1 kabelka trv\u00e1 8\u201314 hodin \u2014 tato bude sou\u010d\u00e1st\u00ed tv\u00fdch ka\u017edodenn\u00edch moment\u016f.",
    filters:"Filtry", filterType:"Typ", filterColor:"Barva", filterSort:"\u0158adit",
    filterAll:"V\u0161e", sortDefault:"V\u00fdchoz\u00ed", sortPriceAsc:"Cena \u2191", sortPriceDesc:"Cena \u2193",
    // Our Story page
    storyTag:"Est. 2023 \u00b7 Ru\u010dn\u00ed v\u00fdroba",
    storyH2:"Vyrobeno rukama,<br>no\u0161eno srdcem.",
    storyP1:"Puqito vzniklo v mal\u00e9m byt\u011b s jedin\u00fdm h\u00e1\u010dkem a tvrdohlavou l\u00e1skou k pomal\u00e9 m\u00f3d\u011b. Ka\u017ed\u00e1 kabelka je h\u00e1\u010dkov\u00e1na ru\u010dn\u011b \u2014 bez tov\u00e1ren, bez zkratek, \u017e\u00e1dn\u00e9 dva kusy nejsou stejn\u00e9.",
    storyP2:"Silnou bavln\u011bnou p\u0159\u00edzi nakupujeme od rodinn\u00fdch dodavatel\u016f v Portugalsku a na Slovensku. Ka\u017ed\u00fd steh je z\u00e1m\u011brn\u00fd. Ka\u017ed\u00e1 kabelka trv\u00e1 8\u201314 hodin. Mysl\u00edme, \u017ee to stoj\u00ed za zm\u00ednku.",
    storyP3:"Na\u0161e jm\u00e9no poch\u00e1z\u00ed z d\u011btsk\u00e9 p\u0159ezd\u00edvky. Nechali jsme si ho, proto\u017ee zn\u00ed jako n\u011bco, co bys za\u0161eptala kabelce, kterou opravdu miluje\u0161 \u2014 a douf\u00e1me, \u017ee tak bude.",
    storyHandmadeTitle:"Ru\u010dn\u00ed pr\u00e1ce", storyHandmadeText:"Ka\u017ed\u00e1 kabelka h\u00e1\u010dkov\u00e1na ru\u010dn\u011b. \u017d\u00e1dn\u00e9 stroje, \u017e\u00e1dn\u00e1 hromadn\u00e1 v\u00fdroba.",
    storySustainableTitle:"Udr\u017eiteln\u00e9", storySustainableText:"P\u0159\u00edrodn\u00ed bavln\u011bn\u00e1 p\u0159\u00edze, minim\u00e1ln\u00ed balen\u00ed, nula syntetick\u00fdch materi\u00e1l\u016f.",
    storyUniqueTitle:"Jedine\u010dn\u00e9", storyUniqueText:"Mal\u00e9 s\u00e9rie. \u017d\u00e1dn\u00e9 dva kusy nejsou stejn\u00e9. Tvoje kabelka je jen tvoje.",
    // Help / FAQ page
    helpH2:"Jak ti m\u016f\u017eeme pomoct?", helpSub:"Jsme mal\u00fd t\u00fdm \u2014 ka\u017edou zpr\u00e1vu \u010dteme osobn\u011b.",
    faqTitle:"FAQ", contactTitle:"Napi\u0161 n\u00e1m",
    faqQ1:"Jak dlouho trv\u00e1 doru\u010den\u00ed?", faqA1:"Objedn\u00e1vky odes\u00edl\u00e1me do 3\u20135 pracovn\u00edch dn\u00ed. Doru\u010den\u00ed v r\u00e1mci EU trv\u00e1 3\u20137 dn\u00ed. Doprava zdarma p\u0159i objedn\u00e1vce nad 100\u00a0\u20AC.",
    faqQ2:"M\u016f\u017eu kabelku vr\u00e1tit nebo vym\u011bnit?", faqA2:"Ano \u2014 do 14 dn\u00ed od doru\u010den\u00ed. Kabelka mus\u00ed b\u00fdt nepou\u017eit\u00e1 a v p\u016fvodn\u00edm stavu. Nejd\u0159\u00edv n\u00e1m napi\u0161 a vy\u0159e\u0161\u00edme to.",
    faqQ3:"D\u011bl\u00e1te i kabelky na zak\u00e1zku?", faqA3:"Ob\u010das! Napi\u0161 n\u00e1m e-mail se sv\u00fdm n\u00e1padem. Zak\u00e1zkov\u00e9 barvy trvaj\u00ed 2\u20134 t\u00fddny a cenu domluv\u00edme individu\u00e1ln\u011b.",
    faqQ4:"Jak pe\u010dovat o kabelku?", faqA4:"Ru\u010dn\u011b ve studen\u00e9 vod\u011b s jemn\u00fdm m\u00fddlem. Su\u0161 ji nale\u017eato. Nenech\u00e1vej ji dlouho na slunci \u2014 barvy jsou p\u0159\u00edrodn\u00ed a mohou vyblednout.",
    legalPrivacy:"Ochrana soukrom\u00ed", legalTerms:"Obchodn\u00ed podm\u00ednky", legalShipping:"Doprava & vr\u00e1cen\u00ed",
    // Craft page
    craftYarnH:"P\u0159\u00edze a materi\u00e1l", craftYarnIntro:"Ka\u017ed\u00e1 kabelka Puqito je h\u00e1\u010dkovan\u00e1 ze <strong>100% p\u0159\u00edrodn\u00ed bavln\u011bn\u00e9 p\u0159\u00edze</strong> \u2014 siln\u00e9, barevn\u011b st\u00e1l\u00e9 a ze zdroj\u016f z EU. \u017d\u00e1dn\u00e1 syntetick\u00e1 vl\u00e1kna.",
    craftStitchH:"Vzory steh\u016f", craftStitchIntro:"Ka\u017ed\u00e1 kabelka je vyrobena jedn\u00edm ze \u010dty\u0159 typick\u00fdch vzor\u016f stehu. Steh ur\u010duje texturu, hmotnost i pocit z hotov\u00e9ho v\u00fdrobku.",
    craftStrapH:"Styly popruhu", craftStrapIntro:"Ka\u017ed\u00fd popruh je dostupn\u00fd v <strong>ramenn\u00ed</strong> nebo <strong>crossbody</strong> d\u00e9lce. Vyber si sv\u016fj styl p\u0159i objedn\u00e1vce.",
    craftNoBags:"Zat\u00edm nep\u0159i\u0159azeno k \u017e\u00e1dn\u00e9 kabelce", craftCrossbody:"P\u0159es t\u011blo", craftShoulder:"Na rameno",
    // Checkout
    coBusy:"P\u0159id\u00e1v\u00e1m do ko\u0161\u00edku\u2026", coMissing:"Zat\u00edm nelze objednat online:", coMissingHint:"Odeber ji nebo n\u00e1m napi\u0161 na hello@puqito.com.", coFailed:"Nepoda\u0159ilo se p\u0159idat v\u0161e do ko\u0161\u00edku. Zkus to znovu nebo n\u00e1m napi\u0161 na hello@puqito.com.", coOffsite:"Objedn\u00e1vka funguje v na\u0161em obchod\u011b Shoptet. Otev\u00edr\u00e1m ho \u2014 tvoje kabelky z\u016fst\u00e1vaj\u00ed ulo\u017een\u00e9 tady.", cartAria:"Ko\u0161\u00edk", cartAriaCount:"Ko\u0161\u00edk, v ko\u0161\u00edku: {n}", cartAdded:"P\u0159id\u00e1no do ko\u0161\u00edku. V ko\u0161\u00edku: {n}.", cartLess:"O jeden m\u00e9n\u011b: {item}", cartMore:"O jeden v\u00edc: {item}", cartRemove:"Odebrat {item}", h1:"Puqito \u2014 ru\u010dn\u011b h\u00e1\u010dkovan\u00e9 kabelky", contactEmail:"E-mail", stitchLbl:"Steh", strapLbl:"Popruh", trust1:"Ru\u010dn\u00ed v\u00fdroba na Slovensku", trust4:"Ka\u017ed\u00fd kus je origin\u00e1l", cartTitle:"Tv\u016fj ko\u0161\u00edk", cartEmpty:"Tv\u016fj ko\u0161\u00edk je pr\u00e1zdn\u00fd.", cartTotal:"Celkem", cartCheckout:"Pokra\u010dovat k objedn\u00e1vce", cartNote:"Platbu bezpe\u010dn\u011b dokon\u010d\u00ed\u0161 v na\u0161em obchod\u011b Shoptet.", noticeText:"Tato str\u00e1nka pou\u017e\u00edv\u00e1 localStorage k zapamatov\u00e1n\u00ed ko\u0161\u00edku a jazyka. \u017d\u00e1dn\u00e9 sledovac\u00ed cookies.", ariaMenu:"Menu", ariaYarn:"Barva p\u0159\u00edze", ariaStitchDetail:"Detail stehu", ariaStrapDetail:"Detail popruhu", ariaClose:"Zav\u0159\u00edt", ariaCloseCart:"Zav\u0159\u00edt ko\u0161\u00edk", ariaDismiss:"OK, zav\u0159\u00edt", colMocha:"Mocha", colRed:"\u010cerven\u00e1", colNavy:"Tmav\u011b modr\u00e1", colDenim:"Denim", storyImgAlt:"\u010cerven\u00e1 crossbody kabelka Puqito visej\u00edc\u00ed na mosazn\u00e9m h\u00e1\u010dku ve sv\u011btle z okna", craftYarnAlt:"Detail siln\u00e9 h\u00e1\u010dkovan\u00e9 bavln\u011bn\u00e9 p\u0159\u00edze s tkan\u00fdm \u0161t\u00edtkem Puqito", typeBucket:"Vak", typeTote:"Ta\u0161ka", typeClutch:"Psan\u00ed\u010dko", typeBag:"Kabelka", itemsOne:"{n} kabelka", itemsFew:"{n} kabelky", itemsMany:"{n} kabelek"
  }
};

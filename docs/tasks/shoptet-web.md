# Task: Puqito web na Shoptete (fáza 1), vlastná platobná brána neskôr (fáza 2)

## Kontext
- Puqito je slovenská značka ručne háčkovaných kabeliek. Predáva v SK (EUR) a CZ (CZK), má 4 produkty a cieľ 10 kabeliek mesačne.
- Hotový web je v repozitári `puqito-web` (vetva `review-fixes`). Náhľad beží na https://puqito-web.vercel.app.
- Technológia: čisté HTML/CSS/JS, jedna stránka s hash routerom (`#shop`, `#bag/<id>`, `#story`, `#craft`, `#help`…). CSS je celé pod `#puqito`, preklady sú v `js/i18n.js` (SK/CZ/EN).
- Úvod tvorí vopred renderovaný obrázok s hojdaním tašiek v canvase (`js/wardrobe.js`). Košík je vlastný (`js/cart.js`) a objednávku má odovzdať do Shoptetu cez kódy produktov (`js/config.js`).
- Pôvodný plán vloženia webu do Shoptetu je v `docs/SHOPTET.md`. Zistenia z auditu sú v `docs/audits/2026-12-05-site-audit.md` (P1.1: pokladňa zatiaľ neprenáša položky).
- Pravidlá:
  - v SK/CZ textoch tykanie,
  - názvy produktov a slogan „Made for your moments.“ ostávajú v angličtine,
  - nikdy nepoužiť branding inej značky,
  - nevymýšľať fakty o firme,
  - necommitovať tajné údaje.

## Cieľ
Vypublikovať náš web cez Shoptet tak, aby sa dalo reálne nakupovať v SK aj CZ a vzhľad a zážitok ostali čo najbližšie k dnešnému webu.


## Rozhodnutie 2026-12-06: štart lacno (bez doplnkov jazykov a mien)
Majiteľ chce na začiatok obmedziť náklady. Fáza 1a = **jeden SK obchod, Basic 16,50 €/mes., slovenčina,
len EUR, doprava do SK aj CZ** (Česi platia v EUR, kartu im prepočíta banka). Doplnky Cudzie jazyky
(16 €) a Cudzie meny (12 €) až keď CZ objednávky ukážu dopyt (návrh: ~3 CZ objednávky/mes.).
- Web: na Shoptete skryť prepínač meny CZK (ceny len v EUR); CZ preklad úvodného bloku môže ostať,
  ale pokladňa bude po slovensky — zvážiť, či CZ jazyk na začiatku skryť, aby nebol rozpor.
- Overiť v skúšobnom obchode, či by stačil aj **Free (0 €, max 10 produktov)**: SFTP tam nie je, súbory
  by sa hostovali na Verceli/CDN; nepotvrdené, či Free povolí vlastný kód v záhlaví/pätičke a CORS/CSP.

## Krok 1: rozhodnutie, ako na to — ✅ rešerš hotová 2026-12-06
Výsledok: `docs/strategy/2026-12-06-shoptet-research.md`. **Odporúčanie: možnosť A** — jeden SK obchod
na tarife **Basic** + doplnky Cudzie jazyky a Cudzie meny (spolu **44,50 €/mes. bez DPH**), platby
**Shoptet Pay** (SK od 1,80 % + 0,32 €). Košík cez `shoptet.cartShared.addToCart` (kód variantu +
množstvo), súbory cez SFTP (od Basic), CSS/JS v Návrhári šablón (limit 8 192 znakov na pole →
väčšie súbory z `/user/documents/`). Treba overiť: editor zachová ~26 k znakov HTML bloku, CSS
kolízie so šablónou, SEO cez natívne produktové URL (opraviť canonical/OG/JSON-LD), CZK ceny
zo Shoptetu namiesto pevného kurzu v JS. Pôvodné zadanie kroku 1 (pre kontrolu):
Overiť v oficiálnych zdrojoch Shoptetu (nápoveda SK/CZ, developers.shoptet.com, cenník) a porovnať:
- **A. Vložený web:** náš web ako HTML blok na úvodnej stránke nad šablónou Shoptetu. Stránky produktov, košík a pokladňa sú Shoptetu, upravené cez CSS.
- **B. Vlastná šablóna:** celý frontend priamo v Shoptete (Premium alebo partnerská šablóna).
- **C. Oddelený frontend:** náš web beží na vlastnej doméne a Shoptet slúži len ako zázemie (pridanie do košíka cez URL alebo API, pokladňa na Shoptete).

Pri každej možnosti uviesť:
- tarif a cenu,
- či sa dajú vlastné skripty a súbory,
- jeden obchod pre SK aj CZ s dvoma menami, alebo dva obchody,
- SEO (hash router verzus URL Shoptetu),
- prácnosť a riziká.

Výstupom je odporúčanie.

## Krok 2: implementácia zvolenej cesty
- Napojiť košík na skutočný košík Shoptetu (opraviť P1.1). Overiť prenos modelu, veľkosti a farby priadze ako variantu a jeho množstva.
- Zladiť vzhľad stránok produktu, košíka a pokladne Shoptetu s Puqito (fonty Cormorant Garamond a Satoshi, farby z `docs/BRAND.md`).
- Vyriešiť jazyky a meny SK/CZ a vlastnú doménu.
- Aktualizovať `docs/SHOPTET.md` na presný postup krok za krokom.
- Test: skúšobná objednávka v SK aj CZ, na mobile aj na počítači.

## Čo musí zariadiť majiteľ (pripraviť zoznam s odkazmi)
- Účet a tarif na Shoptete.
- Firemné údaje: IČO, DIČ, IČ DPH, ak je platcom.
- Dopravcovia: Packeta, SPS alebo DPD, a ceny dopravy.
- Zmluva s platobnou bránou: Shoptet Pay, GoPay, Comgate a podobne.
- Obchodné podmienky, ochrana osobných údajov a reklamačný poriadok v SK a CZ.
- Pravidlo vracania tovaru pri farbách na zákazku.

## Fáza 2 (iba plán, nerobiť)
Vlastná pokladňa a platobná brána. Treba popísať:
- čo sa zmení: vlastná pokladňa, faktúry, OSS DPH, PSD2/SCA, rozsah PCI, obchodné podmienky,
- kandidátov: Stripe, GoPay, Comgate, ThePay a ich poplatky,
- kedy sa prechod oplatí,
- ako previesť dáta z Shoptetu.

## Hotovo, keď
- je schválené rozhodnutie o ceste (A, B alebo C) aj so zdrojmi,
- skúšobná objednávka prejde v SK aj CZ so správnym variantom, cenou a dopravou,
- `docs/SHOPTET.md` je aktuálny,
- je hotový zoznam vecí, ktoré musí zariadiť majiteľ.

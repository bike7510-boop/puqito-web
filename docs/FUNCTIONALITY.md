# Funkcie

## Topbar
Tmavohnedý pás s bežiacim textom o doprave zdarma. Text sa prekladá podľa zvoleného jazyka.

## Navbar
Zostáva viditeľný na všetkých stránkach (vrátane detailu a Shop/Story/Help overlayov).

- **Logo Puqito** (vľavo) — klik → domovská stránka (zatvoriť všetky overlaye).
- **Odkazy:** Home · Shop · Our Story · Help (prekladané).
- **Prepínač jazyka:** English / Slovenčina / Čeština — mení topbar, menu, hero texty aj tlačidlá.
- **Prepínač meny:** EUR € / CZK Kč — prepočíta ceny (kurz v `config.js`).
- **Ikony:** účet, hľadanie, košík (zatiaľ vizuálne).
- **Mobil:** odkazy a prepínače sa schovajú pod hamburger; otvorí sa panel.

## Hero (interaktívny prehliadač kabeliek)
Viditeľný na domovskej stránke (keď sú overlaye zatvorené).

- **Prepínanie kabeliek:** šípky vľavo/vpravo, klávesy ←/→, alebo **swipe** prstom.
- **Prílet:** nová kabelka sa prisunie zboku a **hojdá sa na remienku** (visí z vrchného bodu siluety), potom sa ustáli.
- **Paleta priadze:** zvislý pruh farebných obdĺžnikov (fixed left-center). „Original" = skutočná farba fotky; ostatné **prefarbia** tú istú kabelku do inej priadze so zachovaním tieňov stehov.
- **Veľkosti S / M / L:** buttons fixed bottom-left. Plynulo prešktálujú kabelku.
- **Ťuknutie na kabelku:** *squash bounce* (stlačí sa a odpruží) + **vlna ako na vlajke**, ktorá sa šíri z miesta dotyku na druhú stranu.
- **Meta:** názov, cena (v zvolenej mene), poradie (01 / 04) — fixed bottom-right.

## Prechod do detailu („View details")
Kliknutie na hlavné tlačidlo spustí **plynulú CSS animáciu**:
1. Hero sa rozmaže (fade-out) a posune hore (slide-up),
2. detail overlay sa otvorí (fade-in, slide-up z dna),
3. navbar zostáva viditeľný.

**Esc alebo "Back" tlačidlo** — opakovný slide-down a fade, hero sa vráti na domovskú.

## Detail produktu
Veľká fotka kabelky, názov, cena, popis, materiál, veľkosti S/M/L a tlačidlo *Add to cart*.
Dostupný z hero ("View details") a z Shop kariet.

Návrat tlačidlom **‹ Back** alebo klávesom **Esc**.

## Shop stránka
Otvorí sa overlay cez navbar klik. 

- **Sidebar (left):**
  - Type filter (All, Crossbody, Bucket, Tote, Clutch, …) — auto-derived z product names
  - Color filter (All, Mocha, Red, Navy, …) — auto-derived z product names
  - Sort (Default, Price ↑, Price ↓)

- **Grid (right):** 3-column layout, product cards s:
  - Roman numeral (I, II, III, IV, …)
  - Bag image (s shadow drop)
  - Brand „P U Q I T O", name, price (currency-aware)
  - Description: „Handmade crochet bag · natural cotton yarn"
  - Klik → otvorí product detail

- **Mobile:** sidebar skrytý, 2-column grid

## Our Story stránka
Overlay s brand storytellingom.

- **Header:** „Est. 2023 · Handmade" tag
- **Title:** „Made with hands, worn with heart."
- **Text:** 3 odstavce o história Puquita, ручном vytváraní, materiáloch, mene
- **Values:** 3 karty (Handmade, Sustainable, Unique) s ikonami a texty

## Help stránka
Overlay s FAQ a kontaktom.

- **Title:** „How can we help?"
- **Subtitle:** „We're a small team — we read every message personally."

- **FAQ accordion:**
  - Otázka + ikona (↓)
  - Klik rozbalí odpoveď
  - Iba jedna môže byť rozbalená naraz
  - 4 základné otázky (shipping, returns, custom, care)

- **Contact cards:** Email a Instagram

## Prístupnosť / výkon
- Počas prechodu overlay sú swipe a šípky zamknuté, aby sa animácie neprekrývali.
- Na mobile je kabelka menšia a hojdanie jemnejšie (viac miesta, nič nevyjde z rámu).
- Escape key zatvorí akýkoľvek overlay.
- Back buttons na všetkých overlayoch.

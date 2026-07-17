# Puqito — web

Interaktívny hero pre e-shop s ručne háčkovanými kabelkami. Fotka kabelky je natiahnutá na deformovateľnú mriežku (PixiJS), takže sa dá hojdať, stláčať, vlniť a „preletieť" do detailu produktu — bez jedinej medzery, v plnom rozlíšení fotky.

Na stránke je aj multi-stránkový systém: Shop s filtrami, Our Story s brand storytellingom a Help s FAQ a kontaktom — všetko ako pevné overlaye cez navbar linky.

## Ako to spustiť
Kvôli prefarbovaniu priadze kód číta pixely fotiek (`getImageData`). To **nefunguje cez `file://`** (prehliadač to zablokuje), preto projekt spusti cez lokálny server:

- **VS Code:** nainštaluj rozšírenie **Live Server** → pravý klik na `index.html` → *Open with Live Server*.
- alebo v termináli: `npx serve` / `python3 -m http.server` a otvor `http://localhost:...`

(Bez servera sa kabelky zobrazia, len prepínanie farieb priadze bude vypnuté — kód to bezpečne ustojí.)

## Štruktúra
```
puqito-web/
├─ index.html          # kostra stránky (navbar, hero, overlaye, detail)
├─ css/style.css       # všetky štýly, farby témy v :root, overlay systém
├─ js/
│  ├─ config.js        # PRODUKTY, paleta priadze, ladiace parametre  ← tu edituješ
│  ├─ i18n.js          # preklady EN / SK / CZ (vrátane filtrov a stránok)
│  ├─ hero.js          # logika (mesh, fyzika, fade+slide-up → detail)
│  ├─ shop.js          # Shop stránka (grid, filtry, meny)
│  └─ pages.js         # navigácia (Shop, Our Story, Help) + FAQ akordeón
├─ assets/
│  ├─ logo/puqito.png
│  └─ bags/*.png       # priehľadné výrezy kabeliek
└─ docs/               # táto dokumentácia
```

## Najčastejšie úpravy
- **Pridať / zmeniť kabelku:** `js/config.js` → pole `PUQITO.bags` (name, eur, image, url). Obrázok = priehľadné PNG do `assets/bags/`.
- **Zmeniť farby témy:** `css/style.css` → premenné `:root` (`--bg`, `--brown`, …).
- **Preklady / jazyky:** `js/i18n.js`.
- **Doladiť pohyb (hojdanie, vlna, bounce, dive):** `js/config.js` → `PUQITO.settings`. Detaily v `ARCHITECTURE.md`.
- **Zmeniť obsah Shop/Story/Help:** `index.html` → príslušné `#shop`, `#story`, `#pg-help` sekcie.

## Ďalšie dokumenty
- `FUNCTIONALITY.md` — čo všetko web robí (z pohľadu používateľa).
- `ARCHITECTURE.md` — ako to funguje technicky + tabuľka ladiacich parametrov.
- `SHOPTET.md` — ako to nasadiť na Shoptet.

## Poznámky
- PixiJS sa načítava z CDN (`cdnjs`). Pre offline/produkciu ho môžeš stiahnuť lokálne.
- Fonty (Fraunces, Space Mono) z Google Fonts.
- Obrázky sú teraz PNG; pre produkciu odporúčam **WebP** (menšie, rýchlejšie).
- Navbar zostáva viditeľný na všetkých stránkach vrátane detailu (`inset: 98px 0 0 0`).

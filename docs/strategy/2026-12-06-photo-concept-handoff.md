# Handoff 2026-12-06: skutočné fotky namiesto renderov (koncept)

Vetva: `concept/real-photos` (z `review-fixes`). Náhľad: https://puqito-r16yt26hp-bike7510-4383s-projects.vercel.app
(chránený prihlásením do Vercelu). Ostrý web je nezmenený.

## Rozhodnutie
- Renderovať háčkované kabelky v Blenderi tak, aby sa nedali rozoznať od fotky, nevyšlo. Skúšali sme procedurálne
  stehy (v1–v8), sken stehov fotometrickým stereom a model tvaru z obrysu. Výsledok sa vždy len priblížil.
- **Nový smer (schválil majiteľ):** skutočné fotky z mobilu, ideálne každý tvar uháčkovaný raz v svetlej až strednej
  sivej, a **deterministické prefarbenie** (zachová každý steh). AI editory (Nano Banana, GPT Image, Firefly,
  FLUX, Photoroom Recolor…) stehy prekresľujú, preto na prefarbenie nie. AI áno na odstránenie pozadia a na scény
  okolo skutočnej fotky. Rešerš: Codex 2026-12-06 a `2026-12-05-product-imagery-tools.md`.
- Prefarbené varianty na webe treba označiť „Digitálne upravený náhľad farby“ a ukázať fotku skutočnej vzorky priadze.

## Čo je hotové
- **Produkty** (`js/config.js`): `plum-hobo` (fialová, ucho v tele) a `navy-crossbody`. Staré 4 renderované produkty
  sú na tejto vetve nahradené.
- **Výrezy** (`scripts/photo/cutout.py`): BiRefNet matte cez `rembg`, beží lokálne, model ~1 GB v `~/.rembg`. Výstupom
  sú `assets/bags/<id>.png`, `-grey.png` (zdroj pre prefarbenie v prehliadači) a `-label.png` (štítok ostane biely).
  Skript vypíše aj `dimBox`. Prepínač `--held` je pre kabelku držanú v ruke: nechá len priadzu spojenú s telom
  a odreže ruku.
- **Úvodná scéna** (`scripts/photo/make-photo-hero.py`): výrezy zavesí na prázdnu tyč pôvodnej scény
  (`wr-plate`, háčik z pôvodného spritu), prispôsobí ich teplému svetlu, pridá tieň na stene a 25 snímok natáčania
  pre hojdanie. Vypíše blok `SPOTS` pre `js/wardrobe.js`. Pri každej kabelke sa dá nastaviť `gain` (zosvetlenie)
  a `converge` (spojenie koncov popruhov do háčika). Metadáta pôvodných Blender vrstiev:
  `assets/hero/src/blender-wr-layers.json`.
- Navy na úvodnej scéne pochádza z fotky 0340 (zavesená v ruke, popruhy rovné). Obchod a detail používajú fotku
  z podlahy 0335. Fialová je z fotky 0329.
- Detail produktu skryje krúžky Stitch/Strap, keď kabelka nemá vyplnený steh alebo popruh.
- Prefarbenie v prehliadači (napr. bledomodrá, krémová) overené v Playwrighte. Konzola bez chýb.

## Kde sú zdroje (mimo gitu)
- Fotky a videá majiteľa: `assets/3d/src/reference/puqito/` (gitignored). IMG_0318–0359, 4 videá.
- Python prostredie s numpy, opencv, pillow a rembg bolo v scratchpade a zmaže sa. Znovu ho vytvoríš takto:
  `python3 -m venv .venv && .venv/bin/pip install numpy opencv-python-headless pillow "rembg[cpu]"`.

## Postup pre ďalšiu kabelku
1. Nafotiť kabelku **zavesenú na háčiku pri svetlej stene**, spredu, rozptýlené svetlo, bez ruky v zábere.
   Ideálne aj fotku z podlahy zhora.
2. `python scripts/photo/cutout.py <FOTO> <id>` (prípadne `--held`), potom `python scripts/make-webp.py`.
3. Pridať záznam do `PUQITO.bags` (`js/config.js`) a riadok do `RAIL` v `make-photo-hero.py`. Spustiť skript a
   vypísané `SPOTS` vložiť do `js/wardrobe.js`.
4. Zvýšiť `?v=` pri `config.js`, `wardrobe.js` a `wardrobe-*.webp` v `index.html`.

## TODO (owner)
- Názvy kabeliek: dočasne „Plum Hobo“ a „Navy Crossbody“.
- Ceny: dočasne 72 € a 68 €.
- Rozmery: fialová 21 × 21 cm (odmerané), chýba hĺbka. Navy nemá rozmery vôbec.
- Steh a popruh pre obe kabelky.
- Skutočná paleta priadzí. Doteraz je v nej starý zoznam farieb.

## TODO (my)
- Poznámka „Digitálne upravený náhľad farby“ a fotka vzorky priadze pri prefarbených variantoch.
- Ďalšie kabelky, keď ich majiteľ nafotí.
- Prípadne prefarbenie vopred (Lab) namiesto násobenia v prehliadači, pre presnejšie tmavé a sýte farby.
- Strana Craft a Story stále odkazuje na staré stehy. Skontrolovať po doplnení stehov.
- Odložené: Blender look-dev (`.claude/skills/puqito-blender-lookdev`) a sken stehov (`scripts/scan/`).

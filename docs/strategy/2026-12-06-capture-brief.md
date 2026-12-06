# Podklady na realistický render: čo nafotiť a natočiť

Cieľ: aby render tašky vyzeral ako vaša skutočná kabelka. Fotky a video slúžia ako predloha na tvar,
steh, ucho a farbu, a sken plochy ako materiál stehov.

Všetko ulož do `~/Developer/puqito-web/assets/3d/src/reference/puqito/` (do gitu to nepôjde).
Názvy súborov stačia podľa čísel nižšie (napr. `A3.jpg`, `B-video.mov`).

## Príprava (platí pre všetko)
- **Kabelka:** hotová navy kabelka háčkovaná dookola krátkym stĺpikom cez obe slučky. Ak to ide, aj jeden
  hotový kus v inej farbe na kontrolu farieb.
- **Svetlo:** denné svetlo z okna, nie priame slnko, bez blesku, bez žltých lámp v miestnosti.
- **Pozadie:** obyčajná svetlá stena alebo papier (biely, sivý alebo béžový), nič vzorované.
- **Mobil:** hlavný fotoaparát (1×, nie ultra-wide), najvyššie rozlíšenie, vypnuté filtre a „portrét“.
  Ťukni na kabelku, nech je zaostrená. Ak to mobil vie, zamkni expozíciu (podrž prst na displeji).
- **Mierka:** pri prvých fotkách polož vedľa kabelky pravítko alebo meter.
- **Farba:** ak máš, polož vedľa kabelky biely alebo sivý papier A4 ako referenciu bielej.

## A. Fotky celej kabelky (tvar a ucho), 8 fotiek
Kabelka stojí na stole, ucho voľne hore. Mobil vo výške stredu kabelky, asi 1 m od nej, kabelka zaberá
asi 2/3 záberu.
1. **A1** spredu, rovno
2. **A2** spredu šikmo zľava (asi 45°)
3. **A3** z boku (90°), aby bolo vidieť rozšírenie k dnu
4. **A4** zozadu
5. **A5** zhora do otvoru (vidno okraj, hrúbku steny a ako je pripevnené ucho)
6. **A6** zospodu na dno (kabelku otoč)
7. **A7** kabelka visí na háčiku alebo vešiaku za ucho, spredu (ako ucho visí pod váhou)
8. **A8** to isté z boku

## B. Video dookola, 1 video
- Kabelka stojí na stole. Pomaly ju obíď mobilom dookola raz vo výške očí a raz trochu zhora,
  spolu asi **20–30 s**.
- Pohyb pomalý a plynulý, vzdialenosť stále rovnaká (asi 60–80 cm), kabelka stále v strede záberu.
- 4K a 30 fps, ak mobil vie, inak 1080p.

## C. Detaily stehu (najdôležitejšie), 6 fotiek
Mobil **10–15 cm** od povrchu, kolmo na plochu. Ostrosť skontroluj priblížením na displeji.
Svetlo **z boku** (okno vľavo alebo vpravo), aby vrhalo tiene medzi stehmi.
1. **C1** stred boku kabelky, kolmo
2. **C2** to isté, mobil šikmo zhora (asi 30°), aby boli vidieť uzlíky
3. **C3** to isté s pravítkom priloženým vodorovne (na odčítanie, koľko stehov je na 10 cm)
4. **C4** pravítko priložené zvislo (koľko radov je na 10 cm)
5. **C5** horný okraj (posledný rad a prechod do vnútra)
6. **C6** prechod z dna do steny (spodný okraj)

## D. Ucho zblízka, 5 fotiek a 1 krátke video
1. **D1** ucho spredu, celé
2. **D2** ucho z boku (hrúbka a prierez)
3. **D3** detail stredu ucha zblízka (10–15 cm), na ktorom vidno tie 4 stehy tam a späť
4. **D4** detail miesta, kde je ucho prišité alebo priháčkované k telu, z vonkajšej strany
5. **D5** to isté zvnútra
6. **D-video** pomaly 10 s pozdĺž ucha zblízka

## E. Sken plochy na materiál stehov, 8 fotiek (z tohto vznikne povrch stehov)
Tu musí byť **všetko nehybné** a mení sa len svetlo.
- Plochú časť kabelky (bok, čo najrovnejšie, môžeš ju zvnútra vypchať papierom alebo uterákom),
  alebo plochý uháčkovaný kúsok aspoň **15 × 15 cm** polož na stôl.
- **Mobil upevni** kolmo nad ňu (stojan alebo opretý o knihy), asi 25–30 cm nad povrchom, aby
  plocha vyplnila záber. Medzi fotkami sa mobil aj háčkovanie **nesmie pohnúť**. Ideálne fotiť
  samospúšťou alebo slúchadlami.
- Zatemni miestnosť a sviet **jednou lampou alebo baterkou** z nízkeho uhla (asi 30° nad stolom),
  asi 1 m od plochy. Spravíš **8 fotiek, pri každej je svetlo z inej strany**:
  **E1** zľava · **E2** zľava-hore · **E3** zhora · **E4** sprava-hore · **E5** sprava ·
  **E6** sprava-dole · **E7** zdola · **E8** zľava-dole
- Navyše **E9** pri rozsvietenej miestnosti s rozptýleným svetlom (na farbu).

## F. Farba a priadza, 2 fotky
1. **F1** klbko navy priadze pri okne vedľa bieleho papiera
2. **F2** koniec pásika zblízka (rez, vidno, ako sa okraje stáčajú) s pravítkom
- Napíš aj názov a značku priadze a odtieň, ak ich vieš.

## Čo s tým urobím
- **A, B a D** → tvar tela, rozšírenie k dnu, okraj, ucho a ako ucho visí. Z videa vyberiem najostrejšie snímky.
- **C** → presná veľkosť stehu (stehy a rady na 10 cm), posun radov a vzhľad uzlíkov. Podľa toho
  dorobím aj procedurálny steh.
- **E** → materiál háčkovania z vašej skutočnej plochy: farba, reliéf a hĺbka stehu, ktorý natiahnem
  na model. Toto dá najväčší skok v realizme.
- **F** → presná farba a hrúbka pásika.
- Potom vyrenderujem jednu fotku tej istej kabelky z rovnakého uhla ako **A1** a dám ju vedľa skutočnej
  fotky. Ďalej pôjdeme, až keď ju schváliš.

**Minimum, ak je toho veľa: A1, A3, A5, B, C1, C2, C3, D3 a E1–E9.**

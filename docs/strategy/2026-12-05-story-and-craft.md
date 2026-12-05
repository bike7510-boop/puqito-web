# Náš príbeh a Remeslo — stratégia

**Dátum** 2026-12-05 · **Stav** návrh · **Vlastník** Andrej

## 1. Otázka

Ako majú `#story` a `#craft` pomôcť človeku predstaviť si Puqito vo vlastnom dni, uveriť ručnej práci a vybrať si kabelku? Cieľ je **10 predaných kabeliek mesačne spolu na Slovensku a v Česku**. Obe stránky už majú vizuály, takže prvý krok môže vyskúšať lepší obsah a navigáciu aj pred fotením. Rozhodujeme o úlohe stránok, obsahu, fotografiách a prepojeniach na obchod a detail. Vychádzame zo súčasných štyroch modelov. SK/CZ používajú tykanie, názvy produktov a *Made for your moments.* ostávajú v angličtine. Integrácia Shoptetu príde ako posledná.

## 2. Kontext a audit

Puqito je slovenská značka ručne háčkovaných kabeliek. Má vzbudiť malú radosť v bežnom dni a pocit, že si človek našiel niečo svoje. Vizuálne tomu zodpovedá tichá editorialita, prirodzené situácie a farba ako akcent. Značka má mať vlastný charakter aj bez tváre zakladateľa. Obchod má uľahčiť porovnanie štyroch modelov a detail má zodpovedať otázky tesne pred vložením do košíka. [Brand brief](../BRAND.md) · [Stratégia obchodu a detailu](2026-12-04-shop-and-product-page.md)

Audit vychádza zo štyroch dodaných SK záberov (Story a Craft, desktop 1440 × 900 a mobil 390 × 844) a z aktuálneho zdrojového kódu. Zistenia o obsahu pod okrajom záberu vychádzajú z kódu. Údaje z návštevnosti pre obe stránky zatiaľ chýbajú.

| Zistenie | Dôkaz a dôsledok |
|---|---|
| **Story má súdržný vizuál, ale návštevníka nevedie ďalej.** | Na desktope je nadpis a text vľavo, veľký záber na vešiak vpravo. Pod textom sú tri karty o hodnotách. Po nich sa obsah končí bez odkazu na obchod, konkrétnu kabelku či Remeslo. Na mobile je Obchod v menu a prvý odsek začína až približne na y = 810 px, po portrétovom obrázku vysokom približne 408 px. Človek zo sociálnych sietí musí najprv odscrollovať alebo siahnuť po menu. [Story a navigácia](../../index.html#L49) · [Telo Story](../../index.html#L136) |
| **Najúdernejšie detaily príbehu nemajú doložený pôvod.** | Story uvádza rok 2023, malý byt, detskú prezývku, rodinných dodávateľov z Portugalska a Slovenska a 8–14 hodín na kabelku. Z verejného textu a dostupných projektových podkladov ich nemožno potvrdiť. „Udržateľné“, „minimálne balenie“ a „nula syntetických materiálov“ navyše spájajú široký prísľub s tvrdením o celom výrobku. Brand brief potvrdzuje slovenskú ručnú výrobu a zámer značky. [Story](../../index.html#L145) · [SK/CZ texty](../../js/i18n.js#L74) · [Brand brief](../BRAND.md) |
| **Obrázky budujú atmosféru, ale návštevník môže zameniť render za dokumentáciu výroby.** | Na Story vidno vešiak so svetlom z okna, na Craft štítok a výraznú textúru. Obe snímky sú rendery tej istej scény, bez viditeľného popisu média. Makro ukazuje model Mocha Crossbody. Z obrazu nemožno odčítať zloženie priadze, celý spôsob výroby ani to, ako vyzerá každý ponúkaný steh. [Skript záberov](../../scripts/render-page-images.py#L1) · [Backlog](../BACKLOG.md#L218) |
| **Craft zdôrazňuje ťažko overiteľné sľuby skôr, než pomôže s výberom.** | V mobile sa po veľkom makre od y ≈ 633 px začína jednosĺpcový zoznam. Prvá karta uvádza hypoalergénnosť a mäknutie pri každom použití. Ďalšie karty uvádzajú stálofarebnosť, pranie a dodávateľov spĺňajúcich OEKO-TEX®. Chýba špecifikácia alebo rozsah certifikátu, testy a pokyny pre konkrétnu kabelku. Pokyny na pranie sa opakujú v Pomoci a na detaile. [Craft](../../index.html#L465) · [Tvrdenia o priadzi](../../js/config.js#L296) · [Pomoc](../../index.html#L203) · [Detail](../../index.html#L422) |
| **Katalóg techník vytvára očakávania, ktoré nákup nepokrýva.** | Craft vypíše 4 karty vlastností, 4 stehy a 8 popruhov. Jeden steh nemá priradený model a názvy pri ostatných sú neklikateľné `span`. Každý popruh dostane dva štítky dĺžky a úvod nabáda, aby si zákazník vybral pri objednávke. Detail ponúka farbu a veľkosť, popruh len opisuje. Košík ukladá model, veľkosť, farbu a množstvo. Bucket má v dátach pri poli popruhu sťahovaciu šnúrku, ktorá podľa opisu zatvára otvor. [Vykreslenie kariet](../../js/craft.js#L14) · [Techniky](../../js/config.js#L204) · [Voľby na detaile](../../index.html#L400) · [Košík](../../js/cart.js#L14) |
| **Prepojenia sú prevažne jednosmerné.** | Úvod už odkazuje na Remeslo. Detail otvára textové vysvetlenia stehu a popruhu bez cesty do Craft. Router už rozpoznáva `#story`, `#craft`, `#shop` aj produktové adresy, no bežné znovuotvorenie detailu nastaví pôvodnú farbu a M. Link z detailu do Craft preto potrebuje riešiť návrat k výberu. Rámček pri „Späť“ na snímkach Craft zodpovedá nastavenému počiatočnému fokusu a má zmysel ho zachovať pri ovládaní klávesnicou. [Úvod](../../index.html#L77) · [Router](../../js/pages.js#L49) · [Fokus](../../js/pages.js#L8) · [Otvorenie detailu](../../js/hero.js#L267) |

## 3. Výskum

Sedem referencií pokrýva priamu konkurenciu v háčkovaní, lokálne remeselné značky a príbuzné pomalé módne značky. Pozorovania sa týkajú verejného obsahu a odkazov na webe. Údaje, ktoré zverejňujú samotné značky, berieme ako ich tvrdenia. Nasledujúce rozhodnutia o Puqito sú návrh, bez odhadu konverzného efektu.

| Značka | Ako rieši príbeh, remeslo a cestu k nákupu | Čo použiť pri Puqito |
|---|---|---|
| **LU·LO** · SK, ručne šitá koža | Story otvorí ateliérom na severe Slovenska, predstaví mamu a dcéru Ľudku a Milicu, pokračuje materiálom, zábermi z dielne a referenciami zo SAShE. V tele stránky je odkaz na kolekciu. Samostatná starostlivosť rozlišuje druhy kože a vysvetľuje odchýlky a patinu. [SK príbeh](https://lulobags.sk/story) · [CZ príbeh](https://lulobags.cz/story) · [Starostlivosť](https://lulobags.sk/info/starostlivost) | Jeden autentický detail z výroby a jasný odchod do obchodu. Referencie majú zmysel po získaní vlastných recenzií. |
| **adolphinata** · CZ, háčkované kabelky | Krátky pôvod, štyri bloky o výrobe a odkaz do kolekcie. FAQ je praktická obdoba Craft, od priadze až po rozdielnu starostlivosť pri jedno- a viacfarebných kusoch. Detail opakuje termín výroby pri cene. Má samostatné SK verzie Story a FAQ. [CZ príbeh](https://adolphinata.com/o-nas) · [SK príbeh](https://adolphinata.com/sk/o-nas) · [FAQ](https://adolphinata.com/faq) · [Detail](https://adolphinata.com/products/adolphi-ledvinka) | Jasné pomenovanie toho, čo platí pre konkrétny kus. Dnešné ikony a všeobecné formulácie Puqito pôsobia podobne. Vlastný hlas lepšie ukáže konkrétna pravdivá situácia. |
| **DEVA DE SAAT** · CZ, kožený ateliér | Príbeh v prvej osobe spája prácu jednej remeselníčky s obmedzenou kapacitou a rodinnými nástrojmi. Atelier ukáže materiál a zábery krokov ako nitovanie a farbenie hrán, uzavrie ho odkaz do kolekcie. Product Care oddeľuje materiály, údržbu a opravy. [Príbeh remeselníčky](https://www.devadesaat.com/about-me) · [Atelier](https://www.devadesaat.com/atelier) · [Product Care](https://www.devadesaat.com/product-care) | Jeden doložený krok a detail dokazujú viac než súbor prívlastkov. Pre štyri modely stačí jedna stránka o remesle a stručné údaje na detaile. |
| **The Pokora** · PL, háčkovanie a úplety | About spája vlákno, štruktúru a tvar s krakovským štúdiom a slovanským folklórom. Kolekcia je v globálnej navigácii. Na produkte Bag 01 je konkrétne vysvetlený pôvod vzoru, ako sa tvar správa s obsahom, možné odchýlky, starostlivosť aj výrobná lehota. [About](https://thepokora.com/pages/about) · [Bag 01](https://thepokora.com/products/bag-1?variant=54887478624579) | Vysvetliť, čo viditeľný detail znamená pri nosení, keď sa to dá overiť. Odkaz na daný model patrí priamo k vysvetleniu. |
| **LOOSENDS** · Montréal, háčkované tašky a priadza | Zakladateľov príbeh prechádza od háčkovania k návodom a vlastnej priadzi. Materiál má vlastný blok, pod ním samostatné nákupné odkazy na priadzu a hotové tašky. DUSK odlišuje čas práce na kuse, čas do vyrobenia objednávky a spracovanie pred odoslaním. [Our Story](https://loosendscrochet.com/pages/our-story) · [DUSK](https://loosendscrochet.com/products/duskshoulderbag) | Pre Puqito stačí jeden cieľ v príbehu. Ak zverejníme reálne časy, čas s háčikom, čakanie na zhotovenie a doručenie musia byť samostatné údaje. |
| **Bembien** · tkané tašky a doplnky | About ide od zakladateľky k materiálovým blokom. Pri ratane a rafii opisuje prípravu vlákna, pri koži patinu, podšívku a zapínanie. Bloky vedú do príslušných kolekcií. FAQ rieši odchýlky, starostlivosť a možnosti opráv. [About a remeslo](https://bembien.com/pages/about) · [FAQ](https://bembien.com/pages/faq) | Prepojiť každý relevantný detail s modelom, ktorý ho ukazuje. Pri štyroch kabelkách stačia konkrétne odkazy bez vrstvy kolekcií podľa materiálu. |
| **babaà** · ES, pomalá móda a úplety | Making ukáže výber priadze, ladenie farieb a konkrétnych partnerov výroby. Opisuje aj prácu na stroji, ručné skladanie a kontrolu. Starostlivosť je členená podľa materiálu. Detail uvádza zloženie, správanie vlákna a krátku údržbu pri nákupe. [Making](https://babaa.es/pages/making-babaa) · [Care](https://babaa.es/pages/caring-for-babaa) · [Detail](https://babaa.es/products/jumper-no81-earth) | Pomenovať skutočné kroky a stručné praktické údaje zopakovať pri produkte. Na Craft doplniť kontextový odkaz na kabelku, aby cesta nestála na hlavnom menu. |

Baymard pri testovaní e-shopov s malým sortimentom pozoroval záujem o pôvod značky, materiál aj spôsob výroby. Pre Puqito je to dôvod ponúknuť samostatnú odpoveď pre zvedavého návštevníka a krátku odpoveď pri výbere produktu. Štúdia nedáva predikciu pre Puqito ani pre SK/CZ. [Baymard, DTC informational needs](https://baymard.com/research-articles/dtc-users-informational-needs)

## 4. Koncepty

### A — Dve krátke stránky, dve úlohy

Príbeh približuje bežný deň s Puqito a Remeslo vysvetľuje konkrétnu kabelku. Jedna náladová kompozícia na Story, jedno makro a riadky s modelmi na Craft. Na telefóne príde krátky text a cesta do obchodu pred veľký záber.

```text
STORY                         CRAFT
+-------------------------+   +--------------------------+
| Made for your moments.  |   | Stehy a nosenie          |
| Kratky uvod             |   | Strucny uvod + makro     |
| [Pozri si kabelky]      |   | Kruteny -> Crossbody     |
| Zaber na vesiaku        |   | Dalsie stehy -> Bucket   |
| Ako su hackovane ->     |   | [Pozri si kabelky]       |
+-------------------------+   +--------------------------+
      -> Shop -> detail            -> vhodny detail
                       -> kosik
```

Krémová a tmavohnedá, červená v zábere, pokojný hlas. Záujem o značku ide cez Shop, záujem o konkrétny steh rovno na detail. Práca je najmä v `index.html`, CSS, prekladoch a `js/craft.js`, s overením trás v `js/pages.js`. Aktuálne rendery stačia. Rizikom je všeobecný Story text pred dodaním skutočného príbehu. Zatiaľ bude stránka kratšia a menej osobná.

### B — Od dielne ku kabelke

Ťažiskom je doložený proces jedného modelu. Story je krátky vstup k ľuďom a k ich dôvodu tvoriť. Craft sleduje jeden kus od materiálu po dokončenie.

```text
STORY                         CRAFT
+-------------------------+   +--------------------------+
| Kto a preco tvori       |   | Jeden model, od zaciatku|
| Jeden skutocny detail   |   | Priadza -> steh          |
| Zaber z dielne          |   | -> uchytenie -> vysledok |
| [Pozri si postup] ----->|-->| Overene fakty a fotky    |
+-------------------------+   | [Pozri si tento model]   |
                              +--------------------------+
                                   -> detail -> kosik
```

Pracovné svetlo, ruky a nástroje dajú ručnej výrobe váhu. Návštevník rozumie práci skôr, než uvidí cenu. Vyžaduje reálne zábery, potvrdené kroky, nový blok v HTML a viac popisov v SK/CZ/EN. Záverečný odkaz funguje aj ako skorší odchod pre človeka, ktorý už chce nakupovať. Rizikom je dlhšia cesta pre človeka zo sociálnych sietí a náročnejší vstup na mobile. Tento koncept dáva viac priestoru dielni a menej každodennému noseniu.

### C — Malý fotografický lookbook

Story vedie cez dva reálne momenty s dvoma siluetami. Každá fotografia má pomenovaný model a odkaz na detail. Craft je sprievodca k tým istým záberom, s detailmi, ktoré je na nich možné ukázať.

```text
STORY                         CRAFT
+-------------------------+   +--------------------------+
| Made for your moments.  |   | Dve siluety zblizka      |
| Moment s Crossbody      |   | Nosene + detail uchytu   |
| [Pozri si model]        |   | Otvor + detail stehu     |
| Moment s Bucket         |   | Material a starostlivost |
| [Pozri si model]        |   | [Pozri si model]         |
+-------------------------+   +--------------------------+
                    -> detail -> kosik
```

Príbeh nesú denné svetlo, gestá, mierka na tele a nenútený pohyb v obraze. Dobre nadväzuje na Instagram. Vyžaduje použiteľné reálne nosené fotky oboch siluet, mobilné výrezy, mená modelov v titulkoch a prepojenia z jednotlivých záberov. Je náročnejší na fotenie, načítanie aj porovnávanie. Uvoľňuje miesto pre emóciu za cenu menšieho priestoru na pôvod značky a postup výroby.

Skóre 1–5 je pracovný úsudok pre najbližšie vydanie. Pri nákladoch 5 znamená jednoduchšiu realizáciu a menšiu závislosť. Vážený súčet je zo 100.

| Kritérium | Váha | A | B | C |
|---|---:|---:|---:|---:|
| Pocit a súlad so značkou | 20 % | 4 | 4 | 5 |
| Dôveryhodnosť a konkrétnosť | 20 % | 4 | 5 | 4 |
| Priama cesta k nákupu | 25 % | 5 | 4 | 3 |
| Čitateľnosť a orientácia na mobile | 15 % | 5 | 4 | 3 |
| Náročnosť implementácie | 5 % | 5 | 3 | 2 |
| Funguje s dostupným obsahom | 5 % | 5 | 2 | 1 |
| Načítanie obrazového obsahu | 5 % | 5 | 4 | 3 |
| Vratnosť zmien | 5 % | 5 | 4 | 3 |
| **Spolu** | **100 %** | **92** | **81** | **69** |

## 5. Druhý názor

Samostatná oponentúra v rámci jedného modelu tiež vybrala A. Jej hlavná výhrada sa týka duplicity. Kým chýba overený pôvod, Story a Craft sa môžu zmeniť na dve stránky s tou istou vetou o ručnej práci. Riešením je krátka Story s priamym odkazom do obchodu a Craft s konkrétnymi modelmi. Oponentúra tiež upozornila na stratu vybranej farby a veľkosti pri návrate z Craft, preto je odkaz z detailu podmienený overením návratu. Dvojmodelová oponentúra cez router tu bola voliteľná, keďže prvá fáza je vratná úprava obsahu a interných odkazov.

## 6. Odporúčanie

**Spusti A.** Príbeh dá človeku dôvod pristaviť sa, Remeslo dôvod dôverovať konkrétnemu modelu. V druhej fáze pridaj jeden skutočný moment zo života a jeden zdokumentovaný detail z výroby. Tým získaš to najcennejšie z B a C bez toho, aby sa začiatok nákupnej cesty predĺžil. Cena tejto voľby je krátky príbeh pred získaním vlastných podkladov a menší priestor pre všetky techniky.

### Informačná architektúra a cesta

| Miesto | Dnes | Navrhované poradie a odchod |
|---|---|---|
| **Náš príbeh / Náš příběh** `#story` | Štítok s rokom → nadpis → render → tri odseky a hodnoty → koniec. | Anglický tagline → krátky lokalizovaný úvod o značke a bežnom nosení → **Pozri si kabelky / Prohlédni si kabelky** do `#shop` → záber s popisom média → menší odkaz **Pozri si stehy / Prohlédni si stehy** do `#craft`. Neskôr pridať jednu potvrdenú epizódu o vzniku a reálny záber v bežnom dni. |
| **Remeslo / Řemeslo** `#craft` | Materiál → makro → vlastnosti → názvy stehov bez odkazu → údajné možnosti popruhov. | Krátky úvod o ručnom háčkovaní → označené makro Mocha Crossbody → **Stehy a nosenie / Stehy a nošení** s priamymi odkazmi na model → odkaz na všetky kabelky. V ďalšej fáze doplniť zdokumentovaný postup, overenú starostlivosť a kontakt na otázky o materiáli či údržbe. |
| **Shop a detail** | Shop vedie na detail, detail má vysvetlivky a nákupné ovládanie. | Zo Shopu menší Story odkaz až za produktmi. Na detaile pri materiáli alebo stehu textový odkaz na príslušnú časť Craft a návrat k rovnakému modelu a vybranej kombinácii. Na detaile ostáva aj krátka odpoveď potrebná na rozhodnutie, priestor na výber variantu a Add to cart. |

- **Cesty podľa zámeru.** Instagram → `#story` → `#shop` → detail. Úvod alebo menu → `#craft` → konkrétny detail. Detail → Craft → ten istý detail je voliteľná odbočka. Košík nasleduje po výbere na detaile. Až po spustení objednávok z košíka pokračuje zákazník do Shoptetu.
- **Väzby v Craft.** Vychádzať z aktuálne priradených modelov v `PUQITO.bags`. Krútený / Kroucený → **Mocha Crossbody**, **Red Crossbody**. Zadná slučka / Zadní smyčka → **Navy Bucket**. Elegantný / Elegantní → **Denim Bucket**. Každý názov otvára vlastný detail cez existujúcu produktovú trasu. Opisy v prvej fáze držať pri konštrukčných označeniach z katalógu. Pridávať porovnania hmotnosti, pružnosti či životnosti až po overení. Rozlíšiť dlhý popruh, rúčku a šnúrku na zatváranie. Nepriradený steh a dizajny popruhov vrátiť na verejnú stránku až vtedy, keď sa objavia na ponúkaných modeloch. [Priradenia](../../js/config.js#L204)
- **Navigácia a zachovanie výberu.** Použiť existujúce adresy a overiť otvorenie pri priamom vstupe, tlačidlo Späť, Escape, históriu prehliadača a návrat fokusu. Pri výstupe z Craft na detail otestovať aj situáciu, keď návštevník prišiel priamo z odkazu. Keďže opätovné otvorenie detailu nastavuje predvolený variant, prechod z detailu do príslušnej časti Craft patrí až do fázy, ktorá obnoví rovnaký model, veľkosť, farbu a fokus. Navigáciu v rámci Craft riešiť v súlade s existujúcim routerom, ktorý rozpoznáva jeden fragment URL. [Router](../../js/pages.js#L49) · [Detail](../../js/hero.js#L267)
- **Text pre prvú fázu.** Story SK „Ručne háčkované kabelky zo Slovenska. Na kávu, do mesta aj na večer, ktorý sa začal bez plánov.“ CZ „Ručně háčkované kabelky ze Slovenska. Na kávu, do města i na večer, který začal bez plánů.“ Craft SK „Pozri si stehy a spôsob nosenia pri jednotlivých kabelkách.“ CZ „Prohlédni si stehy a způsob nošení u jednotlivých kabelek.“ Dopísať aj EN verzie a zachovať rovnaký význam vrátane alt textov. Popis renderu môže znieť „3D vizualizácia kabeliek Puqito“ / „3D vizualizace kabelek Puqito“.

### Art direction

| Použitie | Prvá fáza s rendermi | Dôkaz, ktorý potrebuje fotoaparát |
|---|---|---|
| **Story a pocit z nosenia** | Existujúci render z vešiaka udrží spojenie s úvodom. Na desktope môže stáť vedľa krátkeho textu. Na mobile ponechať výhľad na úvod a prvý odkaz skôr než zaberie priestor veľká fotka. | Jeden reálny moment s kabelkou v pohybe alebo pri káve, s prirodzenou rukou a mierkou na tele. Záber v dielni alebo portrét iba s reálnym človekom a jeho súhlasom. Odovzdať pôvodný záber aj výrez pre mobil. |
| **Craft a textúra** | Použiť existujúce makro ako označený detail renderu Mocha Crossbody. Zdroj scény má jeden modelovaný steh a dva typy popruhov. Pri ostatných technikách zatiaľ stačí text a odkaz na model. | Ostré fotky reálneho stehu, štítka a uchytenia po jednotlivých modeloch. Doplniť ruky s háčikom a priadzou na skutočnom rozpracovanom kuse, jeden záber z dokončenia alebo kontroly. Rúčku, zatváranie a spád ukázať na skutočnej kabelke. |
| **Detail a výber variantu** | Rendre môžu ukázať siluetu a ilustračný farebný náhľad modelovaných variantov. | Overovať odtieň v rovnakom svetle, obsah, rozmery, spád a tvar naplnenej kabelky podľa shot listu. Pri upravenom pozadí použiť dohodnutý popis a zachovať skutočný tvar a farbu produktu. [Shot list](2026-12-05-photo-shot-list.md) |

Cormorant Garamond pre nadpisy, Satoshi pre fakty, odkazy a popisy. Krémový základ a kontrastná Hot Chocolate Brown nadväzujú na značku. Odtieň z kabelky stačí ako farebný akcent, takže dekoratívne ikony hodnotových kariet možno vypustiť. Použiť bežný vertikálny posun, statické zábery, viditeľný fokus a rešpektovať obmedzený pohyb. WebP držať responzívne s vyhradeným miestom pre obrázky. Jeden silný záber na úvod a ďalšie fotky až pri príslušnom obsahu. [Brand brief](../BRAND.md) · [Existujúce rendery](../../scripts/render-page-images.py#L1)

### Obsah, ktorý dodá Andrej

Prvá fáza využije interný brand brief, existujúce rendery a katalóg. Nasledujúce podklady odomknú ďalšie fázy.

- [ ] **Príbeh** · potvrdený začiatok značky, okolnosť vzniku názvu, jeden konkrétny detail o prvej kabelke. Rok, miesto, meno, rolu a citáciu zverejniť, ak sú overené a dotyčná osoba s tým súhlasí. Tvár je voliteľná, ruky pri práci stačia.
- [ ] **Ako sa vyrába** · skutočný postup na jednom nosnom modeli, názvy stehov a uchytení, ktoré platia pre predávané kusy, a čo sa pri dokončení kontroluje. Dodať reálne zábery pri práci, makrá a nosené fotky oboch siluet podľa shot listu vrátane súhlasu osôb. [Shot list](2026-12-05-photo-shot-list.md)
- [ ] **Materiál a starostlivosť** · dodávateľská špecifikácia zloženia priadze a ostatných častí po modeloch a farbách, doložený pôvod, otestované čistenie, schnutie a prípadný prenos farby. Pri zmienke o certifikácii doložiť platnosť a presný rozsah, napríklad konkrétnu priadzu. Pri tvrdeniach o recyklácii, obale alebo vplyve dodať konkrétny podklad. Široké formulácie typu „udržateľné“ alebo „hypoalergénne“ z prvej fázy vypustiť.
- [ ] **Nosenie a objednávka** · overený rozmer, spád a obsah pre relevantné veľkosti, modely a voľby, ktoré sa skutočne vyrobia, a reálna mesačná kapacita. Ak chceme uviesť čas, merať čas ručnej práce, lehotu do odoslania podľa dostupnosti a doručenie oddelene. Cenu dopravy a podmienky vrátenia držať s detailom a Pomocou. Existujúce termíny a zoznamy obsahu v kóde sú na potvrdenie, kým ich preberieme do novej stránky. [Stratégia detailu](2026-12-04-shop-and-product-page.md) · [Poznámka k obsahu kabelky](../../js/config.js#L53)

### Meranie úspechu

Pred analytikou prejsť na mobile v SK aj CZ tri úlohy. Zistiť, čo Puqito vyrába a kde, zo Story otvoriť ponuku bez menu a z Craft nájsť a otvoriť model podľa stehu. Pri kontrolnom prechode musia fungovať všetky tri úlohy v oboch jazykoch. V následnom malom teste s piatimi ľuďmi je pracovný cieľ aspoň štyri samostatné dokončenia každej úlohy. Zaznamenať prvý klik, splnenie úlohy a miesta, kde niekto čakal inú voľbu popruhu alebo si pomýlil render s fotkou. Neskôr overiť návrat z Craft na rozpracovaný výber.

| Metrika | Východisko | Cieľ a meranie |
|---|---|---|
| **Story → Shop** | Dnes bez odkazu v tele a bez nameraného pomeru. | V prvej fáze sa dá cesta dokončiť priamo z obsahu. Po zavedení merania podiel návštev so zobrazením Story, ktoré kliknú na jej odkaz do obchodu. Rozlíšiť mobil/desktop, SK/CZ a zdroj, najmä Instagram. |
| **Craft → detail a návrat** | Dnes bez odkazov na modely v Craft. | Odkazy vedú na správne modely, návrat z detailu zachová variant po doplnení tejto väzby. Zaznamenávať smer, miesto odkazu a model. Vyhodnocovať počty aj pomer k počtu návštev príslušnej stránky. |
| **Detail → košík** | Súčasná stratégia uvádza neznáme východisko. | Sledovať podiel návštev detailu s pridaním do košíka. Porovnať celkový trend s návštevami, ktoré videli Story alebo Craft, a sledovať správnosť uloženého variantu. Samovýber návštevníkov a malé počty neumožňujú týmto porovnaním určiť účinok stránok. |
| **Predané kabelky SK + CZ** | Pred spustením Shoptetu chýba overená základná línia webového predaja. | **10 uhradených kusov mesačne** spolu v oboch krajinách. Po spustení sčítať množstvá v uhradených a nestornovaných objednávkach podľa krajiny doručenia. Klik na odchod do platby sledovať oddelene od dokončenej objednávky. |

Pri nízkej návštevnosti vyhodnocovať počty s menovateľmi a konkrétne pozorovania. Prvý mesiac funkčného merania dať ako referenčné obdobie. Ak pribúdajú prechody na detail bez pridania do košíka, pozrieť sa najprv na nejasnosti v ponuke, termínoch alebo fotkách detailu. Udržanie cieľa závisí aj od návštevnosti a výrobnej kapacity.

## 7. Plán

| Fáza | Úlohy a výstup | Vlastník | Odhad | Závislosť |
|---|---|---|---|---|
| **1 — cesta na detail bez nového obsahu** | Skrátiť Story, dať úvod a Shop odkaz nad záber na mobile, doplniť sekundárny Craft odkaz. Označiť rendery. Vo Craft ponechať priradené techniky a odkazy, odložiť nepodložené materiálové tvrdenia, pranie a neobjednateľné voľby. Pripraviť SK/CZ/EN a overiť priamy vstup, odkazy, históriu, fokus, mobil a presný variant v testovacom košíku. | Codex | ~½–1 deň | Existujúce podklady a odsúhlasenie smeru. Žiadne nové fakty, fotenie, analytika ani Shoptet. |
| **2 — skutočný záber a skutočný detail** | Vybrať overený moment pôvodu a krok výroby, nafotiť nosenie a makrá. Zosúladiť overený materiál a starostlivosť v Craft, Pomoci a detaile. Pridať navigáciu z detailu do Craft až s otestovaným návratom k vybranej farbe a veľkosti. | Andrej dodá podklady a fotky, Codex spracuje | fotenie podľa shot listu + ~1–2 dni web | Fáza 1, potvrdené fakty a použiteľné originály |
| **3 — meranie a nákupný prechod, Shoptet posledný** | Pripraviť a overiť meranie udalostí a aktualizovať informácie pre návštevníkov podľa používaného merania. Po dokončení webu nastaviť skutočný obchod a kódy variantov v Shoptete a overiť objednávku pre SK aj CZ. Potom sledovať uhradené kusy a mesačne porovnať cestu od vstupu po nákup. | Andrej dodá údaje a prístup, Codex implementuje a testuje | ~1–2 dni práce po dodaní podkladov, bez čakania na zriadenie obchodu | Hotový web, dostupné meranie, overené varianty a podmienky, zriadený obchod |

## 8. Riziká a otvorené otázky

- **Story potrebuje vlastný dôvod existovať.** Ak po krátkom pilote ľudia medzi stránkami nerozoznajú rozdiel, skrátiť Story na jeden kompaktný blok. Pri doplnení pôvodu stačí drobná skutočná epizóda, ktorá dáva zmysel vzhľadom na značku.
- **Viditeľný detail môže znamenať voľbu.** Overiť pri každom modeli, čo je rúčka, popruh alebo uzáver a ktoré kombinácie sa dajú objednať. Ukážky techník mimo aktuálnej ponuky majú hodnotu až s vlastnou fotkou a jasným kontextom.
- **Rozdiel medzi renderom a skutočným kusom môže zmeniť očakávanie.** Priorita je reálna fotka nenaplnenej aj naplnenej kabelky na človeku a ostrý detail uchytenia. Pri rozdieloch v opise sa riadiť fyzickým kusom a schválenou špecifikáciou.
- **Procesná verzia má zmysel až po doložení postupu.** Ak vlastné návštevy primárne hľadajú výrobu, posilniť dokumentáciu podľa B. Keď budú k dispozícii použiteľné momenty z oboch siluet a Instagram bude zdrojom návštev, vyskúšať fotografický blok z C.
- **Lehota a kapacita sú súčasťou dôvery.** Pred spustením overiť, ktoré modely sa vyrábajú po objednávke, aké čakanie je reálne v oboch krajinách a či výroba zvládne desať kusov mesačne pri bežnom mixe.

## Zdroje

- Puqito · [Brand brief](../BRAND.md) · [Backlog](../BACKLOG.md) · [Shop a detail](2026-12-04-shop-and-product-page.md) · [Shot list](2026-12-05-photo-shot-list.md)
- Audit · SK screenshoty Story a Craft na desktope a mobile, dodané v zadaní. [Markup](../../index.html#L136) · [Craft renderer](../../js/craft.js) · [Router](../../js/pages.js) · [Produktové dáta](../../js/config.js) · [Pôvod obrázkov](../../scripts/render-page-images.py)
- Referencie · [LU·LO](https://lulobags.sk/story) · [adolphinata](https://adolphinata.com/o-nas) · [DEVA DE SAAT](https://www.devadesaat.com/atelier) · [The Pokora](https://thepokora.com/pages/about) · [LOOSENDS](https://loosendscrochet.com/pages/our-story) · [Bembien](https://bembien.com/pages/about) · [babaà](https://babaa.es/pages/making-babaa)
- Výskum použiteľnosti · [Baymard, informačné potreby pri nákupe na DTC weboch](https://baymard.com/research-articles/dtc-users-informational-needs)

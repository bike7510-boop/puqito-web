# Architektúra

## Prečo mesh, nie častice
Skoršie verzie kreslili fotku ako tisíce farebných bodov. Akýkoľvek pohyb medzi nimi otváral medzery a kazil dojem. Riešenie: fotka je **textúra natiahnutá na mriežku vrcholov** (PixiJS `SimplePlane`). Hýbeme len vrcholmi; GPU medzi nimi textúru dopĺňa, takže plocha je **vždy spojitá, v plnom rozlíšení, bez medzier** — aj počas pohybu.

Mriežka má `settings.mesh.vx × vy` vrcholov (default 40×30).

## Životný cyklus (hero.js)
1. **prep(bag)** — načíta fotku a pripraví:
   - `colorTex` — pôvodná farebná textúra,
   - `lumaTex` — odtieňová (luminance) textúra pre prefarbovanie,
   - `alpha` — zmenšená alfa mapa (na detekciu okrajov).
2. **buildMeta(bag)** — pre každý vrchol spočíta:
   - `rest` — pokojovú pozíciu v súradniciach textúry,
   - `flex` — či je vrchol na **okraji** siluety (vlní sa),
   - `strap` — či patrí k **remienku** (hojdá sa viac),
   - `hangY` — najvyšší bod siluety = **bod zavesenia** (odtiaľ kabelka visí).
3. **update()** — každý frame prepíše vrcholy podľa fyziky (nižšie) a zavolá `posBuf.update()`.

## Prefarbovanie priadze (luminance recolor)
Z každého pixelu sa vezme jas (svetlé/tmavé stehy) a uloží do sivej `lumaTex`. Pri výbere farby sa na `lumaTex` aplikuje `plane.tint` (násobenie farbou priadze). Výsledok = tá istá kabelka v inej priadzi so zachovaným tieňovaním. „Original" = `colorTex` bez tintu.

**Defringe** — PNG konce sa prepracúvajú (semi-transparentné okraje sa zmiešajú s bg farbou) aby sa eliminovali šedé artefakty na WebGL.

> Pozn.: číta pixely (`getImageData`) → funguje len cez lokálny server, nie `file://`.

## Fyzika (všetko v jednej `update` slučke, s DT normalizáciou)
Všetky výpočty sú **frame-rate nezávislé** — normalizujú sa faktorom `s = dt*60` (kde `dt` je čas medzi framami).

- **Hojdanie na remienku (kyvadlo):** uhol `theta` s pružinou ku 0 (gravitácia), miernym zaostávaním za pohybom a jemným trvalým hojdaním; rotuje vrcholy okolo `hangY`. Strop `maxAngle` bráni vyjdeniu z rámu.
- **Squash bounce:** skalár `squash` (pružina, pokoj = 1). Pri ťuknutí/zmene farby/veľkosti dostane impulz → kabelka sa stlačí k dnu a rozšíri do strán, potom odpruží.
- **Vlna (vlajka):** pri ťuknutí sa uloží miesto dotyku `wave.cx`; v slučke sa pridá priečna vlna, ktorej amplitúda rastie so vzdialenosťou od dotyku (vzdialenejšia strana plieska viac) a časom doznieva.
- **Okraj/remienok vlnenie:** jemný nepretržitý pohyb len na `flex`/`strap` vrcholoch; telo stojí.
- **Prílet:** kabelka sa prisunie zboku (pružina `posX`) a rozhojdá.
- **Fade + slide-up:** pri „View details" sa hero plynule zmení — rozmaže sa (alpha), slide-up transformácia. Zároveň sa otvorí detail overlay.

## Umiestnenie a mierka
`plane.pivot` = bod zavesenia (hore, stred). `plane.scale` = `baseScale × sizeCur × squash`. `plane.y` drží kabelku vertikálne vycentrovanú v hero sekcii. 

**Farby (left-center) a veľkosti (bottom-left) sú teraz fixne umiestnené v CSS** — nepohybujú sa s bag. Tým sa zjednoduší kod a vylepší UX.

## Ladiace parametre (config.js → PUQITO.settings)
| Skupina | Kľúč | Význam |
|---|---|---|
| (global) | `rate` | EUR → CZK konverzný kurz |
| (global) | `sizes` | [S, M, L] násobiteľ mierky |
| mesh | `vx`, `vy` | rozlíšenie warp gridky (default 40×30) |
| swing | `arrival` | ako silno sa rozhojdá pri prílete |
| swing | `gravity` | tuhosť návratu do zvislej polohy (väčšie = rýchlejšie kyvy) |
| swing | `damp` | útlm hojdania (bližšie k 1 = hojdá sa dlhšie) |
| swing | `idle` | sila trvalého pokojového hojdania |
| swing | `maxAngle` | tvrdý strop uhla (aby nevyšla z rámu) |
| swing | `mobileScale` | násobič hojdania na mobile |
| wave | `amp` | sila plieskania vlny |
| wave | `speed` | rýchlosť vlnenia |
| wave | `freq` | koľko vĺn prebehne cez látku |
| wave | `decay` | ako rýchlo vlna doznie |
| wave | `life` | max dĺžka vlny (s) |
| squash | `impulse` | sila stlačenia pri ťuknutí/zmene |
| squash | `spring` / `damp` | pružina a útlm odrazu |
| squash | `widen` | koľko sa pri stlačení rozšíri do strán |
| dive | `duration` | dĺžka fade+slide-up animácie (s) |
| dive | `zoom` | hĺbka priblíženia |
| dive | `drop` | posun nadol počas preletu |

Väčšinu sa dá meniť **naživo v konzole prehliadača**, napr. `PUQITO.settings.swing.arrival = 0.06`.

## Nové funkcie (od poslednej verzie)
- **Overlay stránky** (`.pg` CSS trieda) — Shop, Our Story, Help sú pevné overlaye, viditeľné cez navbar.
- **Shop** — filtrable grid (Type, Color, Sort), 3 stĺpce, currency-aware pricing.
- **Our Story** — brand storytelling + 3 value cards (Handmade, Sustainable, Unique).
- **Help** — FAQ accordion + 2 contact cards (Email, Instagram).
- **Fade + slide-up** — clean CSS transition do product detail (niesú na animáciách ako čierna diera).
- **Defringe** — PNG textúry sa predspracúvajú aby sa eliminovali grey fringe artefakty.
- **Frame-rate independent** — všetka fyzika je DT normalizovaná.
- **Direct detail opener** — `window._puqitoOpenDetail(idx)` exponovaná pre shop karty.

## Známe TODO
- Reálne „Add to cart" (napojenie na e-shop platformu).
- Fallback (statická fotka) pre zariadenia bez WebGL.
- Preklady stránok (Shop filter labels, Help FAQ) — základné sú v `i18n.js`.

# Nasadenie na Shoptet (zhrnutie)

Shoptet je hostovaná platforma — nedá sa naň nahrať celý web ako súbor, ale hero sa dá vložiť ako **vlastný blok na úvodnú stránku**, kým katalóg/košík/pokladňu rieši Shoptet.

## Postup
1. **FTP:** nahraj `css/style.css`, `js/*.js` a `assets/` (obrázky) do `/user/documents/puqito/`.
   - obrázky musia byť na **tvojej doméne** (nie cudzí hosting), inak prehliadač nedovolí prefarbovanie priadze.
2. **Záhlavie** (Vzhľad a obsah → Editor → HTML kód → Záhlavie):
   ```html
   <link rel="stylesheet" href="/user/documents/puqito/css/style.css">
   ```
3. **Úvodná stránka** — pridaj HTML blok s obsahom `index.html` od `<div id="topbar">` po `</div>` detailu (bez `<head>`/`<body>`). Uprav cesty k obrázkom na `/user/documents/puqito/assets/...`.
4. Na koniec bloku (alebo do Zápätia) načítaj skripty:
   ```html
   <script src="https://cdnjs.cloudflare.com/ajax/libs/pixi.js/7.4.2/pixi.min.js"></script>
   <script src="/user/documents/puqito/js/config.js"></script>
   <script src="/user/documents/puqito/js/i18n.js"></script>
   <script src="/user/documents/puqito/js/hero.js"></script>
   ```
5. V `config.js` nastav `url` každej kabelky na jej **produkt v Shoptete**. Tlačidlo detailu / košíka potom vedie na reálny produkt.

## Pozn.
- Pole pre HTML kód má limit 8192 znakov → preto sú CSS/JS externé súbory.
- Podrobný krok-za-krokom (registrácia, dane, doprava, doména, tarify) je v samostatnom návode, ktorý sme si už pripravili.

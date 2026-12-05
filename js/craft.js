/* ==========================================================================
   Puqito — Craft page renderer
   ========================================================================== */
(() => {
  const P = window.PUQITO;
  const grid = document.getElementById('craft-stitch-grid');
  if (!grid) return;

  // hidden until confirmed by owner, see docs/strategy/2026-12-05-story-and-craft.md
  // Material properties and strap styles are retained in the catalogue data.

  function render() {
    const strings = P.i18n[P.lang()] || P.i18n.en;
    grid.replaceChildren();

    P.stitches.forEach(stitch => {
      const bags = P.bags.filter(bag => bag.stitching === stitch.name);
      if (!bags.length) return;

      const card = document.createElement('div');
      card.className = 'craft-stitch-card';

      const name = document.createElement('h3');
      name.className = 'craft-stitch-name';
      name.textContent = P.tr(stitch, 'name');
      card.append(name);

      const description = strings['craftStitch_' + stitch.id];
      if (description) {
        const paragraph = document.createElement('p');
        paragraph.className = 'craft-stitch-desc';
        paragraph.textContent = description;
        card.append(paragraph);
      }

      const links = document.createElement('ul');
      links.className = 'craft-stitch-bags';
      bags.forEach(bag => {
        const item = document.createElement('li');
        const link = document.createElement('a');
        link.className = 'editorial-link';
        link.href = '#bag/' + P.bagId(bag);
        link.dataset.routeLink = '';
        link.lang = 'en';
        link.textContent = bag.name;
        item.append(link);
        links.append(item);
      });
      card.append(links);
      grid.append(card);
    });
  }

  render();
  window._craftRender = render;
  document.addEventListener('lang-changed', render);
})();

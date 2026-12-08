/* ==========================================================================
   ORIA — salle-1-yuzu.js
   SALLE I — Entrée · yuzu & gingembre · « Réveille le foie gras. »
   L'idée : la salle est décorée pour le réveillon avec ce qu'il y a dans la
   bouteille. Elle trône au milieu d'une couronne de yuzu, sous des guirlandes
   lumineuses ; un yuzu en pot à l'entrée, une cagette du marché près du socle.
   (Les outils viennent de univers.js, qui explique aussi le plan d'une salle.)
   ========================================================================== */
(function () {
  'use strict';
  const O = window.Oria, A = O.atelier;
  const { TAU, n1, en, alea, entre, patate, peint, feuille, agrume, seche, coupe, etoile, PAPIER, OR, POT,
    boule, etoilePapier, trancheSeche, cagette, couronneDe, branche, feston, etoileAuHasard, salleDecoree } = A;

  // Un morceau de gingembre : rhizome noueux, anneaux, bouts rosés, une face coupée.
  // Les nœuds sont tirés au hasard : deux morceaux ne se ressemblent jamais.
  function racine(r) {
    const j = v => n1(entre(r, -v, v));
    const a = [92 + j(14), 56 + j(10)], b = [226 + j(16), 52 + j(12)], bas = [152 + j(16), 146 + j(6)];
    const corps = [[`M52 ${122 + j(6)} C104 ${104 + j(8)} 186 ${114 + j(8)} 248 100`, 74 + j(6)],
      [`M112 104 L${a[0]} ${a[1]}`, 54 + j(8)], [`M198 96 L${b[0]} ${b[1]}`, 48 + j(8)], [`M146 128 L${bas[0]} ${bas[1]}`, 50 + j(8)]];
    // le même tracé, trois fois de plus en plus fin et clair : ça donne le volume
    const traits = (couleur, dx, dy, moins) =>
      `<g fill="none" stroke="${couleur}" stroke-linecap="round" stroke-linejoin="round" transform="translate(${dx} ${dy})">` +
      corps.map(([d, l]) => `<path d="${d}" stroke-width="${n1(l - moins)}"/>`).join('') + '</g>';
    return traits('#CFA263', 0, 0, 0) + traits('#EBCB98', -3, -5, 9) + traits('#F5E0B8', -8, -13, 42) +
      `<g fill="none" stroke="#C39659" stroke-width="3.5" stroke-linecap="round" opacity=".8">
        <path d="M${78 + j(8)} 90 C72 108 74 132 82 150"/><path d="M${176 + j(10)} 80 C170 100 172 126 180 144"/>
        <path d="M${a[0] - 12} ${a[1] + 8} q16 8 32 2"/><path d="M${b[0] - 14} ${b[1] + 8} q16 9 32 6"/></g>
      <circle cx="${a[0] - 2}" cy="${a[1] - 10}" r="15" fill="#F2B9A6" opacity=".55"/><circle cx="${b[0] + 3}" cy="${b[1] - 10}" r="13" fill="#F2B9A6" opacity=".5"/>
      <ellipse cx="258" cy="99" rx="21" ry="36" fill="#F8DE8E"/>
      <ellipse cx="258" cy="99" rx="11" ry="22" fill="none" stroke="#DDB96A" stroke-width="3.5"/>`;
  }

  // Un yuzu en pot : un vrai petit arbre, feuille par feuille, avec un ruban autour du pot
  function arbre(g) {
    const r = alea(g), cx = 210, cy = 300, rx = 178, ry = 232;
    // un point au hasard dans le feuillage (un ovale)
    const dans = bord => { const a = r() * TAU, d = Math.sqrt(r()) * bord; return [cx + d * rx * Math.cos(a), cy + d * ry * Math.sin(a)]; };
    const couche = (n, ton, lmin, lmax) => {
      let s = '';
      for (let i = 0; i < n; i++) {
        const [x, y] = dans(1), vers = Math.atan2(y - cy + 70, x - cx);     // les feuilles partent du cœur de l'arbre et retombent un peu
        s += feuille(r, x, y, vers + entre(r, -.8, .8), entre(r, lmin, lmax), ton);
      }
      return s;
    };
    let fruits = '';
    for (let i = 0; i < 11; i++) {
      const [x, y] = dans(.86);
      fruits += `<ellipse cx="${n1(x + 5)}" cy="${n1(y + 9)}" rx="25" ry="22" fill="#2C5A30" opacity=".3"/>` + en(x, y, agrume(r, entre(r, 20, 27)));
    }
    return { w: 420, h: 900, d: peint(POT +
      // tronc et branches
      `<g fill="none" stroke="#8C6A3F" stroke-linecap="round"><path d="M210 724 C198 650 224 580 208 470" stroke-width="27"/>` +
      `<path d="M209 580 C244 540 272 480 290 400" stroke-width="15"/><path d="M208 540 C174 500 146 450 128 380" stroke-width="14"/><path d="M208 480 C210 420 204 360 212 300" stroke-width="16"/></g>` +
      `<path d="M203 716 C193 650 216 580 201 480" fill="none" stroke="#B08A58" stroke-width="7" stroke-linecap="round" opacity=".6"/>` +
      // feuillage : une masse sombre, puis trois couches de feuilles, les fruits entre deux
      `<path transform="translate(${cx} ${cy})" d="${patate(r, 142, .12, 11, 1.3)}" fill="#3A7439"/>` +
      couche(70, 'g-f3', 58, 84) + couche(60, 'g-f2', 54, 78) + fruits + couche(42, 'g-f1', 46, 68)) };
  }

  // La couronne : feuilles, yuzus, tranches séchées, étoiles dorées
  const couronne = g => couronneDe(g, {
    fond: '#35703A',
    couches: [
      [54, (r, x, y, a, L) => feuille(r, x, y, a, L, 'g-f3'), 62, 92, 30],
      [40, (r, x, y, a, L) => feuille(r, x, y, a, L, 'g-f2'), 56, 84, 26],
      [26, (r, x, y, a, L) => feuille(r, x, y, a, L, 'g-f1'), 44, 64, 20]],
    garni: [[.06, 'y'], [.17, 's'], [.26, 'e'], [.34, 'y'], [.43, 's'], [.585, 'y'], [.66, 'e'], [.74, 's'], [.83, 'y'], [.92, 'e']],
    types: {
      y: (r, x, y) => `<ellipse cx="${n1(x + 5)}" cy="${n1(y + 8)}" rx="33" ry="29" fill="#2C5A30" opacity=".32"/>` + en(x, y, agrume(r, entre(r, 28, 34))),
      s: (r, x, y) => en(x, y, seche(r, entre(r, 27, 31)), ` rotate(${n1(entre(r, -20, 20))})`),
      e: (r, x, y) => en(x, y, etoile(entre(r, 17, 21), 5, OR[0], OR[1]), ` rotate(${n1(entre(r, -15, 15))})`),
    },
  });

  // pour les festons du mur : une tranche séchée au bout de son fil
  const trancheAuFil = (r, x, y) => en(x, y + 36, seche(r, entre(r, 34, 42)), ` rotate(${n1(entre(r, -25, 25))})`);

  O.univers.yuzu = salleDecoree({
    // « Gazeuse vive » : beaucoup de bulles, de toutes tailles, qui montent vite
    bulles: { n: 15, d: [9, 34], t: [3.2, 6.2] },
    // un enduit jaune paille, un soubassement en bois miel (les réglages par défaut de l'atelier)
    murs: { fonce: [.78, .5, .08], clair: [1, .97, .84], plinthe: '#A9742F' },
    sol: { ombre: '96,62,12', confettis: ['#EFB431', '#FFF8E2', '#F977A7', '#F8D56C', '#EFB431'] },

    // LA COMPOSITION : la bouteille dans une couronne ronde, l'arbre à l'entrée de son côté,
    // la cagette contre son socle, le tableau en face, quatre guirlandes lumineuses.
    plan: { parTerre: [['arbre', 700, 900, 250, 80], ['cagette', 760, 1620, 220, 3]] },
    centre: couronne,
    objets: {
      arbre,
      // la cagette du marché : des yuzus, et le gingembre posé dessus
      cagette: g => cagette(g, { fruit: (r, R) => agrume(r, R), dessus: r => en(132, 8, racine(r), ' scale(.5) rotate(-8)') }),
    },
    // yuzus en boules de Noël, étoiles en papier, tranches séchées
    pendus: {
      boule: g => boule(g), seche: g => trancheSeche(g),
      etoile5: g => etoilePapier(5, g % 2 ? OR : PAPIER), etoile8: g => etoilePapier(8, g % 2 ? PAPIER : OR),
    },

    // sur le mur de la bouteille : une branche de yuzu
    fresque: r => branche(r, 1180, -40, .5, 820, 1.15),
    // en face : deux festons de tranches séchées et d'étoiles
    festons: r => feston(r, 700, 1200, 150, 62, trancheAuFil, etoileAuHasard) + feston(r, 1200, 1700, 150, 70, trancheAuFil, etoileAuHasard),

    // la nature morte : un morceau de gingembre, un demi-yuzu, un yuzu entier
    tableau: r =>
      `<rect width="316" height="436" fill="#FBEFDD"/><circle cx="214" cy="118" r="150" fill="url(#g-lueur)"/>` +
      `<rect y="318" width="316" height="118" fill="#E7C795"/><path d="M0 318 H316" stroke="#C9A26A" stroke-width="3"/>` +
      `<ellipse cx="160" cy="352" rx="132" ry="15" fill="#6B4514" opacity=".2" filter="url(#flou)"/>` +
      peint(en(34, 214, racine(r), ' scale(.78)') + en(214, 282, coupe(r, 66), ' rotate(-12)') + en(104, 300, agrume(r, 50)) +
        feuille(r, 108, 252, -1.1, 56, 'g-f2') + en(262, 86, etoile(24, 5, OR[0], OR[1]), ' rotate(12)')),
  });
})();

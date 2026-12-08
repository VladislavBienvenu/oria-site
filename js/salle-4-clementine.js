/* ==========================================================================
   ORIA — salle-4-clementine.js
   SALLE IV — Dessert · clémentine & cannelle · « La bûche a trouvé sa bulle. »
   L'idée : la table des desserts. Des murs corail, du bois couleur cannelle, une
   pyramide de clémentines sur son présentoir à l'entrée, la cagette de clémentines
   près du socle, et des fagots de cannelle noués d'un ruban un peu partout.
   (Les outils viennent de univers.js, qui explique aussi le plan d'une salle.)
   ========================================================================== */
(function () {
  'use strict';
  const O = window.Oria, A = O.atelier;
  const { n1, en, alea, entre, peint, feuille, agrume, seche, coupe, etoile, OR, noeud,
    boule, trancheSeche, cagette, branche, feston, filTendu, etoileAuHasard, salleDecoree } = A;

  A.defs(`
    <radialGradient id="g-clem" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#FFD38E"/><stop offset=".42" stop-color="#FB9A2C"/><stop offset="1" stop-color="#DC640C"/></radialGradient>
    <radialGradient id="g-pulpe-c"><stop offset="0" stop-color="#FFE2AE"/><stop offset="1" stop-color="#FBA94A"/></radialGradient>
    <radialGradient id="g-seche-c"><stop offset="0" stop-color="#FFC470"/><stop offset=".78" stop-color="#F28A2C"/><stop offset="1" stop-color="#D8641A"/></radialGradient>
    <linearGradient id="g-cannelle" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#DDA067"/><stop offset=".5" stop-color="#B06C36"/><stop offset="1" stop-color="#7C441C"/></linearGradient>
    <linearGradient id="g-table" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#A8672F"/><stop offset=".4" stop-color="#D49A62"/><stop offset="1" stop-color="#9A5A2C"/></linearGradient>`);

  // La clémentine : le même dessin que le yuzu, en orange, plus lisse, plus aplatie, et sans pépins
  const CLEM = {
    fruit: 'g-clem', pores: '#C4560A', forcePores: .2, aplati: [.82, .9], bosses: .03, queue: '#4F7A32',
    zeste: '#D2691A', peau: '#FBE3BC', seche: 'g-seche-c', bordSeche: '#E8842A',
    blanc: '#FFF1DC', pulpe: 'g-pulpe-c', bordPulpe: '#F6A04A', jus: '#FFE9C8', pepins: 0,
  };
  const clementine = (r, R) => agrume(r, R, CLEM);

  // Un bâton de cannelle couché (L = sa longueur, e = son épaisseur) : une écorce roulée,
  // plus claire sur le dessus, avec la fente du rouleau et ses deux bouts enroulés
  function baton(r, L, e) {
    const x = L / 2, pli = entre(r, -.03, .03) * L;
    return `<rect x="${n1(-x)}" y="${n1(-e / 2)}" width="${n1(L)}" height="${n1(e)}" rx="${n1(e * .22)}" fill="url(#g-cannelle)"/>` +
      `<path d="M${n1(-x + e * .4)} ${n1(e * .1)} Q0 ${n1(e * .1 + pli)} ${n1(x - e * .4)} ${n1(e * .06)}" fill="none" stroke="#6B3A18" stroke-width="${n1(e * .1)}" stroke-linecap="round" opacity=".75"/>` +
      `<path d="M${n1(-x + e * .5)} ${n1(-e * .25)} H${n1(x - e * .5)}" fill="none" stroke="#F0BE8C" stroke-width="${n1(e * .08)}" stroke-linecap="round" opacity=".6"/>` +
      [-1, 1].map(s => `<ellipse cx="${n1(s * (x - e * .1))}" rx="${n1(e * .17)}" ry="${n1(e * .45)}" fill="#6B3A18"/>` +
        `<path d="M${n1(s * (x - e * .1))} ${n1(-e * .28)} q${n1(e * .12)} ${n1(e * .14)} 0 ${n1(e * .28)} q${n1(-e * .12)} ${n1(e * .14)} 0 ${n1(e * .28)}" fill="none" stroke="#D9975A" stroke-width="${n1(e * .07)}" stroke-linecap="round"/>`).join('');
  }
  // Un fagot : trois bâtons liés par un ruban rose
  function fagot(r, L) {
    const e = L * .17;
    return en(0, -e * .55, baton(r, L * entre(r, .86, 1), e), ` rotate(${n1(entre(r, -5, 5))})`) +
      en(0, e * .55, baton(r, L * entre(r, .86, 1), e), ` rotate(${n1(entre(r, -5, 5))})`) +
      en(entre(r, -.04, .04) * L, 0, baton(r, L * entre(r, .9, 1), e), ` rotate(${n1(entre(r, -7, 7))})`) +
      `<rect x="${n1(-L * .075)}" y="${n1(-e * 1.12)}" width="${n1(L * .15)}" height="${n1(e * 2.24)}" rx="3" fill="url(#g-ruban)"/>` +
      en(0, -e * 1.05, noeud(L * .42));
  }

  /* ---------- Les grands motifs de la salle ---------- */

  // À l'entrée : une pyramide de clémentines sur un présentoir à gâteau, posé sur un guéridon
  function pyramide(g) {
    const r = alea(g);
    let fruits = '';
    // quatre clémentines, puis trois, deux, une : on pose d'abord le rang du bas
    [[4, 530, 41], [3, 468, 40], [2, 408, 39], [1, 350, 38]].forEach(([n, y, R]) => {
      for (let i = 0; i < n; i++) {
        const x = 210 + (i - (n - 1) / 2) * R * 1.86 + entre(r, -3, 3);
        if (r() < .62) fruits += feuille(r, x, y - R * .7, entre(r, -2.5, -.65), entre(r, 42, 58));
        fruits += en(x, y + entre(r, -3, 3), clementine(r, R));
      }
    });
    return { w: 420, h: 900, d: peint(
      // le guéridon : un plateau rond, un pied tourné, trois patins
      `<g fill="#9A5A2C"><path d="M200 834 C150 846 108 870 88 900 H116 C134 880 172 862 206 858Z"/><path d="M220 834 C270 846 312 870 332 900 H304 C286 880 248 862 214 858Z"/><rect x="198" y="840" width="24" height="60" rx="6"/></g>` +
      `<path d="M194 700 H226 L232 846 H188Z" fill="url(#g-table)"/><ellipse cx="210" cy="772" rx="27" ry="9" fill="#A8672F"/><ellipse cx="210" cy="768" rx="27" ry="8" fill="#D49A62"/>` +
      `<path d="M14 682 A196 24 0 0 0 406 682 V696 A196 24 0 0 1 14 696Z" fill="#A8672F"/><ellipse cx="210" cy="682" rx="196" ry="24" fill="#D9A56E"/>` +
      `<ellipse cx="210" cy="686" rx="150" ry="13" fill="#6B3A18" opacity=".22"/>` +
      // le présentoir en faïence crème, son ruban, et deux bâtons de cannelle posés à côté
      `<path d="M186 596 H234 L228 648 Q252 664 264 676 H156 Q168 664 192 648Z" fill="#EFE2CE"/>` + en(210, 628, noeud(66)) +
      en(318, 672, baton(r, 116, 20), ' rotate(-9)') + en(326, 660, baton(r, 104, 19), ' rotate(7)') +
      `<path d="M34 572 A176 20 0 0 0 386 572 L374 588 Q210 612 46 588Z" fill="#E6D6BE"/><ellipse cx="210" cy="572" rx="176" ry="20" fill="#F9F1E3"/>` +
      `<ellipse cx="210" cy="574" rx="150" ry="13" fill="#B98A52" opacity=".22"/>` + fruits +
      feuille(r, 214, 318, -1.2, 50, 'g-f1') + feuille(r, 206, 318, -2.1, 44, 'g-f2')) };
  }

  // Sur le socle : une guirlande de feuilles, de clémentines et de tranches d'orange, drapée
  // d'un coin à l'autre et nouée aux deux bouts
  function drape(g) {
    const r = alea(g), x0 = 34, x1 = 346, y0 = 46, fleche = 58;
    const pt = t => [x0 + (x1 - x0) * t, y0 + 4 * fleche * t * (1 - t)];
    const pente = t => Math.atan2(4 * fleche * (1 - 2 * t), x1 - x0);
    const rang = (n, ton, lmin, lmax) => {
      let s = '';
      for (let i = 0; i < n; i++) {
        const t = (i + r()) / n, [x, y] = pt(t);
        s += feuille(r, x + entre(r, -6, 6), y + entre(r, -9, 9), pente(t) + (r() < .5 ? 0 : Math.PI) + entre(r, -.75, .75), entre(r, lmin, lmax), ton);
      }
      return s;
    };
    let garni = '';
    [[.14, 'c'], [.3, 's'], [.5, 'c'], [.69, 'f'], [.86, 'c']].forEach(([t, quoi]) => {
      const [x, y] = pt(t);
      garni += quoi === 'c' ? `<ellipse cx="${n1(x + 4)}" cy="${n1(y + 12)}" rx="24" ry="20" fill="#2C5A30" opacity=".3"/>` + en(x, y + 6, clementine(r, entre(r, 21, 25)))
        : quoi === 's' ? en(x, y + 8, seche(r, entre(r, 21, 24), CLEM), ` rotate(${n1(entre(r, -20, 20))})`)
        : en(x, y + 8, fagot(r, 64), ` rotate(${n1(pente(t) * 180 / Math.PI + entre(r, -8, 8))})`);
    });
    return { w: 380, h: 190, d: peint(
      `<path d="M${x0} ${y0} Q${(x0 + x1) / 2} ${y0 + 2 * fleche} ${x1} ${y0}" fill="none" stroke="#35703A" stroke-width="22" stroke-linecap="round"/>` +
      rang(26, 'g-f3', 46, 64) + rang(20, 'g-f2', 40, 58) + garni + rang(12, 'g-f1', 32, 46) +
      en(x0 + 2, y0 + 2, noeud(72), ' rotate(10)') + en(x1 - 2, y0 + 2, noeud(72), ' rotate(-10)')) };
  }

  // De chaque côté de la bouteille : un long fil de tranches d'orange séchées, d'étoiles et de
  // petits fagots, pendu au plafond. Une clémentine au bout fait le poids.
  const filDOranges = g => {
    const r = alea(g), n = 5;
    let s = `<path d="M40 0 V${n * 92 + 10}" stroke="#B9935A" stroke-width="3"/>`;
    for (let i = 0; i < n; i++) {
      const y = 44 + i * 92;
      s += i % 2 === 0 ? en(40, y, seche(r, entre(r, 30, 35), CLEM), ` rotate(${n1(entre(r, -25, 25))})`)
        : r() < .5 ? en(40, y, etoile(entre(r, 20, 24), r() < .5 ? 5 : 8, OR[0], OR[1]), ` rotate(${n1(entre(r, -18, 18))})`)
        : en(40, y, fagot(r, 62), ` rotate(${n1(entre(r, -14, 14))})`);
    }
    return { w: 80, h: n * 92 + 62, accroche: 6, d: peint(s + feuille(r, 44, n * 92 - 6, -.9, 36, 'g-f2') + en(40, n * 92 + 26, clementine(r, 30)), true) };
  };

  // Ce qui pend du plafond : un fagot de cannelle
  const fagotPendu = g => ({ w: 180, h: 116, accroche: 34, d: peint(en(90, 76, fagot(alea(g), 160)), true) });

  // pour les festons du mur : une tranche d'orange séchée ; une étoile ou un petit fagot
  const trancheAuFil = (r, x, y) => en(x, y + 36, seche(r, entre(r, 34, 42), CLEM), ` rotate(${n1(entre(r, -25, 25))})`);
  const etoileOuFagot = (r, x, y) => r() < .5 ? etoileAuHasard(r, x, y) : en(x, y + 22, fagot(r, 84), ` rotate(${n1(entre(r, -10, 10))})`);

  O.univers.clementine = salleDecoree({
    graine: 300,
    /* LA COMPOSITION : la table du dessert. Le guéridon et sa pyramide de clémentines sont contre le
       socle, qui est drapé d'une guirlande ; deux fils de tranches d'orange tombent du plafond de
       chaque côté de la bouteille. En entrant : la cagette sous le tableau, en face, et deux
       guirlandes de tranches d'orange tendues entre les guirlandes lumineuses. */
    plan: {
      lumieres: [[500, -650, 190, 15], [1480, -676, 220, 16], [2140, -702, 86, 14]],
      fils: [[820, -695, 120, 'oranges'], [1160, -702, 140, 'oranges']],
      parTerre: [['gueridon', 750, 1620, 250, 80], ['cagette', -770, 1130, 240, 3]],
      tableau: [1200, -1],
      centre: [336, 318, -6],
      pendus: [
        [200, 1560, 150, 'fil', 72], [505, 1565, 176, 'fil', 72],
        [-330, 950, -540, 'fagot', 150], [330, 1150, -545, 'seche', 104],
        [-780, 2120, -330, 'boule', 120, [760, 1700, -60]]],
    },
    // « Fines bulles » : beaucoup de toutes petites bulles
    bulles: { n: 18, d: [5, 15], t: [4.5, 8] },
    // un enduit corail, un soubassement en bois couleur cannelle
    murs: {
      fonce: [.8, .28, .16], clair: [1, .9, .78], brosse: .15, plinthe: '#74401E',
      bois: { haut: '#B9743F', bas: '#9A5A2C', clair: '#F8D2A4', sombre: '#3E1C08', veines: [.26, .11, .03], baguette: '#C98850', rangs: 3 },
    },
    sol: {
      bois: { teinte: 'rgba(196,128,84,.72)', clair: '255,224,190', sombre: '110,50,20', veine: 'rgba(110,50,20,.07)', joint: 'rgba(90,40,14,.26)', arete: 'rgba(255,232,206,.16)' },
      lumiere: '255,232,208', ombre: '100,44,16', confettis: ['#EFB431', '#FFF8E2', '#F977A7', '#FFB35C', '#EFB431'],
    },

    centre: drape,
    objets: {
      gueridon: pyramide,
      // la cagette de clémentines, un fagot de cannelle posé dessus
      cagette: g => cagette(g, { fruit: clementine, dessus: r => en(160, 34, fagot(r, 132), ' rotate(-9)') }),
    },
    pendus: { boule: g => boule(g, CLEM), seche: g => trancheSeche(g, CLEM), fagot: fagotPendu, fil: filDOranges },
    // les guirlandes tendues : des tranches d'orange, des étoiles et de petits fagots
    fils: { oranges: (g, L, fleche) => filTendu(g, L, fleche, 130, trancheAuFil, etoileOuFagot) },

    // sur le mur de la bouteille : une branche de clémentinier
    fresque: r => branche(r, 1180, -40, .5, 820, 1.15, CLEM),
    // en face : deux festons de tranches d'orange, d'étoiles et de petits fagots, de part et d'autre du tableau
    festons: r => feston(r, 780, 1200, 150, 62, trancheAuFil, etoileOuFagot) + feston(r, 1200, 1540, 150, 54, trancheAuFil, etoileOuFagot),

    // la nature morte : un fagot de cannelle, deux clémentines, une moitié
    tableau: r =>
      `<rect width="316" height="436" fill="#FBEFDD"/><circle cx="214" cy="118" r="150" fill="url(#g-lueur)"/>` +
      `<rect y="318" width="316" height="118" fill="#DDAE82"/><path d="M0 318 H316" stroke="#BC8A5C" stroke-width="3"/>` +
      `<ellipse cx="160" cy="354" rx="132" ry="15" fill="#6B3210" opacity=".22" filter="url(#flou)"/>` +
      peint(en(176, 262, fagot(r, 196), ' rotate(-10)') + feuille(r, 98, 246, -1.15, 60, 'g-f2') + feuille(r, 92, 248, -2.25, 48, 'g-f1') +
        en(94, 298, clementine(r, 54)) + en(176, 316, clementine(r, 42)) + en(246, 310, coupe(r, 46, CLEM), ' rotate(-10)') +
        en(262, 86, etoile(24, 5, OR[0], OR[1]), ' rotate(12)')),
  });

  // ce que la salle du pack réutilise
  Object.assign(A, { CLEM, clementine, fagot });
})();

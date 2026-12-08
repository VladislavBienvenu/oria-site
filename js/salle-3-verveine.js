/* ==========================================================================
   ORIA — salle-3-verveine.js
   SALLE III — Fromage · La Trêve · verveine & anis étoilé · « La bulle qui calme le tonton. »
   L'idée : le moment calme du repas. Une salle claire, lilas et blanche, comme un
   salon où l'on boit une tisane. L'anis étoilé y sert d'étoile de Noël : il pend du
   plafond, il est sur les festons, il y en a même tombé par terre. Une verveine en
   pot à l'entrée, une cruche pleine de branches près du socle.
   (Les outils viennent de univers.js, qui explique aussi le plan d'une salle.)
   ========================================================================== */
(function () {
  'use strict';
  const O = window.Oria, A = O.atelier;
  const { TAU, n1, en, degres, alea, entre, choix, peint, feuille, etoile, PAPIER, OR, noeud, POT,
    etoilePapier, couronneDe, feston, filTendu, etoileAuHasard, salleDecoree } = A;

  A.defs(`
    <linearGradient id="g-v1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#CFE69A"/><stop offset="1" stop-color="#8FC264"/></linearGradient>
    <linearGradient id="g-v2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#B2D878"/><stop offset="1" stop-color="#6FAE52"/></linearGradient>
    <linearGradient id="g-v3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#93C466"/><stop offset="1" stop-color="#519447"/></linearGradient>
    <linearGradient id="g-gres" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#DCCDB6"/><stop offset=".35" stop-color="#FBF6EC"/><stop offset="1" stop-color="#CDBBA0"/></linearGradient>`);

  // La feuille de verveine : la même que celle d'un agrume, en bien plus étroite et en vert tendre
  const F_VERVEINE = { large: [.1, .145], tons: ['g-v1', 'g-v2', 'g-v3'], nervure: '#EEF8CC' };
  const feuilleV = (r, x, y, angle, L, ton) => feuille(r, x, y, angle, L, ton, F_VERVEINE);

  /* Une tige de verveine : à chaque nœud, trois longues feuilles (deux sur les côtés,
     une vers nous, qu'on voit donc plus courte), de plus en plus petites vers la pointe.
     fleurs = la tige finit par un épi de toutes petites fleurs blanches. */
  function verveine(r, x, y, angle, L, ech, fleurs) {
    ech = ech || 1;
    const n = Math.max(3, Math.round(L / (56 * ech))), pli = entre(r, -.16, .16) * L;
    let f = '';
    for (let i = 1; i <= n; i++) {
      const t = i / (n + .5), px = L * t, py = pli * t * t, pente = Math.atan2(2 * pli * t, L), l = 96 * ech * (1 - .5 * t);
      f += feuilleV(r, px, py, pente - entre(r, .5, .95), l * entre(r, .85, 1.15)) + feuilleV(r, px, py, pente + entre(r, .5, .95), l * entre(r, .85, 1.15)) +
        feuilleV(r, px, py, pente + entre(r, -.3, .3), l * .62, 'g-v1');
    }
    const pente = Math.atan2(2 * pli, L);
    let bout = feuilleV(r, L, pli, pente - .35, 36 * ech, 'g-v1') + feuilleV(r, L, pli, pente + .35, 36 * ech, 'g-v1');
    if (fleurs) {
      const le = 72 * ech, dx = Math.cos(pente), dy = Math.sin(pente);
      bout += `<path d="M${n1(L)} ${n1(pli)} l${n1(le * dx)} ${n1(le * dy)}" stroke="#9CC46E" stroke-width="${n1(2 * ech)}" fill="none"/>`;
      for (let k = 1; k <= 12; k++) {
        const t = k / 12, ecart = (k % 2 ? 1 : -1) * entre(r, 3, 7) * ech * (1.1 - .7 * t);
        bout += `<circle cx="${n1(L + le * t * dx - ecart * dy)}" cy="${n1(pli + le * t * dy + ecart * dx)}" r="${n1(entre(r, 2.6, 3.8) * ech * (1.1 - .4 * t))}" fill="${k % 3 ? '#FFFFFF' : '#E7DBFF'}"/>`;
      }
    }
    return `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${degres(angle)})">` +
      `<path d="M0 0 Q${n1(L * .5)} 0 ${n1(L)} ${n1(pli)}" fill="none" stroke="#86AE5C" stroke-width="${n1(3.4 * ech)}" stroke-linecap="round"/>${f}${bout}</g>`;
  }

  // Une étoile d'anis (la badiane) : huit petites barques brunes, chacune ouverte sur sa graine luisante.
  // Elles n'ont pas toutes la même longueur : c'est ce qui fait qu'on y croit.
  const BRUNS = ['#9A5630', '#A8623A', '#8A4A28'];
  function badiane(r, R) {
    const tour = r() * TAU;
    let s = '';
    for (let i = 0; i < 8; i++) {
      const a = tour + i * TAU / 8 + entre(r, -.07, .07), L = R * entre(r, .78, 1), w = R * entre(r, .2, .25);
      s += `<g transform="rotate(${degres(a)})">` +
        `<path d="M${n1(R * .08)} 0 C${n1(L * .3)} ${n1(-w * 1.25)} ${n1(L * .78)} ${n1(-w)} ${n1(L)} ${n1(-w * .12)} C${n1(L * .8)} ${n1(w * .95)} ${n1(L * .3)} ${n1(w * 1.2)} ${n1(R * .08)} 0Z" fill="${choix(r, BRUNS)}" stroke="#6E3818" stroke-width="${n1(R * .025)}" stroke-linejoin="round"/>` +
        `<path d="M${n1(L * .3)} 0 Q${n1(L * .56)} ${n1(-w * .46)} ${n1(L * .84)} ${n1(-w * .06)} Q${n1(L * .56)} ${n1(w * .42)} ${n1(L * .3)} 0Z" fill="#D6A268"/>` +
        `<ellipse cx="${n1(L * .56)}" rx="${n1(L * .13)}" ry="${n1(w * .2)}" fill="#7A3C16"/>` +
        `<ellipse cx="${n1(L * .53)}" cy="${n1(-w * .06)}" rx="${n1(L * .045)}" ry="${n1(w * .06)}" fill="#F6CFA0" opacity=".85"/></g>`;
    }
    return s + `<circle r="${n1(R * .12)}" fill="#6B3A1C"/>`;
  }

  // Un petit bouquet de fleurs de verveine (pour la couronne) : des points blancs serrés
  function fleurettes(r, x, y) {
    let s = '';
    for (let i = 0; i < 13; i++) {
      const a = r() * TAU, d = Math.sqrt(r()) * 21;
      s += `<circle cx="${n1(x + d * Math.cos(a))}" cy="${n1(y + d * Math.sin(a))}" r="${n1(entre(r, 4, 6.4))}" fill="${i % 4 ? '#FFFFFF' : '#E7DBFF'}"/>`;
    }
    return s;
  }

  /* ---------- Les grands motifs de la salle ---------- */

  // La verveine en pot, à l'entrée : de grandes tiges souples, et des plus courtes qui garnissent le pied
  function verveineEnPot(g) {
    const r = alea(g);
    let tiges = '';
    // une tige ne s'écarte jamais de plus de 125 px de l'axe du pot : plus elle penche, plus elle est courte
    const tige = (ouverture, lmin, lmax, ech, fleurs) => {
      const da = entre(r, -ouverture, ouverture), L = Math.min(entre(r, lmin, lmax), 125 / Math.sin(Math.abs(da) + .02));
      tiges += verveine(r, 210 + da * 55, 724, -Math.PI / 2 + da, L, ech, fleurs);
    };
    for (let i = 0; i < 12; i++) tige(.42, 430, 600, 1.05, i % 2 === 0);
    for (let i = 0; i < 9; i++) tige(.75, 190, 300, 1, false);
    return { w: 420, h: 900, d: peint(POT + tiges) };
  }

  // La cruche en grès, près du socle : des branches de verveine, et deux étoiles d'anis nouées au col
  function cruche(g) {
    const r = alea(g);
    let tiges = '';
    for (let i = 0; i < 9; i++) {
      const da = entre(r, -.5, .5);
      tiges += verveine(r, 150 + da * 30, 270, -Math.PI / 2 + da, entre(r, 180, 250) * (1 - Math.abs(da) * .55), .8, i % 3 === 0);
    }
    return { w: 300, h: 540, d: peint(tiges +
      `<path d="M190 318 C262 316 270 436 228 452" fill="none" stroke="#DCCDB6" stroke-width="18" stroke-linecap="round"/>` +      // l'anse
      `<path d="M112 316 C70 346 52 412 60 462 C66 508 96 530 150 530 C204 530 234 508 240 462 C248 412 230 346 188 316 L186 276 H114Z" fill="url(#g-gres)"/>` +
      `<path d="M61 430 Q150 456 239 430" fill="none" stroke="#B9A7F0" stroke-width="12" opacity=".85"/><path d="M59 452 Q150 478 241 452" fill="none" stroke="#B9A7F0" stroke-width="4" opacity=".6"/>` +
      `<ellipse cx="104" cy="412" rx="13" ry="50" fill="#fff" opacity=".4" transform="rotate(12 104 412)"/>` +
      `<path d="M106 272 q-16 -3 -22 -13" fill="none" stroke="#F8F1E4" stroke-width="11" stroke-linecap="round"/><rect x="104" y="262" width="92" height="20" rx="10" fill="#F8F1E4"/>` +   // le bec et le col
      `<path d="M116 300 Q150 312 184 300" fill="none" stroke="#B9935A" stroke-width="3"/><path d="M128 304 v32 M170 304 v52" stroke="#B9935A" stroke-width="2.5"/>` +
      en(128, 356, badiane(r, 23)) + en(170, 378, badiane(r, 20)) + en(150, 300, noeud(58))) };
  }

  // Autour de la bouteille : deux brassées de verveine nouées en bas, qui remontent de chaque côté
  // sans se rejoindre (une couronne ouverte en haut, comme des lauriers)
  const lauriers = g => couronneDe(g, {
    fond: '#519447',
    arc: [-.14, .64],
    couches: [
      [40, (r, x, y, a, L) => feuilleV(r, x, y, a, L, 'g-v3'), 70, 104, 30],
      [30, (r, x, y, a, L) => feuilleV(r, x, y, a, L, 'g-v2'), 62, 92, 26],
      [20, (r, x, y, a, L) => feuilleV(r, x, y, a, L, 'g-v1'), 48, 70, 20]],
    garni: [[-.07, 'f'], [.01, 'a'], [.09, 'e'], [.16, 'a'], [.34, 'a'], [.42, 'f'], [.5, 'a'], [.57, 'e']],
    types: {
      a: (r, x, y) => `<circle cx="${n1(x + 5)}" cy="${n1(y + 8)}" r="27" fill="#2C5A30" opacity=".3"/>` + en(x, y, badiane(r, entre(r, 28, 33))),
      f: (r, x, y) => fleurettes(r, x, y),
      e: (r, x, y) => en(x, y, etoile(entre(r, 17, 21), 5, OR[0], OR[1]), ` rotate(${n1(entre(r, -15, 15))})`),
    },
  });

  // Ce qui pend du plafond : une grande étoile d'anis, ou un bouquet de verveine qui sèche la tête en bas
  const anisPendu = g => ({ w: 150, h: 156, accroche: 16, d: peint(en(75, 82, badiane(alea(g), 68)), true) });
  const bouquetPendu = g => {
    const r = alea(g);
    let tiges = '';
    for (let i = 0; i < 7; i++) { const da = -.42 + i * .14 + entre(r, -.04, .04); tiges += verveine(r, 90 + da * 14, 56, Math.PI / 2 + da, entre(r, 128, 168) * (1 - Math.abs(da) * .5), .8, false); }
    return { w: 180, h: 250, accroche: 42, d: peint(tiges + en(90, 46, noeud(74)), true) };
  };

  // pour le séchoir : un petit bouquet de verveine qui sèche la tête en bas, noué d'un ruban
  const bouquetAuFil = (r, x, y) => {
    let tiges = '';
    for (let i = 0; i < 5; i++) { const da = -.32 + i * .16 + entre(r, -.04, .04); tiges += verveine(r, x + da * 12, y + 8, Math.PI / 2 + da, entre(r, 112, 150) * (1 - Math.abs(da) * .5), .72, false); }
    return tiges + en(x, y + 8, noeud(44));
  };
  // pour les festons du mur : une étoile d'anis au bout de son fil
  const anisAuFil = (r, x, y) => en(x, y + 34, badiane(r, entre(r, 31, 38)));

  // une étoile d'anis vue de dessus, peinte directement sur le sol (R en pixels du dessin)
  function anisAuSol(ctx, x, y, R, tour) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(tour);
    for (let i = 0; i < 8; i++) {
      ctx.rotate(TAU / 8);
      ctx.fillStyle = i % 2 ? '#9A5630' : '#8A4A28';
      ctx.beginPath(); ctx.ellipse(R * .55, 0, R * .46, R * .17, 0, 0, TAU); ctx.fill();
      ctx.fillStyle = '#D6A268';
      ctx.beginPath(); ctx.ellipse(R * .58, 0, R * .2, R * .06, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  O.univers.verveine = salleDecoree({
    graine: 200,
    /* LA COMPOSITION : une herboristerie. Au plafond, deux fils où sèchent des bouquets de verveine
       (et seulement deux guirlandes lumineuses). La bouteille est entre deux brassées de verveine
       ouvertes en haut ; la cruche est dans l'angle derrière elle. La verveine en pot est en face,
       et le tableau est accroché du côté de la bouteille : l'inverse de la salle I. */
    plan: {
      lumieres: [[480, -655, 170, 14], [2000, -700, 120, 15]],
      fils: [[850, -692, 110, 'sechoir'], [1180, -700, 130, 'sechoir']],
      parTerre: [['verveine', -720, 1100, 240, 80], ['cruche', 750, 1900, 190, 3]],
      tableau: [1100, 1],
      pendus: [[-700, 2150, -300, 'bouquet', 132, [760, 1700, -60]], [-470, 2300, -190, 'anis', 100]],
    },
    // « Pétillante », mais c'est La Trêve : les bulles montent lentement
    bulles: { n: 9, d: [8, 24], t: [5.5, 9] },
    // un enduit lilas, un soubassement en planches peintes en blanc
    murs: {
      fonce: [.44, .34, .82], clair: [1, .97, 1], brosse: .14, plinthe: '#9C8AD8',
      bois: { haut: '#F6F0F9', bas: '#E2D8F0', clair: '#FFFFFF', sombre: '#5B4A9A', veines: [.42, .36, .66], baguette: '#FBF7FD', rangs: 2 },
    },
    sol: {
      // un plancher clair, presque blanc
      bois: { teinte: 'rgba(250,244,236,.6)', clair: '255,255,255', sombre: '104,84,160', veine: 'rgba(104,84,160,.07)', joint: 'rgba(90,70,150,.22)', arete: 'rgba(255,255,255,.2)' },
      ombre: '70,52,130', confettis: ['#EFB431', '#FFF8E2', '#F977A7', '#B7E08A', '#EFB431'],
      // quelques étoiles d'anis tombées par terre, autour du socle
      semis(ctx, p, r) {
        for (let i = 0; i < 11; i++) {
          const a = r() * TAU, d = entre(r, 300, 820);
          const x = Math.max(-800, Math.min(800, p.st.x + Math.cos(a) * d)), z = Math.max(p.zb + 120, Math.min(p.zf - 120, p.st.z + Math.sin(a) * d));
          anisAuSol(ctx, p.X(x), p.Z(z), entre(r, 20, 28) * p.e, r() * TAU);
        }
      },
    },

    centre: lauriers,
    objets: { verveine: verveineEnPot, cruche },
    pendus: { etoile8: g => etoilePapier(8, g % 2 ? PAPIER : OR), anis: anisPendu, bouquet: bouquetPendu },
    // le séchoir : des bouquets de verveine et des étoiles d'anis, à tour de rôle
    fils: { sechoir: (g, L, fleche) => filTendu(g, L, fleche, 190, bouquetAuFil, anisAuFil, 138) },

    // sur le mur de la bouteille, après le tableau : trois grandes tiges de verveine
    fresque: r => verveine(r, 1570, -40, .42, 760, 2.1) + verveine(r, 1660, -40, .82, 600, 2.1, true) + verveine(r, 1520, -40, 1.25, 430, 2.1),
    // en face : deux longs festons d'étoiles d'anis et d'étoiles en papier, au-dessus de la verveine en pot
    festons: r => feston(r, 780, 1180, 150, 66, anisAuFil, etoileAuHasard) + feston(r, 1180, 1540, 150, 58, anisAuFil, etoileAuHasard),

    // la nature morte : une branche de verveine en fleur, trois étoiles d'anis
    tableau: r =>
      `<rect width="316" height="436" fill="#F8F3F8"/><circle cx="214" cy="118" r="150" fill="url(#g-lueur)"/>` +
      `<rect y="318" width="316" height="118" fill="#E6D6BC"/><path d="M0 318 H316" stroke="#C7B290" stroke-width="3"/>` +
      `<ellipse cx="160" cy="352" rx="132" ry="15" fill="#4A3A7A" opacity=".18" filter="url(#flou)"/>` +
      peint(verveine(r, 36, 306, -.78, 196, 1.05, true) + en(208, 322, badiane(r, 40)) + en(126, 346, badiane(r, 29)) + en(266, 360, badiane(r, 21)) +
        en(64, 84, etoile(24, 5, OR[0], OR[1]), ' rotate(-12)')),
  });

  // ce que la salle du pack réutilise
  Object.assign(A, { feuilleV, badiane, anisPendu });
})();

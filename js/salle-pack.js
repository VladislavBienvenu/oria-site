/* ==========================================================================
   ORIA — salle-pack.js
   LA SALLE DU PACK — « 4 bulles, 4 temps, 0 alcool. »
   L'idée : le bouquet final. Le pack réunit les quatre bouteilles, la salle réunit
   donc les quatre univers : une arche de feuillage posée sur le disque rose (yuzu,
   sapin, verveine, clémentine, dans l'ordre du repas), des fanions aux quatre
   couleurs, et sur les murs des festons où les quatre ingrédients se suivent.
   Le mur du fond reste nu : c'est celui de l'affiche « Menu des accords ».

   Cette salle n'a ni arche, ni texte de mur, ni tableau : elle ne passe donc pas
   par le « plan type » de univers.js, elle écrit elle-même ses cinq fonctions.
   ========================================================================== */
(function () {
  'use strict';
  const O = window.Oria, A = O.atelier;
  const { TAU, n1, en, alea, entre, peint, feuille, agrume, seche, etoile, OR, noeud, boule,
    guirlande, feston, etoileAuHasard, lueurMur, enduit, soubassement, parquet, confettis,
    rameau, pommeDePin, pommeAuNoeud, feuilleV, badiane, anisPendu, CLEM, clementine } = A;

  // les couleurs des quatre salles, dans l'ordre du repas
  const QUATRE = ['#FAD070', '#34AD75', '#C6B6F9', '#FB9079'];
  const H = 1150;

  // Le plan de la salle (u = distance depuis l'entrée, s = écart par rapport à l'allée, + = côté du pack)
  const PLAN = {
    // [u, hauteur d'accroche, flèche, nombre d'ampoules] : au-delà du pack les fils sont plus tendus,
    // pour ne pas passer derrière lui quand on le regarde
    lumieres: [[480, -650, 200, 15], [1060, -660, 220, 16], [1660, -692, 120, 15], [2240, -700, 100, 14]],
    // [u, hauteur d'accroche, flèche] : une à l'entrée, deux au fond, au-dessus de l'affiche
    fanions: [[170, -690, 150], [1960, -702, 96], [2560, -706, 84]],
    // [s, u, hauteur du bas, type, largeur] : un souvenir de chaque salle, groupés de l'autre côté de l'allée
    // (devant le pack, on les voit au-dessus du cartel)
    pendus: [[-470, 1450, -470, 'yuzu', 120], [-650, 1750, -430, 'pomme', 104], [-330, 1900, -500, 'anis', 108], [-560, 2150, -460, 'clementine', 120]],
    lambris: 200,
  };

  // Une guirlande de fanions en tissu, aux couleurs des quatre salles
  function fanions(g, L, fleche) {
    const r = alea(g), n = Math.round(L / 118), y0 = 22;
    let s = '';
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n, x = L * t, y = y0 + 4 * fleche * t * (1 - t);
      const pente = Math.atan2(4 * fleche * (1 - 2 * t), L) * 360 / TAU;       // le fanion suit la pente du fil
      const w = entre(r, 40, 46), h = entre(r, 104, 122), bout = entre(r, -7, 7);
      s += `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(pente + entre(r, -5, 5))})">` +
        `<path d="M${n1(-w)} -2 H${n1(w)} L${n1(bout)} ${n1(h)}Z" fill="${QUATRE[i % 4]}"/>` +
        `<path d="M0 -2 H${n1(w)} L${n1(bout)} ${n1(h)}Z" fill="#000" opacity=".06"/>` +                 // un pli : la moitié droite à l'ombre
        `<path d="M${n1(-w)} -2 H${n1(w)} L${n1(w * .8)} 11 H${n1(-w * .8)}Z" fill="#fff" opacity=".3"/></g>`;   // l'ourlet
    }
    return { w: L, h: fleche + 170, d: peint(
      `<path d="M0 ${y0} Q${L / 2} ${y0 + 2 * fleche} ${L} ${y0}" fill="none" stroke="#B9935A" stroke-width="4" stroke-linecap="round"/>` + s, true) };
  }

  /* L'arche de feuillage posée sur le disque rose, au-dessus du pack : un demi-cercle en quatre
     parts, une par salle, de gauche à droite dans l'ordre du repas. Le centre du cercle est le
     centre du pack, en (435, 435) dans un motif de 870 × 470. */
  const TONS = ['g-f3', 'g-f2', 'g-f1'], TONS_V = ['g-v3', 'g-v2', 'g-v1'], CLAIRS = ['#257153', '#3F8F68', '#7CC492'];
  function arche(g) {
    const r = alea(g), C = 435, R = 350, a0 = 1.06 * Math.PI, a1 = 1.94 * Math.PI;
    const pt = (a, d) => [C + d * Math.cos(a), C + d * Math.sin(a)];
    const part = a => Math.min(3, Math.floor((a - a0) / (a1 - a0) * 4));       // 0 yuzu, 1 sapin, 2 verveine, 3 clémentine
    const couche = (n, niv, lmin, lmax, large) => {
      let s = '';
      for (let i = 0; i < n; i++) {
        const a = a0 + (i + r()) / n * (a1 - a0), [x, y] = pt(a, R + entre(r, -large, large));
        // le feuillage part du sommet de l'arche et retombe vers ses deux bouts
        const vers = (a < 1.5 * Math.PI ? a - Math.PI / 2 : a + Math.PI / 2) + entre(r, -.6, .6), L = entre(r, lmin, lmax), p = part(a);
        s += p === 1 ? rameau(r, x, y, vers, L * 1.2, niv === 2 ? CLAIRS : undefined)
          : p === 2 ? feuilleV(r, x, y, vers, L * 1.2, TONS_V[niv]) : feuille(r, x, y, vers, L, TONS[niv]);
      }
      return s;
    };
    // la garniture : [position sur l'arche, de 0 (à gauche) à 1 (à droite), ce qu'on y met]
    const objets = {
      y: (x, y) => en(x, y, agrume(r, entre(r, 30, 36))),
      s: (x, y) => en(x, y, seche(r, entre(r, 28, 32)), ` rotate(${n1(entre(r, -20, 20))})`),
      p: (x, y) => en(x, y, pommeDePin(r, entre(r, 22, 26)), ` rotate(${n1(entre(r, -40, 40))})`),
      a: (x, y) => en(x, y, badiane(r, entre(r, 30, 35))),
      c: (x, y) => en(x, y, clementine(r, entre(r, 30, 36))),
      e: (x, y) => en(x, y, etoile(entre(r, 18, 22), 5, OR[0], OR[1]), ` rotate(${n1(entre(r, -15, 15))})`),
    };
    let garni = '';
    [[.05, 'y'], [.13, 's'], [.2, 'y'], [.25, 'e'], [.31, 'p'], [.38, 'p'], [.45, 'p'], [.5, 'e'],
      [.56, 'a'], [.63, 'a'], [.7, 'a'], [.75, 'e'], [.81, 'c'], [.88, 's'], [.95, 'c']].forEach(([t, type]) => {
      const [x, y] = pt(a0 + t * (a1 - a0), R + entre(r, -8, 8));
      garni += `<circle cx="${n1(x + 5)}" cy="${n1(y + 8)}" r="27" fill="#2C5A30" opacity=".26"/>` + objets[type](x, y);
    });
    const [gx, gy] = pt(a0, R), [dx, dy] = pt(a1, R);
    return { w: 870, h: 470, d: peint(
      `<path d="M${n1(gx)} ${n1(gy)} A${R} ${R} 0 0 1 ${n1(dx)} ${n1(dy)}" fill="none" stroke="#35703A" stroke-width="50" stroke-linecap="round"/>` +
      couche(74, 0, 62, 92, 28) + couche(56, 1, 56, 84, 24) + garni + couche(34, 2, 44, 64, 18) +
      en(gx, gy + 14, noeud(118), ' rotate(10)') + en(dx, dy + 14, noeud(118), ' rotate(-10)')) };
  }

  // Ce qui pend du plafond : un souvenir de chaque salle
  const pendus = { yuzu: g => boule(g), pomme: pommeAuNoeud, anis: anisPendu, clementine: g => boule(g, CLEM) };

  // Les festons des murs : les quatre ingrédients se suivent, une étoile en papier entre deux tours
  function festons(r, L) {
    const suite = [
      (x, y) => en(x, y + 36, seche(r, entre(r, 34, 42)), ` rotate(${n1(entre(r, -25, 25))})`),
      (x, y) => en(x, y + 40, pommeDePin(r, entre(r, 24, 29)), ` rotate(${n1(entre(r, -12, 12))})`),
      (x, y) => en(x, y + 34, badiane(r, entre(r, 31, 38))),
      (x, y) => en(x, y + 36, seche(r, entre(r, 34, 42), CLEM), ` rotate(${n1(entre(r, -25, 25))})`),
      (x, y) => etoileAuHasard(r, x, y),
    ];
    let k = 0, s = '';
    const objet = (_, x, y) => suite[k++ % suite.length](x, y);
    for (let x = 420; x + 540 <= L - 300; x += 540) s += feston(r, x, x + 540, 150, entre(r, 60, 72), objet, objet);
    return s;
  }

  // les murs : un enduit crème, un soubassement en planches peintes en rose (le rose du pack)
  const platre = (L, g) => enduit(L, H - PLAN.lambris, g, [.86, .66, .46], [1, 1, 1], .13);
  const bois = (L, g) => soubassement(L, H, g, PLAN.lambris, { haut: '#FBD0DD', bas: '#F4B4C8', clair: '#FFFFFF', sombre: '#B0476F', veines: [.8, .38, .52], baguette: '#FDE1EA', rangs: 3 });
  const lueurs = () => PLAN.lumieres.map(([u, y]) => lueurMur(u, y + 730, 330)).join('');
  const murLateral = (p, g) => {
    const L = p.zf - p.zb;      // cette salle est plus profonde que les autres
    return { w: L, h: H, fond: platre(L, g), d: bois(L, g) + lueurs() + `<g filter="url(#porte)">${peint(festons(alea(g + 4), L))}</g>` };
  };

  O.univers.pack = {
    // les bulles roses autour du pack : nombreuses, de toutes tailles (il y a quatre boissons dedans)
    bulles: { n: 14, d: [7, 30], t: [3.8, 8] },
    plinthe: '#E58FAE',

    // Au sol : un parquet blond, et les confettis des quatre salles (plus le rose du pack)
    sol(ctx, p) {
      const r = alea(421), couleurs = QUATRE.concat(['#F977A7', '#FFF8E2']);
      parquet(ctx, 405, p.e, { teinte: 'rgba(226,186,140,.36)', sombre: '150,104,60', veine: 'rgba(150,104,60,.06)', joint: 'rgba(130,88,48,.2)' });
      confettis(ctx, p, r, 280, p.st.x, p.st.z, 1300, couleurs);
      confettis(ctx, p, r, 110, 0, p.zb + 420, 760, couleurs);       // et un peu devant l'affiche
    },

    murStation: p => murLateral(p, 403),
    murFace: p => murLateral(p, 414),
    murFond: () => ({ w: 1800, h: H, fond: platre(1800, 427), d: bois(1800, 427) + lueurMur(0, 40, 380) + lueurMur(1800, 40, 380) }),

    decor(D) {
      const G = D.G, c = D.c, st = D.st;
      const z = u => D.zf - u, x = s => c * s;

      // 1. L'arche des quatre ingrédients, sur le bord du disque rose. (Le centre du cercle est
      //    200 px sous le milieu du motif : on remonte donc le motif d'autant.)
      D.plan(arche(430), { larg: 870, x: st.x, y: st.y - 200, z: st.z - 150, k: 1.3 });

      // 2. Les guirlandes lumineuses et les fanions, d'un mur à l'autre
      PLAN.lumieres.forEach(([u, y, fleche, n], i) => {
        const gl = guirlande(440 + i, G.W, fleche, n), h = fleche + 120;
        gl.halos.forEach((m, j) => D.plan(m, { larg: G.W, x: 0, y: y - 26 + h / 2, z: z(u) - 1, k: .4, classe: 'lueur lueur--' + (j + 1) }));
        D.plan(gl.fil, { larg: G.W, x: 0, y: y - 26 + h / 2, z: z(u), k: 1 });
      });
      PLAN.fanions.forEach(([u, y, fleche], i) => {
        const m = fanions(450 + i, G.W, fleche);
        D.plan(m, { larg: G.W, x: 0, y: y - 22 + m.h / 2, z: z(u), k: 1 });
      });

      // 3. Ce qui pend du plafond
      PLAN.pendus.forEach(([s, u, bas, type, larg], i) => D.pendre(pendus[type](460 + i), { x: x(s), z: z(u), bas, larg }));
    },
  };
})();

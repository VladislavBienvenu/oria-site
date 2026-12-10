/* ==========================================================================
   ORIA — salle-0-hall.js
   LE HALL D'ENTRÉE
   L'idée : presque rien. Le hall est la page d'accueil : le logo et le texte doivent
   y rester seuls. Le décor tient donc en trois choses, toutes tournées vers la porte,
   pour que l'œil y aille tout seul :
   1. une guirlande d'ampoules aux couleurs des quatre salles encadre la porte (sur un
      mur crème, des ampoules blanches ne se voyaient pas) : c'est elle qui scintille ;
   2. « 4 bulles » : quatre boules aux couleurs des quatre salles pendent de part et
      d'autre de la porte, et se balancent doucement (sur écran étroit, elles pendent du
      logo lui-même : voir .hero__boules dans index.html) ;
   3. la lumière de la galerie déborde sur le parquet, avec quelques confettis.
   Murs et sol ont la même matière que la salle du pack (enduit crème, bois clair,
   parquet blond) : la visite commence et finit dans la même maison.

   Comme la salle du pack, le hall n'a ni bouteille ni arche : il ne passe pas par le
   « plan type » de univers.js, il écrit lui-même ses cinq fonctions.
   ========================================================================== */
(function () {
  'use strict';
  const O = window.Oria, A = O.atelier;
  const { n1, en, alea, entre, peint, noeud, guirlande, lueurMur, enduit, soubassement, parquet, tacheSol, confettis } = A;

  // les couleurs des quatre salles, dans l'ordre du repas
  const QUATRE = ['#FAD070', '#34AD75', '#C6B6F9', '#FB9079'];
  const H = 1150, LAMBRIS = 170;

  /* Les quatre bulles : [x, distance au mur de la porte, hauteur du bas, largeur].
     Elles s'écartent de la porte (le texte est à gauche, loin d'elles). */
  const BULLES = [[-440, 140, -290, 128], [-610, 300, -130, 146], [-770, 190, -350, 120], [418, 230, -190, 132]];

  /* ---------- Les dessins ---------- */

  // la lumière de chaque couleur d'ampoule (un dégradé rond qui s'efface vers le bord)
  A.defs(QUATRE.map((c, i) => `<radialGradient id="g-hall${i}"><stop offset="0" stop-color="${c}" stop-opacity=".75"/>` +
    `<stop offset=".4" stop-color="${c}" stop-opacity=".3"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join(''));

  // Une ampoule de couleur accrochée en (x, y), penchée de « penche » degrés, et le centre de sa lumière
  const ampoule = (x, y, penche, couleur) =>
    `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(penche)}) scale(1.45)">` +
    `<rect x="-4" y="0" width="8" height="10" rx="2" fill="#6A5A3C"/><ellipse cy="20" rx="8.5" ry="11.5" fill="${couleur}"/>` +
    `<path d="M-8.5 20 A8.5 11.5 0 0 0 8.5 20 A9.5 8 0 0 1 -8.5 20Z" fill="#2B2762" opacity=".14"/>` +
    `<ellipse cx="-2.8" cy="16.5" rx="2.6" ry="4.6" fill="#fff" opacity=".85"/></g>`;
  const lumiere = (x, y, penche) => {
    const a = penche * Math.PI / 180;
    return [x - 29 * Math.sin(a), y + 29 * Math.cos(a)];
  };

  /* La guirlande lumineuse qui encadre la porte : elle monte le long d'un montant, passe
     au-dessus de l'ouverture en pendant un peu entre deux clous, et redescend de l'autre côté.
     Le motif fait 860 × 1000 : l'ouverture de la porte y occupe x = 150 à 710, y = 140 à 1000.
     Comme les guirlandes des salles, elle renvoie le fil et deux calques de halos (une ampoule
     sur deux) qui scintillent à contretemps. */
  function filDePorte(g) {
    const r = alea(g), W = 860, HM = 1000;
    const xg = 108, xd = W - 108, yClou = 96, fleche = 30;
    let fil = '', ampoules = '', n = 0;
    const halos = ['', ''];
    const poser = (x, y, penche) => {
      const [cx, cy] = lumiere(x, y, penche), k = n % 4;      // les quatre couleurs se suivent, dans l'ordre du repas
      ampoules += ampoule(x, y, penche, QUATRE[k]);
      halos[n++ % 2] += `<circle cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(entre(r, 64, 84))}" fill="url(#g-hall${k})"/>`;
    };
    // les deux montants : le fil ondule un peu, les ampoules partent vers l'extérieur
    [[xg, 1], [xd, -1]].forEach(([x0, sens]) => {
      const pts = [];
      for (let y = yClou; y <= HM - 8; y += 74) pts.push([x0 + entre(r, -7, 7), y]);
      fil += `<path d="M${pts.map(p => n1(p[0]) + ' ' + n1(p[1])).join(' L')}" fill="none" stroke="#5E5334" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`;
      for (let y = 196; y < HM - 40; y += entre(r, 96, 116)) poser(x0 + entre(r, -5, 5), y, sens * entre(r, 34, 58));
    });
    // le dessus : une parabole entre les deux clous
    fil += `<path d="M${xg} ${yClou} Q${W / 2} ${yClou + 2 * fleche} ${xd} ${yClou}" fill="none" stroke="#5E5334" stroke-width="3.2" stroke-linecap="round"/>`;
    for (let i = 0; i < 6; i++) {
      const t = (i + .5 + entre(r, -.16, .16)) / 6;
      poser(xg + (xd - xg) * t, yClou + 4 * fleche * t * (1 - t), entre(r, -13, 13));
    }
    // un nœud de ruban rose sur chacun des deux clous
    const noeuds = peint(en(xg, yClou + 4, noeud(62)) + en(xd, yClou + 4, noeud(62)), true);
    return { fil: { w: W, h: HM, d: fil + ampoules + noeuds }, halos: halos.map(d => ({ w: W, h: HM, d })) };
  }

  // Une « bulle » : une boule de verre teinté, de la couleur d'une salle, pendue par un nœud de ruban
  const bulle = couleur => ({ w: 130, h: 170, accroche: 40, d: peint(
    `<circle cx="65" cy="106" r="54" fill="${couleur}"/>` +
    `<path d="M115.7 124.5 A54 54 0 0 1 14.3 124.5 A72 72 0 0 0 115.7 124.5Z" fill="#2B2762" opacity=".13"/>` +      // le dessous, à l'ombre
    `<ellipse cx="45" cy="85" rx="12" ry="20" fill="#fff" opacity=".55" transform="rotate(30 45 85)"/>` +            // le reflet
    `<circle cx="87" cy="134" r="5" fill="#fff" opacity=".3"/>` +
    `<rect x="56" y="44" width="18" height="12" rx="3" fill="#DDAA3C"/>` + en(65, 42, noeud(66)), true) });

  /* ---------- Les matières ---------- */
  // un enduit crème, et un soubassement bas en planches peintes presque de la même couleur
  // (très peu de contraste : le texte d'accueil passe devant le mur de gauche)
  const platre = (L, g) => enduit(L, H - LAMBRIS, g, [.92, .78, .62], [1, 1, 1], .07);
  const BOIS = { haut: '#FBEFE1', bas: '#F4E2CD', clair: '#FFFFFF', sombre: '#B08A60', veines: [.76, .58, .4], baguette: '#FFF7EC', rangs: 2 };
  const bois = (L, g) => soubassement(L, H, g, LAMBRIS, BOIS);
  // un mur latéral : au bout, près de la porte, il reçoit un peu de la lumière de la guirlande
  const murLateral = (p, g) => {
    const L = p.zf - p.zb;
    return { w: L, h: H, fond: platre(L, g), d: bois(L, g) + lueurMur(L, 560, 520) };
  };

  O.univers.hall = {
    plinthe: '#E8D2B6',

    // Au sol : le même parquet blond que dans la salle du pack. La lumière de la galerie
    // déborde par la porte, et des confettis aux couleurs des quatre salles y mènent.
    sol(ctx, p) {
      const r = alea(521), e = p.e;
      parquet(ctx, 505, e, { teinte: 'rgba(226,186,140,.36)', sombre: '150,104,60', veine: 'rgba(150,104,60,.06)', joint: 'rgba(130,88,48,.2)' });
      tacheSol(ctx, p.X(0), p.Z(p.zb + 230), 430 * e, 620 * e, '255,224,150', .6);
      // (sur écran étroit le texte d'accueil est posé sur le sol : on garde les confettis au pied de la porte)
      confettis(ctx, p, r, p.etroit ? 70 : 190, 0, p.zb + 240, p.etroit ? 340 : 1000, QUATRE.concat(['#F977A7', '#FFF8E2']));
    },

    murStation: p => murLateral(p, 503),
    murFace: p => murLateral(p, 514),
    // le mur de la porte : une lueur chaude autour de l'ouverture
    murFond: () => ({ w: 1800, h: H, fond: platre(1800, 527), d: bois(1800, 527) + lueurMur(900, 330, 620) }),

    decor(D) {
      const G = D.G, zb = D.zb;

      // 1. La guirlande autour de la porte : ses halos sont deux calques légers qui scintillent
      const fp = filDePorte(510), y = G.SOL - fp.fil.h / 2;
      fp.halos.forEach((m, j) => D.plan(m, { larg: fp.fil.w, x: 0, y, z: zb + 7, k: .4, classe: 'lueur lueur--' + (j + 1) }));
      D.plan(fp.fil, { larg: fp.fil.w, x: 0, y, z: zb + 8, k: 1.5 });

      // Sur écran étroit, le décor s'arrête là. Le logo est en haut de l'écran et la scène change
      // d'échelle avec la hauteur de la fenêtre : des boules pendues au plafond ne tomberaient
      // jamais deux fois au même endroit par rapport aux lettres. Elles sont donc accrochées au
      // logo lui-même (.hero__boules, dans index.html), et la guirlande haute passerait derrière lui.
      if (D.etroit) return;

      // 2. Les quatre bulles
      BULLES.forEach(([x, recul, bas, larg], i) =>
        D.pendre(bulle(QUATRE[i]), { x, z: zb + recul, bas, larg }));

      // 3. Une seule guirlande d'un mur à l'autre, haute et tendue pour passer au-dessus de l'enseigne.
      const gl = guirlande(530, G.W, 60, 14), h = 60 + 120;
      gl.halos.forEach((m, j) => D.plan(m, { larg: G.W, x: 0, y: -706 - 26 + h / 2, z: zb + 419, k: .4, classe: 'lueur lueur--' + (j + 1) }));
      D.plan(gl.fil, { larg: G.W, x: 0, y: -706 - 26 + h / 2, z: zb + 420, k: 1 });
    },
  };
})();

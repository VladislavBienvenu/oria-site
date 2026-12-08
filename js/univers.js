/* ==========================================================================
   ORIA — univers.js
   L'atelier commun à toutes les salles décorées : les outils de dessin, les
   matières (enduit, bois, parquet), les objets de fête qu'on retrouve partout
   (guirlandes, étoiles, rubans) et le « plan type » d'une salle.

   Chaque salle a ensuite SON fichier (salle-1-yuzu.js, salle-2-sapin.js…) :
   il dessine ses ingrédients et dit où les poser. On choisit l'univers d'une
   salle dans index.html avec data-univers="yuzu" (pas d'attribut = salle nue).

   Trois règles pour tout ce qu'on dessine :
   1. « On ne regarde pas que la bouteille, mais on la regarde en premier. »
      Le décor l'encadre ; elle seule porte le bleu nuit et le blanc pur.
   2. Naturel : rien n'est parfaitement rond ni copié-collé. Chaque fruit, chaque
      feuille est tiré au hasard (un hasard « reproductible » : le même à chaque
      chargement), avec du volume, des ombres et un léger grain de peinture.
   3. Festif : c'est un réveillon. Guirlandes, lumières, étoiles, rubans.

   Un univers = {
     bulles      : réglage des bulles autour de la bouteille (elles racontent la boisson)
     sol(ctx, p) : ce qu'on peint sur le sol (un <canvas>)
     murStation(p), murFace(p), murFond(p) : la matière et les fresques des trois murs (des motifs
       { w, h, d, fond } : fond = l'enduit, que galerie.js peint à part et en plus petit)
     decor(D)    : les objets posés ou suspendus dans la salle
   }
   ========================================================================== */
(function () {
  'use strict';
  const O = window.Oria = window.Oria || {};
  const TAU = Math.PI * 2;
  const n1 = v => Math.round(v * 10) / 10;
  // point à la distance r et à l'angle a (en radians) du centre
  const pol = (r, a) => n1(r * Math.cos(a)) + ' ' + n1(r * Math.sin(a));
  // place un dessin en (x, y) ; extra = une transformation en plus, ex. ' scale(1.5)'
  const en = (x, y, dedans, extra) => `<g transform="translate(${n1(x)} ${n1(y)})${extra || ''}">${dedans}</g>`;
  // un angle en radians → des degrés, pour le rotate() du SVG
  const degres = a => n1(a * 360 / TAU);

  /* ---------- Hasard reproductible ----------
     alea(12) renvoie une fonction qui donne toujours la même suite de nombres :
     les dessins ont l'air faits à la main, mais ne changent pas d'une visite à l'autre. */
  function alea(graine) {
    let a = graine >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const entre = (r, a, b) => a + r() * (b - a);
  const choix = (r, liste) => liste[Math.floor(r() * liste.length)];

  // Une courbe souple qui passe par tous les points (fermée ou non)
  function courbe(pts, ferme) {
    const n = pts.length, P = i => pts[ferme ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
    let d = `M${n1(pts[0][0])} ${n1(pts[0][1])}`;
    for (let i = 0; i < (ferme ? n : n - 1); i++) {
      const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
      d += ` C${n1(p1[0] + (p2[0] - p0[0]) / 6)} ${n1(p1[1] + (p2[1] - p0[1]) / 6)} ` +
        `${n1(p2[0] - (p3[0] - p1[0]) / 6)} ${n1(p2[1] - (p3[1] - p1[1]) / 6)} ${n1(p2[0])} ${n1(p2[1])}`;
    }
    return d + (ferme ? 'Z' : '');
  }
  // Un rond pas tout à fait rond (irr = 0.05 → rayon à ± 5 %)
  function patate(r, R, irr, n, aplati) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const a = i * TAU / n + entre(r, -.1, .1), rr = R * (1 + entre(r, -irr, irr));
      pts.push([rr * Math.cos(a), rr * Math.sin(a) * (aplati || 1)]);
    }
    return courbe(pts, true);
  }

  /* ---------- Couleurs et effets partagés par tous les dessins ----------
     « peint » déforme très légèrement les contours et ajoute un grain : c'est ce
     qui fait la différence entre un dessin à la gouache et une forme d'ordinateur.
     « porte » ajoute une ombre portée (pour ce qui est accroché à un mur).
     Chaque salle ajoute ses propres dégradés avec A.defs(…). */
  const grain = `
      <feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="8" result="bruit"/>
      <feColorMatrix in="bruit" type="matrix" values="0 0 0 0 .32  0 0 0 0 .2  0 0 0 0 .06  .34 0 0 0 -.11" result="grain"/>
      <feComposite in="grain" in2="forme" operator="in" result="grainDedans"/>
      <feMerge><feMergeNode in="forme"/><feMergeNode in="grainDedans"/></feMerge>`;
  const LUEUR = `<radialGradient id="g-lueur"><stop offset="0" stop-color="#FFF8DC" stop-opacity=".95"/><stop offset=".28" stop-color="#FFEBAE" stop-opacity=".42"/><stop offset="1" stop-color="#FFE39A" stop-opacity="0"/></radialGradient>`;
  const degrades = [`
    <radialGradient id="g-fruit" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#FFEFA2"/><stop offset=".42" stop-color="#F9D04A"/><stop offset="1" stop-color="#D9981C"/></radialGradient>
    <radialGradient id="g-pulpe"><stop offset="0" stop-color="#FFF6C6"/><stop offset="1" stop-color="#F9D866"/></radialGradient>
    <radialGradient id="g-seche"><stop offset="0" stop-color="#FCD877"/><stop offset=".78" stop-color="#F0AC3C"/><stop offset="1" stop-color="#DA8C24"/></radialGradient>
    <linearGradient id="g-f1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#A2C964"/><stop offset="1" stop-color="#5E9A44"/></linearGradient>
    <linearGradient id="g-f2" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#84B552"/><stop offset="1" stop-color="#43823D"/></linearGradient>
    <linearGradient id="g-f3" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#689F49"/><stop offset="1" stop-color="#336E39"/></linearGradient>
    <linearGradient id="g-latte" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F0D5A6"/><stop offset="1" stop-color="#D6B078"/></linearGradient>
    <linearGradient id="g-pot" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#D9A877"/><stop offset=".42" stop-color="#F2D2A8"/><stop offset="1" stop-color="#C69264"/></linearGradient>
    <linearGradient id="g-ruban" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFA3C4"/><stop offset="1" stop-color="#E85A90"/></linearGradient>`, LUEUR];
  const FILTRES = `
    <filter id="peint" x="-6%" y="-6%" width="112%" height="112%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".03" numOctaves="2" seed="4" result="ondule"/>
      <feDisplacementMap in="SourceGraphic" in2="ondule" scale="5" xChannelSelector="R" yChannelSelector="G" result="forme"/>${grain}
    </filter>
    <filter id="peint-fin" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency=".07" numOctaves="2" seed="6" result="ondule"/>
      <feDisplacementMap in="SourceGraphic" in2="ondule" scale="2.2" xChannelSelector="R" yChannelSelector="G" result="forme"/>${grain}
    </filter>
    <filter id="porte" x="-10%" y="-10%" width="125%" height="135%" color-interpolation-filters="sRGB">
      <feGaussianBlur in="SourceAlpha" stdDeviation="7"/><feOffset dx="9" dy="15"/>
      <feComponentTransfer><feFuncA type="linear" slope=".2"/></feComponentTransfer>
      <feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
    <filter id="flou" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter>`;
  // Un motif { w, h, d } → le texte d'un fichier SVG de pw × ph pixels (galerie.js en fait une image)
  O.docSVG = (m, pw, ph) =>
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${m.w} ${m.h}" width="${pw || m.w}" height="${ph || m.h}"><defs>${degrades.join('')}${FILTRES}</defs>${m.d}</svg>`;
  const peint = (dedans, fin) => `<g filter="url(#${fin ? 'peint-fin' : 'peint'})">${dedans}</g>`;

  /* ========================================================================
     Les dessins partagés : feuilles, agrumes, étoiles, rubans…
     Chacun reçoit r (le hasard) et se dessine autour du point (0, 0).
     ======================================================================== */

  // Une feuille : pointue, un peu tordue, nervure claire. L = sa longueur.
  // forme = sa largeur (en proportion de L), ses teintes possibles, la couleur de la nervure.
  const F_AGRUME = { large: [.22, .3], tons: ['g-f1', 'g-f2', 'g-f3'], nervure: '#D5E8A4' };
  function feuille(r, x, y, angle, L, ton, forme) {
    const F = forme || F_AGRUME;
    const w = L * entre(r, F.large[0], F.large[1]), pli = entre(r, -.1, .1) * L;
    const c = n1(L * .28), e = n1(L * .72);
    return `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${degres(angle)})">` +
      `<path d="M0 0 C${c} ${n1(-w + pli)} ${e} ${n1(-w * .85 + pli)} ${n1(L)} 0 C${e} ${n1(w * .85 + pli)} ${c} ${n1(w + pli)} 0 0Z" fill="url(#${ton || choix(r, F.tons)})"/>` +
      `<path d="M${n1(L * .07)} 0 Q${n1(L * .5)} ${n1(pli * .55)} ${n1(L * .92)} 0" fill="none" stroke="${F.nervure}" stroke-width="${n1(Math.max(1.1, L * .02))}" stroke-linecap="round" opacity=".65"/></g>`;
  }

  /* Les agrumes (le yuzu de la salle I, la clémentine de la salle IV) se dessinent pareil,
     seules les couleurs changent : T = les teintes du fruit. */
  const YUZU = {
    fruit: 'g-fruit', pores: '#B4740F', forcePores: .26, aplati: [.88, .95], bosses: .045, queue: '#5F7F35',
    zeste: '#CC8423', peau: '#F7E1A8', seche: 'g-seche', bordSeche: '#E9A236',
    blanc: '#FFF8E4', pulpe: 'g-pulpe', bordPulpe: '#F6CF58', jus: '#FFFBE0', pepins: 5,
  };
  // Le fruit entier : une boule bosselée, un peu aplatie, avec ses pores et un reflet
  function agrume(r, R, T) {
    T = T || YUZU;
    const aplati = entre(r, T.aplati[0], T.aplati[1]);
    let pores = '';
    for (let i = 0; i < 18; i++) {
      const a = r() * TAU, d = Math.sqrt(r()) * R * .84;
      pores += `<circle cx="${n1(d * Math.cos(a))}" cy="${n1(d * Math.sin(a) * aplati)}" r="${n1(R * entre(r, .016, .034))}"/>`;
    }
    const hx = n1(-R * .34), hy = n1(-R * .42);
    return `<path d="${patate(r, R, T.bosses, 10, aplati)}" fill="url(#${T.fruit})"/>` +
      `<g fill="${T.pores}" opacity="${T.forcePores}">${pores}</g>` +
      `<ellipse cx="${hx}" cy="${hy}" rx="${n1(R * .21)}" ry="${n1(R * .11)}" transform="rotate(-32 ${hx} ${hy})" fill="#fff" opacity=".4"/>` +
      `<ellipse cy="${n1(-R * aplati * .95)}" rx="${n1(R * .12)}" ry="${n1(R * .055)}" fill="${T.queue}"/>`;
  }
  // Les quartiers d'une tranche (tracé SVG) ; chaque quartier a son rayon, pour ne pas faire « roue »
  function quartiers(r, R, n, tour) {
    let d = '';
    const ecart = R * .042, r0 = R * .15;
    for (let i = 0; i < n; i++) {
      const A = tour + i * TAU / n, B = tour + (i + 1) * TAU / n, r1 = R * entre(r, .76, .83);
      const o0 = Math.asin(ecart / r0), o1 = Math.asin(ecart / r1);
      d += `M${pol(r0, A + o0)} L${pol(r1, A + o1)} Q${pol(r1 * 1.06, (A + B) / 2)} ${pol(r1, B - o1)} L${pol(r0, B - o0)} Z`;
    }
    return d;
  }
  // Une tranche séchée, comme on en accroche au sapin : ambrée, un peu gondolée
  function seche(r, R, T) {
    T = T || YUZU;
    return `<path d="${patate(r, R, .04, 12)}" fill="${T.zeste}"/><path d="${patate(r, R * .9, .025, 12)}" fill="${T.peau}"/>` +
      `<path d="${quartiers(r, R, 9 + Math.floor(r() * 2), r() * TAU)}" fill="url(#${T.seche})" stroke="${T.bordSeche}" stroke-width="${n1(R * .03)}" stroke-linejoin="round"/>` +
      `<circle r="${n1(R * .07)}" fill="${T.peau}"/>`;
  }
  // Un demi-fruit frais, face coupée : zeste, peau blanche, pulpe, et ses pépins s'il en a
  function coupe(r, R, T) {
    T = T || YUZU;
    const tour = r() * TAU;
    let pepins = '', jus = '';
    for (let i = 0; i < T.pepins; i++) {
      const a = tour + i * TAU / 5 + entre(r, -.3, .3), d = R * entre(r, .24, .4);
      const px = n1(d * Math.cos(a)), py = n1(d * Math.sin(a));
      pepins += `<ellipse cx="${px}" cy="${py}" rx="${n1(R * .085)}" ry="${n1(R * .05)}" transform="rotate(${degres(a)} ${px} ${py})"/>`;
    }
    for (let i = 0; i < 26; i++) {
      const a = r() * TAU, d0 = R * entre(r, .3, .62);
      jus += `M${pol(d0, a)} L${pol(d0 + R * .1, a)}`;
    }
    return `<path d="${patate(r, R, .03, 12)}" fill="url(#${T.fruit})"/><path d="${patate(r, R * .9, .02, 12)}" fill="${T.blanc}"/>` +
      `<path d="${quartiers(r, R, 10, tour)}" fill="url(#${T.pulpe})" stroke="${T.bordPulpe}" stroke-width="${n1(R * .03)}" stroke-linejoin="round"/>` +
      `<path d="${jus}" stroke="${T.jus}" stroke-width="${n1(R * .022)}" stroke-linecap="round" opacity=".75"/>` +
      `<g fill="#FFF6DA" stroke="#E5CB8A" stroke-width="${n1(R * .012)}">${pepins}</g>`;
  }

  // Une étoile en papier plié : chaque branche a une face éclairée et une face à l'ombre
  function etoile(R, n, clair, sombre) {
    const ri = R * (n === 5 ? .42 : .52);
    let a1 = '', a2 = '';
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + i * TAU / n, d = TAU / (2 * n);
      a1 += `M0 0 L${pol(ri, a - d)} L${pol(R, a)} Z`;
      a2 += `M0 0 L${pol(R, a)} L${pol(ri, a + d)} Z`;
    }
    return `<path d="${a1}" fill="${clair}"/><path d="${a2}" fill="${sombre}"/>`;
  }
  const PAPIER = ['#FFF8E2', '#EFDDB0'], OR = ['#F9DC80', '#DDAA3C'];

  // Un nœud de ruban rose (le rose du socle) ; t = sa largeur
  const noeud = t => `<g transform="scale(${n1(t / 100)})">
      <path d="M-2 4 C-10 34 -22 52 -31 70 L-15 63 L-9 78 C-2 56 2 30 4 6Z" fill="#E4588D"/>
      <path d="M2 4 C11 34 24 50 35 66 L19 61 L15 76 C7 54 0 30 -4 6Z" fill="#EE6E9F"/>
      <path d="M0 0 C-14 -24 -46 -28 -51 -8 C-55 9 -30 18 0 4Z" fill="url(#g-ruban)"/>
      <path d="M0 0 C14 -24 46 -28 51 -8 C55 9 30 18 0 4Z" fill="url(#g-ruban)"/>
      <path d="M-40 -8 C-30 -15 -16 -10 -6 -1 M40 -8 C30 -15 16 -10 6 -1" fill="none" stroke="#C6407A" stroke-width="3" stroke-linecap="round" opacity=".45"/>
      <ellipse cy="2" rx="9.5" ry="8.5" fill="#DE4E87"/>
    </g>`;

  // Un pot en terre cuite claire avec son ruban, dessiné en bas d'un motif de 420 × 900
  // (le haut du pot est à y = 716 : c'est de là que part ce qu'on plante dedans)
  const POT = `<path d="M134 742 H286 L270 884 Q268 900 252 900 H168 Q152 900 150 884Z" fill="url(#g-pot)"/>` +
    `<rect x="122" y="716" width="176" height="40" rx="12" fill="url(#g-pot)"/><rect x="134" y="756" width="152" height="8" fill="#A9764A" opacity=".22"/>` +
    `<path d="M140 800 H280 L277 826 H143Z" fill="url(#g-ruban)"/>` + en(210, 812, noeud(78));

  /* ---------- Motifs complets (un motif = { w, h, d }) ---------- */

  // Boule de Noël… en agrume : le fruit pendu par un nœud de ruban
  const boule = (g, T) => { const r = alea(g); return { w: 140, h: 172, accroche: 42, d: peint(
    en(70, 110, agrume(r, 56, T)) + feuille(r, 74, 60, entre(r, -.5, -.1), 46, 'g-f2') + en(70, 46, noeud(74)), true) }; };
  // Étoile en papier (5 ou 8 branches)
  const etoilePapier = (n, tons) => ({ w: 160, h: 164, accroche: 12, d: peint(en(80, 86, etoile(76, n, tons[0], tons[1])), true) });
  // Tranche séchée pendue à sa ficelle
  const trancheSeche = (g, T) => ({ w: 120, h: 126, accroche: 14, d: peint(en(60, 66, seche(alea(g), 56, T)), true) });

  // Une cagette de marché pleine de fruits ; o.fruit(r, R) dessine un fruit, o.dessus(r) ce qui est posé dessus
  function cagette(g, o) {
    const r = alea(g);
    let fruits = '', lattes = '';
    [[58, 92, 40], [118, 78, 43], [182, 86, 41], [246, 94, 39], [88, 52, 37], [154, 40, 40], [216, 54, 36]]
      .forEach(([x, y, R]) => { fruits += en(x + entre(r, -5, 5), y + entre(r, -4, 4), o.fruit(r, R)); });
    [0, 1, 2].forEach(i => {
      const y = 104 + i * 43;
      lattes += `<rect x="14" y="${y}" width="292" height="36" rx="3" fill="url(#g-latte)"/>` +
        `<path d="M22 ${y + 12} C100 ${y + 8} 190 ${y + 16} 298 ${y + 11} M22 ${y + 25} C120 ${y + 28} 210 ${y + 21} 298 ${y + 26}" fill="none" stroke="#C39A5F" stroke-width="1.6" opacity=".55"/>`;
    });
    return { w: 320, h: 236, d: peint(
      `<rect x="20" y="84" width="280" height="26" rx="3" fill="#C9A26A"/>` + fruits +
      o.dessus(r) + feuille(r, 104, 52, -2.5, 54, 'g-f2') + feuille(r, 232, 66, -.5, 50, 'g-f1') +
      lattes +
      `<rect x="6" y="92" width="24" height="144" rx="4" fill="#DDB982"/><rect x="290" y="92" width="24" height="144" rx="4" fill="#CBA36A"/>` +
      `<g fill="#9C7743" opacity=".7"><circle cx="18" cy="122" r="2.6"/><circle cx="18" cy="165" r="2.6"/><circle cx="18" cy="208" r="2.6"/><circle cx="302" cy="122" r="2.6"/><circle cx="302" cy="165" r="2.6"/><circle cx="302" cy="208" r="2.6"/></g>`) };
  }

  /* Une couronne de fête autour de la bouteille (un motif de 540 × 580, troué au milieu).
     o = { fond    : la couleur de l'anneau de base,
           couches : [[combien, dessin(r, x, y, angle, L), L mini, L maxi, écart au cercle], …]
                     du dessous vers le dessus : le feuillage, qui suit le cercle en s'ébouriffant,
           garni   : [[position (en tours), type], …] ce qu'on glisse sous la dernière couche
                     (rien en haut ni en bas : c'est là que passe la bouteille),
           types   : { type: (r, x, y) => dessin },
           arc?    : [début, fin] en tours, pour ne garder qu'un morceau du cercle (0 = à droite,
                     .25 = en bas, .5 = à gauche, .75 = en haut) ; le feuillage s'affine aux deux bouts,
           noeuds? : [positions en tours] des nœuds de ruban (un seul, en bas à gauche, si on ne dit rien) } */
  function couronneDe(g, o) {
    const r = alea(g), C = 270, Rm = 186, arc = o.arc;
    const tour = ([n, dessin, lmin, lmax, large]) => {
      let s = '';
      for (let i = 0; i < n; i++) {
        const h = r(), p = (i + h) / n;                            // où on en est le long de la couronne (0 → 1)
        const t = arc ? (arc[0] + p * (arc[1] - arc[0])) * TAU : (i + h) * TAU / n;
        const fin = arc ? .5 + .5 * Math.sin(Math.PI * p) : 1;     // plus fin aux deux bouts d'un arc
        const d = Rm + entre(r, -large, large) * fin;
        const angle = t + Math.PI / 2 + entre(r, -.85, .5), L = entre(r, lmin, lmax) * (arc ? .62 + .38 * fin : 1);
        s += dessin(r, C + d * Math.cos(t), C + d * Math.sin(t), angle, L);
      }
      return s;
    };
    let garni = '';
    o.garni.forEach(([t, type]) => {
      const a = t * TAU, d = Rm + entre(r, -10, 10);
      garni += o.types[type](r, C + d * Math.cos(a), C + d * Math.sin(a));
    });
    const pt = t => [C + Rm * Math.cos(t * TAU), C + Rm * Math.sin(t * TAU)];
    const anneau = arc
      ? `<path d="M${pt(arc[0]).map(n1)} A${Rm} ${Rm} 0 ${arc[1] - arc[0] > .5 ? 1 : 0} 1 ${pt(arc[1]).map(n1)}" fill="none" stroke="${o.fond}" stroke-width="40" stroke-linecap="round"/>`
      : `<path transform="translate(${C} ${C})" d="${patate(r, Rm, .03, 14)}" fill="none" stroke="${o.fond}" stroke-width="56"/>`;
    const dessous = o.couches.slice(0, -1).map(c => tour(c)).join(''), dessus = tour(o.couches[o.couches.length - 1]);
    const noeuds = (o.noeuds || [.37]).map(t => en(pt(t)[0], pt(t)[1] + 6, noeud(128), ' rotate(8)')).join('');
    return { w: 540, h: 580, d: peint(anneau + dessous + garni + dessus + noeuds) };
  }

  // Une guirlande lumineuse tendue d'un mur à l'autre. Renvoie 3 motifs de même taille :
  // le fil avec ses ampoules, et deux calques de halos (une ampoule sur deux) qui scintillent en alternance.
  function guirlande(g, L, fleche, n) {
    const r = alea(g), H = fleche + 120, y0 = 26;
    const pt = t => [L * t, y0 + 4 * fleche * t * (1 - t)];        // parabole : le fil pend sous son poids
    let ampoules = '';
    const halos = ['', ''];
    for (let i = 0; i < n; i++) {
      const [x, y] = pt((i + .5 + entre(r, -.18, .18)) / n), penche = n1(entre(r, -14, 14));
      ampoules += `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${penche})">` +
        `<rect x="-4" y="0" width="8" height="10" rx="2" fill="#6A5A3C"/><ellipse cy="20" rx="8.5" ry="11.5" fill="#FFF9E3"/>` +
        `<ellipse cx="-2.5" cy="17" rx="3" ry="5" fill="#fff"/></g>` +
        `<circle cx="${n1(x)}" cy="${n1(y + 20)}" r="26" fill="url(#g-lueur)"/>`;
      halos[i % 2] += `<circle cx="${n1(x)}" cy="${n1(y + 20)}" r="${n1(entre(r, 62, 84))}" fill="url(#g-lueur)"/>`;
    }
    const fil = `<path d="M0 ${y0} Q${L / 2} ${y0 + 2 * fleche} ${L} ${y0}" fill="none" stroke="#5E5334" stroke-width="3.2" stroke-linecap="round"/>`;
    return { fil: { w: L, h: H, d: fil + ampoules }, halos: halos.map(d => ({ w: L, h: H, d })) };
  }

  // Une branche d'agrume peinte sur un mur : elle part de (x, y), dans la direction « angle »
  function branche(r, x, y, angle, long, ech, T) {
    const pas = long / 9, pts = [[x, y]];
    let a = angle, feuilles = '', fruits = '', rameaux = '';
    for (let i = 1; i <= 9; i++) {
      a += entre(r, -.2, .2);
      x += Math.cos(a) * pas; y += Math.sin(a) * pas;
      pts.push([x, y]);
      const nb = 1 + Math.floor(r() * 2);
      for (let k = 0; k < nb; k++) feuilles += feuille(r, x, y, a + (r() < .5 ? -1 : 1) * entre(r, .5, 1.25), entre(r, 74, 112) * ech);
      if (i > 2 && r() < .42) {
        const R = entre(r, 34, 44) * ech, fy = y + R + entre(r, 16, 34) * ech;
        fruits += `<path d="M${n1(x)} ${n1(y)} V${n1(fy - R)}" stroke="#8C6A3F" stroke-width="${n1(4 * ech)}"/>` + en(x, fy, agrume(r, R, T));
      }
      if ((i === 3 || i === 6) && long > 500) rameaux += branche(r, x, y, a + (r() < .5 ? -1 : 1) * entre(r, .6, .95), long * .42, ech * .86, T);
    }
    return rameaux + `<path d="${courbe(pts)}" fill="none" stroke="#8C6A3F" stroke-width="${n1(9 * ech)}" stroke-linecap="round"/>` + feuilles + fruits;
  }

  /* Un feston accroché au mur : une ficelle en guirlande, où alternent deux sortes d'objets.
     impair(r, x, y) et pair(r, x, y) dessinent l'objet pendu au bout du fil qui s'arrête en (x, y).
     pas = l'écart entre deux objets (105 si on ne dit rien). */
  function feston(r, x0, x1, y, fleche, impair, pair, pas) {
    const pt = t => [x0 + (x1 - x0) * t, y + 4 * fleche * t * (1 - t)];
    let s = `<path d="M${x0} ${y} Q${(x0 + x1) / 2} ${y + 2 * fleche} ${x1} ${y}" fill="none" stroke="#B9935A" stroke-width="4" stroke-linecap="round"/>`;
    const n = Math.round((x1 - x0) / (pas || 105));
    for (let i = 1; i < n; i++) {
      const [px, py] = pt(i / n), long = entre(r, 16, 40);
      s += `<path d="M${n1(px)} ${n1(py)} v${n1(long)}" stroke="#B9935A" stroke-width="2.5"/>`;
      s += (i % 2 ? impair : pair)(r, px, py + long);
    }
    return s + `<circle cx="${x0}" cy="${y}" r="7" fill="#8C6A3F"/><circle cx="${x1}" cy="${y}" r="7" fill="#8C6A3F"/>`;
  }
  /* Le même fil, tendu en travers de la salle d'un mur à l'autre (un motif de la largeur de la salle).
     haut = de combien pend le plus long des objets accrochés. */
  const filTendu = (g, L, fleche, haut, impair, pair, pas) =>
    ({ w: L, h: fleche + haut + 30, d: peint(feston(alea(g), 0, L, 12, fleche, impair, pair, pas), true) });
  // pour un feston : une étoile en papier, tirée au hasard (crème ou dorée, 5 ou 8 branches)
  const etoileAuHasard = (r, x, y) => {
    const tons = r() < .5 ? PAPIER : OR;
    return en(x, y + 30, etoile(entre(r, 28, 36), r() < .5 ? 5 : 8, tons[0], tons[1]), ` rotate(${n1(entre(r, -18, 18))})`);
  };
  // La lumière chaude d'une guirlande, là où elle touche le mur
  const lueurMur = (x, y, R) => `<circle cx="${x}" cy="${y}" r="${R}" fill="url(#g-lueur)" opacity=".55"/>`;

  /* ---------- Les matières : de quoi sont faits les murs et le sol ----------
     Un mur d'une seule couleur bien lisse fait « image d'ordinateur ». Ici un mur a
     DEUX matières : en haut un enduit passé à la main (des zones plus claires, d'autres
     plus foncées, un grain fin), en bas un soubassement en planches avec sa baguette.
     Tout ça est peint une seule fois dans l'image du mur : zéro coût pendant le scroll. */
  // couleur « r v b » (0 à 1) + transparence tirée d'un bruit : c'est ce qui fait les nuages
  const voile = (id, freq, octaves, g, rvb, pente, seuil) =>
    `<filter id="${id}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB">` +
    `<feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${octaves}" seed="${g}"/>` +
    `<feColorMatrix type="matrix" values="0 0 0 0 ${rvb[0]}  0 0 0 0 ${rvb[1]}  0 0 0 0 ${rvb[2]}  ${pente} 0 0 0 ${seuil}"/></filter>`;

  /* RÈGLE pour toutes les matières : aucun détail fin dans le sens de la marche.
     Pourquoi : un mur latéral ou un sol se regarde en enfilade, le navigateur l'écrase donc
     dans ce sens-là (au fond de la salle, jusqu'à 6 pixels du dessin pour 1 pixel d'écran)
     et, contrairement à un moteur 3D, il ne fait pas la moyenne : il en pioche un seul.
     Un détail plus fin qu'un pixel d'écran apparaît donc une image sur deux dès que la
     caméra bouge, et la matière « grouille » pendant le scroll. On ne dessine que des
     détails couchés (passes d'enduit, planches, lames) : ils filent vers la porte et
     restent stables. */

  // L'enduit : fonce / clair = les deux teintes qui viennent nuancer la couleur du mur ;
  // brosse = la force des traces de brosse (sur un mur foncé, elles se voient vite trop)
  function enduit(L, H, g, fonce, clair, brosse) {
    const mur = `width="${L}" height="${H}"`;
    return '<defs>' +
      voile('e-ombres', '.0032 .0055', 4, g, fonce, 3.2, -1.6) +          // grandes zones plus foncées
      voile('e-clairs', '.0045 .0036', 4, g + 9, clair, -3.2, 1.5) +      // grandes zones plus claires
      voile('e-passes', '.0016 .03', 3, g + 4, fonce, 2.6, -1.3) +        // les passes de la taloche, à l'horizontale
      voile('e-brosse', '.008 .085', 1, g + 2, fonce, 2, -.9) + '</defs>' +   // les traces de brosse : fines en hauteur, longues dans le sens du mur
      `<rect ${mur} filter="url(#e-ombres)" opacity=".34"/><rect ${mur} filter="url(#e-clairs)" opacity=".4"/>` +
      `<rect ${mur} filter="url(#e-passes)" opacity=".16"/><rect ${mur} filter="url(#e-brosse)" opacity="${brosse || .2}"/>`;
  }

  /* Le soubassement : des rangs de planches couchées, toutes un peu différentes, sous une baguette.
     (couchées et non debout : leurs joints filent vers la porte au lieu de clignoter au loin)
     B = le bois : ses deux teintes (haut / bas), son reflet clair, son ombre, ses veines, sa baguette. */
  const BOIS_MIEL = { haut: '#D9A75A', bas: '#C38C45', clair: '#FFF3D6', sombre: '#5A3A10', veines: [.38, .23, .05], baguette: '#E2B56B', rangs: 3 };
  function soubassement(L, H, g, haut, bois) {
    const B = Object.assign({}, BOIS_MIEL, bois);
    const r = alea(g), y0 = H - haut, zone = `y="${y0}" width="${L}" height="${haut}"`;
    const rangs = B.rangs, hr = haut / rangs;
    let planches = '';
    for (let k = 0; k < rangs; k++) {
      const y = y0 + k * hr;
      for (let x = -entre(r, 0, 500); x < L;) {
        // deux planches bout à bout se distinguent par leur teinte, sans trait entre elles
        const w = entre(r, 520, 980), ton = entre(r, -1, 1);
        planches += `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(hr)}" fill="${ton > 0 ? B.clair : B.sombre}" opacity="${(Math.abs(ton) * .14).toFixed(3)}"/>`;
        x += w;
      }
      // le joint creux entre deux rangs : une ombre assez large pour rester visible de loin, puis l'arête éclairée
      if (k) planches += `<rect y="${n1(y - 3.5)}" width="${L}" height="7" fill="${B.sombre}" opacity=".3"/><rect y="${n1(y + 3.5)}" width="${L}" height="4" fill="${B.clair}" opacity=".26"/>`;
    }
    return `<defs><linearGradient id="g-lambris" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${B.haut}"/><stop offset="1" stop-color="${B.bas}"/></linearGradient>` +
      voile('veines', '.0024 .05', 2, g, B.veines, 2.6, -1.1) + '</defs>' +     // le fil du bois, dans la longueur des planches
      `<rect ${zone} fill="url(#g-lambris)"/><rect ${zone} filter="url(#veines)" opacity=".5"/>` + planches +
      // la baguette : un dessus éclairé, une ombre portée dessous
      `<rect y="${y0 + 8}" width="${L}" height="9" fill="${B.sombre}" opacity=".3"/>` +
      `<rect y="${y0 - 16}" width="${L}" height="26" fill="${B.baguette}"/><rect y="${y0 - 16}" width="${L}" height="6" fill="${B.clair}" opacity=".5"/>`;
  }

  /* Le parquet : des lames dans le sens de la marche, peintes par-dessus le sol clair de la salle.
     bois = { teinte : la couleur du bois (plus elle est transparente, plus le sol de la salle
              et sa flaque de lumière se voient à travers),
              clair / sombre : les deux écarts de teinte d'une lame à l'autre (« r,v,b »),
              veine, joint, arete : les traits }. */
  const PARQUET_CHENE = { teinte: 'rgba(190,132,58,.3)', clair: '255,246,222', sombre: '120,74,20', veine: 'rgba(120,74,20,.06)', joint: 'rgba(96,58,14,.24)', arete: 'rgba(255,250,235,.16)' };
  function parquet(ctx, g, e, bois) {
    const B = Object.assign({}, PARQUET_CHENE, bois);
    // (w, h = la taille du dessin : celle de l'image divisée par l'échelle à laquelle on la peint,
    //  car sur un petit écran l'image du sol est plus petite que le dessin : voir FIN dans galerie.js)
    const ech = ctx.getTransform(), w = ctx.canvas.width / (ech.a || 1), h = ctx.canvas.height / (ech.d || 1);
    const r = alea(g), lame = 150 * e;
    ctx.fillStyle = B.teinte; ctx.fillRect(0, 0, w, h);
    ctx.lineWidth = 2.2; ctx.lineCap = 'round';
    for (let x = -entre(r, 0, lame); x < w; x += lame) {
      for (let y = -entre(r, 0, 900) * e; y < h;) {
        const long = entre(r, 700, 1300) * e, ton = entre(r, -1, 1);
        // chaque lame a sa teinte : c'est elle qui marque le bout de la lame (un trait en
        // travers serait écrasé par la perspective et clignoterait au fond de la salle)…
        ctx.fillStyle = ton > 0 ? `rgba(${B.clair},${(ton * .2).toFixed(3)})` : `rgba(${B.sombre},${(-ton * .16).toFixed(3)})`;
        ctx.fillRect(x, y, lame, long);
        // … et ses veines, larges et discrètes
        ctx.strokeStyle = B.veine;
        for (let k = 0; k < 3; k++) {
          const vx = x + entre(r, .12, .88) * lame;
          ctx.beginPath(); ctx.moveTo(vx, y + entre(r, 0, .3) * long);
          ctx.bezierCurveTo(vx + entre(r, -4, 4), y + long * .4, vx + entre(r, -4, 4), y + long * .7, vx + entre(r, -3, 3), y + long * entre(r, .75, 1));
          ctx.stroke();
        }
        y += long;
      }
      ctx.fillStyle = B.joint; ctx.fillRect(x - 1.1, 0, 2.2, h);     // le joint entre deux lames
      ctx.fillStyle = B.arete; ctx.fillRect(x + 1.1, 0, 1.5, h);     // son arête éclairée
    }
  }
  // Une tache ovale floue peinte sur le sol (l'ombre d'un objet, une flaque de lumière).
  // (cx, cy) = son centre et (rx, ry) = ses rayons, en pixels du dessin ; rvb = « r,v,b »
  function tacheSol(ctx, cx, cy, rx, ry, rvb, force) {
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(${rvb},${force})`); g.addColorStop(1, `rgba(${rvb},0)`);
    ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }
  // Des confettis par terre, de plus en plus serrés quand on s'approche du point (x, z) du décor
  function confettis(ctx, p, r, n, x, z, rayon, couleurs) {
    for (let i = 0; i < n; i++) {
      const a = r() * TAU, d = Math.pow(r(), 1.5) * rayon;
      ctx.globalAlpha = entre(r, .5, .95);
      ctx.fillStyle = choix(r, couleurs);
      ctx.beginPath();
      ctx.ellipse(p.X(x + Math.cos(a) * d), p.Z(z + Math.sin(a) * d * .9), entre(r, 2.2, 4.6), entre(r, 1.4, 3), r() * TAU, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  /* ========================================================================
     LE PLAN D'UNE SALLE
     Chaque salle a SA composition : ce qui est posé par terre, accroché ou tendu
     n'est pas au même endroit d'une salle à l'autre (sinon on a l'impression de
     revoir la même pièce avec d'autres objets). Le plan ci-dessous donne seulement
     les valeurs de départ ; chaque fichier de salle écrit le sien.

     Le placement suit quatre règles (à garder en tête si tu déplaces quelque chose) :
     1. tout se voit en entier : rien n'est caché par le cartel, par un autre élément
        ou par le logo et le menu, ni coupé par le bord quand on est devant la bouteille ;
     2. l'allée reste libre : rien par terre ni au plafond là où la caméra passe ;
     3. rien ne passe devant la bouteille, la porte ou l'enseigne ;
     4. chaque zone de l'image n'a qu'UN élément.

     Ce qu'on voit, et d'où (ça aide à choisir une place) :
     - devant la bouteille, on voit son mur à partir de u ≈ 1600, le sol à côté du socle
       (s ≈ 760, u ≈ 1620) et le coin derrière lui (s ≈ 740, u ≈ 1950), le mur du fond,
       le plafond. Le mur d'en face est hors champ, et le cartel couvre le sol de ce côté ;
     - en entrant, on voit les deux murs à partir de u ≈ 1200, et le sol des deux côtés.
       Du côté opposé à la bouteille, ne dépasse pas u ≈ 1150 par terre et u ≈ 1500 sur le
       mur (1200 pour le milieu du tableau, 1100 s'il est du côté de la bouteille) : au-delà,
       l'objet resterait coupé au bord de l'image une fois arrêté devant la bouteille (la
       caméra recule dans une fenêtre basse, et la souris fait tourner la tête).

     Dans un plan : u = distance depuis l'entrée de la salle, s = écart par rapport à
     l'allée (+ = du côté de la bouteille).
     ======================================================================== */
  const PLAN = {
    lumieres: [   // guirlandes lumineuses : [u, hauteur d'accroche, flèche (de combien le fil pend), nombre d'ampoules]
      [560, -650, 200, 15], [1060, -655, 235, 16], [1610, -682, 180, 15], [2140, -702, 86, 14]],
    fils: [],                         // d'autres fils tendus en travers : [u, hauteur d'accroche, flèche, lequel (voir « fils » de la recette)]
    parTerre: [],                     // [quoi, s, u, largeur, tirage] : « quoi » = un des objets de la recette ;
                                      // tirage = un nombre au choix, deux tirages différents donnent deux objets un peu différents
    tableau: [1200, -1],              // [u, sur quel mur : -1 = en face de la bouteille, +1 = de son côté]
    lambris: 200,                     // hauteur du soubassement en bois (200 = celle du socle : les deux s'alignent)
    centre: [440, 24, 70],            // ce qui entoure la bouteille : [largeur, de combien ça descend par rapport au milieu
                                      // de la bouteille, de combien c'est reculé derrière elle]
    pendus: [     // [s, u, hauteur du bas, type, largeur, (place sur écran étroit : [s, u, hauteur du bas])]
      // les deux premiers : on passe dessous en entrant (ils sortent de l'image entre le menu et les boutons)
      [-430, 1000, -520, 'etoile5', 130], [-400, 1280, -500, 'seche', 104],
      // le dernier reste visible devant la bouteille, au-dessus du cartel
      [-800, 2100, -320, 'boule', 120, [760, 1700, -60]]],
  };
  /* Sur un écran étroit, le cartel est en bas de l'écran et la caméra regarde la bouteille
     de face : on ne voit plus l'autre côté de la salle. Une suspension peut donc donner une
     deuxième place, du côté de l'arche, là où on regarde. (Et ce qui est posé par terre près
     du socle, que le cartel couperait en deux, s'efface le temps de l'arrêt : c'est la classe
     « au-sol » du CSS.) */
  const versionEtroite = plan => Object.assign({}, plan, {
    pendus: plan.pendus.map(p => p[5] ? [p[5][0], p[5][1], p[5][2], p[3], p[4]] : p),
  });
  // un objet posé au-delà de cette distance se voit de près, devant la bouteille
  const PRES_DU_SOCLE = 1350;

  /* Fabrique l'univers d'une salle à partir de sa « recette » :
     o = {
       graine   : un nombre propre à la salle (il décale tous les tirages au hasard)
       plan     : les lignes du plan que la salle écrit elle-même (voir PLAN)
       bulles   : { n, d, t } les bulles autour de la bouteille
       murs     : { fonce, clair : les deux nuances de l'enduit, brosse? : force des traces de brosse,
                    bois : le soubassement, plinthe }
       sol      : { bois : le parquet, lumiere? : flaque de lumière repeinte sur un parquet foncé,
                    ombre : « r,v,b » des ombres, confettis : [couleurs], semis?(ctx, p, r) }
       centre(g) : ce qui entoure la bouteille (une couronne, une guirlande sur l'arche…)
       objets   : { nom: g => motif } ce qu'on peut poser par terre
       pendus   : { type: g => motif } ce qui pend du plafond
       fils?    : { nom: (g, largeur, flèche) => motif } ce qu'on tend d'un mur à l'autre
       fresque(r) : ce qui est peint sur le mur du côté de la bouteille
       festons(r) : ce qui est accroché au mur d'en face
       tableau(r) : la nature morte du tableau (un dessin de 316 × 436)
     } */
  function salleDecoree(o) {
    const g0 = o.graine || 0;
    const plan = Object.assign({}, PLAN, o.plan), etroit = versionEtroite(plan);
    const planPour = e => e ? etroit : plan;
    // de quoi sont faits les murs : un enduit nuancé, un soubassement en planches
    // (l'enduit s'arrête où commence le bois : inutile de calculer des nuages cachés derrière les planches)
    const platre = (L, H, g) => enduit(L, H - plan.lambris, g, o.murs.fonce, o.murs.clair, o.murs.brosse);
    const bois = (L, H, g) => soubassement(L, H, g, plan.lambris, o.murs.bois);
    const lueurs = () => plan.lumieres.map(([u, y]) => lueurMur(u, y + 730, 330)).join('');
    const L = 2600, H = 1150;     // un mur latéral, en px du décor (le mur du fond fait 1800 de large)

    return {
      bulles: o.bulles,
      // la couleur de la plinthe (galerie.js la peint en dernier, par-dessus le soubassement)
      plinthe: o.murs.plinthe,

      // Au sol : le parquet, l'ombre de ce qui est posé, et des confettis (plus nombreux près de la bouteille)
      sol(ctx, p) {
        const r = alea(21 + g0), e = p.e, P = planPour(p.etroit), S = o.sol;
        parquet(ctx, 5 + g0, e, S.bois);
        if (S.lumiere) tacheSol(ctx, p.X(p.st.x), p.Z(p.st.z), 760 * e, 900 * e, S.lumiere, .5);
        const ombre = (s, u, rx, ry, force) => tacheSol(ctx, p.X(p.c * s), p.Z(p.zf - u), rx * e, ry * e, S.ombre, force);
        // (une ombre un peu plus large et plus marquée pour ce qu'on voit de près)
        P.parTerre.forEach(([, s, u, larg]) => u > PRES_DU_SOCLE ? ombre(s, u, larg * .68, larg * .25, .34) : ombre(s, u, larg * .5, larg * .2, .3));
        confettis(ctx, p, r, 190, p.st.x, p.st.z, 1350, S.confettis);
        if (S.semis) S.semis(ctx, p, r);
      },

      // Mur du côté de la bouteille : UNE fresque peinte à même le mur. Elle descend du haut
      // du mur et s'arrête avant l'arche : devant la bouteille, on la voit entrer par le coin
      // de l'image et pointer vers elle.
      murStation() {
        const r = alea(7 + g0);
        return { w: L, h: H, fond: platre(L, H, 3 + g0), d: bois(L, H, 3 + g0) + lueurs() +
          `<g opacity=".62" filter="url(#peint)">${o.fresque(r)}</g>` };
      },

      // Mur d'en face : des festons accrochés à des clous
      murFace() {
        const r = alea(15 + g0);
        return { w: L, h: H, fond: platre(L, H, 14 + g0), d: bois(L, H, 14 + g0) + lueurs() +
          `<g filter="url(#porte)">${peint(o.festons(r))}</g>` };
      },

      // Mur du fond : la même matière, et la lumière des guirlandes dans les angles. Rien d'autre :
      // il porte déjà la porte et l'enseigne, et c'est devant lui qu'on regarde la bouteille.
      murFond() {
        return { w: 1800, h: H, fond: platre(1800, H, 27 + g0), d: bois(1800, H, 27 + g0) + lueurMur(0, 40, 380) + lueurMur(1800, 40, 380) };
      },

      decor(D) {
        const G = D.G, c = D.c, st = D.st, P = planPour(D.etroit);
        const z = u => D.zf - u;          // u = distance depuis l'entrée de la salle
        const x = s => c * s;             // s > 0 = du côté de la bouteille

        // 1. Autour de la bouteille : une lumière chaude dans l'arche, puis ce qui l'entoure
        //    (ça fait à peu près la largeur de l'arche : plus grand, ça mordait sur la porte).
        D.halo(`<defs>${LUEUR}</defs><circle r="230" fill="url(#g-lueur)"/>`, 230);
        D.plan(o.centre(5 + g0), { larg: P.centre[0], x: st.x, y: st.y + P.centre[1], z: st.z - P.centre[2], k: 2 });

        // 2. Les guirlandes lumineuses, d'un mur à l'autre. Les halos sont deux calques
        //    très légers (peu de pixels) qui scintillent en alternance.
        P.lumieres.forEach(([u, y, fleche, n], i) => {
          const gl = guirlande(40 + g0 + i, G.W, fleche, n), h = fleche + 120;
          gl.halos.forEach((m, j) => D.plan(m, { larg: G.W, x: 0, y: y - 26 + h / 2, z: z(u) - 1, k: .4, classe: 'lueur lueur--' + (j + 1) }));
          D.plan(gl.fil, { larg: G.W, x: 0, y: y - 26 + h / 2, z: z(u), k: 1 });
        });
        //    … et les autres fils tendus en travers (des bouquets qui sèchent, des tranches d'orange)
        P.fils.forEach(([u, y, fleche, lequel], i) => {
          const m = o.fils[lequel](50 + g0 + i, G.W, fleche);
          D.plan(m, { larg: G.W, x: 0, y: y - 12 + m.h / 2, z: z(u), k: 1 });
        });

        // 3. Ce qui pend du plafond
        P.pendus.forEach(([s, u, bas, type, larg], i) => D.pendre(o.pendus[type](60 + g0 + i), { x: x(s), z: z(u), bas, larg }));

        // 4. Par terre. Ce qui est près du socle se voit de près : son image est plus fine.
        P.parTerre.forEach(([quoi, s, u, larg, tirage]) => {
          const pres = u > PRES_DU_SOCLE;
          D.poser(o.objets[quoi](tirage + g0), { x: x(s), z: z(u), larg, k: pres ? 2 : 1.3, classe: pres ? 'au-sol' : '' });
        });

        // 5. Sur un mur : une nature morte avec les deux ingrédients, dans un cadre.
        //    (La phrase de la bouteille n'est pas répétée en tableau : elle est déjà
        //    sur l'étiquette et sur le cartel.)
        D.cadre(c * P.tableau[1], z(P.tableau[0]), '<div class="cadre__art art-nature"></div>').firstElementChild
          .appendChild(D.dessin({ w: 316, h: 436, d: o.tableau(alea(17 + g0)) }, 316));
      },
    };
  }

  O.univers = O.univers || {};
  // Tout ce que les fichiers des salles ont le droit d'utiliser
  O.atelier = {
    TAU, n1, pol, en, degres, alea, entre, choix, courbe, patate, peint, LUEUR,
    defs: texte => { degrades.push(texte); },      // une salle ajoute ses dégradés de couleurs
    feuille, YUZU, agrume, seche, coupe, etoile, PAPIER, OR, noeud, POT,
    boule, etoilePapier, trancheSeche, cagette, couronneDe, guirlande, branche, feston, filTendu, etoileAuHasard, lueurMur,
    enduit, soubassement, parquet, tacheSol, confettis, salleDecoree,
  };
})();

/* ==========================================================================
   ORIA — salle-2-sapin.js
   SALLE II — Plat · bourgeon de sapin & romarin · « Le sapin, mais dans ton verre. »
   L'idée : un chalet le soir du réveillon. Des murs vert sapin, du bois foncé,
   un petit sapin décoré à l'entrée, un panier de pommes de pin près du socle,
   et la bouteille au milieu d'une couronne de sapin et de romarin.
   (Les outils viennent de univers.js, qui explique aussi le plan d'une salle.)
   ========================================================================== */
(function () {
  'use strict';
  const O = window.Oria, A = O.atelier;
  const { TAU, n1, en, degres, alea, entre, choix, peint, etoile, PAPIER, OR, noeud, POT,
    etoilePapier, couronneDe, feston, etoileAuHasard, salleDecoree } = A;

  A.defs(`<linearGradient id="g-osier" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E0BC86"/><stop offset="1" stop-color="#B98A52"/></linearGradient>`);

  // Les aiguilles : trois verts (ombre, vert sapin, lumière). CLAIRS = pour ce qui passe devant.
  const VERTS = ['#17523B', '#257153', '#4E9C72'], CLAIRS = ['#257153', '#3F8F68', '#7CC492'];

  /* Un rameau de sapin : une tige et des aiguilles couchées vers l'avant des deux côtés,
     de plus en plus courtes vers la pointe, avec son bourgeon vert tendre au bout.
     ech = la taille des aiguilles (1 = normales ; plus pour une fresque vue de loin). */
  function rameau(r, x, y, angle, L, tons, ech) {
    tons = tons || VERTS; ech = ech || 1;
    const n = Math.max(6, Math.round(L / (6.5 * ech))), la = Math.min(30 * ech, L * .26), pli = entre(r, -.13, .13) * L;
    const d = ['', '', ''];
    for (let i = 1; i <= n; i++) {
      const t = i / n, px = L * t, py = pli * t * t, long = la * (1 - .5 * t);
      for (let cote = -1; cote <= 1; cote += 2) {
        const a = cote * entre(r, .7, 1.05), l = long * entre(r, .8, 1.15), q = r();
        d[q < .42 ? 0 : q < .84 ? 1 : 2] += `M${n1(px)} ${n1(py)}l${n1(l * Math.cos(a))} ${n1(l * Math.sin(a))}`;
      }
    }
    const ep = n1(Math.max(2, la * .19));
    return `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${degres(angle)})" fill="none" stroke-linecap="round">` +
      `<path d="M0 0 Q${n1(L * .5)} 0 ${n1(L)} ${n1(pli)}" stroke="#6E5230" stroke-width="${n1(ep * .9)}"/>` +
      d.map((dd, i) => `<path d="${dd}" stroke="${tons[i]}" stroke-width="${ep}"/>`).join('') +
      `<circle cx="${n1(L + ep * .6)}" cy="${n1(pli)}" r="${n1(ep * 1.25)}" fill="#C4E391"/></g>`;
  }

  // Une branche de sapin : un rameau, et d'autres rameaux qui en partent de chaque côté
  function brancheSapin(r, x, y, angle, L, tons, ech) {
    const n = Math.max(3, Math.round(L / (52 * (ech || 1))));
    let s = '';
    for (let i = 1; i < n; i++) {
      const t = i / n, lr = L * .36 * (1 - .6 * t), cote = i % 2 ? 1 : -1;
      s += rameau(r, L * t, 0, cote * entre(r, .55, .8), lr * entre(r, .85, 1.1), tons, ech) +
        rameau(r, L * (t - .5 / n), 0, -cote * entre(r, .55, .8), lr * entre(r, .8, 1.05), tons, ech);
    }
    return `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${degres(angle)})">${s}</g>` + rameau(r, x, y, angle, L, tons, ech);
  }

  // Une jeune pousse : le « bourgeon de sapin », ce plumeau vert tendre qui sort au bout des branches
  function pousse(r, x, y, angle, L) {
    const d = ['', ''];
    for (let i = 0; i < 30; i++) {
      const t = r(), a = entre(r, -.62, .62) * (1 - .35 * t), l = L * (.55 - .25 * t) * entre(r, .8, 1.15);
      d[i % 2] += `M${n1(L * .5 * t)} 0l${n1(l * Math.cos(a))} ${n1(l * Math.sin(a))}`;
    }
    return `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${degres(angle)})" fill="none" stroke-linecap="round" stroke-width="${n1(L * .075)}">` +
      `<path d="${d[0]}" stroke="#93C464"/><path d="${d[1]}" stroke="#CDEB9C"/>` +
      `<ellipse rx="${n1(L * .1)}" ry="${n1(L * .12)}" fill="#A9753C" stroke="none"/></g>`;
  }

  // Une pomme de pin, la queue en haut : des rangs d'écailles qui se recouvrent comme des tuiles
  const BRUNS = ['#8C5A30', '#9D6A3A', '#7A4C26'];
  function pommeDePin(r, R) {
    const H = R * 2.7, rangs = 8;
    // sa demi-largeur, de la queue (t = 0) à la pointe (t = 1) : ventrue en haut, plus fine en bas
    const demi = t => R * Math.pow(Math.sin(Math.PI * (.12 + .8 * t)), .7) * (1.1 - .28 * t);
    let s = `<ellipse rx="${n1(R * .84)}" ry="${n1(H * .46)}" fill="#553216"/>`;
    for (let k = rangs - 1; k >= 0; k--) {          // de la pointe vers la queue : les écailles du haut recouvrent celles du bas
      const t = (k + .5) / rangs, y = -H / 2 + H * t, hw = demi(t);
      const nb = Math.max(1, Math.round(hw / (R * .34))) + (k % 2), w = hw * 2 / nb * .66, h = H / rangs * 1.3;
      for (let j = 0; j < nb; j++) {
        const x = -hw + hw * 2 * (j + .5) / nb + entre(r, -.04, .04) * R;
        s += `<path d="M${n1(x - w)} ${n1(y)} Q${n1(x - w)} ${n1(y + h * .8)} ${n1(x)} ${n1(y + h)} Q${n1(x + w)} ${n1(y + h * .8)} ${n1(x + w)} ${n1(y)} Q${n1(x)} ${n1(y - h * .45)} ${n1(x - w)} ${n1(y)}Z" fill="${choix(r, BRUNS)}"/>` +
          `<path d="M${n1(x - w * .6)} ${n1(y + h * .66)} Q${n1(x)} ${n1(y + h * 1.02)} ${n1(x + w * .6)} ${n1(y + h * .66)}" fill="none" stroke="#DDB27C" stroke-width="${n1(R * .07)}" stroke-linecap="round" opacity=".85"/>`;
      }
    }
    return s + `<rect x="${n1(-R * .09)}" y="${n1(-H / 2 - R * .28)}" width="${n1(R * .18)}" height="${n1(R * .4)}" rx="${n1(R * .06)}" fill="#6E4A26"/>`;
  }

  // Un brin de romarin : une tige droite, de petites feuilles étroites relevées vers la pointe,
  // gris-vert dessus, presque blanches dessous ; fleurs = quelques fleurs bleu pâle ;
  // tons = ses deux couleurs (ARGENT pour le dessiner sur le mur vert, où il doit rester lisible)
  const ROMARIN = ['#7FA98C', '#BFD6BE'], ARGENT = ['#B4D6BD', '#EAF4E6'];
  function romarin(r, x, y, angle, L, ech, fleurs, tons) {
    ech = ech || 1; tons = tons || ROMARIN;
    const n = Math.max(6, Math.round(L / (9 * ech))), pli = entre(r, -.1, .1) * L, la = 20 * ech;
    let dessus = '', dessous = '', f = '';
    for (let i = 1; i <= n; i++) {
      const t = i / n, px = L * t, py = pli * t * t;
      for (let cote = -1; cote <= 1; cote += 2) {
        const a = cote * entre(r, .3, .75), l = la * (1 - .4 * t) * entre(r, .75, 1.2);
        const trait = `M${n1(px)} ${n1(py)}l${n1(l * Math.cos(a))} ${n1(l * Math.sin(a))}`;
        if (r() < .3) dessous += trait; else dessus += trait;
      }
      if (fleurs && t > .4 && r() < .34) {
        const fx = n1(px + entre(r, -4, 4) * ech), fy = n1(py + (r() < .5 ? -1 : 1) * entre(r, 5, 9) * ech);
        f += `<circle cx="${fx}" cy="${fy}" r="${n1(3.6 * ech)}" fill="#C9BBF4"/><circle cx="${fx}" cy="${fy}" r="${n1(1.4 * ech)}" fill="#F3EEFF"/>`;
      }
    }
    return `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${degres(angle)})" fill="none" stroke-linecap="round">` +
      `<path d="M0 0 Q${n1(L * .5)} 0 ${n1(L)} ${n1(pli)}" stroke="#7B6B48" stroke-width="${n1(2.4 * ech)}"/>` +
      `<path d="${dessous}" stroke="${tons[1]}" stroke-width="${n1(3.4 * ech)}"/><path d="${dessus}" stroke="${tons[0]}" stroke-width="${n1(3.4 * ech)}"/>${f}</g>`;
  }

  /* ---------- Les grands motifs de la salle ---------- */

  // Le sapin en pot, à l'entrée : onze étages de rameaux, une étoile en haut, quelques lumières
  function sapinEnPot(g) {
    const r = alea(g), cx = 210, haut = 120, bas = 700, etages = 11;
    const large = t => 178 * (1 - t) + 22;           // demi-largeur de l'arbre, du bas (t = 0) au sommet (t = 1)
    let branches = '', deco = '';
    for (let k = 0; k < etages; k++) {               // du bas vers le haut : chaque étage recouvre celui du dessous
      const t = k / (etages - 1), y = bas - t * (bas - haut), nb = Math.round(5 + 7 * (1 - t));
      for (let j = 0; j < nb; j++) {
        const cote = (j + r()) / nb * 2 - 1;         // de -1 (tout à gauche) à +1 (tout à droite)
        // sur les côtés la branche part presque à l'horizontale ; au milieu elle vient vers nous, on la voit donc plus courte
        branches += rameau(r, cx + cote * 10, y - 40 * (1 - t) - 12, Math.PI / 2 - cote * 1.22, large(t) * (.3 + .7 * Math.abs(cote)) * entre(r, .85, 1.12));
      }
    }
    const dans = () => { const t = entre(r, .06, .9), cote = entre(r, -.8, .8); return [cx + cote * large(t) * .82, bas - t * (bas - haut) + entre(r, -10, 10)]; };
    for (let i = 0; i < 13; i++) { const [x, y] = dans(); deco += `<circle cx="${n1(x)}" cy="${n1(y)}" r="17" fill="url(#g-lueur)"/><circle cx="${n1(x)}" cy="${n1(y)}" r="4.4" fill="#FFF6D2"/>`; }
    for (let i = 0; i < 6; i++) { const [x, y] = dans(), tons = i % 2 ? PAPIER : OR; deco += en(x, y, etoile(entre(r, 13, 17), 5, tons[0], tons[1]), ` rotate(${n1(entre(r, -20, 20))})`); }
    return { w: 420, h: 900, d: peint(POT + `<rect x="199" y="688" width="22" height="36" fill="#6E4A26"/>` +
      `<path d="M210 112 L346 688 Q210 716 74 688Z" fill="#17523B"/>` + branches + rameau(r, cx, 132, -Math.PI / 2, 62) + deco +
      en(cx, 60, etoile(33, 5, OR[0], OR[1]), ' rotate(-6)')) };
  }

  // Le panier, près du socle : de l'osier tressé, des pommes de pin, du sapin et un bouquet de romarin
  function panier(g) {
    const r = alea(g), corps = 'M30 112 H290 L268 238 Q264 254 246 254 H74 Q56 254 52 238Z';
    let osier = '', dedans = '';
    for (let k = 0; k < 8; k++) {                    // les rangs d'osier : de petits arcs, décalés un rang sur deux
      const y = 130 + k * 16;
      for (let x = 16 + (k % 2) * 15; x < 300; x += 30) osier += `M${x} ${y}q15 -10 30 0`;
    }
    [[-2.5, 118], [-2.1, 112], [-1.25, 92]].forEach(([a, L]) => { dedans += rameau(r, 112, 114, a + entre(r, -.08, .08), L); });
    for (let i = 0; i < 5; i++) dedans += romarin(r, 214, 116, -1.36 + i * .15 + entre(r, -.04, .04), entre(r, 88, 108), 1.15);
    dedans += en(94, 90, pommeDePin(r, 27), ' rotate(-24)') + en(160, 76, pommeDePin(r, 30), ' rotate(14)') + en(218, 96, pommeDePin(r, 25), ' rotate(50)');
    const anse = 'M62 118 C62 -24 258 -24 258 118';
    return { w: 320, h: 256, d: peint(
      `<path d="${anse}" fill="none" stroke="#B88A52" stroke-width="13" stroke-linecap="round"/><path d="${anse}" fill="none" stroke="#E0BC86" stroke-width="4" stroke-dasharray="10 9"/>` +
      dedans + `<clipPath id="c-panier"><path d="${corps}"/></clipPath><path d="${corps}" fill="url(#g-osier)"/>` +
      `<g clip-path="url(#c-panier)"><path d="${osier}" fill="none" stroke="#9C7038" stroke-width="3.4" stroke-linecap="round" opacity=".7"/><rect x="30" y="228" width="260" height="28" fill="#6B4514" opacity=".16"/></g>` +
      `<rect x="22" y="102" width="276" height="22" rx="11" fill="#CFA468"/><path d="M34 113 h252" stroke="#A67C44" stroke-width="2.5" stroke-dasharray="14 8" opacity=".7"/>` +
      en(252, 112, noeud(60))) };
  }

  // Au-dessus de la bouteille : une guirlande de sapin posée sur le haut de l'arche, comme au-dessus
  // d'une porte. Un nœud au milieu, une pomme de pin qui pend à chaque bout.
  const guirlandeArche = g => couronneDe(g, {
    fond: '#17523B',
    arc: [.56, .94],
    couches: [
      [34, (r, x, y, a, L) => rameau(r, x, y, a, L), 78, 110, 26],
      [12, (r, x, y, a, L) => romarin(r, x, y, a, L, 1.15), 70, 96, 28],
      [20, (r, x, y, a, L) => rameau(r, x, y, a, L, CLAIRS), 56, 80, 20]],
    garni: [[.56, 'h'], [.94, 'h'], [.61, 'p'], [.665, 'b'], [.705, 'e'], [.795, 'e'], [.835, 'b'], [.89, 'p']],
    noeuds: [.75],
    types: {
      p: (r, x, y) => `<ellipse cx="${n1(x + 5)}" cy="${n1(y + 8)}" rx="27" ry="31" fill="#0F3A29" opacity=".35"/>` + en(x, y, pommeDePin(r, entre(r, 21, 25)), ` rotate(${n1(entre(r, -50, 50))})`),
      b: (r, x, y) => pousse(r, x, y, Math.atan2(y - 270, x - 270) + entre(r, .9, 1.5), entre(r, 38, 46)),
      e: (r, x, y) => en(x, y, etoile(entre(r, 17, 21), 5, OR[0], OR[1]), ` rotate(${n1(entre(r, -15, 15))})`),
      // au bout de la guirlande : un ruban, une pomme de pin
      h: (r, x, y) => { const long = entre(r, 52, 78); return `<path d="M${n1(x)} ${n1(y)} v${n1(long)}" stroke="#E4588D" stroke-width="5" stroke-linecap="round"/>` + en(x, y + long + 26, pommeDePin(r, 28)); },
    },
  });

  // Ce qui pend du plafond : une pomme de pin seule, ou avec deux rameaux et un nœud de ruban
  const pommePendue = g => ({ w: 110, h: 150, accroche: 16, d: peint(en(55, 86, pommeDePin(alea(g), 38)), true) });
  const pommeAuNoeud = g => { const r = alea(g); return { w: 160, h: 206, accroche: 42, d: peint(
    rameau(r, 80, 54, 2.2, 66) + rameau(r, 80, 54, .95, 62) + en(80, 132, pommeDePin(r, 40)) + en(80, 46, noeud(74)), true) }; };

  // pour les festons du mur : une pomme de pin au bout de son fil
  const pommeAuFil = (r, x, y) => en(x, y + 40, pommeDePin(r, entre(r, 24, 29)), ` rotate(${n1(entre(r, -12, 12))})`);

  O.univers.sapin = salleDecoree({
    graine: 100,
    /* LA COMPOSITION : le sapin de Noël est dans l'angle, derrière la bouteille, et la guirlande de
       sapin est posée sur l'arche. Rien contre le socle : le panier est à l'entrée, en face, sous
       un feston et une grappe de pommes de pin. Le tableau est du côté de la bouteille.
       Trois guirlandes lumineuses seulement, qui pendent bas. */
    plan: {
      lumieres: [[620, -650, 250, 16], [1380, -668, 270, 17], [2180, -702, 90, 14]],
      parTerre: [['sapin', 740, 1960, 300, 80], ['panier', -720, 1020, 230, 3]],
      tableau: [1100, 1],
      lambris: 240,
      centre: [570, -179, 165],
      pendus: [
        [-600, 900, -400, 'pomme', 86], [-460, 1040, -500, 'noeud', 124], [-730, 1110, -330, 'pomme', 78],
        [-760, 2150, -300, 'etoile5', 130, [760, 1700, -60]]],
    },
    // « Pétillante » : des bulles moyennes, à un rythme tranquille
    bulles: { n: 11, d: [8, 26], t: [4.2, 7.5] },
    // un enduit vert sapin, un soubassement en bois foncé, comme dans un chalet
    murs: {
      fonce: [.03, .28, .2], clair: [.62, .9, .72], brosse: .11, plinthe: '#5A3B1E',
      bois: { haut: '#A87748', bas: '#8A5C33', clair: '#F2D3A6', sombre: '#2E1B08', veines: [.2, .1, .02], baguette: '#B98A58', rangs: 4 },
    },
    sol: {
      bois: { teinte: 'rgba(186,128,78,.88)', clair: '255,226,186', sombre: '70,40,14', veine: 'rgba(70,40,14,.08)', joint: 'rgba(52,30,10,.3)', arete: 'rgba(255,230,196,.14)' },
      lumiere: '255,236,206', ombre: '48,28,8', confettis: ['#EFB431', '#FFF8E2', '#F977A7', '#BDE3A6', '#EFB431'],
    },

    centre: guirlandeArche,
    objets: { sapin: sapinEnPot, panier },
    pendus: { etoile5: g => etoilePapier(5, g % 2 ? OR : PAPIER), pomme: pommePendue, noeud: pommeAuNoeud },

    // sur le mur de la bouteille : deux branches de sapin, peintes en grand
    fresque: r => brancheSapin(r, 1160, -50, .52, 800, VERTS, 1.7) + brancheSapin(r, 1330, -60, 1.05, 420, VERTS, 1.7),
    // en face : un feston de pommes de pin et d'étoiles, au-dessus du panier
    festons: r => feston(r, 760, 1215, 150, 64, pommeAuFil, etoileAuHasard),

    // la nature morte : un bouquet de romarin, un rameau avec ses bourgeons, une pomme de pin
    tableau: r => {
      let bouquet = '';
      for (let i = 0; i < 5; i++) bouquet += romarin(r, 236, 326, -1.95 + i * .17, entre(r, 170, 214), 1.25, i % 2 === 0);
      return `<rect width="316" height="436" fill="#F6F1E2"/><circle cx="104" cy="118" r="150" fill="url(#g-lueur)"/>` +
        `<rect y="318" width="316" height="118" fill="#C9A070"/><path d="M0 318 H316" stroke="#A67C4E" stroke-width="3"/>` +
        `<ellipse cx="160" cy="352" rx="132" ry="15" fill="#3E2508" opacity=".22" filter="url(#flou)"/>` +
        peint(bouquet + `<rect x="218" y="292" width="26" height="12" rx="4" fill="#EE6E9F" transform="rotate(-22 231 298)"/>` +
          rameau(r, 30, 262, -.2, 150) + rameau(r, 96, 249, -.95, 64) + rameau(r, 96, 249, .5, 60) +
          pousse(r, 176, 232, -.2, 50) + pousse(r, 133, 197, -.95, 40) + pousse(r, 148, 278, .5, 40) +
          en(112, 318, pommeDePin(r, 27), ' rotate(74)') + en(58, 84, etoile(24, 5, OR[0], OR[1]), ' rotate(-12)'));
    },
  });

  // ce que la salle du pack réutilise
  Object.assign(A, { rameau, pommeDePin, pommeAuNoeud });
})();

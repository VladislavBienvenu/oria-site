/* ==========================================================================
   ORIA — galerie.js
   Construit le décor : une enfilade de salles reliées par des portes.
   Tout est fait d'éléments HTML placés dans l'espace avec des transformations
   CSS 3D (pas de WebGL ni de librairie : c'est léger et ça reste du HTML/CSS).

   Repère : x = droite, y = BAS, z = vers nous. On avance donc vers les z négatifs.
   L'œil est à y = 0 ; le sol est à y = G.SOL.
   ========================================================================== */
(function () {
  'use strict';
  const O = window.Oria = window.Oria || {};

  // --- Dimensions du décor, en px « monde » ---
  const G = O.G = {
    P: 1000,                          // distance œil → écran (= "perspective" dans le CSS)
    W: 1800, H: 1150,                 // largeur / hauteur d'une salle
    SOL: 420,                         // le sol est 420 px sous les yeux
    D: 2600,                          // profondeur d'une salle
    PORTE: { w: 560, h: 860, ep: 80 },// ep = épaisseur du mur
    HALL: { zf: 2000, zb: -600 },     // zf = devant, zb = mur du fond
    ST_Z: 1500,                       // distance porte → socle dans une salle
    ST_X: 350,                        // décalage du socle par rapport à l'axe du couloir
    SOCLE: { w: 300, h: 200 },
    BT: { w: 128, h: 520 },           // bouteille
  };
  G.PLAF = G.SOL - G.H;
  const YM = (G.SOL + G.PLAF) / 2;    // mi-hauteur des murs
  const BLANC = '#FFFFFF', ROSE = '#F977A7';

  // --- Petits outils ---
  const rgb = h => {
    h = h.trim().replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  };
  // mélange deux couleurs hex : t = 0 → a, t = 1 → b
  const melange = (a, b, t) => {
    const A = rgb(a), B = rgb(b);
    return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')';
  };
  const div = (cls, parent) => {
    const d = document.createElement('div');
    d.className = cls;
    if (parent) parent.appendChild(d);
    return d;
  };
  // hasard « reproductible » : les bulles sont au même endroit à chaque chargement
  let graine = 11;
  const rnd = () => (graine = (graine * 16807) % 2147483647) / 2147483647;

  /* Pose un rectangle dont le CENTRE est en (x, y, z).
     ry / rx le font pivoter pour en faire un mur ou un sol.
     k : « dessine k fois plus grand puis réduis » → le navigateur garde assez de
     pixels pour que l'objet reste net quand la caméra s'approche. */
  function place(node, o) {
    const k = o.k || 1;
    node.style.width = o.w * k + 'px';
    node.style.height = o.h * k + 'px';
    node.style.transform =
      `translate3d(${o.x - o.w * k / 2}px,${o.y - o.h * k / 2}px,${o.z}px)` +
      (o.ry ? ` rotateY(${o.ry}deg)` : '') +
      (o.rx ? ` rotateX(${o.rx}deg)` : '') +
      (k !== 1 ? ` scale(${1 / k})` : '');
  }

  /* Une grande surface (mur, sol, plafond) = un <canvas> minuscule, peint une fois
     puis étiré aux dimensions voulues. Pourquoi : un <div> de 2600 px avec un dégradé
     oblige le navigateur à garder des millions de pixels en mémoire ; ici il n'en
     garde que quelques milliers, et un dégradé étiré reste parfaitement lisse. */
  function surface(room, o, lw, lh, peindre) {
    const c = document.createElement('canvas');
    c.className = 'pl';
    c.width = lw; c.height = lh;
    peindre(c.getContext('2d'), lw, lh);
    room.appendChild(c);
    place(c, o);
    return c;
  }
  // dégradé linéaire sur toute la surface (horizontal ou vertical)
  function degrade(ctx, w, h, vertical, stops) {
    const g = vertical ? ctx.createLinearGradient(0, 0, 0, h) : ctx.createLinearGradient(0, 0, w, 0);
    stops.forEach(([t, c]) => g.addColorStop(t, c));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }
  // tache ovale floue (flaque de lumière ou ombre portée)
  function tache(ctx, cx, cy, rx, ry, couleur) {
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(rx, ry);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, `rgba(${couleur},1)`); g.addColorStop(1, `rgba(${couleur},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
  }

  /* ------------------------------------------------------------------------
     Une salle = sol + plafond + 2 murs latéraux + mur du fond (avec ou sans porte)
     r = { zf, zb, theme, porte, enseigne?, spot? }
     ------------------------------------------------------------------------ */
  function salle(world, r) {
    const t = r.theme, d = r.zf - r.zb, zm = (r.zf + r.zb) / 2;
    const room = div('room', world);
    const PLINTHE = 20 / G.H;   // hauteur de la plinthe, en proportion du mur

    // Sol : rotateX(90°) le couche à plat. Son bord « haut » est le fond de la salle.
    surface(room, { w: G.W + 4, h: d + 4, x: 0, y: G.SOL, z: zm, rx: 90 }, 270, 390, (ctx, w, h) => {
      degrade(ctx, w, h, true, [[0, melange(t.c, BLANC, .3)], [1, melange(t.c, BLANC, .46)]]);
      if (r.spot) {
        const e = w / G.W, cx = (r.spot.x + G.W / 2) * e, cy = (r.spot.z - r.zb) * e;
        ctx.globalAlpha = .6; tache(ctx, cx, cy, 760 * e, 900 * e, '255,255,255');     // flaque de lumière
        ctx.globalAlpha = .4; tache(ctx, cx, cy, r.spot.w * .62 * e, 150 * e, '43,39,98'); // ombre du socle
        ctx.globalAlpha = 1;
      }
    });

    // Plafond, avec un rail lumineux au centre (il guide le regard vers la porte)
    surface(room, { w: G.W + 4, h: d + 4, x: 0, y: G.PLAF, z: zm, rx: -90 }, 600, 4, (ctx, w, h) => {
      ctx.fillStyle = melange(t.c, BLANC, .62); ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fillRect(w / 2 - 10, 0, 20, h);
    });

    // Murs latéraux : un peu plus sombres que le mur du fond, pour lire le volume
    const peindreCote = (ctx, w, h) => {
      degrade(ctx, w, h, false, [[0, melange(t.c2, t.ombre, .55)], [.5, melange(t.c2, t.ombre, .14)], [1, melange(t.c2, t.ombre, .55)]]);
      ctx.fillStyle = t.ombre; ctx.fillRect(0, h * (1 - PLINTHE), w, h * PLINTHE);
    };
    surface(room, { w: d + 4, h: G.H + 4, x: -G.W / 2, y: YM, z: zm, ry: 90 }, 64, 345, peindreCote);
    surface(room, { w: d + 4, h: G.H + 4, x: G.W / 2, y: YM, z: zm, ry: -90 }, 64, 345, peindreCote);

    // Mur du fond : plus clair en haut (la lumière vient du plafond)
    const peindreFond = (ctx, w, h) => {
      degrade(ctx, w, h, true, [[0, melange(t.c, BLANC, .16)], [.45, t.c], [1, melange(t.c, t.ombre, .3)]]);
      ctx.fillStyle = t.ombre; ctx.fillRect(0, h * (1 - PLINTHE), w, h * PLINTHE);
    };
    if (!r.porte) {
      surface(room, { w: G.W + 4, h: G.H + 4, x: 0, y: YM, z: r.zb }, 8, 345, peindreFond);
    } else {
      const pw = (G.W - G.PORTE.w) / 2, lh = G.H - G.PORTE.h, ep = G.PORTE.ep;
      [-1, 1].forEach(s => {
        // pan de mur à gauche / à droite de la porte
        surface(room, { w: pw + 2, h: G.H + 4, x: s * (G.PORTE.w / 2 + pw / 2), y: YM, z: r.zb }, 8, 345, peindreFond);
        // épaisseur du mur dans l'ouverture (couleur unie : ça ne coûte rien au navigateur)
        const tab = div('pl', room);
        place(tab, { w: ep, h: G.PORTE.h, x: s * G.PORTE.w / 2, y: G.SOL - G.PORTE.h / 2, z: r.zb - ep / 2, ry: -s * 90 });
        tab.style.background = t.ombre;
      });
      // pan de mur au-dessus de la porte : le haut du même dégradé
      surface(room, { w: G.PORTE.w + 2, h: lh + 2, x: 0, y: G.PLAF + lh / 2, z: r.zb }, 8, Math.round(345 * lh / G.H), (ctx, w, h) => {
        const total = h * G.H / lh;
        const g = ctx.createLinearGradient(0, 0, 0, total);
        g.addColorStop(0, melange(t.c, BLANC, .16)); g.addColorStop(.45, t.c); g.addColorStop(1, melange(t.c, t.ombre, .3));
        ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      });
      const dessous = div('pl', room);
      place(dessous, { w: G.PORTE.w, h: ep, x: 0, y: G.SOL - G.PORTE.h, z: r.zb - ep / 2, rx: -90 });
      dessous.style.background = melange(t.ombre, '#2B2762', .1);

      // Enseigne au-dessus de la porte : annonce la salle suivante
      if (r.enseigne) {
        const e = r.enseigne, ens = div('pl enseigne', room);
        place(ens, { w: G.PORTE.w, h: lh, x: 0, y: G.PLAF + lh / 2, z: r.zb + 2 });
        ens.style.cssText += `;--sur-mur:${t.sur};--c:${e.theme.c};--sur:${e.theme.sur}`;
        ens.innerHTML = `<b>${e.num}</b><span>${e.nom}</span>`;
      }
    }
    return { el: room, zf: r.zf, zb: r.zb };
  }

  // Un cadre accroché à un mur latéral (cote : -1 = mur gauche, +1 = mur droit)
  function cadre(r, cote, z, html) {
    const c = div('pl cadre', r.el);
    place(c, { w: 400, h: 520, x: cote * (G.W / 2 - 3), y: -70, z, ry: -cote * 90 });
    c.innerHTML = html;
  }

  /* ------------------------------------------------------------------------
     Une « station » = fond (arche ou disque) + socle + objet + bulles.
     Ce sont des panneaux plats qui regardent la caméra.

     → Pour utiliser tes rendus à la place des dessins SVG : passe à o.svg
       une balise image, ex. '<img src="assets/bouteille-1.png" alt="">'
       (PNG ou WebP à fond transparent, cadré serré sur la bouteille).
     ------------------------------------------------------------------------ */
  function station(room, o) {
    const hautSocle = G.SOL - o.socle.h;

    const fond = div('pl ' + o.fond, room);
    if (o.fond === 'arche') place(fond, { w: 400, h: 860, x: o.x, y: G.SOL - 430, z: o.z - 170 });
    else place(fond, { w: 700, h: 700, x: o.x, y: hautSocle - o.h / 2, z: o.z - 170 });

    const socle = div('pl socle' + (o.socle.w > 400 ? ' socle--large' : ''), room);
    place(socle, { w: o.socle.w, h: o.socle.h, x: o.x, y: G.SOL - o.socle.h / 2, z: o.z });

    const objet = div('pl objet', room);
    place(objet, { w: o.w, h: o.h, x: o.x, y: hautSocle - o.h / 2 + 8, z: o.z + 3, k: 2 });
    objet.innerHTML = o.svg;

    for (let i = 0; i < 8; i++) {
      const b = div('fizz', room);
      const cote = rnd() < .5 ? -1 : 1;
      place(b, { w: 0, h: 0, x: o.x + cote * (o.w / 2 + 20 + rnd() * 170), y: hautSocle - rnd() * 240, z: o.z + (rnd() - .35) * 240 });
      b.innerHTML = `<i class="${rnd() < .4 ? 'plein' : ''}" style="--bulle:${o.bulle};--d:${Math.round(10 + rnd() * 22)}px;--t:${(5 + rnd() * 5).toFixed(1)}s;--delai:-${(rnd() * 9).toFixed(1)}s"></i>`;
    }
    // la boîte que la caméra doit cadrer à cet arrêt
    return { x: o.x, y: hautSocle - o.h / 2, z: o.z, w: o.w, h: o.h };
  }

  /* ------------------------------------------------------------------------
     Toute la galerie : hall → salles I à IV → salle du pack.
     data = { hall: theme, rose: theme, salles: [...], pack: { cote } }
     ------------------------------------------------------------------------ */
  O.construire = function (world, data) {
    const S = data.salles, rooms = [], stations = [];
    let zf = G.HALL.zf, zb = G.HALL.zb;

    rooms.push(salle(world, {
      zf, zb, theme: data.hall, porte: true,
      enseigne: { num: S[0].num, nom: S[0].temps, theme: S[0].theme },
    }));

    S.forEach((s, i) => {
      zf = zb; zb = zf - G.D;
      const cote = s.cote === 'droite' ? 1 : -1;
      const x = cote * G.ST_X, z = zf - G.ST_Z, suivante = S[i + 1];
      const r = salle(world, {
        zf, zb, theme: s.theme, porte: true, spot: { x, z, w: G.SOCLE.w },
        enseigne: suivante
          ? { num: suivante.num, nom: suivante.temps, theme: suivante.theme }
          : { num: '×4', nom: 'Le pack', theme: data.rose },
      });
      stations.push(station(r.el, {
        x, z, w: G.BT.w, h: G.BT.h, socle: G.SOCLE, fond: 'arche', bulle: BLANC, svg: O.bouteille(s),
      }));
      // deux cadres par salle : le chiffre côté œuvre, une composition de bulles en face
      const zc = zf - 2090, n = S.length;
      cadre(r, cote, zc, `<div class="cadre__art art-num"><b>${s.num}</b><span>${s.temps}</span></div>`);
      cadre(r, -cote, zc, `<div class="cadre__art art-bulles" style="--a:${S[(i + 1) % n].theme.c};--b:${S[(i + n - 1) % n].theme.c}"><i></i><i></i><i></i></div>`);
      rooms.push(r);
    });

    // --- Salle du pack ---
    // (plus profonde que les autres : il faut du recul pour lire l'affiche du fond
    //  sans que le pack reste dans le champ)
    zf = zb; zb = zf - 3000;
    const xp = (data.pack.cote === 'droite' ? 1 : -1) * 400, zp = zf - 1300;
    const rp = salle(world, { zf, zb, theme: data.hall, porte: false, spot: { x: xp, z: zp, w: 640 } });
    rooms.push(rp);
    const pack = station(rp.el, {
      x: xp, z: zp, w: 375, h: 640, socle: { w: 640, h: 120 }, fond: 'disque', bulle: ROSE,
      svg: O.pack(S.map(s => ({ c: s.theme.c, sur: s.theme.sur, num: s.num }))),
    });

    const tag = div('pl prix-tag', rp.el);
    place(tag, { w: 250, h: 126, x: xp - 215, y: G.SOL - 66, z: zp + 150, k: 2 });
    tag.style.transform += ' rotate(-3deg)';
    tag.innerHTML = '<div class="prix-tag__bande">PACK 4 × 75 CL</div><div class="prix-tag__corps"><span>Pack Réveillon</span><b>5,49 €</b></div>';

    // Affiche « Menu des accords » sur le dernier mur
    const menu = { w: 620, h: 860, x: 0, y: -100, z: zb + 4 };
    const affiche = div('pl affiche', rp.el);
    place(affiche, Object.assign({ k: 1.5 }, menu));
    affiche.innerHTML = `
      <div class="affiche__cadre">
        <p class="affiche__sur">À découper au dos du pack</p>
        <p class="affiche__titre">Menu des accords</p>
        <p class="affiche__intro">Un temps du repas, une bulle.</p>
        ${S.map(s => `
        <div class="affiche__ligne" style="--c:${s.theme.c};--sur:${s.theme.sur}">
          <b>${s.num}</b>
          <div><strong>${s.temps}</strong><span>${s.nom || s.saveur.join(' ')}</span></div>
        </div>`).join('')}
        <p class="affiche__bas">Servir bien frais, entre 6 et 8 °C.</p>
      </div>`;

    return { rooms, stations, pack, menu };
  };
})();

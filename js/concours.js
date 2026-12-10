/* ==========================================================================
   ORIA — concours.js
   Le jeu concours « La chasse aux O », annoncé dans les vidéos TikTok :
   10 symboles O (le O du logo, avec ses deux traits) sont cachés dans la galerie.
   On les touche pour les ramasser ; quand on a les 10, on peut participer au tirage.

   Ce que fait ce fichier :
   1. il cache les O : dans la galerie 3D, chacun est une petite image posée dans le
      décor d'une salle ; en vue simple, un bouton posé sur la photo de la salle ;
   2. il les ramasse : un effet (le O saute, des étincelles, il file vers le compteur)
      et le compteur « x / 10 » de la barre du haut avance ;
   3. il se souvient de ce qu'on a trouvé (mémoire du navigateur, localStorage) ;
   4. il ouvre l'écran du jeu : la règle, où il en reste, puis la victoire et le
      formulaire de participation (factice : rien n'est envoyé, voir plus bas).

   Les dates et les lots sont réglés dans js/concours-reglages.js, pas ici.
   Pour vérifier les cachettes : ajoute ?o-voir à l'adresse (elles sont entourées).
   Pour recommencer le jeu de zéro : ajoute ?o-remise à l'adresse.
   ========================================================================== */
(function () {
  'use strict';
  const O = window.Oria = window.Oria || {};
  const R = O.concoursReglages;
  const racine = document.documentElement;
  const compteur = document.getElementById('o-compteur'), jeu = document.getElementById('o-jeu');
  const symbole = document.getElementById('o-oria');
  if (!R || !compteur || !jeu || !symbole || !O.affichage) return;

  /* ========================================================================
     1. LES CACHETTES
     Une ligne par O. Il en faut autant que R.aTrouver (10).
       id      : son nom (il est gardé dans la mémoire du navigateur : ne le change plus
                 une fois le jeu lancé, sinon ceux qui l'avaient trouvé le perdent)
       arret   : la salle où il est (l'id d'un <section class="stop"> d'index.html)
       ou      : sa place dans la galerie 3D, en px du décor (voir galerie.js) :
                 x : 0 = l'axe du couloir, + vers la droite (les murs sont à ±900)
                 y : + vers le BAS (le sol est à 420, le plafond à -730)
                 u : la profondeur depuis l'entrée de la salle (une salle fait 2600 de profondeur)
                 ry : pour le coller à un mur latéral (90 = mur de gauche, -90 = mur de droite)
                 larg : sa largeur ; tourne : de combien il penche (en degrés)
       etroit  : (facultatif) une autre place sur écran étroit (téléphone, tablette debout) :
                 là, le cartel couvre le bas de l'écran et les côtés de la salle sont hors champ.
                 Mêmes clés que « ou », plus « teinte » si la nouvelle cachette a d'autres couleurs.
       teinte  : [couleur des lettres, couleur de l'ombre] : on le fond dans le décor
     En vue simple (photos), les O se posent tout seuls au même endroit de la photo (section 4).
     Repères (galerie.js, univers.js) : la bouteille est à u = 1500 ; la couronne, juste derrière
     (u ≈ 1570) ; l'arche, à u = 1670 ; le mur du fond, à u = 2600 (on colle les O à 2594).
     ======================================================================== */
  const CACHETTES = [
    // Le hall : au pied du mur du fond, à gauche de la porte, près de la guirlande lumineuse
    { id: 'hall', arret: 'entree', ou: { x: -385, y: 330, u: 2594, larg: 64, tourne: -8 }, teinte: ['#E3C9AE', '#FFFDF8'] },
    // Salle I (yuzu) : dans les feuilles de la couronne ; puis sur le devant du socle rose
    // (téléphone : le cartel cache le socle → dans le nœud rose de la couronne)
    { id: 'yuzu-couronne', arret: 'salle-1', ou: { x: -175, y: 10, u: 1560, larg: 46, tourne: 18 }, teinte: ['#5E9A44', '#F9D04A'] },
    { id: 'yuzu-socle', arret: 'salle-1', ou: { x: -262, y: 290, u: 1494, larg: 52, tourne: -6 },
      etroit: { x: -440, y: 90, u: 1560, larg: 40, tourne: -10 }, teinte: ['#E75C92', '#FDB4CE'] },
    // Salle II (sapin) : dans la guirlande de l'arche, près du nœud ; puis sur le mur du fond, à gauche de l'enseigne
    // (téléphone : le mur du fond est hors champ → sur la pomme de pin de droite)
    { id: 'sapin-haut', arret: 'salle-2', ou: { x: 230, y: -330, u: 1560, larg: 50, tourne: 10 }, teinte: ['#E4588D', '#FFA3C4'] },
    { id: 'sapin-fond', arret: 'salle-2', ou: { x: -470, y: -560, u: 2594, larg: 70, tourne: -4 },
      etroit: { x: 476, y: -190, u: 1560, larg: 34, tourne: -8, teinte: ['#7A4A2E', '#D9A06B'] }, teinte: ['#1C7558', '#5CC08F'] },
    // Salle III (verveine) : sur une étoile de badiane de la couronne ; puis sur le mur du fond, à droite de la porte
    // (téléphone : → dans les fleurs blanches de la couronne)
    { id: 'verveine-couronne', arret: 'salle-3', ou: { x: -540, y: -60, u: 1560, larg: 44, tourne: -18 }, teinte: ['#7A4A2E', '#D9A06B'] },
    { id: 'verveine-fond', arret: 'salle-3', ou: { x: 470, y: 100, u: 2594, larg: 70, tourne: 6 },
      etroit: { x: -200, y: -105, u: 1560, larg: 36, tourne: 12, teinte: ['#B9A6F0', '#FFFFFF'] }, teinte: ['#A28CEA', '#E9E1FF'] },
    // Salle IV (clémentine) : sur le fil d'oranges séchées de droite ; puis sur le mur, au-dessus de l'arche
    // (téléphone : un peu plus haut sur le même fil ; et sur le fil de gauche, l'arche étant sous la barre du haut)
    { id: 'clementine-fil', arret: 'salle-4', ou: { x: 580, y: -150, u: 1560, larg: 50, tourne: -12 },
      etroit: { x: 512, y: -262, u: 1560, larg: 40, tourne: -12 }, teinte: ['#E9694C', '#FCD877'] },
    { id: 'clementine-arche', arret: 'salle-4', ou: { x: 350, y: -475, u: 1660, larg: 56, tourne: 4 },
      etroit: { x: 201, y: -115, u: 1560, larg: 40, tourne: 6 }, teinte: ['#E9694C', '#FFD9C8'] },
    // La salle du pack : dans le coin de l'affiche « Menu des accords », en haut à droite
    { id: 'pack-affiche', arret: 'menu', ou: { x: 250, y: -470, u: 2992, larg: 52, tourne: -10 }, teinte: ['#CDBBA6', '#F6E9D8'] },
  ];
  const TOTAL = CACHETTES.length;
  // les salles, dans l'ordre de la visite (pour l'écran du jeu : « il en reste 1 dans la salle II »)
  const SALLES = [
    { arret: 'entree', nom: 'Le hall' },
    { arret: 'salle-1', nom: 'Salle I', t: 't-jaune' },
    { arret: 'salle-2', nom: 'Salle II', t: 't-vert' },
    { arret: 'salle-3', nom: 'Salle III', t: 't-lilas' },
    { arret: 'salle-4', nom: 'Salle IV', t: 't-corail' },
    { arret: 'pack', autres: ['menu'], nom: 'Le pack', t: 't-rose' },
  ];
  // le numéro de la salle d'un arrêt (0 = le hall … 5 = la salle du pack, qui a deux arrêts)
  const salleDe = arret => SALLES.findIndex(s => s.arret === arret || (s.autres || []).includes(arret));

  /* ========================================================================
     2. LA MÉMOIRE : ce qu'on a trouvé, gardé dans le navigateur (localStorage).
     Rien d'autre n'y est écrit, et rien n'est envoyé nulle part. Si la mémoire est
     fermée (navigation privée stricte), le jeu marche quand même, le temps de la visite.
     ======================================================================== */
  const CLE = 'oria-chasse-aux-o';
  const lireMemoire = () => { try { return JSON.parse(localStorage.getItem(CLE)) || {}; } catch (e) { return {}; } };
  const ecrireMemoire = m => { try { localStorage.setItem(CLE, JSON.stringify(m)); } catch (e) { /* tant pis : on garde en mémoire vive */ } };
  if (/[?&]o-remise\b/.test(location.search)) { try { localStorage.removeItem(CLE); } catch (e) { /* rien à effacer */ } }
  const memoire = lireMemoire();
  const ids = new Set(CACHETTES.map(c => c.id));
  const trouves = new Set((memoire.trouves || []).filter(id => ids.has(id)));
  const sauver = () => { memoire.trouves = Array.from(trouves); ecrireMemoire(memoire); };

  /* ========================================================================
     3. LE DESSIN DU O
     Le tracé est dans index.html (<symbol id="o-oria">) : l'ombre dessous, les lettres dessus.
     Dans la galerie, on le peint UNE fois dans un <canvas>, comme tout le reste du décor
     (voir galerie.js) : pendant le scroll, le navigateur n'a qu'une image à déplacer.
     ======================================================================== */
  const vb = symbole.getAttribute('viewBox').split(/[\s,]+/).map(Number);    // [x, y, largeur, hauteur]
  const RAPPORT = vb[3] / vb[2];
  const traces = Array.from(symbole.querySelectorAll('path')).map(p => p.getAttribute('d'));
  function peindreO(canvas, teinte) {
    const ctx = canvas.getContext('2d'), kx = canvas.width / vb[2], ky = canvas.height / vb[3];
    ctx.setTransform(kx, 0, 0, ky, -vb[0] * kx, -vb[1] * ky);
    [teinte[1], teinte[0]].forEach((couleur, i) => { ctx.fillStyle = couleur; ctx.fill(new Path2D(traces[i]), 'evenodd'); });
  }
  // un O en SVG, pour l'interface (compteur, écran du jeu) et pour la vue simple
  const dessinO = classe => `<svg class="${classe || ''}" viewBox="${vb.join(' ')}" aria-hidden="true" focusable="false"><use href="#o-oria"/></svg>`;

  /* ========================================================================
     4. CACHER LES O
     ======================================================================== */
  const voir = /[?&]o-voir\b/.test(location.search);
  if (voir) racine.classList.add('o-voir');
  const enGalerie = O.affichage.vue !== 'simple' && O.geo && O.placer;
  const etroit = () => matchMedia('(max-width: 760px), (max-aspect-ratio: 4/5)').matches;     // même condition que le CSS
  const elements = new Map();       // id → l'élément du O dans la page

  if (enGalerie) {
    // poser (ou reposer) un O à sa cachette : large écran ou écran étroit
    const poser = (c, toile, serre) => {
      const r = O.geo.rooms[salleDe(c.arret)], p = Object.assign({}, c.ou, serre && c.etroit);
      const larg = p.larg, haut = larg * RAPPORT, k = 3;     // k : pixels de l'image par px du décor (net de près)
      toile.width = Math.round(larg * k); toile.height = Math.round(haut * k);
      peindreO(toile, p.teinte || c.teinte);
      if (toile.parentNode !== r.objets) r.objets.appendChild(toile);
      O.placer(toile, { w: larg, h: haut, x: p.x, y: p.y, z: r.zf - p.u, ry: p.ry, k: 1 });
      if (p.tourne) toile.style.transform += ` rotate(${p.tourne}deg)`;
    };
    CACHETTES.forEach(c => {
      if (trouves.has(c.id)) return;
      const toile = document.createElement('canvas');
      toile.className = 'pl o-cache';
      toile.dataset.o = c.id;
      poser(c, toile, etroit());
      elements.set(c.id, toile);
    });
    // on tourne le téléphone, on rétrécit la fenêtre : les O qui ont deux cachettes changent de place
    if (window.matchMedia) {
      const mq = matchMedia('(max-width: 760px), (max-aspect-ratio: 4/5)');
      const bascule = () => CACHETTES.forEach(c => { if (c.etroit && elements.has(c.id)) poser(c, elements.get(c.id), mq.matches); });
      if (mq.addEventListener) mq.addEventListener('change', bascule); else if (mq.addListener) mq.addListener(bascule);
    }
  } else {
    /* Vue simple : un bouton posé sur la photo de la salle, là où le O est sur la photo.
       Les photos sont prises dans la galerie par outils/photos.mjs, qui note au passage où
       sont les O sur chacune (js/concours-photos.js : x, y et largeur en fraction de l'image,
       et l'angle). La photo remplit l'écran sans se déformer (object-fit: cover), quitte à être
       rognée : on refait ce calcul pour savoir où tombe ce point de l'image à l'écran.
       Le bouton se prend aussi au clavier (Tab). */
    const P = O.concoursPhotos || {};
    const cadrage = () => !window.matchMedia ? 'large'       // le même choix que les <source> des <picture>
      : matchMedia('(max-aspect-ratio: 3/5)').matches ? 'portrait'
      : matchMedia('(max-width: 760px), (max-aspect-ratio: 4/5)').matches ? 'tablette' : 'large';
    CACHETTES.forEach(c => {
      const arret = document.getElementById(c.arret);
      if (!arret || trouves.has(c.id)) return;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'o-cache o-cache--simple';
      b.dataset.o = c.id;
      b.setAttribute('aria-label', 'Un O caché ! Le ramasser');
      b.innerHTML = dessinO();
      b.addEventListener('click', () => ramasser(c.id, b.getBoundingClientRect()));
      arret.appendChild(b);
      elements.set(c.id, b);
    });
    const pourcent = (v, libre) => /%$/.test(v) ? libre * parseFloat(v) / 100 : parseFloat(v) || 0;     // « 34% » ou « 12px »
    function caler() {
      const nom = cadrage(), f = P[nom];
      elements.forEach((b, id) => {
        const c = CACHETTES.find(k => k.id === id), s = b.parentNode, img = s && s.querySelector('.photo img');
        const ici = f && f.o[id];
        if (!img || !ici) { b.hidden = true; return; }          // (pas de repère : photos à reprendre)
        const W = img.clientWidth, H = img.clientHeight, k = Math.max(W / f.taille[0], H / f.taille[1]);
        const iw = f.taille[0] * k, ih = f.taille[1] * k;
        const mire = getComputedStyle(img).objectPosition.split(' ');
        const t = Math.max(22, Math.min(72, ici[2] * iw)), m = Math.max(22, t / 2 + 4);
        // (s'il tombe dans la partie rognée, on le garde au bord de l'écran)
        const x = Math.max(m, Math.min(W - m, pourcent(mire[0], W - iw) + ici[0] * iw));
        const y = Math.max(m, Math.min(H - m, pourcent(mire[1] || '50%', H - ih) + ici[1] * ih));
        const teinte = (nom !== 'large' && c.etroit && c.etroit.teinte) || c.teinte;     // (tablette, téléphone : la cachette « etroit »)
        b.hidden = false;
        b.style.cssText = `left:${x}px;top:${y}px;--taille:${t}px;--tourne:${ici[3] || 0}deg;color:${teinte[0]};--o-ombre:${teinte[1]}`;
      });
    }
    caler();
    addEventListener('resize', caler);
    addEventListener('load', caler);
  }

  /* ========================================================================
     5. RAMASSER UN O DANS LA GALERIE
     On ne compte pas sur le clic du navigateur : dans un décor 3D aussi profond, penché
     vers la bouteille, Chrome (et Safari) ne « voient » souvent pas l'objet touché, même
     quand il est bien affiché. On fait donc le calcul nous-mêmes, à chaque clic :
       - si on a touché un lien, un bouton, un cartel, la barre du haut → ce n'est pas pour nous ;
       - sinon, on cherche un O de la salle où est la caméra, assez proche pour être vu
         (au moins 14 px de large), dont le rectangle à l'écran contient le point touché.
         La zone de toucher fait au moins 44 px (la taille d'un doigt) : un O de 30 px se
         ramasse même en le touchant un peu à côté.
     (La salle de la caméra : on ne ramasse pas, à travers un mur, un O d'une autre salle.)
     ======================================================================== */
  const INTERACTIF = 'a, button, summary, input, select, textarea, label, dialog, .cartel, .topbar > *';
  const plan = Array.from(document.querySelectorAll('.plan__pt'));    // un lien par salle : celui de la caméra est « is-active »
  function oPres(x, y) {
    const ici = plan.findIndex(l => l.classList.contains('is-active'));
    let choix = null, dmin = Infinity;
    elements.forEach((el, id) => {
      if (salleDe(CACHETTES.find(c => c.id === id).arret) !== ici) return;
      const r = el.getBoundingClientRect();
      if (r.width < 14 || r.width > 400) return;           // trop loin pour être vu (ou derrière la caméra)
      const mx = Math.max(6, (44 - r.width) / 2), my = Math.max(6, (44 - r.height) / 2);
      if (x < r.left - mx || x > r.right + mx || y < r.top - my || y > r.bottom + my) return;
      const d = Math.hypot(x - r.left - r.width / 2, y - r.top - r.height / 2);
      if (d < dmin) { dmin = d; choix = el; }
    });
    return choix;
  }
  let typePointeur = 'mouse';
  document.addEventListener('pointerdown', e => { typePointeur = e.pointerType || 'mouse'; }, { passive: true, capture: true });
  if (enGalerie) {
    document.addEventListener('click', e => {
      if (!elements.size || e.button || e.target.closest(INTERACTIF)) return;
      const o = oPres(e.clientX, e.clientY);
      if (o) { e.preventDefault(); ramasser(o.dataset.o, o.getBoundingClientRect()); }
    });
    // à la souris, le curseur devient une main au-dessus d'un O (une fois par image, pas plus)
    let attente = 0;
    document.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || attente) return;
      attente = requestAnimationFrame(() => {
        attente = 0;
        racine.classList.toggle('o-survol', !!elements.size && !e.target.closest(INTERACTIF) && !!oPres(e.clientX, e.clientY));
      });
    }, { passive: true });
  }

  /* ========================================================================
     6. L'EFFET, LE COMPTEUR
     ======================================================================== */
  // moins de mouvement : demandé par le système, ou galerie calme / vue simple
  const doux = () => racine.classList.contains('calme') || O.affichage.vue === 'simple' ||
    (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const COULEURS = ['#FDCE30', '#3FB36A', '#CDA0F5', '#FB6F56'];     // les quatre bouteilles
  const ETINCELLE = 'M12 0C12.8 7.1 16.9 11.2 24 12 16.9 12.8 12.8 16.9 12 24 11.2 16.9 7.1 12.8 0 12 7.1 11.2 11.2 7.1 12 0Z';
  const calque = document.createElement('div');
  calque.className = 'o-effets';
  calque.setAttribute('aria-hidden', 'true');
  document.body.appendChild(calque);
  // annonce pour les lecteurs d'écran (« 3 O sur 10 »)
  const annonce = document.createElement('p');
  annonce.className = 'sr-only';
  annonce.setAttribute('role', 'status');
  document.body.appendChild(annonce);

  function etincelles(x, y, n, portee) {
    for (let i = 0; i < n; i++) {
      const e = document.createElement('i'), etoile = i % 3 !== 2;
      e.className = 'o-etincelle' + (etoile ? '' : ' o-etincelle--bulle');
      const t = 10 + Math.random() * 16;
      e.style.cssText = `left:${x}px;top:${y}px;width:${t}px;height:${t}px;--c:${COULEURS[i % 4]}`;
      if (etoile) e.innerHTML = `<svg viewBox="0 0 24 24"><path d="${ETINCELLE}"/></svg>`;
      calque.appendChild(e);
      const a = (i / n) * Math.PI * 2 + Math.random() * .5, d = portee * (.55 + Math.random() * .6);
      const fin = `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d - 20}px) rotate(${(Math.random() - .5) * 220}deg) scale(.2)`;
      e.animate([
        { transform: 'translate(-50%, -50%) scale(.3)', opacity: 1 },
        { transform: `translate(-50%, -50%) ${fin.replace('scale(.2)', 'scale(1)')}`, opacity: 1, offset: .55 },
        { transform: `translate(-50%, -50%) ${fin}`, opacity: 0 },
      ], { duration: 650 + Math.random() * 350, easing: 'cubic-bezier(.15, .75, .3, 1)' }).onfinish = () => e.remove();
    }
  }

  function majCompteur(avance) {
    const n = trouves.size;
    compteur.querySelector('[data-o-nombre]').textContent = n;
    compteur.setAttribute('aria-label', `Chasse aux O : ${n} trouvé${n > 1 ? 's' : ''} sur ${TOTAL}. Ouvrir le jeu`);
    compteur.classList.toggle('o-compteur--fini', n === TOTAL);
    jeu.querySelectorAll('[data-o-nombre]').forEach(el => { el.textContent = n; });
    majSalles();
    if (avance) {
      compteur.classList.remove('o-compteur--plus');
      void compteur.offsetWidth;          // (relance l'animation même si elle vient de tourner)
      compteur.classList.add('o-compteur--plus');
      annonce.textContent = n === TOTAL ? `Bravo, tu as trouvé les ${TOTAL} O !` : `Un O de plus : ${n} sur ${TOTAL}.`;
    }
  }

  function ramasser(id, rect) {
    if (trouves.has(id)) return;
    trouves.add(id);
    sauver();
    cacherAide();
    const el = elements.get(id);
    elements.delete(id);
    const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
    const c = CACHETTES.find(k => k.id === id);
    if (navigator.vibrate && typePointeur === 'touch') navigator.vibrate(30);

    if (doux()) {
      // sans mouvement : le O s'efface, le compteur avance
      if (el) { el.style.transition = 'opacity .2s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 250); }
      majCompteur(true);
    } else {
      // 1. le O du décor disparaît, un double prend sa place à l'écran (au-dessus de tout)…
      if (el) el.remove();
      const t = Math.max(34, Math.min(96, rect.width));
      const double = document.createElement('div');
      double.className = 'o-double';
      double.style.cssText = `left:${x}px;top:${y}px;width:${t}px;color:${c.teinte[0]};--o-ombre:${c.teinte[1]}`;
      double.innerHTML = dessinO();
      calque.appendChild(double);
      etincelles(x, y, 14, 70 + t * .6);
      // 2. … il saute, prend les couleurs du logo, puis file vers le compteur
      const cible = compteur.getBoundingClientRect(), cx = cible.left + 22, cy = cible.top + cible.height / 2;
      double.animate([
        { transform: 'translate(-50%, -50%) scale(1) rotate(0deg)' },
        { transform: 'translate(-50%, -50%) scale(1.7) rotate(-12deg)', offset: .28 },
        { transform: 'translate(-50%, -50%) scale(1.5) rotate(8deg)', offset: .45 },
        { transform: `translate(calc(-50% + ${cx - x}px), calc(-50% + ${cy - y}px)) scale(${24 / t}) rotate(0deg)` },
      ], { duration: 1050, easing: 'cubic-bezier(.5, 0, .3, 1)', fill: 'forwards' }).onfinish = () => {
        double.remove();
        majCompteur(true);
        etincelles(cx, cy, 8, 34);
      };
      setTimeout(() => { double.classList.add('o-double--logo'); }, 160);
    }
    if (trouves.size === TOTAL) setTimeout(() => { ouvrirJeu('victoire'); if (!doux()) feuDArtifice(); }, doux() ? 400 : 1500);
  }

  // la fête : des étincelles qui tombent du haut de l'écran
  function feuDArtifice() {
    const l = innerWidth;
    [.2, .5, .8].forEach((p, i) => setTimeout(() => etincelles(l * p, innerHeight * (.22 + .1 * (i % 2)), 18, 150), i * 220));
  }

  /* ========================================================================
     7. L'ÉCRAN DU JEU (un <dialog> d'index.html)
     Trois pages : la règle (tant qu'il en reste), la victoire et son formulaire, le merci.
     ======================================================================== */
  const pages = Array.from(jeu.querySelectorAll('[data-o-page]'));
  const listeSalles = jeu.querySelector('[data-o-salles]');
  function majSalles() {
    if (!listeSalles) return;
    listeSalles.innerHTML = SALLES.map(s => {
      const ici = CACHETTES.filter(c => SALLES[salleDe(c.arret)] === s);
      if (!ici.length) return '';
      const vus = ici.filter(c => trouves.has(c.id)).length;
      const reste = ici.length - vus;
      return `<li class="${s.t || 't-creme'}${reste ? '' : ' est-fini'}"><span class="o-jeu__salle">${s.nom}</span>` +
        `<span class="o-jeu__points" aria-hidden="true">${ici.map((c, i) => `<i class="${i < vus ? 'est-vu' : ''}"></i>`).join('')}</span>` +
        `<span class="sr-only">${reste ? `il en reste ${reste}` : 'tout est trouvé'}</span></li>`;
    }).join('');
  }

  const aujourdHui = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  function montrer(nom) {
    pages.forEach(p => { p.hidden = p.dataset.oPage !== nom; });
    const page = pages.find(p => p.dataset.oPage === nom), titre = page && page.querySelector('h2');
    if (titre) jeu.setAttribute('aria-labelledby', titre.id);
  }
  let rendreA = null;
  function ouvrirJeu(nom) {
    if (!nom) nom = trouves.size < TOTAL ? 'regle' : memoire.participe === aujourdHui() ? 'merci' : 'victoire';
    R.remplir(jeu);
    montrer(nom);
    if (jeu.open) return;
    rendreA = document.activeElement;
    racine.classList.add('o-modal');
    if (jeu.showModal) jeu.showModal(); else jeu.setAttribute('open', '');
  }
  function fermerJeu() {
    if (jeu.close) jeu.close(); else { jeu.removeAttribute('open'); racine.classList.remove('o-modal'); }
  }
  jeu.addEventListener('close', () => {
    racine.classList.remove('o-modal');
    if (rendreA && rendreA.focus) rendreA.focus({ preventScroll: true });
  });
  // un clic sur le fond sombre, autour de l'écran, le ferme
  jeu.addEventListener('click', e => { if (e.target === jeu || e.target.closest('[data-o-fermer]')) fermerJeu(); });
  compteur.addEventListener('click', () => ouvrirJeu());

  /* Le formulaire de participation : FACTICE. Site d'étude : il n'envoie rien et
     n'enregistre rien (ni le prénom, ni l'e-mail). On note seulement, dans le navigateur,
     le jour où on a participé, pour dire « reviens demain » (une participation par jour).
     → Pour un vrai jeu, il faudrait un service qui reçoit les participations (et une
       mention RGPD sur ce qu'on en fait) : à décider avant de le brancher. */
  const formulaire = jeu.querySelector('form');
  if (formulaire) formulaire.addEventListener('submit', e => {
    e.preventDefault();
    // (novalidate dans le HTML : on vérifie nous-mêmes, pour un message en français et à la DA du site)
    const erreur = formulaire.querySelector('.o-jeu__erreur'), faux = formulaire.querySelector(':invalid');
    if (faux) {
      erreur.textContent = faux.name === 'prenom' ? 'Il manque ton prénom.'
        : faux.name === 'email' ? (faux.value ? 'Cette adresse e-mail a l\'air incomplète.' : 'Il manque ton e-mail.')
        : 'Coche la case du règlement pour participer.';
      erreur.hidden = false;
      faux.focus();
      return;
    }
    erreur.hidden = true;
    const prenom = (formulaire.elements.prenom.value || '').trim();
    jeu.querySelectorAll('[data-o-prenom]').forEach(el => { el.textContent = prenom ? ', ' + prenom : ''; });
    formulaire.reset();
    memoire.participe = aujourdHui();
    ecrireMemoire(memoire);
    montrer('merci');
    if (!doux()) feuDArtifice();
  });

  /* ========================================================================
     8. LE COUP DE POUCE DU DÉBUT
     À la première visite, une bulle sous le compteur dit qu'il y a des O à trouver
     (on arrive souvent d'une vidéo TikTok : on cherche le jeu). Une seule fois.
     ======================================================================== */
  const aide = document.getElementById('o-aide');
  function cacherAide() {
    if (!aide || aide.hidden) return;
    aide.classList.add('est-partie');
    setTimeout(() => { aide.hidden = true; }, 400);
  }
  function montrerAide() {
    if (!aide || memoire.aideVue || trouves.size) return;
    memoire.aideVue = true;
    ecrireMemoire(memoire);
    aide.hidden = false;
    setTimeout(cacherAide, 7000);
  }
  if (aide) aide.addEventListener('click', () => { cacherAide(); ouvrirJeu(); });
  // (dans la galerie, on attend que l'écran de chargement soit parti)
  const quandPret = () => document.getElementById('chargement') ? setTimeout(quandPret, 300) : setTimeout(montrerAide, 600);
  quandPret();

  /* ---------- On allume ---------- */
  compteur.hidden = false;
  racine.classList.add('o-jeu-actif');
  majCompteur(false);
  /* Pour outils/photos.mjs, quand il photographie un arrêt de la galerie : où sont ses O à
     l'écran → { id: [centre x, centre y, largeur (en fraction de l'écran), angle] }. */
  function reperes(arret) {
    const res = {};
    if (enGalerie) CACHETTES.forEach(c => {
      const el = elements.get(c.id);
      if (c.arret !== arret || !el) return;
      const r = el.getBoundingClientRect();          // penché : son cadre a le même centre que lui
      const t = el.style.transform, angle = +((t.match(/rotate\((-?[\d.]+)deg\)/) || [])[1] || 0);
      el.style.transform = t.replace(/\s*rotate\([^)]*\)/, '');
      const droit = el.getBoundingClientRect();      // redressé : sa vraie largeur
      el.style.transform = t;
      res[c.id] = [(r.left + r.width / 2) / innerWidth, (r.top + r.height / 2) / innerHeight, droit.width / innerWidth]
        .map(v => Math.round(v * 1e4) / 1e4).concat(angle);
    });
    return res;
  }

  // Pour vérifier ou bidouiller dans la console : Oria.concours.cachettes, .trouves, .ouvrir()
  O.concours = { cachettes: CACHETTES, trouves, elements, ouvrir: ouvrirJeu, reperes, ramasser: id => ramasser(id, (elements.get(id) || compteur).getBoundingClientRect()) };
})();

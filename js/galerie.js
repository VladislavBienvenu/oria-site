/* ==========================================================================
   ORIA — galerie.js
   Construit le décor : une enfilade de salles reliées par des portes.
   Tout est fait d'éléments HTML placés dans l'espace avec des transformations
   CSS 3D (pas de WebGL ni de librairie : c'est léger et ça reste du HTML/CSS).

   Repère : x = droite, y = BAS, z = vers nous. On avance donc vers les z négatifs.
   L'œil est à y = 0 ; le sol est à y = G.SOL.

   Ce fichier fabrique les salles (murs, sol, socle, bouteille). Ce que chaque
   salle RACONTE (fresques, objets, tableaux) est décrit dans univers.js.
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
  // écran étroit (téléphone, fenêtre réduite) : même condition que dans le CSS et dans parcours.js.
  // Le cartel passe en bas et la caméra se place autrement, donc le décor peut s'adapter.
  const ETROIT = matchMedia('(max-width: 760px), (max-aspect-ratio: 4/5)').matches;
  /* FIN = la finesse des images du décor, réglée sur l'écran du visiteur.
     Tout le décor (murs, sols, objets) est peint une fois au chargement, en images dont la
     taille est fixée ici. Ces tailles sont justes pour un écran d'environ 1250 pixels de
     haut ou plus. Sur un écran plus petit (un portable en 1366 × 768, par exemple), le décor
     est affiché plus petit : les pixels en trop ne se voient pas, mais ils coûtent quand même
     du temps de peinture au chargement et de la mémoire. On peint donc moins fin, jusqu'à
     moitié moins (FIN = .5, soit quatre fois moins de pixels). FIN ne dépasse jamais 1 : sur
     un grand écran, rien ne change.
     (On regarde l'écran et pas la fenêtre : ainsi agrandir la fenêtre ne rend jamais flou.
      Et on compte au plus 2 pixels par point : un téléphone à 3 n'a pas besoin de plus.)

     Sur écran étroit (téléphone, tablette debout), on peint en plus les murs et les sols à 0,7 :
     moitié moins de pixels. Pourquoi : un téléphone est haut (il aurait donc droit à la pleine
     finesse) mais il est lent à peindre et a peu de mémoire graphique, et son écran étroit ne
     montre des murs latéraux qu'une bande, de loin. Peindre le décor y prenait presque deux
     fois plus de temps pour une différence qu'on ne voit pas sur un écran de cette taille.
     (« ?net » dans l'adresse garde la pleine finesse : outils/photos.mjs s'en sert pour ses photos.) */
  const FIN = Math.max(.5, (ETROIT && !/[?&]net\b/.test(location.search) ? .7 : 1) * Math.min(1, (screen.height || 1250) * Math.min(window.devicePixelRatio || 1, 2) / 1250));

  // --- Petits outils ---
  const rgb = h => {
    h = h.trim().replace('#', '');
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
  };
  // mélange deux couleurs hex : t = 0 → a, t = 1 → b
  const melange = O.melange = (a, b, t) => {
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
  O.placer = place;      // (le jeu concours, js/concours.js, s'en sert pour poser ses O dans le décor)

  /* Une grande surface (mur, sol, plafond) = un <canvas> peint une fois puis étiré
     aux dimensions voulues. Pourquoi : un <div> de 2600 px avec un dégradé oblige
     le navigateur à garder des millions de pixels en mémoire ; ici il n'en garde
     que ce qu'on lui demande (lw × lh), et un dégradé étiré reste parfaitement lisse. */
  function surface(room, o, lw, lh, peindre, fin) {
    const c = document.createElement('canvas'), ctx = c.getContext('2d');
    c.className = 'pl';
    c.width = Math.round(lw * (fin || 1)); c.height = Math.round(lh * (fin || 1));
    // fin = peindre moins fin (voir FIN) : l'image est plus petite, mais « peindre » dessine
    // toujours dans un repère de lw × lh, il n'a donc rien à savoir de la taille réelle
    ctx.scale(c.width / lw, c.height / lh);
    peindre(ctx, lw, lh);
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

  /* Une fresque = un dessin SVG peint PAR-DESSUS un mur déjà en place.
     Le navigateur décode le SVG comme une image, puis on la recopie dans le <canvas>
     du mur. Pourquoi : la fresque fait alors partie du mur, elle ne coûte aucun
     élément de plus à déplacer pendant le scroll.
     src = la partie du dessin à recopier ; miroir = le retourner gauche/droite. */
  function imageSVG(texte) {
    const img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(texte);
    return img;
  }
  /* Un motif { w, h, d } → une image de pw × ph pixels, exactement la taille à laquelle on va la
     peindre. Pourquoi : Safari calcule les effets de matière (les nuages de l'enduit) pixel par
     pixel à la taille de l'IMAGE, pas à celle du <canvas> : une image plus grande que nécessaire
     lui coûtait trois fois plus de temps pour le même résultat.
     (ech = pixels de l'image par px du dessin : pour retrouver un morceau du dessin dans l'image) */
  function imageMotif(m, pw, ph) {
    const img = imageSVG(O.docSVG(m, pw, ph));
    img.ech = pw / m.w;
    // m.fond = la matière du mur (l'enduit) : des nuages sans aucun contour net. On en fait une
    // image deux fois plus petite, que fresque() étire sous le dessin. Pourquoi : c'est elle qui
    // coûte cher à Safari, et quatre fois moins de pixels à calculer = quatre fois moins de temps,
    // sans différence visible puisqu'il n'y a rien de net à perdre.
    if (m.fond) img.fond = imageSVG(O.docSVG({ w: m.w, h: m.h, d: m.fond }, Math.round(pw * MATIERE), Math.round(ph * MATIERE)));
    return img;
  }
  const MATIERE = .5;
  /* Le chantier : peindre un dessin SVG dans un <canvas> prend du temps au navigateur (dans
     Safari, plusieurs dizaines de millisecondes par image, et il y en a plus de cent). Tout
     peindre d'un coup figerait la page plusieurs secondes au chargement. On fait donc la queue :
     1. chaque image appartient à une salle, et on peint d'abord la salle où est la caméra,
        puis celle d'après, et ainsi de suite : ce qu'on regarde est prêt en premier ;
     2. on peint UNE image par image de l'animation, puis on regarde combien de temps le
        navigateur a mis à l'afficher : s'il suit sans peine (Chrome), on double la dose à
        chaque fois ; s'il peine (Safari), on reste à une (« sans peine » : voir « seuil » plus bas). (On ne peut pas chronométrer le
        dessin lui-même : Safari le fait plus tard, au moment d'afficher, et parfois une
        image après.) Les murs, eux, passent toujours un par un : ce sont les plus lourds,
        et deux murs dans la même image de l'animation, c'est un à-coup qui se voit.
     3. pendant qu'on scrolle, on ne peint que la salle où l'on est et la suivante : le reste
        attend qu'on s'arrête, pour ne pas saccader la marche. */
  const file = [], journal = [];
  let prevues = 0;                  // combien d'images le décor compte en tout (pour l'écran de chargement)
  const prevuesPar = [];            // … et salle par salle (0 = le hall)
  let salleEnChantier = 0;          // la salle qu'on est en train de construire : ses images portent son numéro
  let ici = 0, dernierPas = -1e9;   // où est la caméra, et l'heure de son dernier mouvement
  let enChantier = false, dose = 1, avant = 0, peintes = [];
  /* « Il suit sans peine » = l'image a duré moins de 24 ms. Ce seuil suppose une machine qui
     affiche 60 images par seconde (16,7 ms chacune) quand on ne lui demande rien. Or certaines
     plafonnent à 30, même à vide : un portable sur batterie dont le navigateur économise
     l'énergie, un écran à 30 Hz, une carte graphique faible. Chez elles aucune image ne dure
     moins de 24 ms : on croirait que le navigateur peine, la dose resterait à une, et le décor
     mettrait quatre fois plus de temps à se peindre (mesuré : 4,6 s au lieu de 1,1 s).
     Donc, après trois images lentes de suite, on mesure la vraie cadence de la machine : trois
     images sans rien peindre, on garde celle du milieu (la médiane : ni l'image de rattrapage,
     trop courte, ni celle qui traîne encore, trop longue), et le seuil devient 1,45 fois cette
     durée, sans jamais descendre sous 24 ms (16,7 × 1,45 = 24 : sur une machine à 60 images par
     seconde, rien ne change). */
  let seuil = 24, cadence = 0, lentes = 0, courtes = 0, aVide = 0;
  const vides = [];
  function chantier(salle, tache, lourde) {
    file.push({ salle, tache, lourde });
    if (!enChantier) { enChantier = true; avant = 0; requestAnimationFrame(avancer); }
  }
  // à quel point une salle presse : celle où l'on est, puis celles de devant, puis celles de derrière
  const urgence = salle => salle >= ici ? salle - ici : ici - salle + .5;
  function avancer(t) {
    // combien de temps a pris l'image précédente (celle où on a peint) ?
    const duree = avant ? t - avant : 0;
    avant = t;
    if (aVide) {
      // mesure de la cadence en cours : on ne peint rien, on note juste la durée de l'image
      vides.push(duree);
      if (--aVide) { requestAnimationFrame(avancer); return; }
      cadence = vides.sort((a, b) => a - b)[1];
    } else if (peintes.length) {
      const suit = duree < seuil;
      dose = suit ? Math.min(8, dose * 2) : 1;
      lentes = suit ? 0 : lentes + 1;
      peintes.forEach(p => p.push(Math.round(duree / peintes.length)));
      peintes = [];
      if (lentes === 3 && !vides.length) { aVide = 3; requestAnimationFrame(avancer); return; }
      // (deux images de suite nettement plus courtes que la cadence mesurée : la machine va plus
      //  vite qu'on ne croyait, on corrige. Une seule ne prouve rien : c'est souvent un rattrapage.)
      courtes = cadence && duree < cadence * .8 ? courtes + 1 : 0;
      if (courtes === 2) { cadence = duree; courtes = 0; }
    }
    if (cadence) seuil = Math.max(24, cadence * 1.45);
    const enMarche = performance.now() - dernierPas < 250;
    for (let n = enMarche ? 1 : dose; n > 0; n--) {
      let k = -1, u = 1e9;
      file.forEach((f, i) => { if (urgence(f.salle) < u) { u = urgence(f.salle); k = i; } });
      if (k < 0 || (enMarche && u > 1)) break;
      // un mur (lourd : il a sa matière à calculer) passe toujours seul dans son image
      if (file[k].lourde && peintes.length) break;
      const f = file.splice(k, 1)[0];
      peintes.push(f.tache());
      if (f.lourde) break;
    }
    if (file.length || peintes.length) requestAnimationFrame(avancer); else enChantier = false;
  }
  /* parcours.js prévient le chantier : camera(numéro de la salle où l'on est, true si on avance).
     Pour mesurer : dans la console, Oria.chantier.journal donne [salle, largeur, hauteur, heure,
     durée de l'affichage en ms] de chaque image peinte, et Oria.chantier.reste() ce qu'il reste. */
  O.chantier = {
    journal, reste: () => file.length + peintes.length,
    finesse: FIN,                           // la finesse du décor choisie pour cet écran (1 = pleine)
    get cadence() { return cadence; },      // la cadence mesurée, en ms (0 = pas eu besoin de la mesurer)
    etroit: ETROIT,
    /* de 0 à 1 : la part du décor déjà peinte (js/chargement.js s'en sert).
       jusqua = ne compter que les salles 0 à « jusqua » : l'écran de chargement d'un téléphone
       s'ouvre dès que ce qu'on voit depuis l'entrée est peint, le reste se peint derrière. */
    avancement(jusqua) {
      if (jusqua === undefined) return prevues ? Math.min(1, journal.length / prevues) : 1;
      let total = 0, faites = 0;
      for (let i = 0; i <= jusqua; i++) total += prevuesPar[i] || 0;
      journal.forEach(l => { if (l[0] <= jusqua) faites++; });
      return total ? Math.min(1, faites / total) : 1;
    },
    camera(salle, avance) { ici = salle; if (avance) dernierPas = performance.now(); },
  };
  function fresque(canvas, img, src, miroir, apres, pret) {
    const salle = salleEnChantier, couches = img.fond ? [img.fond, img] : [img];
    prevues++; prevuesPar[salle] = (prevuesPar[salle] || 0) + 1;
    const peindre = () => {
      const ctx = canvas.getContext('2d'), w = canvas.width, h = canvas.height;
      // (src est donné en px du dessin : e le convertit en pixels de l'image)
      const e = img.ech || 1, L = img.naturalWidth / e, H = img.naturalHeight / e;
      const s = src || { x: 0, y: 0, w: L, h: H }, sx = miroir ? L - s.x - s.w : s.x;
      ctx.save();
      if (miroir) { ctx.translate(w, 0); ctx.scale(-1, 1); }
      // la matière d'abord (une image plus petite, étirée), le dessin par-dessus
      couches.forEach(im => {
        const kx = im.naturalWidth / L, ky = im.naturalHeight / H;
        ctx.drawImage(im, sx * kx, s.y * ky, s.w * kx, s.h * ky, 0, 0, w, h);
      });
      ctx.restore();
      if (apres) apres(ctx, w, h);
      const ligne = [salle, w, h, Math.round(performance.now())];
      journal.push(ligne);
      return ligne;
    };
    // on attend que toutes les images soient décodées avant de prendre place dans la file
    // (pret = une promesse à attendre en plus : les polices, pour un dessin qui a du texte)
    const attendues = couches.filter(im => !(im.complete && im.naturalWidth));
    let n = attendues.length + (pret ? 1 : 0);
    const partir = () => { if (!--n) chantier(salle, peindre, !!img.fond); };
    if (!n) chantier(salle, peindre, !!img.fond);
    else {
      attendues.forEach(im => im.addEventListener('load', partir, { once: true }));
      if (pret) pret.then(partir, partir);
    }
  }

  /* « Figer » un dessin de dessins.js (une bouteille, le pack) : en faire UNE image, comme pour
     tout le reste du décor. Avant, c'était le dessin vivant, posé dans la page : à chaque pas de
     la caméra le navigateur devait le redessiner à sa nouvelle taille (verre, dégradés, textes),
     et il lui gardait en mémoire une grande surface, multipliée par la densité de l'écran (sur un
     téléphone, plus que pour tous les murs réunis). C'est ce qui faisait apparaître la bouteille
     en retard ou par morceaux sur mobile. Une image, il n'a qu'à la déplacer.

     Le hic : une image SVG ne voit ni le CSS de la page, ni ses polices, ni le logo (rangé dans
     index.html). Donc :
     1. on pose un instant le dessin dans la page, invisible, pour y lire chaque texte tel que le
        CSS le compose (police, taille, couleur, place) ;
     2. on peint le dessin SANS ses textes, avec le logo recopié dedans ;
     3. on écrit les textes par-dessus, avec les polices de la page.
     larg × haut = sa taille dans la salle ; k = pixels de l'image par px du décor. */
  function figer(texte, larg, haut, k, classe) {
    const c = document.createElement('canvas');
    c.className = classe;
    c.width = Math.round(larg * k); c.height = Math.round(haut * k);

    // 1. les textes, lus dans la page
    const banc = div('', document.body);
    banc.style.cssText = `position:absolute;left:-9999px;top:0;width:${larg}px;height:${haut}px;visibility:hidden`;
    banc.innerHTML = texte;
    const svg = banc.firstElementChild;
    svg.style.cssText = 'display:block;width:100%;height:100%';
    const textes = Array.from(svg.querySelectorAll('text')).map(t => {
      const cs = getComputedStyle(t), m = t.getCTM();
      let opacite = 1;
      for (let e = t; e && e !== svg; e = e.parentNode) opacite *= +getComputedStyle(e).opacity;
      return {
        mot: t.textContent, x: +t.getAttribute('x') || 0, y: +t.getAttribute('y') || 0,
        m: [m.a, m.b, m.c, m.d, m.e, m.f], opacite, couleur: cs.fill,
        police: `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`, espace: cs.letterSpacing,
        cale: { middle: 'center', end: 'right' }[cs.textAnchor] || 'left',
      };
    });
    banc.remove();

    // 2. le dessin sans ses textes, à la taille de l'image, avec le logo dedans
    const logo = document.getElementById('logo-oria');
    // (sans les commentaires : une image SVG est lue comme du XML, plus strict que la page, où
    //  un commentaire qui contient deux tirets de suite, comme « --logo-ombre », est une erreur)
    const nu = texte.replace(/<text\b[^>]*>[^<]*<\/text>/g, '')
      .replace('<svg ', `<svg width="${c.width}" height="${c.height}" `)
      .replace('<defs>', '<defs>' + (logo ? new XMLSerializer().serializeToString(logo) : ''))
      .replace(/<!--[\s\S]*?-->/g, '');
    const img = imageSVG(nu);

    // 3. les textes par-dessus. On attend leurs polices (3 s au plus : sans réseau, la police de secours fera l'affaire)
    const polices = document.fonts && document.fonts.load
      ? Promise.race([Promise.all(textes.map(t => document.fonts.load(t.police, t.mot))), new Promise(f => setTimeout(f, 3000))])
      : null;
    fresque(c, img, null, false, ctx => {
      textes.forEach(t => {
        ctx.save();
        ctx.setTransform(t.m[0] * k, t.m[1] * k, t.m[2] * k, t.m[3] * k, t.m[4] * k, t.m[5] * k);
        ctx.font = t.police; ctx.textAlign = t.cale; ctx.fillStyle = t.couleur; ctx.globalAlpha = t.opacite;
        if ('letterSpacing' in ctx && t.espace !== 'normal') ctx.letterSpacing = t.espace;
        ctx.fillText(t.mot, t.x, t.y);
        ctx.restore();
      });
    }, polices);
    return c;
  }

  /* ------------------------------------------------------------------------
     Chaque salle est affichée en DEUX couches posées l'une sur l'autre : ses murs,
     puis ses objets. Une couche = une « vue » : une petite scène 3D à elle, avec sa
     propre perspective (classe .vue dans le CSS).

     Pourquoi ne pas tout mettre dans une seule grande scène 3D ? Parce que c'est alors
     le navigateur qui devine quel plan passe devant quel autre, et que Safari se trompe
     dès qu'un grand plan (sol, mur) passe derrière la caméra : le décor de la salle
     suivante clignotait par-dessus le mur du hall pendant le scroll.
     Ici l'ordre est écrit noir sur blanc (z-index) et ne dépend plus du navigateur :
       - la salle la plus proche est peinte par-dessus les suivantes : on ne voit donc
         celles-ci que par sa porte, comme dans la réalité ;
       - dans une salle, les objets sont peints par-dessus les murs.
     ------------------------------------------------------------------------ */
  function vue(world, ordre, classe) {
    const v = div('vue', world);
    v.style.zIndex = ordre;
    return div('room ' + classe, v);     // .room = ce qui reçoit la transformation de la caméra
  }

  /* ------------------------------------------------------------------------
     Une salle = sol + plafond + 2 murs latéraux + mur du fond (avec ou sans porte)
     r = { zf, zb, theme, porte, enseigne?, spot?, univers?, cote? }
     ------------------------------------------------------------------------ */
  function salle(world, r) {
    const t = r.theme, d = r.zf - r.zb, zm = (r.zf + r.zb) / 2;
    // les deux couches de la salle (voir « vue » plus haut) : la salle la plus proche de
    // l'entrée a le plus grand numéro d'ordre, elle est donc peinte par-dessus les suivantes
    const ordre = 1000 - world.children.length;
    const room = vue(world, ordre, 'room--murs'), objets = vue(world, ordre + 1, 'room--objets');
    const PLINTHE = 20 / G.H;   // hauteur de la plinthe, en proportion du mur
    const U = r.univers || null;
    // ce qu'un univers a besoin de savoir sur la salle pour peindre ses murs et son sol
    const infos = { t, c: r.cote || -1, st: r.spot, zf: r.zf, zb: r.zb, etroit: ETROIT };

    // Sol : rotateX(90°) le couche à plat. Son bord « haut » est le fond de la salle.
    // (un sol peint a besoin de plus de pixels qu'un simple dégradé)
    const lwSol = U ? 900 : 270;
    const sol = surface(room, { w: G.W + 4, h: d + 4, x: 0, y: G.SOL, z: zm, rx: 90 }, lwSol, Math.round(lwSol * d / G.W), (ctx, w, h) => {
      degrade(ctx, w, h, true, [[0, melange(t.c, BLANC, .3)], [1, melange(t.c, BLANC, .46)]]);
      const e = w / G.W, X = x => (x + G.W / 2) * e, Z = z => (z - r.zb) * e;
      if (r.spot) { ctx.globalAlpha = .6; tache(ctx, X(r.spot.x), Z(r.spot.z), 760 * e, 900 * e, '255,255,255'); ctx.globalAlpha = 1; }   // flaque de lumière
      if (U && U.sol) U.sol(ctx, Object.assign({ e, X, Z }, infos));
      if (r.spot) { ctx.globalAlpha = .4; tache(ctx, X(r.spot.x), Z(r.spot.z), r.spot.w * .62 * e, 150 * e, '43,39,98'); ctx.globalAlpha = 1; } // ombre du socle
    }, U ? FIN : 1);

    // Plafond, avec un rail lumineux au centre (il guide le regard vers la porte)
    surface(room, { w: G.W + 4, h: d + 4, x: 0, y: G.PLAF, z: zm, rx: -90 }, 600, 4, (ctx, w, h) => {
      // (un peu plus doré dans une salle décorée : les ampoules des guirlandes s'y détachent mieux)
      ctx.fillStyle = U ? melange(t.c, BLANC, .3) : melange(t.c, BLANC, .62); ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.fillRect(w / 2 - 10, 0, 20, h);
    });

    // Murs latéraux : un peu plus sombres que le mur du fond, pour lire le volume
    const plinthe = (ctx, w, h) => { ctx.fillStyle = (U && U.plinthe) || t.ombre; ctx.fillRect(0, h * (1 - PLINTHE), w, h * PLINTHE); };
    const peindreCote = (ctx, w, h) => {
      degrade(ctx, w, h, false, [[0, melange(t.c2, t.ombre, .55)], [.5, melange(t.c2, t.ombre, .14)], [1, melange(t.c2, t.ombre, .55)]]);
      plinthe(ctx, w, h);
    };
    [-1, 1].forEach(s => {          // s = -1 : mur gauche, +1 : mur droit
      const dessin = U && (s === infos.c ? U.murStation : U.murFace);
      // (une salle plus profonde a une image plus large : la même finesse partout)
      const lw = dessin ? Math.round(1560 * FIN * d / G.D) : 64, lh = dessin ? Math.round(690 * FIN) : 345;
      const mur = surface(room, { w: d + 4, h: G.H + 4, x: s * G.W / 2, y: YM, z: zm, ry: -s * 90 }, lw, lh, peindreCote);
      // sur le mur de droite on retourne le dessin, pour que son début reste du côté de l'entrée
      if (dessin) fresque(mur, imageMotif(dessin(infos), lw, lh), null, s === 1, plinthe);
    });

    // Mur du fond : plus clair en haut (la lumière vient du plafond)
    const peindreFond = (ctx, w, h) => {
      degrade(ctx, w, h, true, [[0, melange(t.c, BLANC, .16)], [.45, t.c], [1, melange(t.c, t.ombre, .3)]]);
      plinthe(ctx, w, h);
    };
    // (le mur du fond d'une salle à porte est peint en trois morceaux, à 0,7 pixel par px du dessin ; sans porte, à 0,5)
    const mFond = U && U.murFond ? U.murFond(infos) : null;
    const eFond = (r.porte ? .7 : .5) * FIN;
    const px = n => Math.round(n * FIN);      // une taille d'image, à la finesse de l'écran
    const imgFond = mFond ? imageMotif(mFond, Math.round(mFond.w * eFond), Math.round(mFond.h * eFond)) : null;
    const retourne = infos.c === 1;   // la fresque du fond est dessinée pour une bouteille à gauche
    let fond = null;      // un morceau du mur du fond : le « bouchon » y lit la couleur de la salle
    if (!r.porte) {
      const mur = fond = surface(room, { w: G.W + 4, h: G.H + 4, x: 0, y: YM, z: r.zb }, imgFond ? px(900) : 8, imgFond ? px(575) : 345, peindreFond);
      if (imgFond) fresque(mur, imgFond, null, retourne, plinthe);
    } else {
      const pw = (G.W - G.PORTE.w) / 2, lh = G.H - G.PORTE.h, ep = G.PORTE.ep;
      [-1, 1].forEach(s => {
        // pan de mur à gauche / à droite de la porte
        const pan = surface(room, { w: pw + 2, h: G.H + 4, x: s * (G.PORTE.w / 2 + pw / 2), y: YM, z: r.zb },
          imgFond ? px(434) : 8, imgFond ? px(805) : 345, peindreFond);
        if (imgFond) fresque(pan, imgFond, { x: s < 0 ? 0 : G.W - pw, y: 0, w: pw, h: G.H }, retourne, plinthe);
        fond = pan;
        // épaisseur du mur dans l'ouverture (couleur unie : ça ne coûte rien au navigateur)
        const tab = div('pl', room);
        place(tab, { w: ep, h: G.PORTE.h, x: s * G.PORTE.w / 2, y: G.SOL - G.PORTE.h / 2, z: r.zb - ep / 2, ry: -s * 90 });
        tab.style.background = t.ombre;
      });
      // pan de mur au-dessus de la porte : le haut du même dégradé
      const linteau = surface(room, { w: G.PORTE.w + 2, h: lh + 2, x: 0, y: G.PLAF + lh / 2, z: r.zb },
        imgFond ? px(392) : 8, Math.round((imgFond ? px(805) : 345) * lh / G.H), (ctx, w, h) => {
          const total = h * G.H / lh;
          const g = ctx.createLinearGradient(0, 0, 0, total);
          g.addColorStop(0, melange(t.c, BLANC, .16)); g.addColorStop(.45, t.c); g.addColorStop(1, melange(t.c, t.ombre, .3));
          ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
        });
      if (imgFond) fresque(linteau, imgFond, { x: pw, y: 0, w: G.PORTE.w, h: lh }, retourne);
      const dessous = div('pl', room);
      place(dessous, { w: G.PORTE.w, h: ep, x: 0, y: G.SOL - G.PORTE.h, z: r.zb - ep / 2, rx: -90 });
      dessous.style.background = melange(t.ombre, '#2B2762', .1);

      // Enseigne au-dessus de la porte : annonce la salle suivante
      if (r.enseigne) {
        const e = r.enseigne, ens = div('pl enseigne', objets);
        place(ens, { w: G.PORTE.w, h: lh, x: 0, y: G.PLAF + lh / 2, z: r.zb + 2 });
        ens.style.cssText += `;--sur-mur:${t.sur};--c:${e.theme.c};--sur:${e.theme.sur}`;
        ens.innerHTML = `<b>${e.num}</b><span>${e.nom}</span>`;
      }
    }
    // el = la couche des murs, objets = celle des objets, vues = leurs deux conteneurs (pour masquer la salle)
    return { el: room, objets, vues: [room.parentNode, objets.parentNode], zf: r.zf, zb: r.zb, porte: !!r.porte, theme: t, cote: r.spot ? infos.c : 0, sol, fond };
  }

  /* ------------------------------------------------------------------------
     Les « bouchons ». En mode léger, parcours.js n'affiche que la salle où l'on est et les
     deux suivantes. Au bout de ce qui est affiché, il y a donc une porte qui donnerait sur
     du vide. On y pose un bouchon : une petite image de la taille de la porte, qui montre
     en simplifié l'enfilade qu'on verrait par là (le mur de la salle d'après, son sol, sa
     bouteille sur son socle, sa porte, et ainsi de suite). De loin, ça fait illusion ; et
     dès qu'on avance d'une salle, la vraie salle prend sa place.
     Les couleurs sont lues dans les vraies images des salles, une fois le décor peint.
     ------------------------------------------------------------------------ */
  // k : de combien la porte du fond d'une salle paraît plus petite que celle par où on regarde ;
  // ks : pareil pour le socle, qui est moins loin que le mur du fond
  const BOUCHON = { w: 112, h: 172, k: .7, ks: .8 };
  // la couleur d'une image autour du point (u, v), chacun de 0 à 1 (une moyenne sur un petit carré)
  function couleurDe(canvas, u, v) {
    const c = document.createElement('canvas');
    c.width = c.height = 1;
    const ctx = c.getContext('2d'), n = Math.max(2, Math.round(canvas.width / 12));
    ctx.drawImage(canvas, Math.round(u * canvas.width - n / 2), Math.round(v * canvas.height - n / 2), n, n, 0, 0, 1, 1);
    const d = ctx.getImageData(0, 0, 1, 1).data;
    return d[3] ? `rgb(${d[0]},${d[1]},${d[2]})` : null;
  }
  function peindreBouchons(rooms, vraies) {
    // ce qu'on retient de chaque salle : la couleur de son mur du fond et celle de son sol
    const tons = rooms.map(r => {
      let mur = null, sol = null;
      // (si le navigateur refuse de relire une image, on garde les couleurs du thème)
      if (vraies) try { mur = couleurDe(r.fond, .5, .3); sol = couleurDe(r.sol, .5, .2); } catch (e) { /* tant pis */ }
      return { mur: mur || r.theme.c, sol: sol || melange(r.theme.c, BLANC, .38), porte: r.porte, cote: r.cote, bouteille: r.theme.c };
    });
    rooms.forEach((r, i) => {
      if (!r.bouchon) return;
      const ctx = r.bouchon.getContext('2d'), k = BOUCHON.k, ks = BOUCHON.ks;
      let x = 0, y = 0, w = BOUCHON.w, h = BOUCHON.h;
      ctx.save();
      for (let j = i + 1; j < rooms.length; j++) {
        const t = tons[j];
        // (on ne dessine que dans le cadre de la porte par laquelle on regarde cette salle)
        ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
        // un point de la salle (X, Y en px du décor, par rapport au milieu de la porte à hauteur d'yeux) → un point de l'image
        const px = X => x + (X / G.PORTE.w + .5) * w, py = Y => y + (Y + G.PORTE.h - G.SOL) / G.PORTE.h * h;
        const boite = (x0, y0, x1, y1, e) => ctx.fillRect(px(x0 * e), py(y0 * e), px(x1 * e) - px(x0 * e), py(y1 * e) - py(y0 * e));
        ctx.fillStyle = t.mur; ctx.fillRect(x, y, w, h);
        ctx.fillStyle = t.sol; boite(-G.W / 2, G.SOL, G.W / 2, G.SOL / k, k);          // le sol, du pied du mur du fond jusqu'au seuil
        if (t.cote) {
          // la bouteille sur son socle, du côté de la salle où elle se trouve
          const cx = t.cote * G.ST_X, haut = G.SOL - G.SOCLE.h;
          ctx.fillStyle = ROSE; boite(cx - G.SOCLE.w / 2, haut, cx + G.SOCLE.w / 2, G.SOL, ks);
          if (t.porte) { ctx.fillStyle = t.bouteille; boite(cx - G.BT.w / 2, haut - G.BT.h, cx + G.BT.w / 2, haut, ks); }
        }
        if (!t.porte) {
          // la dernière salle : l'affiche claire sur son mur du fond
          ctx.fillStyle = '#FFF8EC'; boite(-310, -530, 310, 330, k * .9);
          break;
        }
        // la porte du fond : la même forme, plus petite, autour du point de fuite (au milieu, à hauteur d'yeux)
        const x1 = px(-G.PORTE.w / 2 * k), y1 = py((G.SOL - G.PORTE.h) * k);
        w *= k; h *= k; x = x1; y = y1;
      }
      ctx.restore();
    });
  }

  // Un cadre accroché à un mur latéral (cote : -1 = mur gauche, +1 = mur droit)
  function cadre(parent, cote, z, html) {
    const c = div('pl cadre', parent);
    place(c, { w: 400, h: 520, x: cote * (G.W / 2 - 3), y: -70, z, ry: -cote * 90 });
    c.innerHTML = html;
    return c;
  }

  /* ------------------------------------------------------------------------
     La boîte à outils qu'on prête à un univers pour meubler SA salle.
     Tout ce qu'il pose va dans la couche « objets » de la salle.

     Chaque objet du décor est un dessin SVG transformé UNE fois en image
     (un <canvas>). Pourquoi : pendant le scroll, le navigateur n'a plus qu'à
     déplacer des images toutes prêtes, même si le dessin est très détaillé
     (un arbre = 170 feuilles) ou passe par des effets de peinture coûteux.
     k = finesse de l'image : k pixels par px du décor (plus pour ce qu'on voit de près).
     ------------------------------------------------------------------------ */
  function outils(r, o) {
    const groupe = r.objets, vivants = [];
    // la finesse des objets suit celle du décor (voir FIN, tout en haut : elle compte déjà
    // le « moins fin » des écrans étroits, où un téléphone a moins de mémoire)
    const leger = FIN;
    const toile = (m, larg, k, classe) => {
      const c = document.createElement('canvas');
      k *= leger;
      c.width = Math.round(larg * k); c.height = Math.round(larg * m.h / m.w * k);
      if (classe) c.className = classe;
      fresque(c, imageSVG(O.docSVG(m, c.width, c.height)));
      return c;
    };
    return {
      G, c: o.cote, zf: r.zf, zb: r.zb, st: o.st, theme: o.theme, salle: o.salle, etroit: ETROIT, vivants,

      /* Un panneau découpé, debout face à nous (comme un décor de théâtre).
         m = motif { w, h, d } ; p = { larg, x, y, z } où (x, y) est son centre. */
      plan(m, p) {
        const c = toile(m, p.larg, p.k || 1.5, 'pl deco ' + (p.classe || ''));
        groupe.appendChild(c);
        place(c, { w: p.larg, h: p.larg * m.h / m.w, x: p.x, y: p.y, z: p.z });
        return c;
      },

      // Le même, posé par terre : on donne où sont ses pieds (le sol si on ne dit rien)
      poser(m, p) {
        const h = p.larg * m.h / m.w;
        return this.plan(m, Object.assign({}, p, { y: (p.pied === undefined ? G.SOL : p.pied) - h / 2 }));
      },

      /* Suspendu au plafond par une ficelle ; bas = hauteur du bas du motif.
         C'est UNE seule image : la ficelle est dessinée dedans, au-dessus de l'objet, et l'image
         entière se balance autour de son point d'accroche (voir .pendu dans le CSS).
         Pourquoi une seule image : avant, c'était un panneau contenant un bras animé contenant
         la ficelle et l'image de l'objet. Pour chaque objet suspendu, le navigateur devait alors
         dessiner ce petit montage à part, 60 fois par seconde, avant de le poser dans la salle :
         22 objets = 22 dessins intermédiaires par image. Là, il n'a plus qu'à déplacer une image.
         --pose = sa place dans la salle : l'animation du CSS en a besoin pour tourner AUTOUR. */
      pendre(m, p) {
        const e = p.larg / m.w, h = m.h * e, long = p.bas - G.PLAF - h;     // long = la ficelle visible au-dessus de l'objet
        // le même dessin, descendu de L, avec la ficelle par-dessous (L et f : sa longueur et son épaisseur, en px du dessin).
        // Elle continue derrière l'objet jusqu'à son nœud (m.accroche).
        const L = +(long / e).toFixed(1), f = +(2 / e).toFixed(2);
        const avecFicelle = {
          w: m.w, h: m.h + L,
          d: `<rect x="${(m.w - f) / 2}" width="${f}" height="${L + (m.accroche || 0)}" fill="#B9935A" opacity=".75"/>` +
            `<g transform="translate(0 ${L})">${m.d}</g>`,
        };
        const c = toile(avecFicelle, p.larg, p.k || 1.5, 'pl deco pendu');
        groupe.appendChild(c);
        place(c, { w: p.larg, h: p.bas - G.PLAF, x: p.x, y: (G.PLAF + p.bas) / 2, z: p.z });
        c.style.setProperty('--pose', c.style.transform);
        c.style.setProperty('--t', (5 + rnd() * 4).toFixed(1) + 's');
        c.style.setProperty('--delai', '-' + (rnd() * 8).toFixed(1) + 's');
        return c;
      },

      // Un dessin à glisser dans du HTML (un tableau, un texte de mur) : renvoie le <canvas>
      dessin(m, larg) {
        const c = toile(m, larg, 2);
        c.style.cssText = `display:block;width:${larg}px;height:${larg * m.h / m.w}px`;
        return c;
      },

      // Un panneau libre rempli de HTML ; p = { w, h, x, y, z } (x, y = son centre)
      panneau(html, p, classe) {
        const el = div('pl ' + (classe || ''), groupe);
        place(el, p);
        el.innerHTML = html;
        return el;
      },

      /* Un dessin rond peint DANS l'arche, centré sur la bouteille (R = son rayon).
         Il est peint par-dessus l'image de l'arche, découpé à sa forme. */
      halo(dessin, R) {
        const a = o.arche, F = a.fondStation, l = F.l, h = F.h, M = F.M;
        const doc = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-M} ${-M} ${l + 2 * M} ${h + 2 * M}" width="${a.width}" height="${a.height}">` +
          `<clipPath id="arche"><path d="M0 ${h}V${l / 2}A${l / 2} ${l / 2} 0 0 1 ${l} ${l / 2}V${h}Z"/></clipPath>` +
          `<g clip-path="url(#arche)"><g transform="translate(${l / 2} ${o.yObjet})">${dessin}</g></g></svg>`;
        fresque(a, imageSVG(doc));      // (la fresque se pose sur l'arche déjà peinte, sans l'effacer)
        return a;
      },

      // Un tableau sur un mur latéral
      cadre(cote, z, html) { return cadre(groupe, cote, z, html); },

      // Une fonction rappelée quand la caméra bouge (elle reçoit sa profondeur z)
      vivant(fn) { vivants.push(fn); },
    };
  }

  /* ------------------------------------------------------------------------
     Une « station » = fond (arche ou disque) + socle + objet + bulles.
     Ce sont des panneaux plats qui regardent la caméra.

     Tout y est une image toute prête, sauf le socle et les bulles (petits, et les bulles bougent).

     → Pour utiliser tes rendus à la place des dessins SVG : passe à o.svg
       une balise image, ex. '<img src="assets/bouteille-1.png" alt="">'
       (PNG ou WebP à fond transparent, cadré serré sur la bouteille).
     ------------------------------------------------------------------------ */
  /* Le fond d'une station : l'arche blanche derrière une bouteille, ou le disque rose derrière
     le pack. C'est une image peinte ici, une fois (et non un bloc de la page avec un dégradé) :
     pour la même raison que les bouteilles, voir « figer ». M = la marge autour de l'arche, où
     passe son liseré clair. Renvoie l'image, avec { l, h, M } : sa taille et sa marge en px du décor. */
  function fondDeStation(type, k) {
    const arche = type === 'arche', l = arche ? 400 : 700, h = arche ? 860 : 700, M = arche ? 10 : 0;
    const c = document.createElement('canvas'), ctx = c.getContext('2d');
    c.className = 'pl';
    c.width = Math.round((l + 2 * M) * k); c.height = Math.round((h + 2 * M) * k);
    ctx.scale(k, k); ctx.translate(M, M);
    if (arche) {
      // un rectangle au sommet en demi-cercle ; e = de combien on l'élargit (pour le liseré)
      const forme = e => { ctx.beginPath(); ctx.moveTo(-e, h + e); ctx.lineTo(-e, l / 2); ctx.arc(l / 2, l / 2, l / 2 + e, Math.PI, 0); ctx.lineTo(l + e, h + e); ctx.closePath(); };
      forme(M); ctx.fillStyle = 'rgba(255,255,255,.28)'; ctx.fill();
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, '#FFFCF8'); g.addColorStop(.55, '#FDF1E5'); g.addColorStop(1, '#F3DFCB');
      forme(0); ctx.fillStyle = g; ctx.fill();
    } else {
      const g = ctx.createRadialGradient(l * .38, h * .3, 0, l * .38, h * .3, Math.hypot(l * .62, h * .7));
      g.addColorStop(0, '#FDA9C6'); g.addColorStop(.62, ROSE); g.addColorStop(1, '#EC5F95');
      ctx.beginPath(); ctx.arc(l / 2, h / 2, l / 2, 0, 2 * Math.PI); ctx.fillStyle = g; ctx.fill();
    }
    return Object.assign(c, { fondStation: { l, h, M, arche } });
  }

  function station(room, o) {
    const hautSocle = G.SOL - o.socle.h;

    // (un dégradé tout simple : peu de pixels suffisent, il faut juste que son bord reste net)
    const fond = fondDeStation(o.fond, (o.fond === 'arche' ? 1.2 : 1) * (ETROIT ? .82 : 1)), F = fond.fondStation;
    room.appendChild(fond);
    place(fond, { w: F.l + 2 * F.M, h: F.h + 2 * F.M, x: o.x, y: F.arche ? G.SOL - F.h / 2 : hautSocle - o.h / 2, z: o.z - 170 });

    const socle = div('pl socle' + (o.socle.w > 400 ? ' socle--large' : ''), room);
    place(socle, { w: o.socle.w, h: o.socle.h, x: o.x, y: G.SOL - o.socle.h / 2, z: o.z });

    // l'objet : un dessin de dessins.js, figé en image (2,4 pixels par px du décor : c'est la bouteille
    // qu'on regarde en premier, elle doit rester nette de près, même sur un grand écran),
    // ou n'importe quelle balise (un vrai rendu : '<img src="assets/bouteille-1.png" alt="">')
    let objet;
    if (/^\s*<svg/.test(o.svg)) {
      objet = figer(o.svg, o.w, o.h, 2.4, 'pl objet');
      room.appendChild(objet);
      place(objet, { w: o.w, h: o.h, x: o.x, y: hautSocle - o.h / 2 + 8, z: o.z + 3 });
    } else {
      objet = div('pl objet', room);
      place(objet, { w: o.w, h: o.h, x: o.x, y: hautSocle - o.h / 2 + 8, z: o.z + 3, k: 2 });
      objet.innerHTML = o.svg;
    }

    // Les bulles : n = combien, d = diamètres mini/maxi, t = durées de montée mini/maxi (s).
    // Chaque univers peut les régler pour raconter SA boisson (vive, pétillante, fine…).
    const B = o.bulles || { n: 8, d: [10, 32], t: [5, 10] };
    // Une bulle = UN élément : --pose est sa place dans la salle, et l'animation « monte » du CSS
    // la fait grimper à partir de là. (Avant : un point fixe + la bulle animée dedans, soit deux
    // éléments à suivre par bulle ; il y en a près de 70.)
    for (let i = 0; i < B.n; i++) {
      const b = div('fizz', room);
      const cote = rnd() < .5 ? -1 : 1;
      place(b, { w: 0, h: 0, x: o.x + cote * (o.w / 2 + 20 + rnd() * 170), y: hautSocle - rnd() * 240, z: o.z + (rnd() - .35) * 240 });
      const pose = b.style.transform;
      if (rnd() < .4) b.classList.add('plein');
      b.style.cssText = `--pose:${pose};--bulle:${o.bulle};--d:${Math.round(B.d[0] + rnd() * (B.d[1] - B.d[0]))}px;--t:${(B.t[0] + rnd() * (B.t[1] - B.t[0])).toFixed(1)}s;--delai:-${(rnd() * 9).toFixed(1)}s`;
    }
    // la boîte que la caméra doit cadrer à cet arrêt (+ le fond, pour qu'un univers puisse l'habiller)
    return { x: o.x, y: hautSocle - o.h / 2, z: o.z, w: o.w, h: o.h, fond };
  }

  /* ------------------------------------------------------------------------
     Toute la galerie : hall → salles I à IV → salle du pack.
     data = { hall: theme, rose: theme, salles: [...], pack: { cote } }
     ------------------------------------------------------------------------ */
  O.construire = function (world, data) {
    const S = data.salles, rooms = [], stations = [], vivants = [];
    let zf = G.HALL.zf, zb = G.HALL.zb;
    salleEnChantier = 0;

    const UH = (O.univers || {}).hall || null;
    rooms.push(salle(world, {
      zf, zb, theme: data.hall, porte: true, univers: UH,
      enseigne: { num: S[0].num, nom: S[0].temps, theme: S[0].theme },
    }));

    S.forEach((s, i) => {
      salleEnChantier = i + 1;
      zf = zb; zb = zf - G.D;
      const cote = s.cote === 'droite' ? 1 : -1;
      const x = cote * G.ST_X, z = zf - G.ST_Z, suivante = S[i + 1];
      const U = (O.univers || {})[s.univers] || null;
      const r = salle(world, {
        zf, zb, theme: s.theme, porte: true, spot: { x, z, w: G.SOCLE.w }, cote, univers: U,
        enseigne: suivante
          ? { num: suivante.num, nom: suivante.temps, theme: suivante.theme }
          : { num: '×4', nom: 'Le pack', theme: data.rose },
      });
      const st = station(r.objets, {
        x, z, w: G.BT.w, h: G.BT.h, socle: G.SOCLE, fond: 'arche', bulle: BLANC, svg: O.bouteille(s),
        bulles: U && U.bulles,
      });
      stations.push(st);
      if (U && U.decor) {
        // la salle a son univers : c'est lui qui meuble
        // (yObjet = hauteur du milieu de la bouteille, mesurée depuis le haut de l'arche)
        const D = outils(r, { cote, st: { x, z, y: st.y }, theme: s.theme, salle: s, arche: st.fond, yObjet: st.y - (G.SOL - 860) });
        U.decor(D);
        D.vivants.forEach(fn => vivants.push({ salle: rooms.length, fn }));
      } else {
        // salle nue : deux cadres, le chiffre côté œuvre, une composition de bulles en face
        const zc = zf - 2090, n = S.length;
        cadre(r.objets, cote, zc, `<div class="cadre__art art-num"><b>${s.num}</b><span>${s.temps}</span></div>`);
        cadre(r.objets, -cote, zc, `<div class="cadre__art art-bulles" style="--a:${S[(i + 1) % n].theme.c};--b:${S[(i + n - 1) % n].theme.c}"><i></i><i></i><i></i></div>`);
      }
      rooms.push(r);
    });

    // --- Salle du pack ---
    // (plus profonde que les autres : il faut du recul pour lire l'affiche du fond
    //  sans que le pack reste dans le champ)
    salleEnChantier = S.length + 1;
    zf = zb; zb = zf - 3000;
    const cotePack = data.pack.cote === 'droite' ? 1 : -1, xp = cotePack * 400, zp = zf - 1300;
    const UP = (O.univers || {}).pack || null;
    const rp = salle(world, { zf, zb, theme: data.hall, porte: false, spot: { x: xp, z: zp, w: 640 }, cote: cotePack, univers: UP });
    rooms.push(rp);
    const pack = station(rp.objets, {
      x: xp, z: zp, w: 375, h: 640, socle: { w: 640, h: 120 }, fond: 'disque', bulle: ROSE,
      svg: O.pack(S.map(s => ({ c: s.theme.c, sur: s.theme.sur, num: s.num }))),
      bulles: UP && UP.bulles,
    });
    if (UP && UP.decor) {
      const D = outils(rp, { cote: cotePack, st: { x: xp, z: zp, y: pack.y }, theme: data.hall, arche: pack.fond, yObjet: 350 });
      UP.decor(D);
      D.vivants.forEach(fn => vivants.push({ salle: rooms.length - 1, fn }));
    }

    // Le carton posé devant le pack (pas de prix : le site n'en affiche nulle part).
    // Sur un écran étroit (téléphone, tablette tenue debout), il serait coupé par le bord de
    // l'écran et par l'étiquette : on ne le pose pas.
    if (!ETROIT) {
      const carton = div('pl carton-pack', rp.objets);
      place(carton, { w: 250, h: 126, x: xp - 215, y: G.SOL - 66, z: zp + 150, k: 2 });
      carton.style.transform += ' rotate(-3deg)';
      carton.innerHTML = '<div class="carton-pack__bande">ÉDITION NOËL 2026</div><div class="carton-pack__corps"><span>Pack Réveillon</span><b>4 × 75 cl</b></div>';
    }

    // Affiche « Menu des accords » sur le dernier mur
    const menu = { w: 620, h: 860, x: 0, y: -100, z: zb + 4 };
    const affiche = div('pl affiche', rp.objets);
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

    // vivants = les éléments du décor qui bougent avec la caméra (voir parcours.js)
    // --- Le décor du hall ---
    // (posé en dernier : les objets pendus tirent au sort leur balancement, et le faire ici
    //  ne change rien au tirage des salles déjà construites)
    if (UH && UH.decor) {
      salleEnChantier = 0;
      const D = outils(rooms[0], { cote: -1, theme: data.hall });
      UH.decor(D);
      D.vivants.forEach(fn => vivants.push({ salle: 0, fn }));
    }

    // --- Les bouchons (voir plus haut) : un par porte, juste derrière l'épaisseur du mur ---
    rooms.forEach((r, i) => {
      if (!r.porte || !rooms[i + 1]) return;
      r.bouchon = surface(r.el, { w: G.PORTE.w + 2, h: G.PORTE.h + 2, x: 0, y: G.SOL - G.PORTE.h / 2, z: r.zb - G.PORTE.ep - 1 }, BOUCHON.w, BOUCHON.h, () => {});
      r.bouchon.classList.add('bouchon');
    });
    peindreBouchons(rooms, false);

    return { rooms, stations, pack, menu, vivants, bouchons: () => peindreBouchons(rooms, true) };
  };
})();

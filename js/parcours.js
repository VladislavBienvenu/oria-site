/* ==========================================================================
   ORIA — parcours.js
   Le scroll pilote une caméra qui avance dans la galerie.

   Idée générale :
   1. la position de scroll devient un nombre u (en « hauteurs d'écran ») ;
   2. u donne la profondeur z de la caméra (elle ralentit devant chaque œuvre) ;
   3. z donne le reste de la pose (x, y, regard) en passant par des points clés ;
   4. on déplace TOUT le décor à l'inverse de la caméra : la même transformation
      CSS est donnée aux quelques couches du décor (murs et objets de chaque salle),
      rien d'autre ne bouge, c'est ce qui rend l'animation fluide.
   ========================================================================== */
(function () {
  'use strict';
  const O = window.Oria, G = O.G, P = G.P;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => Array.from(c.querySelectorAll(s));
  const borne = (v, a, b) => Math.min(b, Math.max(a, v));
  const rad = d => d * Math.PI / 180, deg = r => r * 180 / Math.PI;

  const world = $('#world'), lens = $('#lens'), piste = $('#piste');
  const ETROIT = matchMedia('(max-width: 760px), (max-aspect-ratio: 4/5)');   // même condition que le CSS
  const CALME = matchMedia('(prefers-reduced-motion: reduce)');

  /* ---------- 1. Lire les contenus dans le HTML et construire le décor ---------- */
  const theme = el => {
    const cs = getComputedStyle(el), v = n => cs.getPropertyValue(n).trim();
    return { c: v('--c'), c2: v('--c2'), ombre: v('--ombre'), sur: v('--sur'), liquide: v('--liquide') };
  };
  const elHero = $('.stop.hero'), elPack = $('.stop.pack'), elFin = $('.stop.fin');
  const salles = $$('.stop.salle').map(el => ({
    el,
    num: el.dataset.num, temps: el.dataset.temps, nom: el.dataset.nom || '',
    saveur: el.dataset.saveur.split('|'), citation: el.dataset.citation.split('|'),
    bulle: el.dataset.bulle, cote: el.dataset.cote, theme: theme(el),
    univers: el.dataset.univers || '',
  }));
  const geo = O.construire(world, {
    hall: theme(elHero), rose: theme(elPack), salles, pack: { cote: elPack.dataset.cote },
  });

  /* ---------- 2. Les arrêts de la visite ----------
     pause  = durée de l'arrêt, en hauteurs d'écran de scroll
     derive = distance (px monde) que la caméra continue de parcourir pendant l'arrêt,
              pour que l'image ne soit jamais complètement figée
     marche = scroll nécessaire pour rejoindre l'arrêt suivant */
  const arrets = [
    { el: elHero, type: 'hall', pause: .55, derive: 110, marche: 1.15 },
    ...salles.map((s, i) => ({ el: s.el, type: 'salle', cible: geo.stations[i], pause: 1, derive: 130, marche: 1.2 })),
    { el: elPack, type: 'pack', cible: geo.pack, pause: 1.1, derive: 110, marche: 1 },
    { el: elFin, type: 'fin', cible: geo.menu, pause: .9, derive: 50, marche: 0 },
  ];
  let uTotal = 0;
  arrets.forEach(a => { a.u0 = uTotal; a.u1 = uTotal + a.pause; uTotal = a.u1 + a.marche; });
  piste.style.setProperty('--u', uTotal.toFixed(2));

  let vw = 0, vh = 0, s = 1;      // taille de la fenêtre, échelle du décor
  let cles = [];                  // points de passage de la caméra, triés du plus proche au plus loin

  // Zone de l'écran laissée libre par le cartel : c'est là qu'on cadre l'œuvre.
  function zoneLibre(a) {
    const carte = a.el.firstElementChild;
    const haut = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--bar-h')) + 6;
    if (ETROIT.matches) return { g: 0, d: vw, h: haut, b: carte.offsetTop - 8 };
    const g = carte.offsetLeft, d = g + carte.offsetWidth;
    return g > vw - d ? { g: 0, d: g - 20, h: haut, b: vh - 10 } : { g: d + 20, d: vw, h: haut, b: vh - 10 };
  }

  /* Calcule où placer la caméra pour que la boîte « cible » apparaisse au centre
     de la zone, à la bonne taille. C'est une simple règle de trois :
     taille à l'écran = taille réelle × P / distance. */
  function cadrer(cible, zone, o) {
    const zl = (zone.d - zone.g) / s, zh = (zone.b - zone.h) / s;        // zone en px monde
    const sx = ((zone.g + zone.d) / 2 - vw / 2) / s;                     // son centre, par rapport au centre de l'écran
    const sy = ((zone.h + zone.b) / 2 - vh / 2) / s;
    const dist = borne(Math.max(P * cible.h / (zh * o.rempH), P * cible.w / (zl * o.rempL)), o.min, o.max);
    const lacet = o.lacet || 0;                                          // degrés ; + = la tête tourne à droite
    return {
      x: cible.x - dist * Math.tan(Math.atan(sx / P) + rad(lacet)),
      y: cible.y - sy * dist / P,
      z: cible.z + dist,
      lacet,
    };
  }

  function poseDe(a) {
    const etroit = ETROIT.matches;
    if (a.type === 'hall') {
      // sur mobile : on recule et on lève un peu la caméra pour dégager le logo en haut
      if (etroit) return { x: 0, y: -170, z: 1650, lacet: 0 };
      // sur grand écran : on tourne la tête pour que la porte soit à droite du texte
      const bloc = a.el.firstElementChild, droite = bloc.offsetLeft + bloc.offsetWidth;
      const cx = (droite + 40 + vw) / 2;
      return { x: 0, y: 0, z: 1150, lacet: -deg(Math.atan((cx - vw / 2) / s / P)) };
    }
    const zone = zoneLibre(a), versCible = Math.sign(a.cible.x);
    if (a.type === 'salle') return cadrer(a.cible, zone, { rempH: etroit ? .9 : .64, rempL: .8, min: 640, max: 1340, lacet: versCible * (etroit ? 7 : 3) });
    if (a.type === 'pack') return cadrer(a.cible, zone, { rempH: etroit ? .86 : .62, rempL: .7, min: 700, max: 1250, lacet: versCible * (etroit ? 11 : 3) });
    return cadrer(a.cible, zone, { rempH: etroit ? .96 : .84, rempL: .94, min: 700, max: 1380 });
  }

  // Recalcule tout ce qui dépend de la taille de la fenêtre
  function mesurer() {
    vw = window.innerWidth; vh = window.innerHeight;
    s = vh / 1000;                                   // le décor est pensé pour 1000 px de haut
    lens.style.setProperty('--s', s.toFixed(4));

    arrets.forEach(a => { a.pose = poseDe(a); a.pose.arret = true; });
    cles = [];
    arrets.forEach((a, i) => {
      const avant = arrets[i - 1];
      if (avant) {
        // 1) on contourne le socle qu'on vient de regarder (en lui jetant un dernier coup d'œil)
        if (avant.cible && avant.type !== 'fin') {
          const c = Math.sign(avant.cible.x);
          cles.push({ z: avant.cible.z + 260, x: -c * 130, y: 0, lacet: c * 5 });
        }
        // 2) on se remet dans l'axe pour passer la porte
        const porte = geo.rooms[i - 1] && a.type !== 'fin' ? geo.rooms[i - 1].zb : null;
        if (porte !== null) cles.push({ z: porte + 480, x: 0, y: 0, lacet: 0 });
      }
      cles.push(a.pose);
    });
    cles.sort((p, q) => q.z - p.z);
    tangentes();
    redessiner();
  }

  /* ---------- 3. Du scroll à la pose de la caméra ---------- */
  // u → z : lent pendant les pauses, fluide entre deux (courbe de Hermite :
  // elle raccorde les vitesses, donc aucun à-coup en entrant/sortant d'une pause)
  function zPour(u) {
    u = borne(u, 0, uTotal);
    for (let i = 0; i < arrets.length; i++) {
      const a = arrets[i], b = arrets[i + 1];
      if (u <= a.u1 || !b) {
        const t = borne((u - a.u0) / a.pause, 0, 1);
        return a.pose.z + a.derive * (.5 - t);
      }
      if (u < b.u0) {
        const duree = b.u0 - a.u1, t = (u - a.u1) / duree, t2 = t * t, t3 = t2 * t;
        const p0 = a.pose.z - a.derive / 2, p1 = b.pose.z + b.derive / 2;
        const m0 = -a.derive / a.pause * duree, m1 = -b.derive / b.pause * duree;
        return (2 * t3 - 3 * t2 + 1) * p0 + (t3 - 2 * t2 + t) * m0 + (-2 * t3 + 3 * t2) * p1 + (t3 - t2) * m1;
      }
    }
  }

  /* z → x, y, regard : la caméra suit UNE courbe continue qui passe par tous les points clés.
     Pour ça, chaque point reçoit une « pente » (sa vitesse latérale au passage) :
     - nulle devant une œuvre : la caméra s'y pose ;
     - ailleurs, une moyenne des pentes d'avant et d'après : elle traverse sans marquer d'arrêt.
     Pourquoi : avant, elle freinait à chaque point clé, d'où de petits à-coups de travers. */
  const AXES = ['x', 'y', 'lacet'];
  function tangentes() {
    cles.forEach((c, i) => {
      const a = cles[i - 1], b = cles[i + 1];
      c.m = {};
      AXES.forEach(k => {
        if (c.arret || !a || !b) { c.m[k] = 0; return; }
        const p1 = (c[k] - a[k]) / (a.z - c.z || 1), p2 = (b[k] - c[k]) / (c.z - b.z || 1);
        // si la courbe change de sens ici, pente nulle : elle ne dépasse jamais sa cible
        c.m[k] = p1 * p2 <= 0 ? 0 : 2 * p1 * p2 / (p1 + p2);
      });
    });
  }
  function posePour(z) {
    if (z >= cles[0].z) return cles[0];
    for (let i = 0; i < cles.length - 1; i++) {
      const a = cles[i], b = cles[i + 1];
      if (z >= b.z) {
        const h = a.z - b.z || 1, t = (a.z - z) / h, t2 = t * t, t3 = t2 * t, p = {};
        AXES.forEach(k => {     // courbe de Hermite, la même que pour la profondeur (zPour)
          p[k] = (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * h * a.m[k] + (-2 * t3 + 3 * t2) * b[k] + (t3 - t2) * h * b.m[k];
        });
        return p;
      }
    }
    return cles[cles.length - 1];
  }

  /* ---------- 4. Interface : cartels, plan, salles à afficher ---------- */
  const liensPlan = $$('.plan__pt');
  let salleActive = -1;

  function majInterface(u, z, avance) {
    arrets.forEach((a, i) => {
      const dernier = i === arrets.length - 1;
      const actif = u >= a.u0 - (i ? .26 : 9) && u <= a.u1 + (dernier ? 9 : .1);
      if (actif !== a.actif) {
        a.actif = actif;
        a.el.classList.toggle('is-active', actif);
        // la salle sait que son cartel est affiché (sur écran étroit, ce qu'il couperait lui laisse la place)
        if (a.type === 'salle') geo.rooms[i].objets.classList.toggle('is-arret', actif);
      }
    });

    // dans quelle salle est la caméra ? (on bascule un peu avant de passer la porte)
    let idx = 0;
    geo.rooms.forEach((r, i) => { if (z < r.zf + 250) idx = i; });
    // (le chantier du décor peint d'abord la salle où l'on est : voir galerie.js)
    if (O.chantier) O.chantier.camera(idx, avance);
    if (idx !== salleActive) {
      salleActive = idx;
      liensPlan.forEach((l, i) => l.classList.toggle('is-active', i === idx));
      document.body.dataset.zone = idx === 0 ? 'hall' : idx === geo.rooms.length - 1 ? 'pack' : 'salle';
    }

    /* Quelles salles afficher ?
       - Devant nous : toutes, en temps normal (par les portes en enfilade, on voit jusqu'au
         fond de la galerie). En mode léger, seulement la salle où l'on est et les deux
         suivantes : plus loin, on ne verrait la salle que par trois portes, sur quelques
         pixels. On la masque, et la dernière porte affichée reçoit un « bouchon » qui montre
         la suite en simplifié (voir galerie.js). Pourquoi : chaque salle affichée est dessinée
         en entier à chaque image, même cachée derrière un mur ; six salles, c'est deux fois le
         travail de trois. (On ne le fait pas en temps normal : le bouchon est moins beau que
         la vraie salle, et Safari marque un à-coup de 60 à 100 ms chaque fois qu'il rallume
         une salle.)
       - Derrière nous : elle ne sert plus. On la masque 300 px après avoir passé la porte, pas
         pile dessus : quand on revient en arrière, la salle est ainsi ré-affichée alors qu'elle
         est encore dans notre dos, et le navigateur a le temps de recharger ses images avant
         qu'on la voie. (300 pour afficher, 340 pour masquer : sans cet écart, une caméra posée
         pile sur la limite ferait clignoter la salle.)
       Ré-afficher une salle coûte une image lente à Safari (il recharge toutes ses images d'un
       coup) : on rallume donc les couches une par une, les murs puis les objets à l'image suivante,
       et la salle la plus proche d'abord. */
    const derniere = leger ? idx + 2 : geo.rooms.length;
    let aRallumer = 1;      // au plus UNE couche rallumée par image, toutes salles confondues
    geo.rooms.forEach((r, i) => {
      r.derriere = z < r.zb - (r.derriere ? 300 : 340);
      const cache = sceneCachee || r.derriere || i > derniere;
      if (cache) {
        if (!r.cache) { r.cache = true; r.allumees = 0; r.vues.forEach(v => { v.style.display = 'none'; }); boucher(i, true); }
      } else if (r.cache || r.allumees < r.vues.length) {
        r.cache = false;
        if (aRallumer) {
          aRallumer--;
          r.vues[r.allumees++].style.display = '';
          if (r.allumees === r.vues.length) boucher(i, false);       // la salle est complète : son bouchon s'en va
        }
        if (r.allumees < r.vues.length) aRedessiner = true;          // la suite à l'image suivante
      }
    });
  }
  // le bouchon de la porte qui mène à la salle i (il est dans la salle d'avant)
  function boucher(i, oui) {
    const avant = geo.rooms[i - 1];
    if (avant && avant.bouchon) avant.bouchon.style.display = oui ? 'block' : '';
  }

  /* ---------- Mode léger, mode diaporama ----------
     Sur une machine qui n'arrive pas à suivre, on allège, en deux crans.

     MODE LÉGER : plus rien ne bouge tout seul (ni bulles, ni balancement, ni scintillement :
     voir « .leger » dans le CSS), on n'affiche que la salle où l'on est et les deux suivantes
     (voir majInterface), et la souris ne fait plus tourner la tête. Le décor des salles, lui,
     reste entier. On y passe quand les images mettent plus de 40 ms à s'afficher (moins de
     25 par seconde) pendant 1,5 s en tout.

     MODE DIAPORAMA : la caméra ne marche plus, elle se pose directement devant chaque œuvre,
     au moment où son cartel arrive. On y passe dans deux cas :
     1. le navigateur n'a pas d'accélération graphique (carte graphique absente, désactivée ou
        refusée par le navigateur) : il calcule alors toute la 3D avec le processeur, et il
        lui faut un tiers de seconde par image, quoi qu'on allège. Une marche à 3 images par
        seconde est pénible ; une suite de vues fixes qui répondent tout de suite ne l'est pas ;
     2. même en mode léger, les images mettent encore plus de 125 ms (moins de 8 par seconde)
        pendant 3 s en tout.

     Un à-coup isolé ne compte pas : chaque image rapide efface trois fois sa durée du compteur.
     On ne revient pas en arrière pendant la visite : le décor ne doit pas changer d'allure
     toutes les dix secondes.
     Pour voir ces modes sur une machine rapide : ajoute ?leger ou ?diapo à l'adresse de la page. */
  let leger = false, diapo = false, tempsLent = 0, enAttente = true, pretDepuis = 0;
  // en diaporama dès le départ, le décor reste masqué tant qu'il n'est pas peint : derrière l'écran
  // de chargement, le navigateur n'a ainsi rien à calculer, et les images se peignent bien plus vite
  let sceneCachee = false;
  // (pourquoi on a changé de mode, et à quelle seconde : le panneau de diagnostic l'affiche)
  const raisons = [];
  const noter = pourquoi => { if (pourquoi) raisons.push(pourquoi + ' (à ' + Math.round(performance.now() / 1000) + ' s)'); };
  function passerEnLeger(pourquoi) {
    if (leger) return;
    noter(pourquoi);
    leger = true; tempsLent = 0;
    document.documentElement.classList.add('leger');
    sourisX = sourisY = 0;
    redessiner();
  }
  function passerEnDiapo(pourquoi) {
    if (diapo) return;
    noter(pourquoi);
    passerEnLeger();
    diapo = true;
    document.documentElement.classList.add('diapo');
  }
  function sansAcceleration() {
    try {
      // (on demande au navigateur un dessin 3D « seulement s'il est rapide » : il refuse quand il n'a que le processeur)
      const gl = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true });
      if (!gl) return true;
      const rendre = gl.getExtension('WEBGL_lose_context');
      if (rendre) rendre.loseContext();
      return false;
    } catch (e) { return false; }
  }
  function surveiller(t, ecoule) {
    if (enAttente) {
      // on ne mesure qu'une fois le décor peint et l'écran de chargement parti (avant, les images lentes sont normales)
      if (O.chantier.avancement() < 1) return;
      if (sceneCachee) { sceneCachee = false; aRedessiner = true; }      // le décor est peint : on peut le montrer
      if (!geo.bouchonsPeints) { geo.bouchonsPeints = true; geo.bouchons(); }      // les bouchons prennent les vraies couleurs des salles
      if (document.getElementById('chargement')) return;
      enAttente = false; pretDepuis = t;
    }
    if (diapo || document.hidden || t - pretDepuis < 2000 || ecoule <= 0 || ecoule > 1) return;
    // (le même compteur sert aux deux crans : 40 ms pour passer en léger, puis 125 ms pour passer en diaporama)
    const seuil = leger ? .125 : .04, limite = leger ? 3 : 1.5;
    tempsLent = ecoule > seuil ? tempsLent + ecoule : Math.max(0, tempsLent - 3 * ecoule);
    if (tempsLent > limite) {
      if (leger) passerEnDiapo('diaporama : images encore trop lentes en mode léger, plus de 125 ms');
      else passerEnLeger('léger : images trop lentes, plus de 40 ms');
    }
  }
  document.addEventListener('visibilitychange', () => { tempsLent = 0; });
  // En diaporama, quelle vue pour cette position de la page ? Celle du dernier arrêt dont le cartel
  // a commencé à arriver (le même seuil que dans majInterface) : la vue et son cartel changent ensemble.
  function vueDiapo(u) {
    let k = 0;
    arrets.forEach((a, i) => { if (u >= a.u0 - .26) k = i; });
    return (arrets[k].u0 + arrets[k].u1) / 2;
  }

  /* ---------- 5. La boucle d'animation ---------- */
  let uVise = 0, uActuel = 0, uVitesse = 0, uVu = -1, premier = true;
  let sourisX = 0, sourisY = 0, mx = 0, my = 0;
  let aRedessiner = true, dernierT = 0, camera = '';

  /* La boucle ne tourne que quand il y a quelque chose à calculer : tant que la caméra marche,
     que la tête tourne ou que le décor se charge. Le reste du temps elle dort, et c'est un
     événement (scroll, souris, fenêtre redimensionnée) qui la réveille.
     Pourquoi : chaque tour de boucle oblige le navigateur à refaire tout son cycle (styles,
     calques), même si rien n'a changé. Les bulles et le balancement, eux, sont animés par la
     carte graphique : sans la boucle, le processeur n'a plus rien à faire quand on regarde
     une salle sans bouger. */
  let enVeille = false;
  function reveiller() {
    if (!enVeille) return;
    enVeille = false; dernierT = 0;       // (dernierT à 0 : le temps passé à dormir n'est pas une image lente)
    requestAnimationFrame(image);
  }
  function redessiner() { aRedessiner = true; reveiller(); }

  const scrollMax = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const lireScroll = () => { uVise = borne(window.scrollY / scrollMax(), 0, 1) * uTotal; reveiller(); };

  /* Quand le visiteur a coupé les animations (réglage « réduire les animations » du système,
     souvent choisi pour gagner en performances), le navigateur ne lisse plus la molette : la
     page avance d'un coup à chaque cran. Si la caméra était collée au scroll, l'image sauterait
     8 fois par seconde. On la fait donc glisser vers sa cible avec un « ressort amorti » : elle
     accélère puis freine en douceur, sans jamais dépasser. Ce n'est pas une animation de
     décor : c'est la réponse au geste, et elle s'arrête une demi-seconde après lui.
     DOUCEUR = temps de réponse en secondes ; SAUT = au-delà de cette distance (en hauteurs
     d'écran : touche Fin, clic dans la barre de défilement), on se pose directement plutôt
     que de traverser plusieurs salles en courant. */
  const DOUCEUR = .15, SAUT = 1.5;
  // Après le chargement, la boucle reste éveillée quelques secondes même si rien ne bouge : c'est là
  // que surveiller() juge si la machine suit, avant que le visiteur ait commencé à scroller.
  const VEILLE = 6000;
  function glisser(dt) {
    if (Math.abs(uVise - uActuel) > SAUT) { uActuel = uVise; uVitesse = 0; return; }
    // solution exacte du ressort : le résultat est le même à 20 ou à 120 images par seconde
    const w = 2 / DOUCEUR, e = Math.exp(-w * dt), d = uActuel - uVise, elan = (uVitesse + w * d) * dt;
    uActuel = uVise + (d + elan) * e;
    uVitesse = (uVitesse - w * elan) * e;
  }

  function image(t) {
    // (dt va jusqu'à 0,25 s : sur une machine lente, qui affiche 5 ou 10 images par seconde, la
    //  caméra doit rattraper le scroll aussi vite qu'ailleurs. Avec l'ancienne limite de 0,05 s,
    //  elle prenait du retard à chaque image lente et semblait traîner derrière le geste.)
    // (au réveil on ne sait pas combien de temps a duré la dernière image : on compte une image normale,
    //  pour que la caméra parte tout de suite)
    const ecoule = dernierT ? (t - dernierT) / 1000 : 0, dt = dernierT ? Math.min(.25, ecoule) : 1 / 60;
    dernierT = t;
    surveiller(t, ecoule);
    const calme = CALME.matches;
    // la caméra « rattrape » le scroll avec un peu d'inertie : c'est ce qui donne la sensation de marche
    const k = 1 - Math.exp(-dt * 6.5);
    const kS = calme ? 1 : 1 - Math.exp(-dt * 4);
    // où la caméra doit aller : là où est la page, ou, en diaporama, devant l'œuvre la plus proche
    const cible = diapo ? vueDiapo(uVise) : uVise;
    const du = cible - uActuel, dmx = sourisX - mx, dmy = sourisY - my;

    if (aRedessiner || uVise !== uVu || Math.abs(du) > .0004 || Math.abs(uVitesse) > .002 || Math.abs(dmx) > .001 || Math.abs(dmy) > .001) {
      aRedessiner = false;      // (remis à true par majInterface s'il reste une couche à rallumer à l'image suivante)
      uVu = uVise;
      if (premier || diapo || (Math.abs(du) < .0004 && Math.abs(uVitesse) <= .002)) { uActuel = cible; uVitesse = 0; }
      else if (calme) glisser(dt);
      else { uActuel += du * k; uVitesse = 0; }
      mx += dmx * kS; my += dmy * kS;

      const z = zPour(uActuel), p = posePour(z);
      // la souris fait légèrement tourner la tête (parallaxe)
      const lacet = p.lacet + mx * 2.2, tangage = -my * 1.3;
      const x = p.x + mx * 28, y = p.y + my * 12;
      camera =
        `translateZ(${P}px) rotateX(${tangage.toFixed(3)}deg) rotateY(${lacet.toFixed(3)}deg) ` +
        `translate3d(${(-x).toFixed(2)}px,${(-y).toFixed(2)}px,${(-z).toFixed(2)}px)`;
      // (les cartels suivent la page ; en diaporama la caméra, elle, est déjà devant l'œuvre)
      majInterface(diapo ? uVise : uActuel, z, !diapo && Math.abs(du) > .002);     // « avance » = la caméra marche encore (la souris seule ne compte pas)
      // la même transformation pour toutes les couches affichées (murs et objets de chaque salle) :
      // elles bougent donc d'un seul bloc, comme si c'était une seule scène
      geo.rooms.forEach(r => { if (!r.cache && r.camera !== camera) { r.camera = camera; r.el.style.transform = camera; r.objets.style.transform = camera; } });
      // le décor « vivant » (ex. le soleil qui tourne) suit la caméra, seulement dans les salles affichées
      geo.vivants.forEach(v => { if (!geo.rooms[v.salle].cache) v.fn(z); });
      premier = false;
    } else if (!enAttente && (leger || t - pretDepuis > VEILLE)) {
      // rien n'a bougé pendant cette image : la boucle s'endort jusqu'au prochain événement
      enVeille = true;
      return;
    }
    requestAnimationFrame(image);
  }

  /* ---------- 6. Événements ---------- */
  window.addEventListener('scroll', lireScroll, { passive: true });
  window.addEventListener('resize', () => { mesurer(); lireScroll(); });
  window.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || CALME.matches || leger) return;
    sourisX = (e.clientX / vw - .5) * 2;
    sourisY = (e.clientY / vh - .5) * 2;
    reveiller();
  }, { passive: true });

  // Liens internes (#salle-2, #pack…) : on scrolle jusqu'au milieu de l'arrêt correspondant
  function allerA(id, dUnCoup) {
    const a = arrets.find(x => x.el.id === id);
    if (!a) return false;
    const u = a.type === 'fin' ? uTotal : (a.u0 + a.u1) / 2;
    const direct = dUnCoup || CALME.matches || diapo;
    window.scrollTo({ top: u / uTotal * scrollMax(), behavior: direct ? 'auto' : 'smooth' });
    if (direct) { lireScroll(); premier = true; redessiner(); }     // la caméra s'y pose directement, sans trajet
    return true;
  }
  document.addEventListener('click', e => {
    const lien = e.target.closest('a[href^="#"]');
    if (lien && allerA(lien.getAttribute('href').slice(1))) e.preventDefault();
  });

  if (/[?&]leger\b/.test(location.search)) passerEnLeger('léger : demandé dans l\'adresse');
  if (/[?&]diapo\b/.test(location.search)) passerEnDiapo('diaporama : demandé dans l\'adresse');
  else if (sansAcceleration()) passerEnDiapo('diaporama : le navigateur n\'a pas d\'accélération graphique');
  if (diapo) sceneCachee = true;
  mesurer();
  /* Où commence la visite ? Toujours à l'entrée, y compris quand on recharge la page : dans
     index.html, « history.scrollRestoration = 'manual' » empêche le navigateur de remettre la
     page là où on l'avait laissée. Seule exception : un lien direct vers une salle
     (ex. index.html#salle-3), la première fois qu'on l'ouvre ; si on recharge, retour à l'entrée. */
  const navigation = performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  const recharge = !!navigation && navigation.type === 'reload';
  window.scrollTo(0, 0);
  if (location.hash && !recharge) allerA(location.hash.slice(1), true);
  lireScroll();
  requestAnimationFrame(image);
  // Poser la caméra pile sur la position de la page, sans glissade : js/chargement.js
  // l'appelle au moment où l'écran de chargement s'efface.
  // (et si le décor était encore masqué, on le montre : l'écran de chargement s'en va)
  O.recaler = () => { lireScroll(); sceneCachee = false; premier = true; redessiner(); };
  // les polices changent la taille des cartels : on re-mesure quand elles sont là
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(mesurer);
  window.addEventListener('load', mesurer);

  // pratique pour bidouiller dans la console du navigateur : Oria.debug.arrets, etc.
  O.debug = { arrets, geo, zPour, posePour, get cles() { return cles; }, get camera() { return camera; }, get leger() { return leger; }, get diapo() { return diapo; }, get veille() { return enVeille; }, get raison() { return raisons.join(' ; '); } };

  // ?diag dans l'adresse : on charge le panneau de diagnostic (js/diag.js), qui montre ce que le
  // navigateur utilise vraiment et mesure la fluidité. Les autres visiteurs ne le téléchargent jamais.
  if (/[?&]diag\b/.test(location.search)) {
    const outil = document.createElement('script');
    outil.src = 'js/diag.js';
    document.head.appendChild(outil);
  }
})();

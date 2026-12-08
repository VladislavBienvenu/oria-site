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
    aRedessiner = true;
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

    // les salles derrière nous ne servent plus : on les masque pour soulager le navigateur.
    // On le fait 300 px après avoir passé la porte, pas pile dessus : quand on revient en
    // arrière, la salle est ainsi ré-affichée alors qu'elle est encore dans notre dos, et le
    // navigateur a le temps de recharger ses images avant qu'on la voie. (300 pour afficher,
    // 340 pour masquer : sans cet écart, une caméra posée pile sur la limite ferait clignoter la salle.)
    // Ré-afficher une salle coûte une image lente à Safari (il recharge toutes ses images d'un
    // coup) : on rallume donc ses couches une par une, les murs puis les objets à l'image suivante.
    geo.rooms.forEach(r => {
      const cache = z < r.zb - (r.cache ? 300 : 340);
      if (cache !== r.cache) {
        r.cache = cache;
        if (cache) { r.vues.forEach(v => { v.style.display = 'none'; }); r.aRallumer = 0; }
        else { r.vues[0].style.display = ''; r.aRallumer = 1; aRedessiner = true; }
      } else if (r.aRallumer) {
        r.vues[r.aRallumer].style.display = '';
        r.aRallumer = r.aRallumer + 1 < r.vues.length ? r.aRallumer + 1 : 0;
        if (r.aRallumer) aRedessiner = true;
      }
    });
  }

  /* ---------- 5. La boucle d'animation ---------- */
  let uVise = 0, uActuel = 0, uVitesse = 0, premier = true;
  let sourisX = 0, sourisY = 0, mx = 0, my = 0;
  let aRedessiner = true, dernierT = 0, camera = '';

  const scrollMax = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const lireScroll = () => { uVise = borne(window.scrollY / scrollMax(), 0, 1) * uTotal; };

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
  function glisser(dt) {
    if (Math.abs(uVise - uActuel) > SAUT) { uActuel = uVise; uVitesse = 0; return; }
    // solution exacte du ressort : le résultat est le même à 20 ou à 120 images par seconde
    const w = 2 / DOUCEUR, e = Math.exp(-w * dt), d = uActuel - uVise, elan = (uVitesse + w * d) * dt;
    uActuel = uVise + (d + elan) * e;
    uVitesse = (uVitesse - w * elan) * e;
  }

  function image(t) {
    const ecoule = (t - dernierT) / 1000 || 0, dt = Math.min(.05, ecoule);
    dernierT = t;
    const calme = CALME.matches;
    // la caméra « rattrape » le scroll avec un peu d'inertie : c'est ce qui donne la sensation de marche
    const k = 1 - Math.exp(-dt * 6.5);
    const kS = calme ? 1 : 1 - Math.exp(-dt * 4);
    const du = uVise - uActuel, dmx = sourisX - mx, dmy = sourisY - my;

    if (aRedessiner || Math.abs(du) > .0004 || Math.abs(uVitesse) > .002 || Math.abs(dmx) > .001 || Math.abs(dmy) > .001) {
      aRedessiner = false;      // (remis à true par majInterface s'il reste une couche à rallumer à l'image suivante)
      if (premier || (Math.abs(du) < .0004 && Math.abs(uVitesse) <= .002)) { uActuel = uVise; uVitesse = 0; }
      else if (calme) glisser(Math.min(.1, ecoule));      // (jusqu'à 0,1 s : sur une machine lente, la caméra ne prend pas de retard)
      else { uActuel += du * k; uVitesse = 0; }
      mx += dmx * kS; my += dmy * kS;

      const z = zPour(uActuel), p = posePour(z);
      // la souris fait légèrement tourner la tête (parallaxe)
      const lacet = p.lacet + mx * 2.2, tangage = -my * 1.3;
      const x = p.x + mx * 28, y = p.y + my * 12;
      camera =
        `translateZ(${P}px) rotateX(${tangage.toFixed(3)}deg) rotateY(${lacet.toFixed(3)}deg) ` +
        `translate3d(${(-x).toFixed(2)}px,${(-y).toFixed(2)}px,${(-z).toFixed(2)}px)`;
      majInterface(uActuel, z, Math.abs(du) > .002);     // « avance » = la caméra marche encore (la souris seule ne compte pas)
      // la même transformation pour toutes les couches affichées (murs et objets de chaque salle) :
      // elles bougent donc d'un seul bloc, comme si c'était une seule scène
      geo.rooms.forEach(r => { if (!r.cache) { r.el.style.transform = camera; r.objets.style.transform = camera; } });
      // le décor « vivant » (ex. le soleil qui tourne) suit la caméra, seulement dans les salles affichées
      geo.vivants.forEach(v => { if (!geo.rooms[v.salle].cache) v.fn(z); });
      premier = false;
    }
    requestAnimationFrame(image);
  }

  /* ---------- 6. Événements ---------- */
  window.addEventListener('scroll', lireScroll, { passive: true });
  window.addEventListener('resize', () => { mesurer(); lireScroll(); });
  window.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || CALME.matches) return;
    sourisX = (e.clientX / vw - .5) * 2;
    sourisY = (e.clientY / vh - .5) * 2;
  }, { passive: true });

  // Liens internes (#salle-2, #pack…) : on scrolle jusqu'au milieu de l'arrêt correspondant
  function allerA(id, dUnCoup) {
    const a = arrets.find(x => x.el.id === id);
    if (!a) return false;
    const u = a.type === 'fin' ? uTotal : (a.u0 + a.u1) / 2;
    const direct = dUnCoup || CALME.matches;
    window.scrollTo({ top: u / uTotal * scrollMax(), behavior: direct ? 'auto' : 'smooth' });
    if (direct) { lireScroll(); premier = true; aRedessiner = true; }     // la caméra s'y pose directement, sans trajet
    return true;
  }
  document.addEventListener('click', e => {
    const lien = e.target.closest('a[href^="#"]');
    if (lien && allerA(lien.getAttribute('href').slice(1))) e.preventDefault();
  });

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
  O.recaler = () => { lireScroll(); premier = true; aRedessiner = true; };
  // les polices changent la taille des cartels : on re-mesure quand elles sont là
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(mesurer);
  window.addEventListener('load', mesurer);

  // pratique pour bidouiller dans la console du navigateur : Oria.debug.arrets, etc.
  O.debug = { arrets, geo, zPour, posePour, get cles() { return cles; }, get camera() { return camera; } };
})();

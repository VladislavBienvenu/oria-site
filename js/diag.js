/* Oria — panneau de diagnostic.
   Il ne se charge que si l'adresse contient ?diag (voir la fin de js/affichage.js) : les
   visiteurs normaux ne le téléchargent jamais.
   À quoi il sert : quand le site rame sur une machine, on ne peut pas deviner pourquoi de
   loin. Ce panneau affiche ce que le navigateur utilise vraiment (quelle carte graphique,
   quelle cadence d'écran, quel mode du site) et chronomètre chaque image pendant le scroll.
   Rien n'est envoyé nulle part : le rapport reste à l'écran, et le bouton « Copier » le met
   dans le presse-papiers pour pouvoir le coller dans un message. */
(function () {
  'use strict';
  const O = window.Oria;
  if (!O || document.getElementById('diag')) return;

  /* ---------- 1. Ce que le navigateur annonce ---------- */
  // Le nom de la carte graphique, tel que le navigateur le voit (on le lui demande par WebGL,
  // le dessin 3D du navigateur : c'est le seul endroit où il donne ce nom).
  function carteGraphique() {
    try {
      const gl = document.createElement('canvas').getContext('webgl');
      if (!gl) return 'aucune : le navigateur refuse le dessin 3D (WebGL)';
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      const nom = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
      const rendre = gl.getExtension('WEBGL_lose_context');
      if (rendre) rendre.loseContext();
      return nom;
    } catch (e) { return 'inconnue (' + e.message + ')'; }
  }
  // Le même test que le site (index.html) : le navigateur a-t-il une vraie accélération graphique ?
  function acceleration() {
    try {
      const gl = document.createElement('canvas').getContext('webgl', { failIfMajorPerformanceCaveat: true });
      if (!gl) return false;
      const rendre = gl.getExtension('WEBGL_lose_context');
      if (rendre) rendre.loseContext();
      return true;
    } catch (e) { return false; }
  }
  const carte = carteGraphique(), accel = acceleration();
  // ces noms-là ne sont pas des cartes graphiques : c'est le processeur qui dessine à leur place
  const logiciel = /swiftshader|llvmpipe|software|basic render|warp/i.test(carte);
  let autreCarte = '';      // la carte vue par WebGPU, l'autre porte d'accès à la carte graphique (quand le navigateur l'a)
  if (navigator.gpu && navigator.gpu.requestAdapter) {
    navigator.gpu.requestAdapter().then(a => {
      const i = a && a.info;
      autreCarte = i ? [i.vendor, i.architecture, i.description || i.device].filter(Boolean).join(' / ') : 'aucune';
    }).catch(() => { autreCarte = 'refusée'; });
  }
  const media = q => window.matchMedia && window.matchMedia(q).matches;
  const marques = navigator.userAgentData && navigator.userAgentData.brands
    ? navigator.userAgentData.brands.filter(b => !/not.?a.?brand/i.test(b.brand)).map(b => b.brand + ' ' + b.version).join(', ') : '';

  /* ---------- 2. Le chronomètre ---------- */
  // Une image « dure » le temps qui sépare deux passages du navigateur dans requestAnimationFrame.
  // À 60 images par seconde : 16,7 ms. À 144 : 6,9 ms. Une image de 50 ms, c'est un à-coup visible.
  const direct = [];                        // les 5 dernières secondes : { t, d }
  const scrolls = [];                       // les images affichées pendant que TU scrolles
  let auto = null, phase = '';              // le test automatique : { aller: [], retour: [] }
  const pires = [];                         // les 6 images les plus longues, et où elles sont tombées
  let avant = 0, dernierScroll = -1e9, base = 0;
  const molette = { crans: 0, somme: 0, mode: -1, dernier: 0, rafale: 0 };
  let longues = 0, pireLongue = 0;

  const maxScroll = () => Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  const ou = () => Math.round(window.scrollY / maxScroll() * 100) + ' % de la visite';
  function tic(t) {
    const d = avant ? t - avant : 0;
    avant = t;
    if (d > 0 && d < 1000) {              // (plus d'une seconde : l'onglet était caché, ça ne compte pas)
      direct.push({ t, d });
      while (direct.length && t - direct[0].t > 5000) direct.shift();
      const enScroll = t - dernierScroll < 250;
      if (phase) auto[phase].push(d);
      else if (enScroll) scrolls.push(d);
      if ((phase || enScroll) && (pires.length < 6 || d > pires[pires.length - 1].d)) {
        pires.push({ d, ou: ou(), quand: phase ? 'test ' + phase : 'scroll' });
        pires.sort((a, b) => b.d - a.d);
        pires.length = Math.min(6, pires.length);
      }
    }
    requestAnimationFrame(tic);
  }
  requestAnimationFrame(tic);
  window.addEventListener('scroll', () => { dernierScroll = performance.now(); }, { passive: true });
  // la molette : de combien la page avance à chaque cran (souris à crans, pavé tactile, molette « libre »…)
  window.addEventListener('wheel', e => {
    const t = performance.now();
    molette.crans++; molette.somme += Math.abs(e.deltaY); molette.mode = e.deltaMode;
    if (t - molette.dernier < 40) molette.rafale++;
    molette.dernier = t;
  }, { passive: true });
  // les « tâches longues » : chaque fois que le navigateur reste bloqué plus de 50 ms (Chrome, Edge, Opera)
  try {
    new PerformanceObserver(l => l.getEntries().forEach(e => { longues++; pireLongue = Math.max(pireLongue, e.duration); }))
      .observe({ type: 'longtask', buffered: true });
  } catch (e) { longues = -1; }

  const tri = l => l.slice().sort((a, b) => a - b);
  const ms = n => (n < 10 ? n.toFixed(1) : Math.round(n)) + ' ms';
  function resume(l) {
    if (l.length < 5) return 'pas encore assez d\'images (' + l.length + ')';
    const s = tri(l), med = s[s.length >> 1], p95 = s[Math.floor(s.length * .95)];
    const plus = n => l.filter(d => d > n).length;
    // « sautée » : l'image a duré plus d'une fois et demie la cadence de l'écran, il en manque donc au moins une
    const sautees = base ? l.filter(d => d > base * 1.5).length : 0;
    return l.length + ' images · médiane ' + ms(med) + ' (' + Math.round(1000 / med) + ' images/s) · 95 % sous ' + ms(p95) +
      ' · pire ' + ms(s[s.length - 1]) + '\n     plus de 25 ms : ' + plus(25) + ' · plus de 50 ms : ' + plus(50) + ' · plus de 100 ms : ' + plus(100) +
      ' · images sautées : ' + sautees + ' (' + Math.round(sautees / l.length * 100) + ' %)';
  }

  /* ---------- 3. Le test automatique ----------
     Le site fait défiler la page tout seul, à vitesse constante : 10 s pour l'aller, 10 s pour
     le retour. Pourquoi : ça mesure seulement la vitesse d'affichage, sans la molette ni la
     main. Si ce test est fluide mais que le scroll à la molette ne l'est pas, le problème
     vient de la molette et non de l'affichage. */
  function tester() {
    if (phase) return;
    auto = { aller: [], retour: [] };
    const DUREE = 10000;
    let t0 = 0;
    const pas = t => {
      t0 = t0 || t;
      const k = Math.min(1, (t - t0) / DUREE);
      window.scrollTo({ top: maxScroll() * (phase === 'aller' ? k : 1 - k), behavior: 'instant' });
      if (k < 1) return requestAnimationFrame(pas);
      if (phase === 'aller') { phase = 'retour'; t0 = 0; return requestAnimationFrame(pas); }
      phase = '';
      afficher();
    };
    window.scrollTo({ top: 0, behavior: 'instant' });
    setTimeout(() => { phase = 'aller'; requestAnimationFrame(pas); }, 700);
  }

  /* ---------- 4. Le rapport ---------- */
  function rapport() {
    const d = O.debug || {}, ch = O.chantier || {};
    const maintenant = tri(direct.map(x => x.d)), med = maintenant.length ? maintenant[maintenant.length >> 1] : 0;
    // la cadence de l'écran = la plus petite médiane vue (au repos, quand rien ne force)
    if (maintenant.length > 60 && med > 0 && (!base || med < base)) base = med;
    const toiles = [].slice.call(document.querySelectorAll('#world canvas'));
    const mpx = toiles.reduce((a, c) => a + c.width * c.height, 0) / 1e6;
    const journal = ch.journal || [], fin = journal.length ? journal[journal.length - 1][3] : 0;
    // la vue du site (voir index.html), et pourquoi elle a été choisie
    const vue = O.affichage || {};
    const mode = ({ simple: 'VUE SIMPLE', calme: 'galerie calme', animee: 'galerie animée' }[vue.vue] || '?') + (d.leger ? ' en MODE LÉGER' : '');
    const pourquoi = [vue.raison, d.raison].filter(Boolean).join(' ; ');
    const l = [];
    l.push('ORIA — diagnostic · ' + new Date().toLocaleString('fr-FR'));
    if (!accel || logiciel) l.push('>>> Le navigateur n\'utilise PAS la carte graphique : ' +
      (vue.vue === 'simple' ? 'le site s\'affiche en vue simple, sans 3D.' : 'c\'est la cause du lag.') + ' <<<');
    else if (d.leger || vue.vue === 'simple') l.push('>>> Le site est en ' + mode + ' : ' + (pourquoi || '?') + ' <<<');
    l.push('Carte graphique vue par le navigateur : ' + carte);
    if (autreCarte) l.push('  (par WebGPU : ' + autreCarte + ')');
    l.push('Accélération graphique : ' + (accel ? 'oui' : 'NON'));
    l.push('Navigateur : ' + (marques ? marques + ' · ' : '') + (navigator.platform || ''));
    l.push('  ' + navigator.userAgent);
    l.push('Écran : ' + screen.width + '×' + screen.height + ' · fenêtre ' + window.innerWidth + '×' + window.innerHeight +
      ' · zoom/densité ' + (+(window.devicePixelRatio || 1).toFixed(2)) + ' · HDR ' + (media('(dynamic-range: high)') ? 'oui' : 'non'));
    l.push('Cadence de l\'écran : ' + (base ? Math.round(1000 / base) + ' images/s (' + ms(base) + ' par image)' : 'mesure en cours…'));
    l.push('Processeur : ' + (navigator.hardwareConcurrency || '?') + ' fils' + (navigator.deviceMemory ? ' · mémoire annoncée ' + navigator.deviceMemory + ' Go ou plus' : '') +
      (performance.memory ? ' · page ' + Math.round(performance.memory.usedJSHeapSize / 1e6) + ' Mo' : ''));
    l.push('Animations réduites (réglage du système) : ' + (media('(prefers-reduced-motion: reduce)') ? 'OUI' : 'non'));
    l.push('Vue du site : ' + mode + (pourquoi ? ' — ' + pourquoi : ''));
    if (vue.vue === 'simple') l.push('Décor : aucun (la vue simple ne construit pas la 3D : une photo par salle)');
    else l.push('Décor : ' + toiles.length + ' images, ' + mpx.toFixed(1) + ' Mpx, finesse ' + (ch.finesse ? +ch.finesse.toFixed(2) : '?') +
      ', peint en ' + (fin / 1000).toFixed(1) + ' s' + (ch.cadence ? ' (cadence de chargement ' + ms(ch.cadence) + ')' : '') +
      (ch.reste && ch.reste() ? ' · reste ' + ch.reste() + ' à peindre' : ''));
    l.push('');
    l.push('EN DIRECT (5 dernières secondes) : ' + (med ? Math.round(1000 / med) + ' images/s, pire ' + ms(maintenant[maintenant.length - 1]) : '…'));
    l.push('PENDANT TES SCROLLS : ' + resume(scrolls));
    l.push('TEST AUTOMATIQUE : ' + (!auto ? 'pas encore lancé (bouton jaune)' : phase ? 'en cours (' + phase + ')…' : 'terminé'));
    if (auto && !phase) { l.push('  aller  : ' + resume(auto.aller)); l.push('  retour : ' + resume(auto.retour)); }
    if (pires.length) l.push('Images les plus longues : ' + pires.map(p => ms(p.d) + ' à ' + p.ou + ' (' + p.quand + ')').join(' ; '));
    l.push('Molette : ' + (molette.crans ? molette.crans + ' mouvements, ' + Math.round(molette.somme / molette.crans) +
      (['px', 'lignes', 'pages'][molette.mode] ? ' ' + ['px', 'lignes', 'pages'][molette.mode] : '') + ' en moyenne, ' +
      Math.round(molette.rafale / molette.crans * 100) + ' % en rafale (pavé tactile ou molette libre)' : 'pas encore utilisée'));
    l.push('Blocages de plus de 50 ms : ' + (longues < 0 ? 'non mesurable dans ce navigateur' : longues + (longues ? ', le pire ' + ms(pireLongue) : '')));
    return l.join('\n');
  }

  /* ---------- 5. Le panneau ---------- */
  const panneau = document.createElement('div');
  panneau.id = 'diag';
  panneau.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99999;max-width:min(640px,calc(100vw - 16px));max-height:72vh;' +
    'overflow:auto;padding:10px 12px;border-radius:8px;background:rgba(20,18,16,.92);color:#f4efe6;' +
    'font:12px/1.45 ui-monospace,Menlo,Consolas,monospace;box-shadow:0 6px 24px rgba(0,0,0,.35)';
  const bouton = (texte, action) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = texte;
    b.style.cssText = 'margin:0 8px 8px 0;padding:6px 10px;border:0;border-radius:6px;background:#f4d35e;color:#1b1814;font:inherit;font-weight:700;cursor:pointer';
    b.addEventListener('click', action);
    panneau.appendChild(b);
    return b;
  };
  bouton('Lancer le test (20 s)', tester);
  const copier = bouton('Copier le rapport', () => {
    const texte = rapport();
    const fini = ok => { copier.textContent = ok ? 'Copié !' : 'Sélectionne le texte et copie-le'; setTimeout(() => { copier.textContent = 'Copier le rapport'; }, 2500); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texte).then(() => fini(true), () => fini(false));
    else fini(false);
  });
  bouton('Réduire', e => {
    const ferme = texte.style.display !== 'none';
    texte.style.display = ferme ? 'none' : '';
    e.currentTarget.textContent = ferme ? 'Agrandir' : 'Réduire';
  });
  const texte = document.createElement('pre');
  texte.style.cssText = 'margin:0;white-space:pre-wrap;word-break:break-word;font:inherit;user-select:text';
  panneau.appendChild(texte);
  document.body.appendChild(panneau);
  // (on ne réécrit le texte que deux fois par seconde : le faire à chaque image fausserait la mesure)
  const afficher = () => { texte.textContent = rapport(); };
  afficher();
  setInterval(afficher, 500);
  O.diag = { rapport, tester };
})();

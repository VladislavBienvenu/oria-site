/* ==========================================================================
   ORIA — page « Où trouver Oria »
   Tout ce que fait ce script est un plus : sans lui la page garde la liste des
   magasins, leurs adresses, leurs horaires et les liens d'itinéraire.
   1. Les horaires : « ouvert maintenant », calculé à l'heure de Paris
   2. Les filtres (« Ouverts maintenant », « Ouverts le dimanche »)
   3. La carte (Leaflet + fond OpenStreetMap), construite à partir de la liste
   4. Le bouton « Envoyer la visite »
   ========================================================================== */
(function () {
  'use strict';

  const magasins = Array.from(document.querySelectorAll('.magasin'));

  /* ---------- 1. Horaires ----------
     data-horaires="1 15:30-19:00; 2-6 09:30-13:00,15:00-19:00"
     → pour chaque jour (1 = lundi … 7 = dimanche), la liste des plages [début, fin] en minutes. */
  const JOURS = ['', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
  const minutes = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
  const heure = min => Math.floor(min / 60) + ' h' + (min % 60 ? ' ' + String(min % 60).padStart(2, '0') : '');

  function lireHoraires(texte) {
    const semaine = Array.from({ length: 8 }, () => []);
    texte.split(';').map(m => m.trim()).filter(Boolean).forEach(morceau => {
      const [jours, plages] = morceau.split(' ');
      const [de, a = de] = jours.split('-').map(Number);
      for (let j = de; j <= a; j++) plages.split(',').forEach(p => semaine[j].push(p.split('-').map(minutes)));
    });
    return semaine;
  }

  // L'heure qu'il est à Caen, même si le visiteur est ailleurs dans le monde.
  function maintenantAParis() {
    const morceaux = {};
    new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Paris', weekday: 'short', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
      .formatToParts(new Date()).forEach(m => { morceaux[m.type] = m.value; });
    return {
      jour: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(morceaux.weekday) + 1,
      minute: +morceaux.hour * 60 + +morceaux.minute,
      ferie: ['25/12', '01/01'].includes(morceaux.day + '/' + morceaux.month),
    };
  }

  // → { ouvert: vrai/faux, texte: « Ouvert jusqu'à 19 h 30 » }
  function etat(semaine, quand) {
    if (quand.ferie) return { ouvert: false, texte: 'Jour férié : horaires à vérifier' };
    const plage = semaine[quand.jour].find(([d, f]) => quand.minute >= d && quand.minute < f);
    if (plage) return { ouvert: true, texte: 'Ouvert jusqu\'à ' + heure(plage[1]) };
    const plusTard = semaine[quand.jour].find(([d]) => d > quand.minute);
    if (plusTard) return { ouvert: false, texte: 'Fermé, ouvre à ' + heure(plusTard[0]) };
    for (let i = 1; i <= 7; i++) {
      const j = (quand.jour - 1 + i) % 7 + 1;
      if (semaine[j].length) return { ouvert: false, texte: 'Fermé, ouvre ' + (i === 1 ? 'demain' : JOURS[j]) + ' à ' + heure(semaine[j][0][0]) };
    }
    return { ouvert: false, texte: 'Fermé' };
  }

  function majEtats() {
    const quand = maintenantAParis();
    magasins.forEach(m => {
      m.semaine = m.semaine || lireHoraires(m.dataset.horaires);
      const e = etat(m.semaine, quand);
      m.ouvert = e.ouvert;
      const ligne = m.querySelector('.magasin__etat');
      ligne.textContent = e.texte;
      ligne.classList.toggle('est-ouvert', e.ouvert);
      ligne.hidden = false;
    });
  }
  majEtats();
  setInterval(() => { majEtats(); if (filtreActif === 'maintenant') filtrer('maintenant'); }, 60000);

  /* ---------- 2. Filtres ---------- */
  const filtres = document.getElementById('filtres');
  const compte = document.getElementById('compte');
  const SUITES = { '': '', maintenant: ' maintenant', dimanche: ' le dimanche' };
  let filtreActif = '';

  function filtrer(quoi) {
    filtreActif = quoi;
    let reste = 0;
    magasins.forEach(m => {
      const garde = !quoi || (quoi === 'maintenant' ? m.ouvert : m.semaine[7].length > 0);
      m.hidden = !garde;
      if (m.repere) m.repere.getElement().classList.toggle('est-eteint', !garde);
      if (garde) reste++;
    });
    filtres.querySelectorAll('.filtre').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filtre === quoi)));
    const pluriel = reste > 1 ? 's' : '';
    compte.textContent = reste
      ? reste + ' magasin' + pluriel + (quoi ? ' ouvert' + pluriel + SUITES[quoi] : '')
      : 'Aucun magasin ouvert' + SUITES[quoi] + '.';
  }

  if (filtres) {
    filtres.hidden = false;
    filtres.addEventListener('click', e => {
      const bouton = e.target.closest('.filtre');
      if (bouton) filtrer(bouton.dataset.filtre);
    });
  }

  /* ---------- 3. Carte ----------
     Leaflet (window.L) est chargé juste avant ce script. S'il manque (réseau coupé, bloqueur),
     on ne montre pas de carte du tout : la liste fait le travail. */
  const bloc = document.getElementById('bloc-carte');
  if (window.L && bloc && magasins.length) {
    bloc.hidden = false;
    document.getElementById('corps').classList.add('avec-carte');

    // Celui qui a coupé les animations (réglage du système, ou vue calme / simple choisie dans
    // la galerie) garde une carte qui change de vue d'un coup, sans glisser.
    let choix = null;
    try { choix = localStorage.getItem('oria-affichage'); } catch (e) {}
    const calme = matchMedia('(prefers-reduced-motion: reduce)').matches || choix === 'calme' || choix === 'simple';
    // Sur un écran tactile, un doigt doit continuer à faire défiler la page : la carte ne se
    // déplace qu'à deux doigts (sinon on reste coincé dedans en descendant vers la liste).
    const tactile = matchMedia('(pointer: coarse)').matches;

    const carte = L.map('carte', {
      zoomControl: false, scrollWheelZoom: false, dragging: !tactile,
      zoomAnimation: !calme, fadeAnimation: !calme, markerZoomAnimation: !calme,
      zoomSnap: .5, minZoom: 10, maxZoom: 18,
    });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '© <a href="https://www.openstreetmap.org/copyright">les contributeurs d\'OpenStreetMap</a>',
    }).addTo(carte);
    carte.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
    L.control.zoom({ position: 'bottomright', zoomInTitle: 'Zoomer', zoomOutTitle: 'Dézoomer' }).addTo(carte);

    // La molette ne zoome qu'après un clic dans la carte : sinon, en faisant défiler la page,
    // on zoomerait sans le vouloir dès que la souris passe dessus.
    carte.on('click', () => carte.scrollWheelZoom.enable());
    carte.getContainer().addEventListener('mouseleave', () => carte.scrollWheelZoom.disable());

    const points = magasins.map(m => [+m.dataset.lat, +m.dataset.lon]);
    const toutVoir = () => carte.fitBounds(points, { padding: [44, 44], animate: !calme });
    toutVoir();

    // Un bouton pour revenir à la vue d'ensemble.
    const Retour = L.Control.extend({
      options: { position: 'topright' },
      onAdd() {
        const b = L.DomUtil.create('button', 'carte__retour');
        b.type = 'button'; b.textContent = 'Tout voir';
        L.DomEvent.disableClickPropagation(b);
        b.addEventListener('click', toutVoir);
        return b;
      },
    });
    carte.addControl(new Retour());

    const aller = m => () => {
      carte.setView([+m.dataset.lat, +m.dataset.lon], 17, { animate: !calme });
      bloc.scrollIntoView({ block: 'nearest', behavior: calme ? 'auto' : 'smooth' });
    };

    magasins.forEach((m, i) => {
      // Le repère : une bulle numérotée (du HTML, pas une image : elle reste nette et stylée en CSS).
      const repere = L.marker(points[i], {
        icon: L.divIcon({ className: 'repere', html: '<span>' + (i + 1) + '</span>', iconSize: [34, 34], iconAnchor: [17, 17] }),
        title: m.dataset.nom, riseOnHover: true,
      }).addTo(carte);
      m.repere = repere;
      const el = repere.getElement();
      el.setAttribute('aria-label', 'Magasin ' + (i + 1) + ' : ' + m.dataset.nom);

      // Un clic sur le repère amène à sa ligne dans la liste.
      const versLaLigne = () => {
        if (m.hidden) return;
        history.replaceState(null, '', '#' + m.id);
        magasins.forEach(autre => autre.classList.toggle('est-choisi', autre === m));
        m.scrollIntoView({ block: 'center', behavior: calme ? 'auto' : 'smooth' });
      };
      repere.on('click', versLaLigne);
      repere.on('keypress', e => { if (e.originalEvent.key === 'Enter') versLaLigne(); });

      // Survoler l'un éclaire l'autre.
      const viser = (qui, oui) => () => qui.classList.toggle('est-vise', oui);
      m.addEventListener('pointerenter', viser(el, true));
      m.addEventListener('pointerleave', viser(el, false));
      m.addEventListener('focusin', viser(el, true));
      m.addEventListener('focusout', viser(el, false));
      repere.on('mouseover', viser(m, true));
      repere.on('mouseout', viser(m, false));

      const voir = m.querySelector('.magasin__voir');
      voir.hidden = false;
      voir.addEventListener('click', aller(m));
    });

    // Vus de loin, deux magasins proches peuvent se superposer. On écarte donc les repères
    // qui se touchent, juste assez pour lire chaque
    // numéro ; en zoomant, ils reprennent leur vraie place.
    function desserrer() {
      const zoom = carte.getZoom(), ECART = 31;
      const pos = points.map(p => carte.project(p, zoom));
      for (let tour = 0; tour < 12; tour++) {
        for (let a = 0; a < pos.length; a++) for (let b = a + 1; b < pos.length; b++) {
          const dx = pos[b].x - pos[a].x, dy = pos[b].y - pos[a].y, d = Math.hypot(dx, dy) || .01;
          if (d >= ECART) continue;
          const pousse = (ECART - d) / 2;
          pos[a].x -= dx / d * pousse; pos[a].y -= dy / d * pousse;
          pos[b].x += dx / d * pousse; pos[b].y += dy / d * pousse;
        }
      }
      magasins.forEach((m, i) => m.repere.setLatLng(carte.unproject(pos[i], zoom)));
    }
    carte.on('zoomend', desserrer);
    desserrer();

    document.getElementById('carte-aide').textContent = tactile
      ? 'Deux doigts pour déplacer la carte et zoomer.'
      : 'Clique dans la carte pour zoomer à la molette.';
  }

  /* ---------- 4. Partage ---------- */
  const partager = document.getElementById('partager');
  const dit = document.getElementById('partage-dit');
  if (partager) {
    partager.hidden = false;
    // On envoie l'adresse de la galerie (l'accueil), pas celle de cette page :
    // celui qui reçoit le lien doit d'abord découvrir le pack.
    const adresse = new URL('./', location.href).href;
    partager.addEventListener('click', async () => {
      // Sur téléphone (et dans Safari), le navigateur ouvre son propre menu de partage.
      if (navigator.share) {
        try { await navigator.share({ title: 'Oria — 4 bulles, 4 temps, 0 alcool.', text: 'Le Pack Réveillon Oria : quatre bulles sans alcool, une par temps du repas.', url: adresse }); }
        catch (e) { /* menu refermé sans rien envoyer : rien à faire */ }
        return;
      }
      // Ailleurs, on copie le lien et on le dit.
      try {
        await navigator.clipboard.writeText(adresse);
        dit.textContent = 'Lien copié : colle-le dans un message.';
      } catch (e) {
        dit.textContent = 'Copie ce lien : ' + adresse;
      }
    });
  }
})();

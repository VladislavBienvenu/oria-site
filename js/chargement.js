/* ==========================================================================
   ORIA — chargement.js
   L'écran de chargement (le <div id="chargement"> de index.html).

   Pourquoi un écran de chargement : le décor, c'est plus de cent images que le
   navigateur peint une par une au démarrage (voir « Le chantier » dans galerie.js).
   Dans Chrome c'est fait en une demi-seconde, dans Safari en trois ou quatre. Plutôt
   que de laisser voir les murs se peindre, on attend derrière un écran, et on ouvre
   sur une galerie terminée.

   L'animation : l'écran se remplit comme un verre. Quatre vagues de boisson, une par
   salle (jaune, vert, lilas, corail), montent l'une après l'autre : chacune part quand
   un quart de plus du décor est peint. Quand la dernière est en haut et que tout est
   prêt, elle s'envole et découvre le hall : la visite commence à l'entrée.

   Ici on ne fait que DÉCLENCHER les vagues (on ajoute une classe) : le mouvement
   lui-même est écrit dans le CSS. Pourquoi : une animation CSS continue de tourner
   sans à-coups même quand le navigateur est occupé à peindre le décor.
   ========================================================================== */
(function () {
  'use strict';
  const O = window.Oria || {}, ecran = document.getElementById('chargement');
  if (!ecran) return;
  // en vue simple (voir index.html), il n'y a pas de décor à peindre : pas d'écran d'attente
  if (!O.affichage || O.affichage.vue === 'simple') { ecran.remove(); return; }
  const vagues = Array.from(ecran.querySelectorAll('.chargement__flot'));
  const CALME = O.affichage.vue === 'calme';      // galerie calme : pas de vagues, le logo puis un fondu

  const ECART = 300;     // ms : au moins ce délai entre deux vagues, même si tout est prêt tout de suite
  const MONTEE = 1000;   // ms : le temps que met une vague à monter (la même durée que dans le CSS)
  const MAXI = 9000;     // ms : passé ce délai on ouvre quand même, on ne garde jamais quelqu'un devant un écran d'attente

  /* Tant que l'écran est là, on ne scrolle pas : sinon on avancerait dans la galerie
     sans la voir, et on ne serait plus à l'entrée quand l'écran s'efface.
     (passive: false = on prévient le navigateur qu'on va peut-être annuler le geste) */
  const TOUCHES = [' ', 'PageDown', 'PageUp', 'End', 'Home', 'ArrowDown', 'ArrowUp'];
  const bloquer = e => e.preventDefault();
  const bloquerTouche = e => { if (TOUCHES.includes(e.key)) e.preventDefault(); };
  window.addEventListener('wheel', bloquer, { passive: false });
  window.addEventListener('touchmove', bloquer, { passive: false });
  window.addEventListener('keydown', bloquerTouche);

  // les polices changent la taille des textes : on attend qu'elles soient là pour ouvrir
  let polices = !(document.fonts && document.fonts.ready);
  if (!polices) document.fonts.ready.then(() => { polices = true; });

  let ecoule = 0, avant = 0, images = 0, parties = 0, derniere = -ECART, ouvert = false;

  function ouvrir(enFondu) {
    if (ouvert) return;
    ouvert = true;
    window.removeEventListener('wheel', bloquer);
    window.removeEventListener('touchmove', bloquer);
    window.removeEventListener('keydown', bloquerTouche);
    // la caméra se pose pile là où est la page (l'entrée, sauf lien direct vers une salle), sans glissade
    if (O.recaler) O.recaler();
    ecran.classList.add(enFondu ? 'est-fondu' : 'est-fini');
    setTimeout(() => ecran.remove(), 1200);     // une fois l'animation terminée, l'écran quitte la page
  }

  function tic(t) {
    // (on ne compte que le temps où la page est affichée : dans un onglet en arrière-plan, rien n'avance)
    if (avant) ecoule += Math.min(250, t - avant);
    avant = t; images++;
    const fait = O.chantier ? O.chantier.avancement() : 1;
    // une vague de plus par quart de décor peint, mais jamais deux à moins de ECART l'une de l'autre.
    // (on laisse passer les deux premières images de la page : le navigateur met un moment à
    //  afficher la toute première, et la première vague serait déjà en haut quand on la verrait)
    while (images > 2 && parties < vagues.length && fait >= parties / vagues.length && ecoule - derniere >= ECART) {
      vagues[parties++].classList.add('monte');
      derniere = ecoule;
    }
    const pret = fait >= 1 && polices;
    if (CALME) { if (pret || ecoule > MAXI) return ouvrir(true); }
    // on ouvre quand tout est prêt ET que la dernière vague a fini de monter (plus un court instant)
    else if (pret && parties === vagues.length && ecoule - derniere >= MONTEE + 150) return ouvrir(false);
    else if (ecoule > MAXI) return ouvrir(true);
    requestAnimationFrame(tic);
  }
  requestAnimationFrame(tic);
})();

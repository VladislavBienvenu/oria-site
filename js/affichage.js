/* ==========================================================================
   ORIA — affichage.js
   Le réglage « Affichage » (le bouton de la barre du haut, et les trois mêmes choix dans
   le menu), et le peu de script dont la vue simple a besoin.

   Le site a trois façons de se montrer (c'est index.html qui choisit celle de départ,
   avant le premier affichage : voir le script en haut de la page) :
     animee   la galerie 3D, avec ses bulles et ses guirlandes qui bougent
     calme    la galerie 3D, sans rien qui bouge tout seul
     simple   une page classique, une image fixe par salle, sans 3D
   Ici, on laisse le visiteur en changer, et on retient son choix dans la mémoire du
   navigateur (localStorage) pour ses prochaines visites.

   Passer de « animee » à « calme » se fait sur place : c'est la même galerie, on coupe
   juste ce qui bouge. Passer de la galerie à la vue simple (ou l'inverse) recharge la
   page : les deux n'ont pas la même mise en page, et la vue simple ne construit pas le
   décor 3D du tout. On rouvre la page devant la salle où l'on était.
   ========================================================================== */
(function () {
  'use strict';
  const O = window.Oria, A = O && O.affichage;
  const reglage = document.getElementById('reglage');
  if (!A || !reglage) return;
  const racine = document.documentElement;
  const bouton = document.getElementById('reglage-bouton'), panneau = document.getElementById('reglage-panneau');
  const note = document.getElementById('reglage-note');
  // Les choix : ceux du panneau « Affichage » de la barre, et ceux du menu. Tout bouton qui
  // porte data-vue="…" en est un, où qu'il soit : c'est ce qui évite d'écrire le code deux fois.
  const menu = document.getElementById('menu-site');
  const choix = Array.from(document.querySelectorAll('button[data-vue]'));
  const notesAilleurs = Array.from(document.querySelectorAll('[data-note-affichage]'));
  const arrets = Array.from(document.querySelectorAll('.stop'));
  const liensPlan = Array.from(document.querySelectorAll('.plan__pt'));

  // Lire et écrire dans la mémoire du navigateur. Elle peut être fermée (navigation privée
  // stricte, réglages) : dans ce cas ces fonctions ne font rien, au lieu de planter.
  const lire = (boite, cle) => { try { return window[boite].getItem(cle); } catch (e) { return null; } };
  const ecrire = (boite, cle, valeur) => {
    try {
      if (valeur === null) window[boite].removeItem(cle); else window[boite].setItem(cle, valeur);
      return true;
    } catch (e) { return false; }
  };

  /* ---------- 1. Le panneau : ouvrir, fermer ---------- */
  function ouvrir(oui) {
    panneau.hidden = !oui;
    bouton.setAttribute('aria-expanded', oui ? 'true' : 'false');
    // la pastille « il y a une information » a fait son travail dès qu'on a ouvert une fois
    if (oui && bouton.classList.contains('a-note')) {
      bouton.classList.remove('a-note');
      ecrire('localStorage', 'oria-note-lue', A.raison);
    }
  }
  bouton.addEventListener('click', () => ouvrir(panneau.hidden));
  // Échap ferme et rend le focus au bouton ; un clic ailleurs ferme ; quitter le panneau au clavier aussi
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !panneau.hidden) { ouvrir(false); bouton.focus(); }
  });
  document.addEventListener('pointerdown', e => {
    if (!panneau.hidden && !reglage.contains(e.target)) ouvrir(false);
  });
  reglage.addEventListener('focusout', e => {
    if (!panneau.hidden && e.relatedTarget && !reglage.contains(e.relatedTarget)) ouvrir(false);
  });

  /* ---------- 2. Dire où on en est : la vue en cours, et pourquoi quand elle a été choisie d'office ---------- */
  const NOTES = {
    'sans-acceleration': 'Ton navigateur n\'utilise pas la carte graphique : la galerie 3D y serait très lente, alors tu as la vue simple. Pour la galerie : réglages du navigateur, rubrique « Système », active l\'accélération graphique (ou matérielle), puis relance-le.',
    'trop-lent': 'La galerie 3D était trop lente sur cet appareil : tu es passé à la vue simple.',
    'petit-ecran': 'Fenêtre trop petite, ou zoom trop fort, pour la galerie 3D : tu es passé à la vue simple, où la page défile normalement.',
    'moins-animations': 'Ton appareil demande moins d\'animations : tu as la galerie calme.',
  };
  function decrire() {
    choix.forEach(b => b.setAttribute('aria-pressed', b.dataset.vue === A.vue ? 'true' : 'false'));
    let texte = NOTES[A.raison] || '';
    // il a demandé la galerie alors que son navigateur dessine sans carte graphique : on le prévient
    if (!texte && A.vue !== 'simple' && !A.accel) texte = 'Ton navigateur n\'utilise pas la carte graphique : la galerie risque d\'être très lente. Si c\'est le cas, reviens à la vue simple.';
    note.textContent = texte;
    note.hidden = !texte;
    notesAilleurs.forEach(n => { n.textContent = texte; n.hidden = !texte; });      // la même explication, dans le menu
    // (aria-describedby : le lecteur d'écran lit cette explication après le nom du bouton)
    if (texte) bouton.setAttribute('aria-describedby', 'reglage-note'); else bouton.removeAttribute('aria-describedby');
    // une pastille sur le bouton quand on a été mis d'office en vue simple, tant qu'on n'a pas lu pourquoi
    const dOffice = A.vue === 'simple' && !!NOTES[A.raison];
    bouton.classList.toggle('a-note', dOffice && lire('localStorage', 'oria-note-lue') !== A.raison);
  }
  decrire();

  /* ---------- 3. Changer de vue ---------- */
  // Devant quel arrêt est-on ? (pour rouvrir la page au même endroit après un changement de vue)
  function arretCourant() {
    if (A.vue !== 'simple') {
      // dans la galerie : l'arrêt dont le cartel est affiché, sinon la salle allumée sur le plan
      const actifs = document.querySelectorAll('.stop.is-active');
      if (actifs.length) return actifs[actifs.length - 1].id;
      const lien = document.querySelector('.plan__pt.is-active');
      return lien ? lien.getAttribute('href').slice(1) : 'entree';
    }
    // en vue simple : le dernier arrêt qui a passé le milieu de l'écran
    let ici = arrets[0];
    arrets.forEach(a => { if (a.getBoundingClientRect().top <= window.innerHeight / 2) ici = a; });
    return ici.id;
  }

  function choisir(vue, auClavier, depuisLeMenu) {
    if (vue === A.vue) return ouvrir(false);
    const garde = ecrire('localStorage', 'oria-affichage', vue) || ecrire('sessionStorage', 'oria-affichage', vue);
    if (vue !== 'simple') {
      // il redemande la galerie : on oublie qu'elle n'avait pas tenu, elle a de nouveau sa chance
      ecrire('sessionStorage', 'oria-repli', null);
      ecrire('localStorage', 'oria-lent', null);
    }
    // animée <-> calme : c'est la même galerie, on change sur place
    if (vue !== 'simple' && A.vue !== 'simple') {
      A.vue = vue; A.raison = 'choix';
      racine.classList.toggle('calme', vue === 'calme');
      return decrire();
    }
    // galerie <-> vue simple : on recharge la page, devant le même arrêt
    ecrire('sessionStorage', 'oria-reprise', arretCourant());
    // au clavier : après le rechargement, on rendra le focus au bouton d'où l'on est parti
    if (auClavier) ecrire('sessionStorage', 'oria-focus', depuisLeMenu ? 'menu' : '1');
    // l'adresse peut contenir ?simple : on l'enlève, sinon c'est elle qui déciderait. Et si
    // la mémoire du navigateur est fermée, c'est au contraire par l'adresse qu'on demande la vue simple.
    try {
      const adresse = new URL(location.href);
      adresse.searchParams.delete('simple'); adresse.searchParams.delete('diapo');
      if (vue === 'simple' && !garde) adresse.searchParams.set('simple', '');
      adresse.hash = '';
      history.replaceState(null, '', adresse.href);
    } catch (e) { /* page ouverte depuis le disque : certains navigateurs refusent de toucher à l'adresse */ }
    location.reload();
  }
  // (e.detail vaut 0 quand le « clic » vient du clavier : Entrée ou Espace sur le bouton)
  choix.forEach(b => b.addEventListener('click', e => choisir(b.dataset.vue, e.detail === 0, !!(menu && menu.contains(b)))));
  A.choisir = choisir;

  const focusA = lire('sessionStorage', 'oria-focus');
  if (focusA) {
    ecrire('sessionStorage', 'oria-focus', null);
    const ou = focusA === 'menu' && menu ? menu.querySelector('summary') : bouton;
    ou.focus({ preventScroll: true });
  }

  /* ---------- 4. Le lien d'évitement ----------
     Il donne le focus au contenu sans faire défiler la page : dans la galerie, défiler
     c'est déplacer la caméra, et on ne veut pas renvoyer le visiteur à l'entrée. */
  const evitement = document.querySelector('.evitement'), contenu = document.getElementById('parcours');
  if (evitement && contenu) evitement.addEventListener('click', e => {
    e.preventDefault();
    contenu.focus({ preventScroll: true });
  });

  /* ---------- 5. La vue simple ----------
     La page défile toute seule, les liens du plan sont de simples ancres : il reste à
     rouvrir la page au bon endroit après un changement de vue, et à allumer sur le plan
     la salle qu'on regarde. */
  if (A.vue === 'simple') {
    const reprise = lire('sessionStorage', 'oria-reprise');
    ecrire('sessionStorage', 'oria-reprise', null);
    const cible = reprise && reprise !== 'entree' && document.getElementById(reprise);
    if (cible) cible.scrollIntoView();

    const allumer = id => {
      const dansPlan = id === 'menu' ? 'pack' : id;      // la dernière salle : c'est encore celle du pack
      liensPlan.forEach(l => {
        const oui = l.getAttribute('href') === '#' + dansPlan;
        l.classList.toggle('is-active', oui);
        // (aria-current : le lecteur d'écran annonce « actuel » sur ce lien)
        if (oui) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
      });
      document.body.dataset.zone = id === 'entree' ? 'hall' : dansPlan === 'pack' ? 'pack' : 'salle';
    };
    /* IntersectionObserver : le navigateur nous prévient quand un arrêt franchit une ligne,
       ici le milieu de l'écran (les marges de -50 % réduisent la zone surveillée à cette
       ligne). Pourquoi pas un écouteur de scroll : celui-ci ferait des mesures à chaque
       image du défilement, l'observateur ne coûte rien entre deux franchissements. */
    if ('IntersectionObserver' in window) {
      const guet = new IntersectionObserver(vus => {
        vus.forEach(v => { if (v.isIntersecting) allumer(v.target.id); });
      }, { rootMargin: '-50% 0px -50% 0px' });
      arrets.forEach(a => guet.observe(a));
    }
  }

  /* ---------- 6. ?diag dans l'adresse : on charge le panneau de diagnostic ---------- */
  if (/[?&]diag\b/.test(location.search)) {
    const outil = document.createElement('script');
    outil.src = 'js/diag.js';
    document.head.appendChild(outil);
  }
})();

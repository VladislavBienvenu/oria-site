/* ==========================================================================
   ORIA — concours-reglages.js
   Les réglages du jeu concours « La chasse aux O », à un seul endroit.
   La galerie (index.html, via js/concours.js) et le règlement (reglement.html)
   lisent tous les deux ce fichier : change une date ici, elle change partout.

   ┌──────────────────────────────────────────────────────────────────────┐
   │  À REMPLIR quand les dates seront connues.                            │
   │  Format : 'AAAA-MM-JJ' (ex. '2026-12-14'). Laissé vide (''), le site  │
   │  écrit « dates à venir » et le jeu reste ouvert, en démonstration.    │
   └──────────────────────────────────────────────────────────────────────┘
   ========================================================================== */
(function () {
  'use strict';
  const O = window.Oria = window.Oria || {};

  const R = {
    debut: '',              // premier jour du jeu (le premier tirage a lieu ce soir-là)
    fin: '',                // dernier jour du jeu. Vide : calculé tout seul, debut + (jours - 1)
    heureFin: '23 h 59',    // jusqu'à quelle heure on peut participer, chaque jour

    jours: 10,              // le jeu dure 10 jours…
    lotsParJour: 10,        // … et 10 packs sont tirés au sort chaque jour (soit 100 en tout)
    aTrouver: 10,           // combien de O sont cachés dans la galerie (doit suivre js/concours.js)

    compte: '@oria.bulles', // le compte qui annonce les dates et les gagnants
  };

  /* ---------- Ce qu'on en déduit (rien à toucher en dessous) ---------- */
  R.lots = R.jours * R.lotsParJour;

  // 'AAAA-MM-JJ' → une date à midi (midi : aucun fuseau horaire ne la fait changer de jour)
  const lireDate = t => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((t || '').trim());
    return m ? new Date(+m[1], +m[2] - 1, +m[3], 12) : null;
  };
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  // « 14 décembre 2026 » (sans l'année : « 14 décembre ») ; le 1er s'écrit « 1er »
  const ecrire = (d, sansAnnee) => (d.getDate() === 1 ? '1er' : d.getDate()) + ' ' + MOIS[d.getMonth()] + (sansAnnee ? '' : ' ' + d.getFullYear());

  /* Les dates du jeu, et où on en est aujourd'hui :
     etat = 'sans-dates' (pas encore réglées), 'a-venir', 'en-cours' ou 'termine'. */
  R.calendrier = function (maintenant) {
    const debut = lireDate(R.debut);
    let fin = lireDate(R.fin);
    if (debut && !fin) { fin = new Date(debut); fin.setDate(fin.getDate() + R.jours - 1); }
    if (!debut || !fin) return { etat: 'sans-dates', debut: null, fin: null };
    const n = maintenant || new Date();
    const jour = d => d.getFullYear() * 10000 + d.getMonth() * 100 + d.getDate();
    const etat = jour(n) < jour(debut) ? 'a-venir' : jour(n) > jour(fin) ? 'termine' : 'en-cours';
    return { etat, debut, fin };
  };

  /* Les textes tout prêts, pour les pages : un élément qui porte data-concours="periode"
     reçoit la période du jeu, etc. (voir « remplir » plus bas). */
  R.textes = function () {
    const c = R.calendrier();
    const memeAnnee = c.debut && c.debut.getFullYear() === c.fin.getFullYear();
    return {
      // « du 14 au 23 décembre 2026 » / « du 28 décembre 2026 au 6 janvier 2027 »
      periode: c.debut
        ? 'du ' + (memeAnnee && c.debut.getMonth() === c.fin.getMonth() ? (c.debut.getDate() === 1 ? '1er' : c.debut.getDate()) : ecrire(c.debut, memeAnnee)) + ' au ' + ecrire(c.fin)
        : 'aux dates annoncées sur ' + R.compte,
      debut: c.debut ? ecrire(c.debut) : 'à une date annoncée sur ' + R.compte,
      fin: c.fin ? ecrire(c.fin) : 'à une date annoncée sur ' + R.compte,
      // « jusqu'au 23 décembre 2026 » / « jusqu'à la fin du jeu »
      jusquA: c.fin ? 'jusqu\'au ' + ecrire(c.fin) : 'jusqu\'à la fin du jeu',
      heureFin: R.heureFin,
      jours: String(R.jours), lotsParJour: String(R.lotsParJour), lots: String(R.lots), aTrouver: String(R.aTrouver),
      compte: R.compte,
      etat: c.etat,
    };
  };

  // Remplit les data-concours="…" de la page, et pose data-concours-etat sur <html>
  // (le CSS peut ainsi montrer ou cacher un paragraphe selon l'état du jeu).
  R.remplir = function (racine) {
    const t = R.textes();
    (racine || document).querySelectorAll('[data-concours]').forEach(el => {
      const v = t[el.dataset.concours];
      if (v !== undefined) el.textContent = v;
    });
    document.documentElement.dataset.concoursEtat = t.etat;
  };

  O.concoursReglages = R;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => R.remplir());
  else R.remplir();
})();

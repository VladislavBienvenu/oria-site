/* ============================================================
   ORIA — le menu du site (le bouton en haut à droite)
   Le menu est un <details> : le navigateur l'ouvre et le ferme
   tout seul. Ce script ajoute seulement le confort : Échap pour
   fermer, un clic à côté pour fermer, et on le referme quand on
   quitte le menu au clavier.
   ============================================================ */
(function () {
  'use strict';
  const menu = document.getElementById('menu-site');
  if (!menu) return;
  const bouton = menu.querySelector('summary');

  function fermer(rendreLeFocus) {
    if (!menu.open) return;
    menu.open = false;
    if (rendreLeFocus) bouton.focus();
  }

  // Échap ferme et rend le focus au bouton (sinon, au clavier, on ne saurait plus où l'on est).
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) fermer(true); });
  // Un clic ailleurs dans la page ferme le menu.
  document.addEventListener('click', e => { if (!menu.contains(e.target)) fermer(false); });
  // Quitter le menu avec Tab le ferme aussi.
  menu.addEventListener('focusout', e => { if (e.relatedTarget && !menu.contains(e.relatedTarget)) fermer(false); });
  // Un lien du menu qui mène ailleurs dans la même page (« La galerie », quand on y est déjà) : on referme.
  menu.addEventListener('click', e => { if (e.target.closest('a')) fermer(false); });
})();

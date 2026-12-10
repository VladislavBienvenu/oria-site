/* ============================================================
   ORIA — page « Nous suivre, nous écrire »
   1. Les boutons « Copier l'identifiant » des réseaux
   2. Le formulaire : il prépare un mail dans l'appli mail du
      visiteur. Le site n'a pas de serveur, il n'envoie rien.
   Sans ce script la page reste lisible : les identifiants sont
   écrits en clair, et le formulaire ouvre quand même un mail
   (c'est le navigateur qui s'en charge, avec action="mailto:…").
   ============================================================ */
(function () {
  'use strict';

  /* ---------- 1. Copier un identifiant ---------- */
  const copieDit = document.getElementById('copie-dit');
  document.querySelectorAll('.reseau').forEach(reseau => {
    const bouton = reseau.querySelector('.reseau__copier');
    const identifiant = reseau.querySelector('[data-identifiant]').textContent.trim();
    if (!navigator.clipboard) return;      // pas de presse-papiers (vieux navigateur, page non sécurisée) : le bouton reste caché
    bouton.hidden = false;
    bouton.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(identifiant);
        copieDit.textContent = '« ' + identifiant + ' » est copié : colle-le dans la recherche de l\'appli.';
      } catch (e) {
        copieDit.textContent = 'La copie n\'a pas marché : l\'identifiant est « ' + identifiant + ' ».';
      }
    });
  });

  /* ---------- 2. Le formulaire ---------- */
  const formulaire = document.getElementById('contact');
  if (!formulaire) return;
  const prenom = document.getElementById('c-prenom'), sujet = document.getElementById('c-sujet');
  const message = document.getElementById('c-message'), erreur = document.getElementById('c-erreur');
  const dit = document.getElementById('contact-dit');
  // l'adresse est écrite une seule fois, dans le HTML (action="mailto:…")
  const adresse = formulaire.getAttribute('action').replace(/^mailto:/, '');

  formulaire.addEventListener('submit', e => {
    e.preventDefault();
    const texte = message.value.trim();
    if (!texte) {
      // On dit ce qui manque, à côté du champ, et on y ramène le curseur.
      erreur.textContent = 'Il manque ton message : écris-nous au moins une ligne.';
      message.setAttribute('aria-invalid', 'true');
      message.focus();
      return;
    }
    erreur.textContent = '';
    message.removeAttribute('aria-invalid');
    const signature = prenom.value.trim();
    const corps = texte + (signature ? '\n\n' + signature : '');
    // encodeURIComponent : pour que les accents, les espaces et les retours à la ligne passent dans l'adresse
    location.href = 'mailto:' + adresse + '?subject=' + encodeURIComponent('Oria — ' + sujet.value) + '&body=' + encodeURIComponent(corps);
    dit.textContent = 'Ton appli mail devrait s\'ouvrir avec le message. Rien ne se passe ? Écris-nous à ' + adresse + '.';
  });
  message.addEventListener('input', () => { if (message.value.trim()) { erreur.textContent = ''; message.removeAttribute('aria-invalid'); } });
})();

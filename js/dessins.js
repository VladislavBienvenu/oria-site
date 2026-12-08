/* ==========================================================================
   ORIA — dessins.js
   Les bouteilles et le pack dessinés en SVG (du vectoriel : net à n'importe
   quel zoom, et chaque texte reste modifiable). Ce sont des doublures en
   attendant tes vrais rendus : pour les remplacer par des images, voir
   la fonction station() dans galerie.js.
   ========================================================================== */
(function () {
  'use strict';
  const O = window.Oria = window.Oria || {};

  const ENCRE = '#2B2762';
  const CREME = '#FDF1E5';
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

  // Dégradé de la capsule bleu nuit (le reflet clair à gauche donne le volume du cylindre)
  const capsule = id => `
    <linearGradient id="${id}" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#160A44"/><stop offset=".28" stop-color="#33279C"/>
      <stop offset=".52" stop-color="#281C74"/><stop offset="1" stop-color="#140840"/>
    </linearGradient>`;

  // Silhouette de l'épaule en verre (du goulot jusqu'au haut de l'étiquette)
  const EPAULE = 'M64 166 H136 V190 C136 216 196 228 196 292 V330 H4 V292 C4 228 64 216 64 190 Z';

  /* ------------------------------------------------------------------------
     Une bouteille. d = { num, temps, nom?, saveur[], citation[], bulle,
                          theme: { nom, c, c2, ombre, sur, liquide } }
     ------------------------------------------------------------------------ */
  O.bouteille = function (d) {
    const t = d.theme, id = 'bt-' + d.num;
    const lignes = (arr, y, dy, cls) =>
      arr.map((txt, i) => `<text x="100" y="${y + i * dy}" class="${cls}">${esc(txt)}</text>`).join('');
    const citation = d.citation.map((l, i, a) =>
      (i === 0 ? '« ' : '') + l + (i === a.length - 1 ? ' »' : ''));

    // La bouteille III porte un nom (« La Trêve ») : sa mise en page est un peu différente
    const bas = d.nom
      ? `<text x="100" y="650" class="bt-nom">${esc(d.nom)}</text>
         ${lignes(d.saveur, 686, 14, 'bt-saveur bt-saveur--petit')}
         ${lignes(citation, 728, 14.5, 'bt-citation')}`
      : `${lignes(d.saveur, 641, 21, 'bt-saveur')}
         ${lignes(citation, 712, 14.5, 'bt-citation')}`;

    return `
<svg class="bouteille" viewBox="0 0 200 820" xmlns="http://www.w3.org/2000/svg" role="img"
     aria-label="Bouteille Oria ${esc(d.num)} — ${esc(d.temps)}">
  <defs>
    ${capsule(id + '-cap')}
    <linearGradient id="${id}-lab" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="${t.c}"/><stop offset=".72" stop-color="${t.c2}"/><stop offset="1" stop-color="${t.ombre}"/>
    </linearGradient>
    <linearGradient id="${id}-verre" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="${ENCRE}" stop-opacity=".42"/><stop offset=".15" stop-color="#fff" stop-opacity=".7"/>
      <stop offset=".5" stop-color="#fff" stop-opacity=".92"/><stop offset=".85" stop-color="#fff" stop-opacity=".7"/>
      <stop offset="1" stop-color="${ENCRE}" stop-opacity=".42"/>
    </linearGradient>
    <clipPath id="${id}-clip"><path d="${EPAULE}"/></clipPath>
  </defs>

  <!-- culot en verre, sous l'étiquette -->
  <rect x="5" y="762" width="190" height="56" rx="18" fill="${t.liquide}"/>
  <!-- épaule + boisson visible à travers -->
  <path d="${EPAULE}" fill="url(#${id}-verre)"/>
  <g clip-path="url(#${id}-clip)">
    <rect x="0" y="290" width="200" height="50" fill="${t.liquide}" opacity=".94"/>
    <ellipse cx="100" cy="290" rx="97" ry="8" fill="${t.liquide}" opacity=".5"/>
  </g>
  <path class="reflet" d="M27 282 C30 250 52 233 74 224"/>
  <path class="reflet" d="M172 268 C168 256 160 246 150 240" style="opacity:.5;stroke-width:4"/>
  <!-- capsule -->
  <rect x="58" y="0" width="84" height="178" rx="9" fill="url(#${id}-cap)"/>
  <rect x="58" y="166" width="84" height="12" fill="#0F0530" opacity=".45"/>
  <!-- étiquette -->
  <rect x="2" y="312" width="196" height="484" rx="7" fill="url(#${id}-lab)"/>
  <rect x="2" y="312" width="196" height="5" rx="2" fill="${ENCRE}" opacity=".85"/>

  <g fill="${t.sur}" text-anchor="middle" class="${t.sur.toUpperCase() === CREME.toUpperCase() ? 't-vert-encre' : ''}">
    <use href="#logo-oria" x="48" y="352" width="104" height="54" style="color:${t.sur};--logo-bulle:${t.sur}"/>
    <text x="100" y="522" class="bt-num">${esc(d.num)}</text>
    <text x="100" y="586" class="bt-temps">${esc(d.temps.toUpperCase())}</text>
    <rect x="83" y="603" width="34" height="4.5" rx="2"/>
    ${bas}
    <text x="100" y="779" class="bt-bas">${esc(d.bulle.toUpperCase())} · 75 CL</text>
  </g>
</svg>`;
  };

  /* ------------------------------------------------------------------------
     Le pack. couleurs = [{ c, sur, num }] pour le bandeau I II III IV.
     ------------------------------------------------------------------------ */
  O.pack = function (couleurs) {
    const ROSE = '#F977A7', JAUNE = couleurs[0].c;

    // deux goulots qui dépassent du carton
    const goulots = [130, 318].map(cx => `
      <path d="M${cx - 34} 205 H${cx + 34} V228 C${cx + 34} 252 ${cx + 88} 264 ${cx + 88} 324 V344 H${cx - 88} V324 C${cx - 88} 264 ${cx - 34} 252 ${cx - 34} 228 Z" fill="url(#pk-verre)"/>
      <path class="reflet" d="M${cx - 60} 318 C${cx - 57} 292 ${cx - 40} 275 ${cx - 24} 266" style="opacity:.9"/>
      <path class="reflet" d="M${cx + 52} 300 l10 14" style="opacity:.45;stroke-width:9"/>
      <rect x="${cx - 37}" y="56" width="74" height="162" rx="8" fill="url(#pk-cap)"/>`).join('');

    // bandeau de 4 carrés (face) + 4 tranches (côté)
    const bandeau = couleurs.map((k, i) => `
      <rect x="${3 + i * 104}" y="328" width="104" height="68" fill="${k.c}"/>
      <text x="${55 + i * 104}" y="373" class="pk-num" text-anchor="middle" fill="${k.sur}">${k.num}</text>`).join('');
    const tranches = couleurs.map((k, i) =>
      `<rect x="${i * 12.25}" y="0" width="12.5" height="68" fill="${k.c}"/>`).join('');

    const petit = ["L'entrée, le plat,", 'le fromage, la bûche :', 'chacun sa bulle.', 'Même tonton trinque.']
      .map((l, i) => `<text x="40" y="${703 + i * 13.5}" class="pk-petit">${esc(l)}</text>`).join('');
    const sticker = ['Le dos', 'du pack =', 'ta carte des', 'accords']
      .map((l, i) => `<text y="${-16 + i * 13}" class="pk-sticker" text-anchor="middle">${l}</text>`).join('');

    return `
<svg class="pack" viewBox="0 0 480 820" xmlns="http://www.w3.org/2000/svg" role="img"
     aria-label="Pack Réveillon Oria, 4 bouteilles de 75 cl">
  <defs>
    ${capsule('pk-cap')}
    <linearGradient id="pk-face" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3A3370"/><stop offset=".7" stop-color="#342B66"/><stop offset="1" stop-color="#3D1F5B"/>
    </linearGradient>
    <radialGradient id="pk-verre" cx=".38" cy=".3" r=".9">
      <stop offset="0" stop-color="#2D2278"/><stop offset="1" stop-color="#110938"/>
    </radialGradient>
  </defs>

  <!-- poignée en carton, avec son trou -->
  <path fill="#2E2868" fill-rule="evenodd"
        d="M47 334 V50 Q47 0 97 0 H382 Q432 0 432 50 V334 Z
           M174 38 H306 Q328 38 328 60 V70 Q328 92 306 92 H174 Q152 92 152 70 V60 Q152 38 174 38 Z"/>
  ${goulots}

  <!-- côté du carton, vu en biais -->
  <g transform="translate(419 328) skewY(-42.5)">
    <rect x="0" y="67" width="49" height="412" fill="#262055"/>
    ${tranches}
    <use href="#logo-oria" x="-110" y="-82" width="220" height="114" transform="translate(26 278) rotate(-90) scale(1 .36)"
         style="color:${CREME};--logo-bulle:${ROSE}"/>
  </g>

  <!-- face avant -->
  ${bandeau}
  <rect x="3" y="395" width="416" height="412" fill="url(#pk-face)"/>
  <g fill="${CREME}">
    <text x="30" y="436" class="pk-sur" fill="${JAUNE}">PACK RÉVEILLON · 4 × 75 CL</text>
    <use href="#logo-oria" x="34" y="454" width="286" height="148" style="color:${CREME};--logo-bulle:${ROSE}"/>
    <text x="38" y="643" class="pk-accroche">4 bulles, 4 temps,</text>
    <text x="38" y="668" class="pk-accroche">0 alcool.</text>
    ${petit}
    <text x="40" y="784" class="pk-petit">Édition Noël 2026</text>
    <text x="400" y="784" class="pk-petit" text-anchor="end">Sans sucre ajouté</text>
  </g>
  <g transform="translate(342 706) rotate(-11)">
    <circle r="57" fill="#FC8DB0"/>
    <g fill="#C3336F">${sticker}</g>
  </g>
</svg>`;
  };
})();

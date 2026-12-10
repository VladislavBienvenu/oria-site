/* ==========================================================================
   ORIA — dessins.js
   Les bouteilles et le pack dessinés en SVG (chaque texte reste modifiable ici ;
   la galerie en fait ensuite une image, voir « figer » dans galerie.js), d'après
   le visuel du pack et des quatre bouteilles. Pour les remplacer par de vraies images (une par
   bouteille, sur fond transparent), voir la fonction station() dans galerie.js.
   ========================================================================== */
(function () {
  'use strict';
  const O = window.Oria = window.Oria || {};

  const ENCRE = '#2B2762';
  const CREME = '#FDF1E5';
  const JAUNE_LOGO = '#FCCE34';      // l'ombre décalée du logo et des chiffres
  const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  // un reflet sur le verre : un trait blanc arrondi. (Écrit ici et pas dans le CSS : la galerie
  // transforme ces dessins en images, et une image ne voit pas le CSS de la page.)
  const REFLET = 'fill="none" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".85"';

  // Dégradé de la capsule bleu nuit (le reflet clair à gauche donne le volume du cylindre)
  const capsule = id => `
    <linearGradient id="${id}" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#160A44"/><stop offset=".28" stop-color="#33279C"/>
      <stop offset=".52" stop-color="#281C74"/><stop offset="1" stop-color="#140840"/>
    </linearGradient>`;

  // Silhouette de l'épaule en verre : un dôme, du goulot jusqu'au haut de l'étiquette
  const EPAULE = 'M64 166 H136 V186 C136 214 197 224 197 296 V330 H3 V296 C3 224 64 214 64 186 Z';

  // Une couleur est-elle un jaune ? (rouge et vert forts, peu de bleu). Sur l'étiquette jaune,
  // une ombre jaune ne se verrait pas : elle passe en crème.
  const estJaune = hex => {
    const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '');
    if (!m) return false;
    const [r, g, b] = m.slice(1).map(v => parseInt(v, 16));
    return r > 225 && g > 180 && b < 150;
  };

  /* ------------------------------------------------------------------------
     Une bouteille. d = { num, temps, nom?, saveur[], accord[], bulle, niveau (1 à 4),
                          theme: { c, c2, ombre, sur } }
     ------------------------------------------------------------------------ */
  O.bouteille = function (d) {
    const t = d.theme, id = 'bt-' + d.num;
    const clair = t.sur.toUpperCase() === CREME.toUpperCase();      // étiquette foncée, textes crème
    const ombre = estJaune(t.c) ? '#FFF6DC' : JAUNE_LOGO;
    const lignes = (arr, y, dy, cls) =>
      arr.map((txt, i) => `<text x="100" y="${y + i * dy}" class="${cls}">${esc(txt)}</text>`).join('');

    // La bouteille III porte un nom (« La Trêve ») : il passe avant la saveur, écrite plus petit
    const ySaveur = 626, deux = d.saveur.length > 1;
    const milieu = d.nom
      ? `<text x="100" y="${ySaveur}" class="bt-nom">${esc(d.nom)}</text>
         ${lignes(d.saveur, 650, 14, 'bt-saveur bt-saveur--petit')}
         ${lignes(d.accord, 680, 17, 'bt-accord')}`
      : `${lignes(d.saveur, ySaveur, 19, 'bt-saveur')}
         ${lignes(d.accord, deux ? 682 : 678, 17, 'bt-accord')}`;

    // L'échelle des bulles : quatre points, pleins jusqu'au niveau de la boisson, vides ensuite
    const points = [0, 1, 2, 3].map(i => i < d.niveau
      ? `<circle cx="${26 + i * 13.5}" cy="738" r="4.4"/>`
      : `<circle cx="${26 + i * 13.5}" cy="738" r="3.5" fill="none" stroke="${t.sur}" stroke-width="1.7"/>`).join('');

    return `
<svg class="bouteille" viewBox="0 0 200 820" xmlns="http://www.w3.org/2000/svg" role="img"
     aria-label="Bouteille Oria ${esc(d.num)} — ${esc(d.temps)}">
  <defs>
    ${capsule(id + '-cap')}
    <linearGradient id="${id}-lab" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="${t.c}"/><stop offset="1" stop-color="${t.c2}"/>
    </linearGradient>
    <!-- l'étiquette tourne autour de la bouteille : un peu d'ombre sur ses deux bords -->
    <linearGradient id="${id}-rond" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="${t.ombre}" stop-opacity=".5"/><stop offset=".12" stop-color="${t.ombre}" stop-opacity="0"/>
      <stop offset=".82" stop-color="${t.ombre}" stop-opacity="0"/><stop offset="1" stop-color="${t.ombre}" stop-opacity=".75"/>
    </linearGradient>
    <!-- Le verre est transparent : on voit le décor à travers. La boisson, claire, le teinte à peine
         au milieu et davantage sur les bords, là où le verre tourne et où l'on regarde à travers plus épais. -->
    <linearGradient id="${id}-verre" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#6F6A2E" stop-opacity=".85"/><stop offset=".09" stop-color="#CFC06A" stop-opacity=".72"/>
      <stop offset=".3" stop-color="#F1E49A" stop-opacity=".58"/><stop offset=".6" stop-color="#F5EAA8" stop-opacity=".5"/>
      <stop offset=".91" stop-color="#CFC06A" stop-opacity=".72"/><stop offset="1" stop-color="#6F6A2E" stop-opacity=".85"/>
    </linearGradient>
    <clipPath id="${id}-clip"><path d="${EPAULE}"/></clipPath>
  </defs>

  <!-- culot : le fond épais de la bouteille, en verre, qui dépasse sous l'étiquette -->
  <rect x="4" y="772" width="192" height="44" rx="15" fill="url(#${id}-verre)"/>
  <rect x="4" y="772" width="192" height="44" rx="15" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="2"/>
  <rect x="14" y="805" width="172" height="5" rx="2.5" fill="#fff" opacity=".7"/>

  <!-- épaule en verre -->
  <path d="${EPAULE}" fill="#fff" fill-opacity=".14"/>
  <g clip-path="url(#${id}-clip)">
    <!-- la boisson. Elle s'arrête sous la capsule : au-dessus, le verre est vide et l'on voit le décor au travers -->
    <rect x="0" y="212" width="200" height="124" fill="url(#${id}-verre)"/>
    <!-- le dos de l'étiquette, de l'autre côté de la bouteille, vu à travers le verre et la boisson -->
    <ellipse cx="100" cy="322" rx="99" ry="30" fill="${t.ombre}" opacity=".62"/>
    <ellipse cx="100" cy="324" rx="99" ry="20" fill="#1B1640" opacity=".5"/>
    <!-- la surface de la boisson : une ellipse claire, et son bord plus sombre côté spectateur -->
    <ellipse cx="100" cy="212" rx="52" ry="6" fill="#FFFBE0" opacity=".9"/>
    <path d="M48 212 A52 6 0 0 0 152 212" fill="none" stroke="#8E8A58" stroke-opacity=".7" stroke-width="1.6"/>
    <!-- quelques bulles qui montent -->
    <g fill="#fff" fill-opacity=".35" stroke="#fff" stroke-width="1.4" opacity=".95">
      <circle cx="118" cy="286" r="3.4"/><circle cx="84" cy="266" r="2.6"/><circle cx="133" cy="258" r="2.1"/>
      <circle cx="106" cy="240" r="2.8"/><circle cx="66" cy="290" r="2"/><circle cx="148" cy="288" r="2.4"/><circle cx="92" cy="226" r="1.8"/>
    </g>
  </g>
  <!-- les bords du verre : sombres (le verre y est vu dans son épaisseur), doublés d'un liseré de lumière -->
  <path d="${EPAULE}" fill="none" stroke="#1B1640" stroke-opacity=".42" stroke-width="5"/>
  <path d="${EPAULE}" fill="none" stroke="#fff" stroke-opacity=".95" stroke-width="1.8"/>
  <path ${REFLET} d="M27 288 C30 254 50 238 71 229"/>
  <path ${REFLET} d="M40 294 C42 274 51 261 62 253" style="opacity:.45;stroke-width:3"/>
  <path ${REFLET} d="M172 274 C168 261 161 251 152 245" style="opacity:.65;stroke-width:4"/>
  <path ${REFLET} d="M72 184 V204" style="opacity:.7;stroke-width:3"/>
  <!-- capsule -->
  <rect x="58" y="0" width="84" height="178" rx="9" fill="url(#${id}-cap)"/>
  <rect x="58" y="166" width="84" height="12" fill="#0F0530" opacity=".45"/>
  <!-- étiquette -->
  <rect x="2" y="312" width="196" height="486" rx="9" fill="url(#${id}-lab)"/>
  <rect x="2" y="312" width="196" height="486" rx="9" fill="url(#${id}-rond)"/>
  <rect x="2" y="312" width="196" height="4.5" rx="2" fill="${ENCRE}" opacity=".9"/>

  <g fill="${t.sur}" text-anchor="middle" class="${clair ? 'bt-clair' : ''}">
    <use href="#logo-oria" x="27" y="350" width="146" height="53.1" style="color:${t.sur};--logo-ombre:${ombre}"/>
    <!-- le chiffre, avec la même ombre décalée que le logo -->
    <text x="103.5" y="531.5" class="bt-num" fill="${ombre}">${esc(d.num)}</text>
    <text x="100" y="528" class="bt-num">${esc(d.num)}</text>
    <text x="100" y="592" class="bt-temps">${esc(d.temps)}</text>
    ${milieu}
    ${points}
    <text x="84" y="741.2" class="bt-bulle" text-anchor="start">${esc(d.bulle)}</text>
    <text x="100" y="780" class="bt-bas">Pétillant aromatisé sans alcool · 75 cl</text>
  </g>
</svg>`;
  };

  /* ------------------------------------------------------------------------
     Le pack. couleurs = [{ c, sur, num }] pour le bandeau I II III IV.
     ------------------------------------------------------------------------ */
  O.pack = function (couleurs) {
    const ROSE = '#F977A7', JAUNE = couleurs[0].c, OMBRE = '#F2C57C';      // sur le carton bleu nuit, l'ombre du logo est un crème doré

    // deux goulots qui dépassent du carton : verre transparent (on voit la poignée derrière), capsule bleu nuit
    const goulots = [130, 318].map(cx => {
      const forme = `M${cx - 34} 205 H${cx + 34} V228 C${cx + 34} 252 ${cx + 88} 264 ${cx + 88} 324 V344 H${cx - 88} V324 C${cx - 88} 264 ${cx - 34} 252 ${cx - 34} 228 Z`;
      return `
      <path d="${forme}" fill="#fff" fill-opacity=".18"/>
      <clipPath id="pk-clip-${cx}"><path d="${forme}"/></clipPath>
      <g clip-path="url(#pk-clip-${cx})">
        <rect x="${cx - 90}" y="236" width="180" height="110" fill="url(#pk-verre)"/>
        <ellipse cx="${cx}" cy="236" rx="36" ry="4.5" fill="#fff" opacity=".65"/>
        <rect x="${cx - 90}" y="318" width="180" height="30" fill="#1B1640" opacity=".4"/>
        <g fill="none" stroke="#fff" stroke-width="1.4" opacity=".8">
          <circle cx="${cx + 22}" cy="300" r="3"/><circle cx="${cx - 14}" cy="278" r="2.3"/><circle cx="${cx + 40}" cy="284" r="2"/><circle cx="${cx + 4}" cy="256" r="2.2"/>
        </g>
      </g>
      <path d="${forme}" fill="none" stroke="${ENCRE}" stroke-opacity=".3" stroke-width="4.5"/>
      <path d="${forme}" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="2"/>
      <path ${REFLET} d="M${cx - 60} 318 C${cx - 57} 292 ${cx - 40} 275 ${cx - 24} 266" style="opacity:.95"/>
      <path ${REFLET} d="M${cx + 52} 298 l10 14" style="opacity:.65;stroke-width:8"/>
      <rect x="${cx - 37}" y="56" width="74" height="162" rx="8" fill="url(#pk-cap)"/>`; }).join('');

    // bandeau de 4 carrés (face) + 4 tranches (côté)
    const bandeau = couleurs.map((k, i) => `
      <rect x="${3 + i * 104}" y="328" width="104" height="68" fill="${k.c}"/>
      <text x="${55 + i * 104}" y="373" class="pk-num" text-anchor="middle" fill="${k.sur}">${k.num}</text>`).join('');
    const tranches = couleurs.map((k, i) =>
      `<rect x="${i * 12.25}" y="0" width="12.5" height="68" fill="${k.c}"/>`).join('');

    const petit = ['Quatre pétillants sans alcool,', "pensés pour l'entrée, le plat,", 'le fromage et la bûche.']
      .map((l, i) => `<text x="38" y="${688 + i * 14.5}" class="pk-petit">${esc(l)}</text>`).join('');

    return `
<svg class="pack" viewBox="0 0 480 820" xmlns="http://www.w3.org/2000/svg" role="img"
     aria-label="Pack Réveillon Oria, 4 bouteilles de 75 cl">
  <defs>
    ${capsule('pk-cap')}
    <linearGradient id="pk-face" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3A3370"/><stop offset=".7" stop-color="#342B66"/><stop offset="1" stop-color="#3D1F5B"/>
    </linearGradient>
    <linearGradient id="pk-carton" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#F6E7CF"/><stop offset="1" stop-color="#E8D2B1"/>
    </linearGradient>
    <linearGradient id="pk-verre" gradientUnits="objectBoundingBox" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#8E8A58" stop-opacity=".8"/><stop offset=".12" stop-color="#D9D29A" stop-opacity=".62"/>
      <stop offset=".5" stop-color="#F6F0C4" stop-opacity=".4"/>
      <stop offset=".88" stop-color="#D9D29A" stop-opacity=".62"/><stop offset="1" stop-color="#8E8A58" stop-opacity=".8"/>
    </linearGradient>
  </defs>

  <!-- poignée en carton clair, avec son trou -->
  <path fill="url(#pk-carton)" fill-rule="evenodd"
        d="M47 334 V50 Q47 0 97 0 H382 Q432 0 432 50 V334 Z
           M174 38 H306 Q328 38 328 60 V70 Q328 92 306 92 H174 Q152 92 152 70 V60 Q152 38 174 38 Z"/>
  ${goulots}

  <!-- côté du carton, vu en biais -->
  <g transform="translate(419 328) skewY(-42.5)">
    <rect x="0" y="67" width="49" height="412" fill="#262055"/>
    ${tranches}
    <use href="#logo-oria" x="-125" y="-45.5" width="250" height="91" transform="translate(25 280) rotate(-90) scale(1 .36)"
         style="color:${CREME};--logo-ombre:${OMBRE}"/>
  </g>

  <!-- face avant -->
  ${bandeau}
  <rect x="3" y="395" width="416" height="412" fill="url(#pk-face)"/>
  <g fill="${CREME}">
    <text x="32" y="434" class="pk-sur" fill="${JAUNE}">Pack Réveillon</text>
    <text x="392" y="434" class="pk-sur" fill="${JAUNE}" text-anchor="end">4 × 75 cl</text>
    <use href="#logo-oria" x="32" y="462" width="352" height="128" style="color:${CREME};--logo-ombre:${OMBRE}"/>
    <text x="38" y="640" class="pk-accroche">À servir dans l'ordre.</text>
    ${petit}
    <text x="38" y="786" class="pk-petit">Sans sucre ajouté</text>
    <text x="392" y="786" class="pk-petit" text-anchor="end">Édition Noël 2026</text>
  </g>
  <g transform="translate(338 712) rotate(-8)">
    <circle r="54" fill="${ROSE}"/>
    <text y="3" class="pk-zero" text-anchor="middle" fill="${ENCRE}">0,0 %</text>
    <text y="25" class="pk-sticker" text-anchor="middle" fill="#B32A66">alcool</text>
  </g>
</svg>`;
  };
})();

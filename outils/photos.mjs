/* ==========================================================================
   ORIA — outils/photos.mjs
   Prend les photos des salles pour la VUE SIMPLE (voir index.html et css/style.css).

   La vue simple montre une image fixe par arrêt à la place du décor 3D. Ces images ne
   sont pas dessinées à la main : cet outil ouvre la galerie dans Chrome, se place devant
   chaque œuvre comme le fait la visite, cache les textes, et photographie l'écran.
   Il range le résultat dans assets/vues/ :
     <arrêt>-2560.webp et <arrêt>-1280.webp   écran large (ordinateur)
     <arrêt>-tablette.webp                     écran un peu plus haut que large (tablette tenue debout)
     <arrêt>-portrait.webp                     écran très en hauteur (téléphone)
     partage.jpg                               l'aperçu du lien quand on partage le site (1200 × 630,
                                               en JPEG : c'est ce que tous les réseaux savent lire)
   Et dans js/concours-photos.js : où sont les O du jeu concours sur chaque photo (la vue
   simple les pose au même endroit ; voir js/concours.js).

   À RELANCER chaque fois que le décor d'une salle change, sinon la vue simple montre
   l'ancien décor.

   Ce n'est pas un fichier du site : personne ne le télécharge en visitant. Il lui faut
   Node, Chrome et la bibliothèque Playwright (npm install playwright-core). Usage, le site
   étant servi en local :
     node outils/photos.mjs http://localhost:4173/
   (si Playwright est installé ailleurs que dans ce dossier : PLAYWRIGHT=chemin/vers/playwright-core/index.mjs)
   ========================================================================== */
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const { chromium } = await import(process.env.PLAYWRIGHT || 'playwright-core');
const adresse = process.argv[2] || 'http://localhost:4173/';
const dossier = fileURLToPath(new URL('../assets/vues/', import.meta.url));
mkdirSync(dossier, { recursive: true });

// Les trois cadrages. « sorties » = les fichiers écrits : [suffixe, largeur en pixels, qualité de 0 à 1]
// (écran large : une fenêtre de 1600 × 900, la taille d'un portable courant, photographiée 1,6 fois
//  plus fin. Pourquoi pas une fenêtre de 2560 : la caméra cadre l'œuvre dans la place que laisse
//  le cartel, et sur un écran aussi large le cartel ne prend presque pas de place.)
const FORMATS = [
  { nom: 'large', vue: { width: 1600, height: 900 }, densite: 1.6, sorties: [['2560', 2560, .82], ['1280', 1280, .8]] },
  { nom: 'tablette', vue: { width: 768, height: 1024 }, densite: 1.5, sorties: [['tablette', 1152, .8]] },
  { nom: 'portrait', vue: { width: 390, height: 844 }, densite: 2, sorties: [['portrait', 780, .8]] },
];

const nav = await chromium.launch({ headless: false, channel: 'chrome' });
// une page vide qui sert d'atelier : c'est Chrome qui sait fabriquer du WebP, pas Node
const atelier = await (await nav.newContext()).newPage();
// (l'image est réduite à largeur × hauteur ; si les proportions diffèrent, on rogne autour du centre)
const convertir = (png, largeur, hauteur, qualite, format = 'image/webp') => atelier.evaluate(async ([b64, l, h, q, f]) => {
  const img = new Image();
  img.src = 'data:image/png;base64,' + b64;
  await img.decode();
  const toile = document.createElement('canvas');
  toile.width = l; toile.height = h;
  const c = toile.getContext('2d');
  c.imageSmoothingQuality = 'high';
  const k = Math.max(l / img.width, h / img.height), lw = l / k, lh = h / k;
  c.drawImage(img, (img.width - lw) / 2, (img.height - lh) / 2, lw, lh, 0, 0, l, h);
  return toile.toDataURL(f, q).split(',')[1];
}, [png.toString('base64'), largeur, hauteur, qualite, format]);

// les O du jeu concours, cadrage par cadrage : { large: { taille: [1600, 900], o: { id: [x, y, largeur, angle] } }, … }
const reperes = {};

for (const f of FORMATS) {
  reperes[f.nom] = { taille: [f.vue.width, f.vue.height], o: {} };
  const ctx = await nav.newContext({ viewport: f.vue, screen: f.vue, deviceScaleFactor: f.densite });
  const page = await ctx.newPage();
  // « ?net » : même sur écran étroit, le décor est peint à pleine finesse (voir FIN dans js/galerie.js).
  // Pourquoi : une photo reste à l'écran, on a le temps de voir qu'elle est moins fine.
  await page.goto(adresse + (adresse.includes('?') ? '&' : '?') + 'net', { waitUntil: 'load' });
  const vue = await page.evaluate(() => window.Oria && Oria.affichage && Oria.affichage.vue);
  if (vue !== 'animee') throw new Error('La galerie animée ne s\'est pas ouverte (vue : ' + vue + '). Il faut un Chrome avec accélération graphique.');
  // le décor est peint, l'écran de chargement est parti, les polices sont là
  await page.waitForFunction(() => Oria.chantier.avancement() === 1 && Oria.chantier.reste() === 0 && !document.getElementById('chargement'), null, { timeout: 120000 });
  await page.evaluate(() => document.fonts.ready);
  // on ne garde que le décor : ni cartels, ni barre du haut
  // (ni les O du jeu concours : en vue simple, js/concours.js les pose par-dessus la photo)
  await page.addStyleTag({ content: '.stop, .topbar, #diag, .o-cache { visibility: hidden !important; }' });
  const arrets = await page.evaluate(() => Oria.debug.arrets.map(a => a.el.id));
  for (let i = 0; i < arrets.length; i++) {
    await page.evaluate(k => {
      // au milieu de l'arrêt : c'est là que la caméra est posée pile devant l'œuvre
      const a = Oria.debug.arrets, fin = a[a.length - 1].u1, u = k === a.length - 1 ? fin : (a[k].u0 + a[k].u1) / 2;
      window.scrollTo(0, u / fin * (document.documentElement.scrollHeight - window.innerHeight));
      Oria.recaler();
    }, i);
    // le temps que les salles se rallument et que leurs images soient peintes
    await page.waitForTimeout(900);
    await page.waitForFunction(() => Oria.chantier.reste() === 0);
    // on fige les animations au même instant à chaque fois : les bulles sont en l'air, toujours aux mêmes endroits
    await page.evaluate(() => new Promise(fini => {
      document.getAnimations().forEach(a => { a.pause(); a.currentTime = 4200; });
      requestAnimationFrame(() => requestAnimationFrame(fini));
    }));
    const png = await page.screenshot({ type: 'png' });
    // où sont, sur cette photo, les O cachés dans cette salle (ils y sont, mais invisibles)
    Object.assign(reperes[f.nom].o, await page.evaluate(id => window.Oria.concours ? Oria.concours.reperes(id) : {}, arrets[i]));
    for (const [suffixe, largeur, qualite] of f.sorties) {
      const hauteur = Math.round(largeur * f.vue.height / f.vue.width);
      const webp = Buffer.from(await convertir(png, largeur, hauteur, qualite), 'base64');
      const fichier = arrets[i] + '-' + suffixe + '.webp';
      writeFileSync(dossier + fichier, webp);
      console.log(fichier.padEnd(28) + largeur + '×' + hauteur + '  ' + Math.round(webp.length / 1024) + ' Ko');
    }
    if (f.nom === 'large' && arrets[i] === 'pack') {
      const jpg = Buffer.from(await convertir(png, 1200, 630, .86, 'image/jpeg'), 'base64');
      writeFileSync(dossier + 'partage.jpg', jpg);
      console.log('partage.jpg'.padEnd(28) + '1200×630  ' + Math.round(jpg.length / 1024) + ' Ko');
    }
    await page.evaluate(() => document.getAnimations().forEach(a => a.play()));
  }
  await ctx.close();
}
await nav.close();

// js/concours-photos.js : une ligne par O, pour qu'un changement se lise bien dans git
const lignes = Object.entries(reperes).map(([nom, r]) => `  ${nom}: { taille: [${r.taille.join(', ')}], o: {\n` +
  Object.entries(r.o).map(([id, v]) => `    '${id}': [${v.join(', ')}],`).join('\n') + '\n  } },');
writeFileSync(fileURLToPath(new URL('../js/concours-photos.js', import.meta.url)), `/* ==========================================================================
   ORIA — concours-photos.js
   ÉCRIT PAR outils/photos.mjs : ne pas modifier à la main, relancer l'outil.
   Où sont les O du jeu concours sur les photos de la vue simple, cadrage par cadrage :
   taille = la fenêtre photographiée ; pour chaque O, [centre x, centre y, largeur] en
   fraction de la photo, et son angle en degrés. js/concours.js s'en sert pour les poser.
   ========================================================================== */
(window.Oria = window.Oria || {}).concoursPhotos = {
${lignes.join('\n')}
};
`);
console.log('js/concours-photos.js'.padEnd(28) + 'repères des O du jeu concours');

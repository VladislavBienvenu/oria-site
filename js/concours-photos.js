/* ==========================================================================
   ORIA — concours-photos.js
   ÉCRIT PAR outils/photos.mjs : ne pas modifier à la main, relancer l'outil.
   Où sont les O du jeu concours sur les photos de la vue simple, cadrage par cadrage :
   taille = la fenêtre photographiée ; pour chaque O, [centre x, centre y, largeur] en
   fraction de la photo, et son angle en degrés. js/concours.js s'en sert pour les poser.
   ========================================================================== */
(window.Oria = window.Oria || {}).concoursPhotos = {
  large: { taille: [1600, 900], o: {
    'hall': [0.5827, 0.6867, 0.0201, -8],
    'yuzu-couronne': [0.4681, 0.5853, 0.0268, 18],
    'yuzu-socle': [0.4094, 0.9025, 0.0322, -6],
    'sapin-haut': [0.5639, 0.232, 0.029, 10],
    'sapin-fond': [0.3152, 0.2508, 0.0204, -4],
    'verveine-couronne': [0.2594, 0.5121, 0.0247, -18],
    'verveine-fond': [0.6848, 0.5877, 0.0204, 6],
    'clementine-fil': [0.763, 0.4204, 0.0279, -12],
    'clementine-arche': [0.6178, 0.123, 0.0291, 4],
    'pack-affiche': [0.4687, 0.2002, 0.0266, -10],
  } },
  tablette: { taille: [768, 1024], o: {
    'hall': [0.2712, 0.7228, 0.038, -8],
    'yuzu-couronne': [0.771, 0.4648, 0.07, 18],
    'yuzu-socle': [0.3816, 0.5526, 0.0567, -10],
    'sapin-haut': [0.3072, 0.0867, 0.077, 10],
    'sapin-fond': [0.6734, 0.2552, 0.0489, -8],
    'verveine-couronne': [0.2418, 0.3915, 0.0608, -18],
    'verveine-fond': [0.733, 0.3363, 0.0544, 12],
    'clementine-fil': [0.7195, 0.1745, 0.0556, -12],
    'clementine-arche': [0.2685, 0.325, 0.0605, 6],
    'pack-affiche': [0.778, 0.1169, 0.0578, -10],
  } },
  portrait: { taille: [390, 844], o: {
    'hall': [0.1287, 0.7228, 0.0617, -8],
    'yuzu-couronne': [0.8979, 0.4395, 0.1026, 18],
    'yuzu-socle': [0.3256, 0.52, 0.0836, -10],
    'sapin-haut': [0.2443, 0.0956, 0.1018, 10],
    'sapin-fond': [0.7315, 0.2339, 0.0655, -8],
    'verveine-couronne': [0.1319, 0.364, 0.0869, -18],
    'verveine-fond': [0.8302, 0.3147, 0.0769, 12],
    'clementine-fil': [0.8236, 0.1768, 0.0822, -12],
    'clementine-arche': [0.1599, 0.3131, 0.0886, 6],
    'pack-affiche': [0.9005, 0.1245, 0.0833, -10],
  } },
};

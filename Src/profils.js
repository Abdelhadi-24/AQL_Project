// ============================================================
//  Profils de cuisson : lus sur la figure 1 de l'énoncé des travaux.
//  Chaque courbe = liste de points [minutes depuis le début de la cuisson, °C].
//  Le cuiseur suit cette courbe (consigne) et la cuisson se termine
//  quand la courbe rejoint la « température de réchauffement ».
//
//  NOTE : l'axe de la figure est étiqueté « °F », mais les valeurs (pic ≈ 115,
//  limite de 140 °C dans l'énoncé) n'ont de sens qu'en °C : on les lit en °C.
//  À faire confirmer avec le client / le professeur.
// ============================================================
const COURBES_MIN = {
  rapide: [[0, 25], [0.9, 56], [2.2, 78], [6.8, 101], [10.1, 110], [10.6, 110], [14.2, 85]],
  normal: [[0, 25], [2.6, 40], [5, 58], [7.7, 75], [10.1, 87], [12.2, 98], [14.2, 115],
           [16.5, 113], [18.6, 102], [19.4, 87], [21.4, 80]],
  lent:   [[0, 25], [2, 25], [5.1, 28], [7.4, 40], [10.3, 57], [11.5, 82], [14, 105],
           [16.3, 104], [17.5, 88], [18.8, 81]]
};

function _profil(nom, points) {
  if (!Array.isArray(points) || points.length < 2 ||
      points.some(([m,c], i) => !Number.isFinite(m) || !Number.isFinite(c) ||
        m < 0 || c < 0 || c >= 140 || (i === 0 ? m !== 0 : m <= points[i-1][0])))
    throw new Error('Courbe de cuisson invalide');
  const courbe = points.map(([m, c]) => [m * 60, c]);
  return { nom, courbe, duree: courbe[courbe.length - 1][0] };
}

function creerProfils(courbes = COURBES_MIN) {
  return {
    rapide: _profil('Rapide', courbes.rapide),
    normal: _profil('Normal', courbes.normal),
    lent: _profil('Lent', courbes.lent)
  };
}
const PROFILS = creerProfils();

// Température demandée par le profil après `s` secondes de cuisson (interpolation linéaire)
function consigneProfil(profil, s) {
  const p = profil.courbe;
  if (s <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++) {
    if (s <= p[i][0]) {
      const [t0, c0] = p[i - 1], [t1, c1] = p[i];
      return c0 + ((c1 - c0) * (s - t0)) / (t1 - t0);
    }
  }
  return p[p.length - 1][1];
}

const CONSTANTES = {
  LIMITE_C: 140,          // le cuiseur ne doit jamais dépasser 140 °C
  PLAGE_MIN_C: 0,         // plage de fonctionnement valide du capteur
  PLAGE_MAX_C: 150,
  TREMPAGE_S: 3600,       // 1 heure
  MAINTIEN_S: 4 * 3600,   // 4 heures
  CONSIGNE_MAINTIEN_C: 72 // « température de réchauffement » (palier final de la figure 1)
};

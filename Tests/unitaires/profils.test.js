// Composant Thermique, partie données (profils.js) : courbes de cuisson, consigne et constantes.
// Exigences : EF-01, ENF-01.4, ENF-02 ; fonctions F-08 et F-10.
const { test, describe } = require('node:test');
const { charger, assert } = require('./_chargeur.js');
const P = charger(['profils.js'], ['PROFILS', 'CONSTANTES', 'creerProfils', 'consigneProfil']);
const proche = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} différent de ${b}`);

describe('Profils de cuisson', () => {
  test('trois modes : rapide, normal et lent', () => {
    assert.deepEqual(Object.keys(P.PROFILS), ['rapide', 'normal', 'lent']);
    assert.equal(P.PROFILS.rapide.nom, 'Rapide');
    assert.equal(P.PROFILS.normal.nom, 'Normal');
    assert.equal(P.PROFILS.lent.nom, 'Lent');
  });
  test('durées de cuisson : rapide 852 s, normal 1284 s, lent 1128 s', () => {
    assert.equal(P.PROFILS.rapide.duree, 852);
    assert.equal(P.PROFILS.normal.duree, 1284);
    assert.equal(P.PROFILS.lent.duree, 1128);
  });
  for (const mode of ['rapide', 'normal', 'lent']) {
    test(`le profil ${mode} part de 0 s à 25 °C`, () => {
      assert.deepEqual([P.PROFILS[mode].courbe[0][0], P.PROFILS[mode].courbe[0][1]], [0, 25]);
    });
    test(`le profil ${mode} a des temps strictement croissants`, () => {
      const c = P.PROFILS[mode].courbe;
      for (let i = 1; i < c.length; i++) assert.ok(c[i][0] > c[i - 1][0]);
    });
    test(`le profil ${mode} reste sous la limite de 140 °C`, () => {
      for (const [, temp] of P.PROFILS[mode].courbe) assert.ok(temp < 140);
    });
    test(`la durée du profil ${mode} est le temps de son dernier point`, () => {
      const c = P.PROFILS[mode].courbe;
      assert.equal(P.PROFILS[mode].duree, c[c.length - 1][0]);
    });
  }
  test('points clés du profil rapide (figure 1)', () => {
    proche(P.consigneProfil(P.PROFILS.rapide, 2.2 * 60), 78);
    proche(P.consigneProfil(P.PROFILS.rapide, 10.1 * 60), 110);
  });
  test('points clés du profil normal (figure 1)', () => {
    proche(P.consigneProfil(P.PROFILS.normal, 5 * 60), 58);
    proche(P.consigneProfil(P.PROFILS.normal, 10.1 * 60), 87);
    proche(P.consigneProfil(P.PROFILS.normal, 14.2 * 60), 115);
  });
  test('points clés du profil lent (figure 1)', () => {
    proche(P.consigneProfil(P.PROFILS.lent, 7.4 * 60), 40);
    proche(P.consigneProfil(P.PROFILS.lent, 14 * 60), 105);
  });
});

describe('Consigne du profil (interpolation linéaire)', () => {
  test('au temps 0, la consigne est la température de départ', () => {
    proche(P.consigneProfil(P.PROFILS.normal, 0), 25);
  });
  test('avant le temps 0, la consigne reste la température de départ', () => {
    proche(P.consigneProfil(P.PROFILS.normal, -10), 25);
  });
  test('interpolation à mi-chemin d\'un segment montant (rapide, 27 s)', () => {
    proche(P.consigneProfil(P.PROFILS.rapide, 27), 25 + 31 * (27 / 54));
  });
  test('interpolation dans un segment presque plat (lent, 3,55 min)', () => {
    proche(P.consigneProfil(P.PROFILS.lent, 3.55 * 60), 25 + 3 * ((3.55 - 2) / (5.1 - 2)));
  });
  test('interpolation dans un segment descendant (normal, 20 min)', () => {
    proche(P.consigneProfil(P.PROFILS.normal, 20 * 60), 87 + (80 - 87) * ((20 - 19.4) / (21.4 - 19.4)));
  });
  test('après la durée, la consigne reste celle du dernier point', () => {
    proche(P.consigneProfil(P.PROFILS.rapide, 5000), 85);
  });
});

describe('Création de profils', () => {
  const ok = { rapide: [[0, 25], [5, 100]], normal: [[0, 25], [10, 100]], lent: [[0, 25], [20, 100]] };
  test('des courbes valides donnent des profils en secondes', () => {
    const p = P.creerProfils(ok);
    assert.equal(p.rapide.duree, 300);
    assert.equal(p.lent.duree, 1200);
  });
  const invalides = {
    'moins de deux points': [[0, 25]],
    'premier point différent de 0': [[1, 25], [5, 100]],
    'temps non croissants': [[0, 25], [5, 100], [5, 90]],
    'température de 140 °C ou plus': [[0, 25], [5, 140]],
    'température négative': [[0, -1], [5, 100]],
    'valeur non numérique': [[0, 25], [5, NaN]]
  };
  for (const [nom, courbe] of Object.entries(invalides))
    test(`une courbe invalide est refusée : ${nom}`, () => {
      assert.throws(() => P.creerProfils({ ...ok, rapide: courbe }), /Courbe de cuisson invalide/);
    });
});

describe('Constantes', () => {
  test('valeurs de la Spécification et de la Conception', () => {
    assert.equal(P.CONSTANTES.LIMITE_C, 140);
    assert.equal(P.CONSTANTES.PLAGE_MIN_C, 0);
    assert.equal(P.CONSTANTES.PLAGE_MAX_C, 150);
    assert.equal(P.CONSTANTES.TREMPAGE_S, 3600);
    assert.equal(P.CONSTANTES.MAINTIEN_S, 14400);
    assert.equal(P.CONSTANTES.CONSIGNE_MAINTIEN_C, 72);
  });
});

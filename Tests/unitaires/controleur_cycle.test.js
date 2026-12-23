// Composant Cycle (controleur.js) : états, commandes, minuteries, arrêt automatique.
// Exigences : EF-01 à EF-07, EF-09 ; fonctions F-04 à F-07.
const { test, describe } = require('node:test');
const { chargerLogiciel, cuiseurNeuf, avancerControleur, egal, assert } = require('./_chargeur.js');
const L = chargerLogiciel();

describe('Cycle : état initial', () => {
  test('attente, aucun mode, trempage et maintien désactivés (EF-02)', () => {
    const { c } = cuiseurNeuf(L);
    assert.equal(c.etat, 'attente');
    assert.equal(c.mode, null);
    assert.equal(c.trempage, false);
    assert.equal(c.maintien, false);
  });
  test('lireEtat() : mêmes champs que la Conception 2.5', () => {
    const { c } = cuiseurNeuf(L);
    egal(Object.keys(c.lireEtat()), ['etat', 'mode', 'trempage', 'maintien', 'restantAffiche', 'enOperation', 'cause', 'consigne', 'message', 'finId']);
  });
  test('à l\'attente : pas de temps restant, pas « en opération » (EF-09)', () => {
    const e = cuiseurNeuf(L).c.lireEtat();
    assert.equal(e.restantAffiche, null);
    assert.equal(e.enOperation, false);
    assert.equal(e.finId, 0);
  });
});

describe('Cycle : choix du mode (EF-01)', () => {
  for (const m of ['rapide', 'normal', 'lent'])
    test(`le mode ${m} est accepté`, () => {
      const { c } = cuiseurNeuf(L);
      assert.equal(c.choisirMode(m), true);
      assert.equal(c.mode, m);
    });
  test('un seul mode est actif : le dernier choisi remplace le précédent', () => {
    const { c } = cuiseurNeuf(L);
    c.choisirMode('rapide'); c.choisirMode('lent');
    assert.equal(c.mode, 'lent');
  });
  test('un mode inconnu est refusé', () => {
    const { c } = cuiseurNeuf(L, { mode: 'normal' });
    assert.equal(c.choisirMode('turbo'), false);
    assert.equal(c.choisirMode('toString'), false);
    assert.equal(c.mode, 'normal');
  });
  test('le mode ne peut pas être changé pendant un cycle', () => {
    const { c } = cuiseurNeuf(L, { mode: 'normal' });
    c.demarrer();
    assert.equal(c.choisirMode('rapide'), false);
    assert.equal(c.mode, 'normal');
  });
});

describe('Cycle : options trempage et maintien (EF-04, EF-06)', () => {
  test('le trempage et le maintien s\'activent et se désactivent à l\'attente', () => {
    const { c } = cuiseurNeuf(L);
    assert.equal(c.activerTrempage(true), true); assert.equal(c.trempage, true);
    assert.equal(c.activerTrempage(false), true); assert.equal(c.trempage, false);
    assert.equal(c.activerMaintien(true), true); assert.equal(c.maintien, true);
    assert.equal(c.activerMaintien(false), true); assert.equal(c.maintien, false);
  });
  test('les options sont refusées pendant un cycle', () => {
    const { c } = cuiseurNeuf(L, { mode: 'normal' });
    c.demarrer();
    assert.equal(c.activerTrempage(true), false);
    assert.equal(c.activerMaintien(true), false);
    assert.equal(c.trempage, false);
    assert.equal(c.maintien, false);
  });
});

describe('Cycle : démarrage (EF-02)', () => {
  test('sans trempage : état « cuisson », temps restant = durée de la courbe', () => {
    const { c } = cuiseurNeuf(L, { mode: 'normal' });
    assert.equal(c.demarrer(), true);
    assert.equal(c.etat, 'cuisson');
    assert.equal(c.lireEtat().restantAffiche, 1128);
    assert.equal(c.lireEtat().enOperation, true);
  });
  test('avec trempage : état « trempage », temps affiché = 1 h + durée de la cuisson', () => {
    const { c } = cuiseurNeuf(L, { mode: 'normal' });
    c.activerTrempage(true);
    assert.equal(c.demarrer(), true);
    assert.equal(c.etat, 'trempage');
    assert.equal(c.lireEtat().restantAffiche, 3600 + 1128);
  });
  test('refusé sans mode : message, état « attente », mémoire non modifiée', () => {
    const { c, nvm } = cuiseurNeuf(L);
    assert.equal(c.demarrer(), false);
    assert.equal(c.etat, 'attente');
    assert.equal(c.message, 'Aucun mode choisi : démarrage refusé');
    assert.equal(c.messageRestant, 4);
    assert.equal(nvm.lire(), false);
  });
  test('refusé marmite absente : message, état « attente »', () => {
    const { c, sc } = cuiseurNeuf(L, { mode: 'normal' });
    sc.injecter('absente');
    assert.equal(c.demarrer(), false);
    assert.equal(c.etat, 'attente');
    assert.equal(c.message, 'Marmite absente ou mal placée : démarrage refusé');
  });
  test('refusé marmite inclinée (mal placée)', () => {
    const { c, sc } = cuiseurNeuf(L, { mode: 'rapide' });
    sc.injecter('inclinee');
    assert.equal(c.demarrer(), false);
    assert.equal(c.etat, 'attente');
  });
  test('sans mode et sans marmite, c\'est la marmite qui est signalée', () => {
    const { c, sc } = cuiseurNeuf(L);
    sc.injecter('absente');
    c.demarrer();
    assert.match(c.message, /Marmite absente/);
  });
  test('le message de refus disparaît après 4 s', () => {
    const { c } = cuiseurNeuf(L);
    c.demarrer();
    c.tick(3); assert.notEqual(c.message, '');
    c.tick(1.5); assert.equal(c.message, '');
  });
  test('un démarrage est refusé quand un cycle est déjà en cours', () => {
    const { c } = cuiseurNeuf(L, { mode: 'normal' });
    c.demarrer();
    assert.equal(c.demarrer(), false);
  });
});

describe('Cycle : annulation (EF-03)', () => {
  for (const [nom, prep] of [
    ['trempage', c => { c.activerTrempage(true); c.demarrer(); }],
    ['cuisson', c => { c.demarrer(); avancerControleur(c, 100); }],
    ['maintien au chaud', c => { c.activerMaintien(true); c.demarrer(); avancerControleur(c, 1300); }]
  ])
    test(`annuler pendant « ${nom} » ramène à « attente » chauffage coupé`, () => {
      const { c, nvm, sim } = cuiseurNeuf(L, { mode: 'normal' });
      prep(c);
      assert.equal(c.etat, nom);
      assert.equal(c.annuler(), true);
      assert.equal(c.etat, 'attente');
      assert.equal(sim.chauffage, false);
      assert.equal(c.consigne, null);
      assert.equal(nvm.lire(), false);
    });
  test('annuler à l\'attente est refusé', () => {
    assert.equal(cuiseurNeuf(L).c.annuler(), false);
  });
  test('après une annulation, un nouveau cycle peut démarrer', () => {
    const { c } = cuiseurNeuf(L, { mode: 'normal' });
    c.demarrer(); c.annuler();
    assert.equal(c.demarrer(), true);
  });
});

describe('Cycle : minuteries et fin de cuisson (EF-04, EF-05, EF-06, EF-07)', () => {
  test('le temps restant diminue avec le temps écoulé', () => {
    const { c } = cuiseurNeuf(L, { mode: 'rapide' });
    c.demarrer(); c.tick(10);
    assert.equal(c.lireEtat().restantAffiche, 852 - 10);
  });
  test('tick(0) ne change rien', () => {
    const { c } = cuiseurNeuf(L, { mode: 'rapide' });
    c.demarrer(); c.tick(0);
    assert.equal(c.lireEtat().restantAffiche, 852);
  });
  test('le trempage dure 1 h, puis la cuisson commence', () => {
    const { c } = cuiseurNeuf(L, { mode: 'normal' });
    c.activerTrempage(true); c.demarrer();
    avancerControleur(c, 3599); assert.equal(c.etat, 'trempage');
    avancerControleur(c, 1); assert.equal(c.etat, 'cuisson');
    assert.equal(c.lireEtat().restantAffiche, 1128);
  });
  test('pendant le trempage, le chauffage reste coupé', () => {
    const { c, sim } = cuiseurNeuf(L, { mode: 'normal' });
    c.activerTrempage(true); c.demarrer();
    avancerControleur(c, 600);
    assert.equal(sim.chauffage, false);
    assert.equal(c.consigne, null);
  });
  for (const [mode, duree] of [['rapide', 852], ['normal', 1128], ['lent', 1284]])
    test(`sans maintien, la cuisson ${mode} s'arrête seule après ${duree} s : signal de fin, attente`, () => {
      const { c, sim, nvm } = cuiseurNeuf(L, { mode });
      c.demarrer();
      avancerControleur(c, duree - 1); assert.equal(c.etat, 'cuisson');
      avancerControleur(c, 1);
      assert.equal(c.etat, 'attente');
      assert.equal(c.finId, 1);
      assert.equal(sim.chauffage, false);
      assert.equal(nvm.lire(), false);
    });
  test('avec maintien : « maintien au chaud » pendant 4 h, un seul signal de fin', () => {
    const { c } = cuiseurNeuf(L, { mode: 'rapide' });
    c.activerMaintien(true); c.demarrer();
    avancerControleur(c, 852);
    assert.equal(c.etat, 'maintien au chaud');
    assert.equal(c.finId, 1);
    assert.equal(c.lireEtat().restantAffiche, 14400);
    avancerControleur(c, 14399); assert.equal(c.etat, 'maintien au chaud');
    avancerControleur(c, 1);
    assert.equal(c.etat, 'attente');
    assert.equal(c.finId, 1);
  });
  test('l\'indicateur « en opération » est vrai dans tout état autre que « attente » (EF-09)', () => {
    const { c } = cuiseurNeuf(L, { mode: 'rapide' });
    c.activerTrempage(true); c.activerMaintien(true); c.demarrer();
    assert.equal(c.lireEtat().enOperation, true);
    avancerControleur(c, 3600); assert.equal(c.etat, 'cuisson'); assert.equal(c.lireEtat().enOperation, true);
    avancerControleur(c, 852); assert.equal(c.etat, 'maintien au chaud'); assert.equal(c.lireEtat().enOperation, true);
    c.annuler(); assert.equal(c.lireEtat().enOperation, false);
  });
});

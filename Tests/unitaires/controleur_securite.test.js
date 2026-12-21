// Composant Sécurité (controleur.js) : surveillance de la température et de la marmite, état « erreur ».
// Exigences : EF-08, EF-10, EF-11, EF-12, ENF-01.3, ENF-02 ; fonctions F-11 à F-14.
const { test, describe } = require('node:test');
const { chargerLogiciel, cuiseurNeuf, avancerControleur, assert } = require('./_chargeur.js');
const L = chargerLogiciel();
const enCuisson = () => { const o = cuiseurNeuf(L, { mode: 'normal' }); o.c.demarrer(); avancerControleur(o.c, 60); return o; };

describe('Sécurité : température anormale (EF-08, ENF-02)', () => {
  test('140 °C atteint : erreur, chauffage coupé', () => {
    const { c, sim } = enCuisson();
    sim.chauffage = true; sim.temperature = 140; c.tick(1);
    assert.equal(c.etat, 'erreur');
    assert.equal(c.cause, 'Limite de 140 °C atteinte');
    assert.equal(sim.chauffage, false);
    assert.equal(c.consigne, null);
  });
  test('139,9 °C : pas d\'erreur', () => {
    const { c, sim } = enCuisson();
    sim.temperature = 139.9; c.tick(1);
    assert.notEqual(c.etat, 'erreur');
  });
  test('surchauffe injectée à 145 °C en cuisson : erreur', () => {
    const { c, sc } = enCuisson();
    sc.injecter('surchauffe'); c.tick(1);
    assert.equal(c.etat, 'erreur');
  });
  test('capteur défectueux : erreur', () => {
    const { c, sc } = enCuisson();
    sc.injecter('defectueux'); c.tick(1);
    assert.equal(c.etat, 'erreur');
    assert.equal(c.cause, 'Capteur de température défectueux ou hors plage');
  });
  test('capteur hors plage (-50 °C) : erreur', () => {
    const { c, sc } = enCuisson();
    sc.injecter('hors-plage'); c.tick(1);
    assert.equal(c.etat, 'erreur');
  });
  test('température au-dessus de 150 °C : erreur « hors plage »', () => {
    const { c, sim } = enCuisson();
    sim.temperature = 151; c.tick(1);
    assert.equal(c.cause, 'Capteur de température défectueux ou hors plage');
  });
  test('température sous 0 °C : erreur, 0 °C reste valide', () => {
    const a = enCuisson(); a.sim.temperature = 0; a.c.tick(1);
    assert.notEqual(a.c.etat, 'erreur');
    const b = enCuisson(); b.sim.temperature = -0.1; b.c.tick(1);
    assert.equal(b.c.etat, 'erreur');
  });
  test('valeur non numérique : erreur', () => {
    const { c, sim } = enCuisson();
    sim.temperature = NaN; c.tick(1);
    assert.equal(c.etat, 'erreur');
  });
  test('la température est surveillée aussi à l\'attente', () => {
    const { c, sc } = cuiseurNeuf(L, { mode: 'normal' });
    sc.injecter('defectueux'); c.tick(1);
    assert.equal(c.etat, 'erreur');
  });
  test('l\'erreur est détectée dans le pas même (tick(0)) : chauffage coupé en moins de 1 s (ENF-01.3)', () => {
    const { c, sim, sc } = enCuisson();
    sim.chauffage = true; sc.injecter('surchauffe'); c.tick(0);
    assert.equal(c.etat, 'erreur');
    assert.equal(sim.chauffage, false);
  });
});

describe('Sécurité : marmite (EF-10)', () => {
  for (const incident of ['absente', 'inclinee'])
    test(`marmite ${incident === 'absente' ? 'retirée' : 'déplacée'} en cuisson : erreur`, () => {
      const { c, sc, sim } = enCuisson();
      sc.injecter(incident); c.tick(1);
      assert.equal(c.etat, 'erreur');
      assert.equal(c.cause, 'Marmite retirée ou déplacée');
      assert.equal(sim.chauffage, false);
    });
  test('marmite retirée pendant le trempage : erreur', () => {
    const { c, sc } = cuiseurNeuf(L, { mode: 'normal' });
    c.activerTrempage(true); c.demarrer(); avancerControleur(c, 30);
    sc.injecter('absente'); c.tick(1);
    assert.equal(c.etat, 'erreur');
  });
  test('marmite retirée pendant le maintien au chaud : erreur', () => {
    const { c, sc } = cuiseurNeuf(L, { mode: 'rapide' });
    c.activerMaintien(true); c.demarrer(); avancerControleur(c, 900);
    assert.equal(c.etat, 'maintien au chaud');
    sc.injecter('inclinee'); c.tick(1);
    assert.equal(c.etat, 'erreur');
  });
  test('marmite absente à l\'attente : pas d\'erreur (seul le démarrage est refusé)', () => {
    const { c, sc } = cuiseurNeuf(L, { mode: 'normal' });
    sc.injecter('absente'); c.tick(1);
    assert.equal(c.etat, 'attente');
  });
});

describe('Sécurité : coupure de courant (EF-11)', () => {
  test('signalerCoupure() passe à « erreur » sans reprendre le cycle', () => {
    const { c, sim } = enCuisson();
    c.signalerCoupure();
    assert.equal(c.etat, 'erreur');
    assert.equal(c.cause, 'Coupure de courant');
    assert.equal(sim.chauffage, false);
    assert.equal(c.restant, 0);
  });
});

describe('Sécurité : état « erreur » (EF-12, EF-03)', () => {
  const enErreur = () => { const o = enCuisson(); o.sc.injecter('surchauffe'); o.c.tick(1); return o; };
  test('l\'état « erreur » est conservé même quand la cause disparaît', () => {
    const { c, sc } = enErreur();
    sc.retablir(); avancerControleur(c, 30);
    assert.equal(c.etat, 'erreur');
  });
  test('en erreur, le chauffage reste coupé et le temps restant n\'est pas affiché', () => {
    const { c, sim } = enErreur();
    avancerControleur(c, 10);
    assert.equal(sim.chauffage, false);
    assert.equal(c.lireEtat().restantAffiche, null);
    assert.equal(c.lireEtat().enOperation, true);
  });
  test('la première cause est conservée', () => {
    const { c, sc } = enErreur();
    sc.injecter('defectueux'); c.tick(1);
    assert.equal(c.cause, 'Limite de 140 °C atteinte');
  });
  test('en erreur, seules les annulations sont acceptées', () => {
    const { c } = enErreur();
    assert.equal(c.choisirMode('rapide'), false);
    assert.equal(c.activerTrempage(true), false);
    assert.equal(c.activerMaintien(true), false);
    assert.equal(c.demarrer(), false);
    assert.equal(c.etat, 'erreur');
  });
  test('annuler ramène à « attente » une fois la cause rétablie', () => {
    const { c, sc } = enErreur();
    sc.retablir();
    assert.equal(c.annuler(), true);
    avancerControleur(c, 5);
    assert.equal(c.etat, 'attente');
    assert.equal(c.cause, '');
  });
  test('après annulation, un nouveau cycle peut démarrer', () => {
    const { c, sc } = enErreur();
    sc.retablir(); c.annuler();
    assert.equal(c.demarrer(), true);
  });
});

// Composant Scenarios (scenarios.js) : incidents injectés dans le matériel simulé.
// Exigences testées avec ces incidents : EF-08, EF-10 (voir Plan d'IVV, procédures spéciales).
const { test, describe } = require('node:test');
const { charger, assert } = require('./_chargeur.js');
const { Simulateur, Scenarios } = charger(['simulateur.js', 'scenarios.js'], ['Simulateur', 'Scenarios']);
const neuf = () => { const sim = new Simulateur(); return { sim, sc: new Scenarios(sim) }; };

describe('Scenarios', () => {
  test('état initial : conditions normales', () => {
    const { sc } = neuf();
    assert.equal(sc.marmite, 'ok');
    assert.equal(sc.actif, 'normal');
  });
  test('un nom inconnu est refusé et ne change rien', () => {
    const { sim, sc } = neuf();
    assert.equal(sc.injecter('inconnu'), false);
    assert.equal(sc.actif, 'normal');
    assert.equal(sim.marmitePresente, true);
  });
  test('marmite absente', () => {
    const { sim, sc } = neuf();
    assert.equal(sc.injecter('absente'), true);
    assert.equal(sim.marmitePresente, false);
    assert.equal(sc.marmite, 'absente');
    assert.equal(sc.actif, 'absente');
  });
  test('marmite inclinée (mal placée)', () => {
    const { sim, sc } = neuf();
    assert.equal(sc.injecter('inclinee'), true);
    assert.equal(sim.marmitePresente, false);
    assert.equal(sc.marmite, 'inclinee');
  });
  test('capteur défectueux', () => {
    const { sim, sc } = neuf();
    assert.equal(sc.injecter('defectueux'), true);
    assert.equal(sim.lireTemperature(), null);
  });
  test('capteur hors plage', () => {
    const { sim, sc } = neuf();
    assert.equal(sc.injecter('hors-plage'), true);
    assert.equal(sim.lireTemperature(), -50);
  });
  test('surchauffe : la température passe à 145 °C', () => {
    const { sim, sc } = neuf();
    assert.equal(sc.injecter('surchauffe'), true);
    assert.equal(sim.temperature, 145);
    assert.equal(sc.surchauffeForcee, true);
  });
  test('rétablir : toutes les conditions redeviennent normales', () => {
    const { sim, sc } = neuf();
    sc.injecter('surchauffe');
    sc.retablir();
    assert.equal(sim.temperature, 25);
    assert.equal(sim.marmitePresente, true);
    assert.equal(sim.etatCapteur, 'normal');
    assert.equal(sc.actif, 'normal');
    assert.equal(sc.surchauffeForcee, false);
  });
  test('un nouvel incident remplace le précédent', () => {
    const { sim, sc } = neuf();
    sc.injecter('absente');
    sc.injecter('defectueux');
    assert.equal(sim.marmitePresente, true);
    assert.equal(sim.etatCapteur, 'defectueux');
    assert.equal(sc.actif, 'defectueux');
  });
});

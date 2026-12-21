// Composant HAL (hal.js) : interface matérielle du contrôleur.
// Exigences : EF-02, EF-08, EF-10, ENF-03 ; fonctions F-01 à F-03.
const { test, describe } = require('node:test');
const { charger, assert } = require('./_chargeur.js');
const L = charger(['simulateur.js', 'hal.js'], ['Simulateur', 'HAL']);
const neuf = () => { const sim = new L.Simulateur(); return { sim, hal: new L.HAL(sim) }; };

describe('HAL', () => {
  test('la marmite présente est lue depuis le matériel', () => {
    const { sim, hal } = neuf();
    assert.equal(hal.marmitePresente, true);
    sim.marmitePresente = false;
    assert.equal(hal.marmitePresente, false);
  });
  test('la température est lue depuis le matériel', () => {
    const { sim, hal } = neuf();
    sim.temperature = 80;
    assert.equal(hal.lireTemperature(), 80);
  });
  test('un capteur défectueux ne retourne aucune valeur (null)', () => {
    const { sim, hal } = neuf();
    sim.etatCapteur = 'defectueux';
    assert.equal(hal.lireTemperature(), null);
  });
  test('un capteur hors plage retourne -50 °C', () => {
    const { sim, hal } = neuf();
    sim.etatCapteur = 'hors-plage';
    assert.equal(hal.lireTemperature(), -50);
  });
  test('le chauffage peut être activé quand la marmite est présente', () => {
    const { sim, hal } = neuf();
    hal.chauffage = true;
    assert.equal(hal.chauffage, true);
    assert.equal(sim.chauffage, true);
  });
  test('le chauffage ne s\'active jamais quand la marmite est absente', () => {
    const { sim, hal } = neuf();
    sim.marmitePresente = false;
    hal.chauffage = true;
    assert.equal(hal.chauffage, false);
    assert.equal(sim.chauffage, false);
  });
  test('le chauffage peut toujours être coupé', () => {
    const { hal } = neuf();
    hal.chauffage = true;
    hal.chauffage = false;
    assert.equal(hal.chauffage, false);
  });
  test('la valeur du chauffage est convertie en booléen', () => {
    const { hal } = neuf();
    hal.chauffage = 1;
    assert.equal(hal.chauffage, true);
    hal.chauffage = 0;
    assert.equal(hal.chauffage, false);
    hal.chauffage = undefined;
    assert.equal(hal.chauffage, false);
  });
});

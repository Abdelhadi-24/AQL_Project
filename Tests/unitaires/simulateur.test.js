// Composant Simulateur (simulateur.js) : matériel simulé (marmite, élément chauffant, capteur).
// Exigences : ENF-03 (deux marchés) ; matériel remplacé par le simulateur (Conception 2.1).
const { test, describe } = require('node:test');
const { charger, assert } = require('./_chargeur.js');
const { Simulateur } = charger(['simulateur.js'], ['Simulateur']);
const proche = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} différent de ${b}`);

describe('Simulateur : alimentation (ENF-03)', () => {
  test('110 V / 60 Hz est la configuration par défaut', () => {
    const s = new Simulateur();
    assert.equal(s.alimentation.tension, 110);
    assert.equal(s.alimentation.frequence, 60);
  });
  for (const [tension, frequence] of [[110, 60], [220, 50], [220, 60]]) {
    test(`la configuration ${tension} V / ${frequence} Hz est acceptée`, () => {
      const s = new Simulateur({ tension, frequence });
      assert.equal(s.alimentation.tension, tension);
      assert.equal(s.alimentation.frequence, frequence);
    });
  }
  for (const [tension, frequence] of [[110, 50], [220, 55], [120, 60], [0, 0]]) {
    test(`la configuration ${tension} V / ${frequence} Hz est refusée`, () => {
      assert.throws(() => new Simulateur({ tension, frequence }), /alimentation non prise en charge/);
    });
  }
  test('la puissance de chauffe est de 250 W pour les trois configurations', () => {
    for (const a of [{ tension: 110, frequence: 60 }, { tension: 220, frequence: 50 }, { tension: 220, frequence: 60 }])
      assert.equal(new Simulateur(a).puissance, 250);
  });
});

describe('Simulateur : état initial', () => {
  test('température ambiante, chauffage coupé, marmite en place, capteur normal', () => {
    const s = new Simulateur();
    assert.equal(s.temperature, 25);
    assert.equal(s.ambiante, 25);
    assert.equal(s.chauffage, false);
    assert.equal(s.marmitePresente, true);
    assert.equal(s.etatCapteur, 'normal');
  });
});

describe('Simulateur : modèle thermique', () => {
  test('sans chauffage, la température ambiante reste stable', () => {
    const s = new Simulateur();
    for (let i = 0; i < 100; i++) s.tick(1);
    proche(s.temperature, 25);
  });
  test('avec chauffage, la température monte de 250/450 °C par seconde à 25 °C', () => {
    const s = new Simulateur();
    s.chauffage = true;
    s.tick(1);
    proche(s.temperature - 25, 250 / 450);
  });
  test('sans marmite, le chauffage ne chauffe pas', () => {
    const s = new Simulateur();
    s.chauffage = true; s.marmitePresente = false;
    s.tick(10);
    proche(s.temperature, 25);
  });
  test('sans chauffage, la marmite se refroidit selon les pertes de 0,9 W/°C', () => {
    const s = new Simulateur();
    s.temperature = 100;
    s.tick(1);
    proche(s.temperature, 100 - (0.9 * 75) / 450);
  });
  test('la température ne baisse jamais sous l\'ambiante en refroidissant', () => {
    const s = new Simulateur();
    s.temperature = 60;
    for (let i = 0; i < 20000; i++) s.tick(1);
    assert.ok(s.temperature >= 25 - 1e-9);
  });
  test('le comportement thermique est le même pour les trois alimentations', () => {
    const r = [{ tension: 110, frequence: 60 }, { tension: 220, frequence: 50 }, { tension: 220, frequence: 60 }].map(a => {
      const s = new Simulateur(a); s.chauffage = true;
      for (let i = 0; i < 300; i++) s.tick(1);
      return s.temperature;
    });
    proche(r[0], r[1]); proche(r[1], r[2]);
  });
});

describe('Simulateur : lecture du capteur', () => {
  test('capteur normal : la température réelle est lue', () => {
    const s = new Simulateur(); s.temperature = 63.5;
    assert.equal(s.lireTemperature(), 63.5);
  });
  test('capteur défectueux : aucune valeur (null)', () => {
    const s = new Simulateur(); s.etatCapteur = 'defectueux';
    assert.equal(s.lireTemperature(), null);
  });
  test('capteur hors plage : -50 °C', () => {
    const s = new Simulateur(); s.etatCapteur = 'hors-plage';
    assert.equal(s.lireTemperature(), -50);
  });
});

// Composant IHM, partie signaux sonores (signaux.js).
// Exigences : EF-07, EF-12, ENF-04 ; fonction F-19.
const { test, describe } = require('node:test');
const { charger, egal, assert } = require('./_chargeur.js');
const { SIGNAUX } = charger(['signaux.js'], ['SIGNAUX']);

describe('Signaux sonores', () => {
  test('signal de fin de cycle : 3 bips aigus de 1800 Hz (sinus)', () => {
    egal(SIGNAUX.fin, [[1800, 0.15, 'sine', 0, 0.15], [1800, 0.15, 'sine', 0.25, 0.15], [1800, 0.15, 'sine', 0.5, 0.15]]);
  });
  test('signal d\'erreur : 2 sons graves, 330 Hz puis 220 Hz (dents de scie)', () => {
    egal(SIGNAUX.erreur, [[330, 0.35, 'sawtooth', 0, 0.10], [220, 0.35, 'sawtooth', 0.4, 0.10]]);
  });
  test('les deux signaux sont distincts par la fréquence, la forme et le nombre de sons (ENF-04)', () => {
    const freqFin = new Set(SIGNAUX.fin.map(n => n[0])), freqErr = new Set(SIGNAUX.erreur.map(n => n[0]));
    for (const f of freqFin) assert.ok(!freqErr.has(f));
    assert.notEqual(SIGNAUX.fin[0][2], SIGNAUX.erreur[0][2]);
    assert.notEqual(SIGNAUX.fin.length, SIGNAUX.erreur.length);
  });
  for (const nom of ['fin', 'erreur']) {
    test(`chaque note du signal ${nom} est valide (fréquence, durée, volume)`, () => {
      for (const [freq, duree, forme, decalage, volume] of SIGNAUX[nom]) {
        assert.ok(freq > 0 && duree > 0 && decalage >= 0 && volume > 0 && volume <= 1);
        assert.equal(typeof forme, 'string');
      }
    });
    test(`les notes du signal ${nom} ne se chevauchent pas`, () => {
      const n = SIGNAUX[nom];
      for (let i = 1; i < n.length; i++) assert.ok(n[i - 1][3] + n[i - 1][1] <= n[i][3] + 1e-9);
    });
  }
});

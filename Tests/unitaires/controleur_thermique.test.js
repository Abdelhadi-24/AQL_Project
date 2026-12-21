// Composant Thermique (controleur.js, régulation) : consigne, hystérésis, suivi des courbes.
// Exigences : EF-06, ENF-01.4, ENF-02 ; fonctions F-08 à F-10.
// Écart connu et accepté (compte rendu du 20-12-2026, question 1) : le critère de ± 5 °C de ENF-01.4 est tenu
// pendant les montées et les paliers; pendant les descentes rapides des courbes normal et lent, le simulateur
// (sans refroidissement actif) dépasse jusqu'à 7,3 °C, d'où le seuil de 8 °C du test des descentes.
const { test, describe } = require('node:test');
const { chargerLogiciel, cuiseurNeuf, avancerControleur, avancer, assert } = require('./_chargeur.js');
const L = chargerLogiciel();
const proche = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} différent de ${b}`);

describe('Thermique : consigne', () => {
  test('pas de consigne à l\'attente ni pendant le trempage', () => {
    const { c } = cuiseurNeuf(L, { mode: 'normal' });
    assert.equal(c.consigne, null);
    c.activerTrempage(true); c.demarrer(); c.tick(60);
    assert.equal(c.consigne, null);
  });
  test('en cuisson, la consigne suit la courbe du mode (normal : 58 °C à 5 min)', () => {
    const { c } = cuiseurNeuf(L, { mode: 'normal' });
    c.demarrer();
    avancerControleur(c, 301);          // le 301e pas utilise le temps de cuisson écoulé de 300 s
    proche(c.consigne, 58);
  });
  test('au début de la cuisson, la consigne est la température de départ', () => {
    const { c } = cuiseurNeuf(L, { mode: 'rapide' });
    c.demarrer(); c.tick(1);
    proche(c.consigne, 25);
  });
  test('au maintien au chaud, la consigne est de 72 °C', () => {
    const { c } = cuiseurNeuf(L, { mode: 'rapide' });
    c.activerMaintien(true); c.demarrer(); avancerControleur(c, 852); c.tick(1);
    assert.equal(c.etat, 'maintien au chaud');
    assert.equal(c.consigne, 72);
  });
});

describe('Thermique : régulation par hystérésis de 1 °C', () => {
  // On amène le cuiseur au maintien au chaud (consigne fixe 72 °C), puis on impose la température.
  const auMaintien = () => {
    const o = cuiseurNeuf(L, { mode: 'rapide' });
    o.c.activerMaintien(true); o.c.demarrer(); avancerControleur(o.c, 852);
    return o;
  };
  test('sous la consigne − 1 °C : le chauffage s\'active', () => {
    const { c, sim } = auMaintien();
    sim.temperature = 70; c.tick(1);
    assert.equal(sim.chauffage, true);
  });
  test('dans la bande d\'hystérésis : l\'état du chauffage est conservé', () => {
    const { c, sim } = auMaintien();
    sim.temperature = 70; c.tick(1);         // chauffe
    sim.temperature = 71.5; c.tick(1);
    assert.equal(sim.chauffage, true);
    sim.temperature = 72; c.tick(1);         // coupe
    sim.temperature = 71.5; c.tick(1);
    assert.equal(sim.chauffage, false);
  });
  test('à la consigne ou au-dessus : le chauffage se coupe', () => {
    const { c, sim } = auMaintien();
    sim.temperature = 70; c.tick(1);
    sim.temperature = 72; c.tick(1);
    assert.equal(sim.chauffage, false);
    sim.temperature = 80; c.tick(1);
    assert.equal(sim.chauffage, false);
  });
  test('la bande d\'hystérésis est de 1 °C sous la consigne', () => {
    const { c, sim } = auMaintien();
    sim.temperature = 71.01; c.tick(1); assert.equal(sim.chauffage, false);
    sim.temperature = 70.99; c.tick(1); assert.equal(sim.chauffage, true);
  });
});

describe('Thermique : suivi des courbes avec le matériel simulé (ENF-01.4, ENF-02)', () => {
  for (const mode of ['rapide', 'normal', 'lent']) {
    const profil = L.PROFILS[mode];
    const suivre = () => {
      const o = cuiseurNeuf(L, { mode }); o.c.demarrer();
      const releves = [];
      for (let s = 0; o.c.etat === 'cuisson' && s < 5000; s++) {
        avancer(o, 1);
        if (o.c.etat === 'cuisson') {
          const montee = L.consigneProfil(profil, s + 1) - L.consigneProfil(profil, s) >= 0;
          releves.push({ s: s + 1, ecart: Math.abs(o.sim.temperature - o.c.consigne), montee, t: o.sim.temperature });
        }
      }
      return releves;
    };
    test(`mode ${mode} : écart d'au plus 5 °C pendant les montées et les paliers`, () => {
      const pire = Math.max(...suivre().filter(r => r.montee).map(r => r.ecart));
      assert.ok(pire <= 5, `écart maximal ${pire.toFixed(2)} °C`);
    });
    test(`mode ${mode} : écart d'au plus 8 °C pendant les descentes rapides (limite du modèle sans refroidissement actif)`, () => {
      const pire = Math.max(...suivre().filter(r => !r.montee).map(r => r.ecart));
      assert.ok(pire <= 8, `écart maximal ${pire.toFixed(2)} °C`);
    });
    test(`mode ${mode} : la température reste sous 140 °C pendant tout le cycle`, () => {
      assert.ok(Math.max(...suivre().map(r => r.t)) < 140);
    });
  }
  test('points clés (CT-09) : écart d\'au plus 5 °C aux points de la figure 1', () => {
    const points = { rapide: [2.2, 10.1], normal: [5, 10.1, 14.2], lent: [7.4, 14] };
    for (const [mode, minutes] of Object.entries(points)) {
      const o = cuiseurNeuf(L, { mode }); o.c.demarrer();
      let s = 0;
      for (const m of minutes) {
        const cible = Math.round(m * 60);
        while (s < cible) { avancer(o, 1); s++; }
        assert.ok(Math.abs(o.sim.temperature - L.consigneProfil(L.PROFILS[mode], s)) <= 5, `${mode} à ${m} min`);
      }
    }
  });
  test('au maintien au chaud, la température est régulée autour de 72 °C (± 5 °C)', () => {
    const o = cuiseurNeuf(L, { mode: 'rapide' });
    o.c.activerMaintien(true); o.c.demarrer();
    avancer(o, 852 + 3600);
    assert.equal(o.c.etat, 'maintien au chaud');
    assert.ok(Math.abs(o.sim.temperature - 72) <= 5);
  });
});

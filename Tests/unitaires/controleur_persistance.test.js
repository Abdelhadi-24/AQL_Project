// Composant Persistance (nvm injectée dans le Contrôleur) : détection d'une coupure de courant.
// Exigences : EF-11 ; fonctions F-15 et F-16.
const { test, describe } = require('node:test');
const { chargerLogiciel, cuiseurNeuf, creerNvm, avancerControleur, assert } = require('./_chargeur.js');
const L = chargerLogiciel();

describe('Persistance : indicateur « cycle en cours »', () => {
  test('mémoire vide au démarrage du logiciel : aucune erreur, mémoire non modifiée', () => {
    const { c, nvm } = cuiseurNeuf(L);
    assert.equal(c.etat, 'attente');
    assert.equal(nvm.lire(), false);
  });
  test('démarrer un cycle écrit vrai', () => {
    const { c, nvm } = cuiseurNeuf(L, { mode: 'normal' });
    c.demarrer();
    assert.equal(nvm.lire(), true);
  });
  test('un démarrage refusé n\'écrit rien', () => {
    const { c, nvm } = cuiseurNeuf(L);
    c.demarrer();
    assert.equal(nvm.lire(), false);
  });
  test('la fin du cycle efface l\'indicateur', () => {
    const { c, nvm } = cuiseurNeuf(L, { mode: 'rapide' });
    c.demarrer(); avancerControleur(c, 852);
    assert.equal(nvm.lire(), false);
  });
  test('l\'annulation efface l\'indicateur', () => {
    const { c, nvm } = cuiseurNeuf(L, { mode: 'normal' });
    c.demarrer(); c.annuler();
    assert.equal(nvm.lire(), false);
  });
  test('l\'indicateur reste actif pendant l\'état « erreur »', () => {
    const { c, nvm, sc } = cuiseurNeuf(L, { mode: 'normal' });
    c.demarrer(); sc.injecter('surchauffe'); c.tick(1);
    assert.equal(c.etat, 'erreur');
    assert.equal(nvm.lire(), true);
    sc.retablir(); c.annuler();
    assert.equal(nvm.lire(), false);
  });
});

describe('Persistance : coupure de courant pendant un cycle (EF-11)', () => {
  const coupure = () => {
    const nvm = creerNvm();
    const premier = cuiseurNeuf(L, { mode: 'normal', nvm });
    premier.c.demarrer(); avancerControleur(premier.c, 60);
    return nvm;                                  // le premier contrôleur est « éteint » ici
  };
  test('au redémarrage, l\'indicateur actif donne l\'état « erreur » « Coupure de courant »', () => {
    const nvm = coupure();
    const { c, sim } = cuiseurNeuf(L, { nvm });
    assert.equal(c.etat, 'erreur');
    assert.equal(c.cause, 'Coupure de courant');
    assert.equal(sim.chauffage, false);
  });
  test('le cycle interrompu n\'est pas repris', () => {
    const { c } = cuiseurNeuf(L, { nvm: coupure() });
    avancerControleur(c, 120);
    assert.equal(c.etat, 'erreur');
    assert.equal(c.lireEtat().restantAffiche, null);
  });
  test('une nouvelle coupure pendant l\'état « erreur » conserve l\'erreur', () => {
    const nvm = coupure();
    cuiseurNeuf(L, { nvm });                     // 1er redémarrage : erreur, indicateur toujours actif
    const { c } = cuiseurNeuf(L, { nvm });       // 2e redémarrage
    assert.equal(c.etat, 'erreur');
  });
  test('annuler efface l\'indicateur : le redémarrage suivant est normal', () => {
    const nvm = coupure();
    const { c } = cuiseurNeuf(L, { nvm });
    c.annuler();
    assert.equal(nvm.lire(), false);
    assert.equal(cuiseurNeuf(L, { nvm }).c.etat, 'attente');
  });
});

// Composant IHM (app.js, graphique.js) : affichage, commandes, signaux sonores, journal.
// Exigences : EF-01 à EF-04, EF-06, EF-07, EF-09, EF-12, ENF-04 ; fonctions F-17 à F-21.
// L'IHM est exécutée avec un navigateur simulé (_domfactice.js).
const { test, describe } = require('node:test');
const { creerIhm } = require('./_domfactice.js');
const { assert } = require('./_chargeur.js');

const mode = (h, nom) => h.boutonsMode.find(b => b.dataset.mode === nom);
const scenario = (h, nom) => h.boutonsScenario.find(b => b.dataset.scenario === nom);
const demarrerCycle = (h, m = 'normal') => { mode(h, m).clic(); h.el('btnStart').clic(); };

describe('IHM : écran au chargement', () => {
  test('état « attente », « Au repos », temps « --:--:-- » (EF-09)', () => {
    const h = creerIhm();
    assert.equal(h.el('etat').textContent, 'ATTENTE');
    assert.equal(h.el('temps').textContent, '--:--:--');
    assert.equal(h.el('operationText').textContent, 'Au repos');
  });
  test('aucun mode choisi : message d\'information (EF-02)', () => {
    assert.equal(creerIhm().el('info').textContent, 'Aucun mode choisi');
  });
  test('commandes disponibles à l\'attente : modes, options et démarrer; annuler désactivé', () => {
    const h = creerIhm();
    for (const b of h.boutonsMode) assert.equal(b.disabled, false);
    assert.equal(h.el('btnStart').disabled, false);
    assert.equal(h.el('btnAnnuler').disabled, true);
    assert.equal(h.el('chkTrempage').disabled, false);
    assert.equal(h.el('chkMaintien').disabled, false);
  });
  test('le graphique accepte un mode vide sans erreur', () => {
    const h = creerIhm();
    assert.doesNotThrow(() => h.L.Graphique.mettreAJour({ mode: null, etat: 'attente', consigne: null, temperature: 25 }));
  });
});

describe('IHM : commandes (EF-01, EF-02, EF-03)', () => {
  test('choisir un mode l\'affiche et n\'en active qu\'un seul', () => {
    const h = creerIhm();
    mode(h, 'normal').clic();
    assert.equal(h.el('info').textContent, 'Mode Normal');
    assert.equal(mode(h, 'normal').a('actif'), true);
    assert.equal(mode(h, 'rapide').a('actif'), false);
    mode(h, 'lent').clic();
    assert.equal(h.el('info').textContent, 'Mode Lent');
    assert.equal(mode(h, 'normal').a('actif'), false);
    assert.equal(mode(h, 'lent').a('actif'), true);
  });
  test('démarrer sans mode est refusé avec un message (EF-02)', () => {
    const h = creerIhm();
    h.el('btnStart').clic();
    assert.equal(h.el('etat').textContent, 'ATTENTE');
    assert.equal(h.el('info').textContent, 'Aucun mode choisi : démarrage refusé');
  });
  test('démarrer avec la marmite absente est refusé avec un message (EF-02)', () => {
    const h = creerIhm();
    scenario(h, 'absente').clic();
    mode(h, 'normal').clic(); h.el('btnStart').clic();
    assert.equal(h.el('etat').textContent, 'ATTENTE');
    assert.equal(h.el('info').textContent, 'Marmite absente ou mal placée : démarrage refusé');
  });
  test('démarrer en mode normal : cuisson, « En opération », temps 00:21:24', () => {
    const h = creerIhm();
    demarrerCycle(h);
    assert.equal(h.el('etat').textContent, 'CUISSON');
    assert.equal(h.el('temps').textContent, '00:21:24');
    assert.equal(h.el('operationText').textContent, 'En opération');
  });
  test('pendant un cycle : modes, options et démarrer désactivés, annuler disponible', () => {
    const h = creerIhm();
    demarrerCycle(h);
    for (const b of h.boutonsMode) assert.equal(b.disabled, true);
    assert.equal(h.el('btnStart').disabled, true);
    assert.equal(h.el('chkTrempage').disabled, true);
    assert.equal(h.el('chkMaintien').disabled, true);
    assert.equal(h.el('btnAnnuler').disabled, false);
  });
  test('avec trempage : état « trempage », temps 01:21:24 (EF-04)', () => {
    const h = creerIhm();
    h.el('chkTrempage').checked = true; h.el('chkTrempage').changer();
    demarrerCycle(h);
    assert.equal(h.el('etat').textContent, 'TREMPAGE');
    assert.equal(h.el('temps').textContent, '01:21:24');
  });
  test('annuler ramène à « attente » (EF-03)', () => {
    const h = creerIhm();
    demarrerCycle(h);
    h.el('btnAnnuler').clic();
    assert.equal(h.el('etat').textContent, 'ATTENTE');
    assert.equal(h.el('operationText').textContent, 'Au repos');
    assert.equal(h.el('temps').textContent, '--:--:--');
  });
  test('le journal enregistre les actions', () => {
    const h = creerIhm();
    mode(h, 'normal').clic();
    assert.ok(h.el('journal').children.length >= 2);
  });
});

describe('IHM : temps restant et fin de cycle (EF-07, EF-09)', () => {
  test('le temps restant diminue avec le temps de simulation (×60)', () => {
    const h = creerIhm();
    h.el('selVitesse').value = '60'; h.el('selVitesse').changer();
    demarrerCycle(h, 'rapide');
    h.avancer(100);                         // 0,1 s réelle × 60 = 6 s simulées
    assert.equal(h.el('temps').textContent, '00:14:06');
  });
  test('fin de cycle : retour à « attente » et signal de 3 bips à 1800 Hz', () => {
    const h = creerIhm();
    h.el('selVitesse').value = '600'; h.el('selVitesse').changer();
    demarrerCycle(h, 'rapide');
    for (let i = 0; i < 20; i++) h.avancer(100);
    assert.equal(h.el('etat').textContent, 'ATTENTE');
    const bips = h.formes().map((f, i) => [f, h.frequences()[i]]).filter(([f, hz]) => f === 'sine' && hz === 1800);
    assert.equal(bips.length, 3);
  });
});

describe('IHM : erreur, signal d\'erreur et retour (EF-12, ENF-04)', () => {
  const enErreur = () => { const h = creerIhm(); demarrerCycle(h); scenario(h, 'surchauffe').clic(); return h; };
  test('état « erreur » affiché avec la cause et l\'invite à annuler', () => {
    const h = enErreur();
    assert.equal(h.el('etat').textContent, 'ERREUR');
    assert.equal(h.el('operationText').textContent, 'Erreur');
    assert.equal(h.el('info').textContent, 'Limite de 140 °C atteinte · Annuler pour réinitialiser');
    assert.equal(h.systeme.a('error'), true);
  });
  test('le signal d\'erreur (330 Hz puis 220 Hz, dents de scie) est émis à l\'entrée en erreur', () => {
    const h = enErreur();
    const notes = h.formes().map((f, i) => [f, h.frequences()[i]]).filter(([f]) => f === 'sawtooth');
    assert.deepEqual(notes, [['sawtooth', 330], ['sawtooth', 220]]);
  });
  test('le signal d\'erreur est répété toutes les 2 s tant que l\'erreur dure', () => {
    const h = enErreur();
    const avant = h.oscillateurs.length;
    h.intervalles[1].fn();
    assert.equal(h.oscillateurs.length, avant + 2);
  });
  test('à l\'attente, le signal d\'erreur n\'est pas répété', () => {
    const h = creerIhm();
    h.intervalles[1].fn();
    assert.equal(h.oscillateurs.length, 0);
  });
  test('en erreur, seule la commande « annuler » est disponible', () => {
    const h = enErreur();
    assert.equal(h.el('btnAnnuler').disabled, false);
    assert.equal(h.el('btnStart').disabled, true);
    for (const b of h.boutonsMode) assert.equal(b.disabled, true);
  });
  test('rétablir puis annuler : retour à « attente »', () => {
    const h = enErreur();
    h.el('btnRetablir').clic(); h.el('btnAnnuler').clic();
    h.avancer(100);
    assert.equal(h.el('etat').textContent, 'ATTENTE');
  });
});

describe('IHM : coupure de courant (EF-11)', () => {
  test('l\'écran s\'éteint pendant la coupure puis l\'état « erreur » s\'affiche au rétablissement', () => {
    const h = creerIhm();
    demarrerCycle(h);
    h.el('btnCoupure').clic();
    assert.equal(h.el('ecran').a('eteint'), true);
    assert.equal(h.el('btnStart').disabled, true);
    h.delais[h.delais.length - 1].fn();              // le courant est rétabli
    assert.equal(h.el('ecran').a('eteint'), false);
    assert.equal(h.el('etat').textContent, 'ERREUR');
    assert.equal(h.el('info').textContent, 'Coupure de courant · Annuler pour réinitialiser');
  });
});

describe('IHM : affichage du temps (formater)', () => {
  const { formater } = creerIhm().L;
  test('aucune valeur : « --:--:-- »', () => assert.equal(formater(null), '--:--:--'));
  test('zéro et valeurs négatives : « 00:00:00 »', () => { assert.equal(formater(0), '00:00:00'); assert.equal(formater(-5), '00:00:00'); });
  test('heures, minutes et secondes', () => { assert.equal(formater(3661), '01:01:01'); assert.equal(formater(14400), '04:00:00'); });
  test('une fraction de seconde est arrondie vers le haut', () => assert.equal(formater(0.2), '00:00:01'));
});

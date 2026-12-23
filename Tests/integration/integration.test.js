// Tests d'intégration(Cas et procédures de test d'intégration, SI.5.4).
// Le logiciel est assemblé comme dans index.html (profils, simulateur, scénarios, HAL, Contrôleur, signaux,
// graphique, app.js).
const { test, describe } = require('node:test');
const { creerIhm } = require('../unitaires/_domfactice.js');
const { chargerLogiciel, cuiseurNeuf, avancer: avancerMateriel, assert } = require('../unitaires/_chargeur.js');

const ctl = h => h.L.controleur();
const sim = h => ctl(h).sim.materiel;                       
const choisir = (h, m) => h.boutonsMode.find(b => b.dataset.mode === m).clic();
const incident = (h, n) => h.boutonsScenario.find(b => b.dataset.scenario === n).clic();
const vitesse = (h, v) => { h.el('selVitesse').value = String(v); h.el('selVitesse').changer(); };
const option = (h, id, actif) => { h.el(id).checked = actif; h.el(id).changer(); };
const demarrer = h => h.el('btnStart').clic();
const annuler = h => h.el('btnAnnuler').clic();
const retablir = h => h.el('btnRetablir').clic();
const etat = h => h.el('etat').textContent;
const info = h => h.el('info').textContent;
const avancer = (h, s, v) => { const n = Math.round(s / (0.1 * v)); for (let i = 0; i < n; i++) h.avancer(100); };
const jusqua = (h, cond, max = 5000) => { let n = 0; while (!cond() && n++ < max) h.avancer(100); assert.ok(cond(), 'condition non atteinte'); return n; };
const bips = (h, hz, forme) => h.oscillateurs.filter(o => o.frequency.value === hz && o.type === forme).length;
const chauffeAuMoinsUneFois = (h, n) => { let vu = false; for (let i = 0; i < n; i++) { h.avancer(100); vu = vu || sim(h).chauffage; } return vu; };
const secondesAffichees = h => h.el('temps').textContent.split(':').reduce((a, x) => a * 60 + Number(x), 0);

describe('Tests d\'intégration du logiciel assemblé', () => {
  test('CT-01 Choix du mode de cuisson', () => {
    const h = creerIhm();
    for (const m of ['rapide', 'normal', 'lent']) { choisir(h, m); assert.equal(info(h), 'Mode ' + m[0].toUpperCase() + m.slice(1)); assert.equal(h.boutonsMode.filter(b => b.a('actif')).length, 1); }
    choisir(h, 'normal'); demarrer(h);
    assert.equal(etat(h), 'CUISSON');
    assert.ok(h.boutonsMode.every(b => b.disabled));
    choisir(h, 'rapide'); assert.equal(ctl(h).mode, 'normal');
  });
  test('CT-02 Démarrage sans trempage', () => {
    const h = creerIhm(); vitesse(h, 60); choisir(h, 'normal');
    assert.deepEqual([etat(h), h.el('operationText').textContent, h.el('temps').textContent], ['ATTENTE', 'Au repos', '--:--:--']);
    demarrer(h);
    assert.deepEqual([etat(h), h.el('operationText').textContent, h.el('temps').textContent], ['CUISSON', 'En opération', '00:18:48']);
    assert.equal(chauffeAuMoinsUneFois(h, 70), true);                       // 420 s de cuisson
    assert.ok(sim(h).temperature > 25); assert.ok(Math.abs(sim(h).temperature - ctl(h).consigne) <= 5);
  });
  test('CT-03 Démarrage avec trempage', () => {
    const h = creerIhm(); vitesse(h, 600); choisir(h, 'normal'); option(h, 'chkTrempage', true); demarrer(h);
    assert.deepEqual([etat(h), h.el('temps').textContent], ['TREMPAGE', '01:18:48']);
    avancer(h, 600, 600); assert.equal(sim(h).chauffage, false); assert.ok(sim(h).temperature < 26);
    avancer(h, 3000, 600);
    assert.deepEqual([etat(h), h.el('temps').textContent], ['CUISSON', '00:18:48']);
    vitesse(h, 60); assert.equal(chauffeAuMoinsUneFois(h, 70), true);
  });
  test('CT-04 Démarrage refusé : marmite retirée ou mal placée', () => {
    const h = creerIhm(); choisir(h, 'normal');
    for (const inc of ['absente', 'inclinee']) {
      incident(h, inc); demarrer(h);
      assert.equal(etat(h), 'ATTENTE'); assert.equal(info(h), 'Marmite absente ou mal placée : démarrage refusé'); assert.equal(sim(h).chauffage, false);
    }
    retablir(h); demarrer(h); assert.equal(etat(h), 'CUISSON');
  });
  test('CT-05 Démarrage refusé : aucun mode choisi', () => {
    const h = creerIhm(); demarrer(h);
    assert.equal(etat(h), 'ATTENTE'); assert.equal(info(h), 'Aucun mode choisi : démarrage refusé');
    choisir(h, 'lent'); demarrer(h); assert.equal(etat(h), 'CUISSON');
  });
  test('CT-06 Annulation d\'un cycle', () => {
    const h = creerIhm(); vitesse(h, 600); choisir(h, 'normal'); assert.equal(h.el('btnAnnuler').disabled, true);
    option(h, 'chkTrempage', true); demarrer(h); annuler(h);
    assert.deepEqual([etat(h), sim(h).chauffage], ['ATTENTE', false]);
    option(h, 'chkTrempage', false); demarrer(h); avancer(h, 300, 600); assert.equal(etat(h), 'CUISSON'); annuler(h);
    assert.deepEqual([etat(h), sim(h).chauffage], ['ATTENTE', false]);
    option(h, 'chkMaintien', true); demarrer(h); jusqua(h, () => etat(h) === 'MAINTIEN AU CHAUD'); annuler(h);
    assert.deepEqual([etat(h), sim(h).chauffage], ['ATTENTE', false]);
    assert.equal(h.el('btnAnnuler').disabled, true);
  });
  test('CT-07 Arrêt automatique sans maintien et signal de fin', () => {
    const h = creerIhm(); vitesse(h, 60); choisir(h, 'rapide'); demarrer(h);
    jusqua(h, () => etat(h) === 'ATTENTE');
    assert.equal(ctl(h).finId, 1); assert.equal(sim(h).chauffage, false);
    assert.equal(bips(h, 1800, 'sine'), 3); assert.equal(bips(h, 330, 'sawtooth') + bips(h, 220, 'sawtooth'), 0);
  });
  test('CT-08 Maintien au chaud', () => {
    const h = creerIhm(); vitesse(h, 600); choisir(h, 'normal'); option(h, 'chkMaintien', true); demarrer(h);
    jusqua(h, () => etat(h) === 'MAINTIEN AU CHAUD');
    assert.equal(ctl(h).finId, 1); assert.equal(bips(h, 1800, 'sine'), 3);
    assert.ok(secondesAffichees(h) > 14300 && secondesAffichees(h) <= 14400);
    avancer(h, 3600, 600); assert.ok(Math.abs(sim(h).temperature - 72) <= 5);
    avancer(h, 14400, 600); assert.deepEqual([etat(h), sim(h).chauffage], ['ATTENTE', false]);
  });
  test('CT-09 Suivi des courbes de cuisson', () => {
    const points = { rapide: [132, 606], normal: [444, 840], lent: [300, 606, 852] };
    const durees = { rapide: 852, normal: 1128, lent: 1284 };
    for (const [m, secs] of Object.entries(points)) {
      const h = creerIhm(); vitesse(h, 60); choisir(h, m); demarrer(h); let t = 0;
      for (const s of secs) { avancer(h, s - t, 60); t = s; assert.ok(Math.abs(sim(h).temperature - ctl(h).consigne) <= 5, `${m} à ${s} s`); }
      const n = jusqua(h, () => etat(h) === 'ATTENTE');
      assert.ok(Math.abs((t + n * 6) - durees[m]) <= 70, `durée ${m}`);
    }
  });
  test('CT-10 Surchauffe : limite de 140 °C', () => {
    const h = creerIhm(); vitesse(h, 60); choisir(h, 'normal'); demarrer(h); avancer(h, 120, 60);
    incident(h, 'surchauffe');
    assert.equal(etat(h), 'ERREUR'); assert.equal(sim(h).chauffage, false); assert.match(info(h), /Limite de 140 °C atteinte/);
    retablir(h); annuler(h); demarrer(h);
    let max = 0; for (let i = 0; i < 400 && etat(h) !== 'ATTENTE'; i++) { h.avancer(100); max = Math.max(max, sim(h).temperature); }
    assert.equal(etat(h), 'ATTENTE'); assert.ok(max < 140);
  });
  test('CT-11 Capteur défectueux ou hors plage', () => {
    const h = creerIhm(); vitesse(h, 60); choisir(h, 'normal'); demarrer(h); avancer(h, 60, 60);
    incident(h, 'defectueux'); assert.deepEqual([etat(h), sim(h).chauffage], ['ERREUR', false]);
    retablir(h); annuler(h); demarrer(h); avancer(h, 60, 60);
    incident(h, 'hors-plage'); assert.deepEqual([etat(h), sim(h).chauffage], ['ERREUR', false]);
  });
  test('CT-12 Température anormale à l\'attente', () => {
    const h = creerIhm(); incident(h, 'defectueux');
    assert.deepEqual([etat(h), sim(h).chauffage], ['ERREUR', false]);
    retablir(h); annuler(h); h.avancer(100); assert.equal(etat(h), 'ATTENTE');
  });
  test('CT-13 Marmite retirée ou déplacée en cours de cycle', () => {
    const h = creerIhm(); vitesse(h, 600); choisir(h, 'rapide'); demarrer(h); avancer(h, 120, 600);
    incident(h, 'absente'); assert.deepEqual([etat(h), sim(h).chauffage], ['ERREUR', false]);
    retablir(h); annuler(h); option(h, 'chkTrempage', true); demarrer(h); avancer(h, 60, 600);
    incident(h, 'inclinee'); assert.deepEqual([etat(h), sim(h).chauffage], ['ERREUR', false]);
    retablir(h); annuler(h); option(h, 'chkTrempage', false); option(h, 'chkMaintien', true); demarrer(h);
    jusqua(h, () => etat(h) === 'MAINTIEN AU CHAUD'); incident(h, 'absente');
    assert.deepEqual([etat(h), sim(h).chauffage], ['ERREUR', false]);
  });
  test('CT-14 Coupure de courant', () => {
    const h = creerIhm(); vitesse(h, 60); choisir(h, 'normal'); demarrer(h); avancer(h, 60, 60);
    h.el('btnCoupure').clic(); assert.equal(h.el('ecran').a('eteint'), true); h.delais[h.delais.length - 1].fn();
    assert.equal(etat(h), 'ERREUR'); assert.equal(info(h), 'Coupure de courant · Annuler pour réinitialiser');
    h.el('btnCoupure').clic(); h.delais[h.delais.length - 1].fn(); assert.equal(etat(h), 'ERREUR');
    annuler(h); assert.equal(etat(h), 'ATTENTE');
  });
  test('CT-15 Signal d\'erreur et retour à l\'attente', () => {
    const h = creerIhm(); vitesse(h, 600); choisir(h, 'rapide'); demarrer(h); jusqua(h, () => etat(h) === 'ATTENTE');
    const fin = new Set(h.oscillateurs.map(o => o.frequency.value)); const avant = h.oscillateurs.length;
    demarrer(h); avancer(h, 60, 600); incident(h, 'surchauffe');
    assert.equal(etat(h), 'ERREUR'); assert.equal(bips(h, 330, 'sawtooth'), 1); assert.equal(bips(h, 220, 'sawtooth'), 1);
    assert.ok(h.oscillateurs.slice(avant).every(o => !fin.has(o.frequency.value)));
    h.intervalles[1].fn(); assert.equal(bips(h, 330, 'sawtooth'), 2);
    assert.equal(h.el('btnStart').disabled, true); assert.equal(h.el('btnAnnuler').disabled, false);
    retablir(h); annuler(h); const n = h.oscillateurs.length; h.intervalles[1].fn();
    assert.equal(etat(h), 'ATTENTE'); assert.equal(h.oscillateurs.length, n);
  });
  test('CT-16 Affichage de l\'état et du temps restant', () => {
    const h = creerIhm(); vitesse(h, 600); choisir(h, 'rapide'); option(h, 'chkTrempage', true); option(h, 'chkMaintien', true);
    assert.deepEqual([etat(h), h.el('operationText').textContent, h.el('temps').textContent], ['ATTENTE', 'Au repos', '--:--:--']);
    demarrer(h); const t0 = secondesAffichees(h); avancer(h, 600, 600);
    assert.deepEqual([etat(h), h.el('operationText').textContent], ['TREMPAGE', 'En opération']); assert.ok(secondesAffichees(h) < t0);
    jusqua(h, () => etat(h) === 'CUISSON'); assert.equal(h.el('operationText').textContent, 'En opération');
    jusqua(h, () => etat(h) === 'MAINTIEN AU CHAUD'); assert.equal(h.el('operationText').textContent, 'En opération'); assert.ok(secondesAffichees(h) > 0);
    incident(h, 'surchauffe'); assert.deepEqual([etat(h), h.el('operationText').textContent], ['ERREUR', 'Erreur']);
  });
  test('CT-17 Temps de réponse et précision du temps restant', () => {
    const h = creerIhm();
    const commandes = [() => choisir(h, 'rapide'), () => option(h, 'chkTrempage', true), () => option(h, 'chkTrempage', false), () => option(h, 'chkMaintien', true), () => option(h, 'chkMaintien', false), () => demarrer(h), () => annuler(h)];
    for (const c of commandes) { const t = process.hrtime.bigint(); c(); assert.ok(Number(process.hrtime.bigint() - t) / 1e9 <= 1); }
    demarrer(h); const t0 = secondesAffichees(h); for (let i = 0; i < 1800; i++) h.avancer(100);     // 180 s à la vitesse ×1
    assert.ok(Math.abs((t0 - secondesAffichees(h)) - 180) <= 60);
  });
  test('CT-18 Compatibilité aux deux marchés', () => {
    const L = chargerLogiciel();
    for (const a of [{ tension: 110, frequence: 60 }, { tension: 220, frequence: 50 }, { tension: 220, frequence: 60 }]) {
      const o = cuiseurNeuf(L, { mode: 'rapide', alimentation: a }); o.c.demarrer(); avancerMateriel(o, 852 + 1);
      assert.equal(o.c.etat, 'attente', `${a.tension} V/${a.frequence} Hz`); assert.equal(o.c.finId, 1);
    }
  });
});

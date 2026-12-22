// Utilitaires des tests unitaires : charge les fichiers de Src/ sans les modifier.
// Les fichiers de Src/ sont des scripts de navigateur (classes et constantes globales),
// ils sont donc exécutés dans un contexte isolé (module « vm » de Node.js).
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

const SRC = path.join(__dirname, '..', '..', 'Src');

function charger(fichiers, exportes, globaux = {}) {
  const ctx = vm.createContext({ console, ...globaux });
  for (const f of fichiers) vm.runInContext(fs.readFileSync(path.join(SRC, f), 'utf8'), ctx, { filename: f });
  return vm.runInContext('({' + exportes.join(',') + '})', ctx);
}

function egal(obtenu, attendu, message) {
  assert.deepStrictEqual(JSON.parse(JSON.stringify(obtenu)), JSON.parse(JSON.stringify(attendu)), message);
}

function creerNvm(valeur = false) {
  let v = valeur;
  return { lire: () => v, ecrire: x => { v = !!x; } };
}

function chargerLogiciel() {
  return charger(['profils.js', 'simulateur.js', 'scenarios.js', 'hal.js', 'controleur.js'],
    ['PROFILS', 'CONSTANTES', 'Simulateur', 'Scenarios', 'HAL', 'Controleur', 'consigneProfil']);
}

function cuiseurNeuf(L, { mode = null, alimentation, nvm = creerNvm() } = {}) {
  const sim = alimentation ? new L.Simulateur(alimentation) : new L.Simulateur();
  const hal = new L.HAL(sim);
  const c = new L.Controleur(hal, nvm);
  if (mode) c.choisirMode(mode);
  return { sim, hal, nvm, sc: new L.Scenarios(sim), c };
}

function avancerControleur(c, secondes, pas = 1) {
  for (let t = 0; t < secondes; t += pas) c.tick(Math.min(pas, secondes - t));
}

function avancer(o, secondes, pas = 1) {
  for (let t = 0; t < secondes; t += pas) { const d = Math.min(pas, secondes - t); o.c.tick(d); o.sim.tick(d); }
}

module.exports = { charger, egal, creerNvm, chargerLogiciel, cuiseurNeuf, avancerControleur, avancer, assert };

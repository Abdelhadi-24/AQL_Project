// Navigateur simulé minimal pour tester l'IHM (app.js et graphique.js) sous Node.js.
const { charger } = require('./_chargeur.js');

class Elt {
  constructor(id) {
    this.id = id; this.textContent = ''; this.checked = false; this.disabled = false; this.value = '1';
    this.dataset = {}; this.style = { setProperty() {} }; this.children = []; this.handlers = {};
    this.classes = new Set(); this.attrs = {}; this.className = ''; this._sous = null;
    const soi = this;
    this.classList = {
      toggle(nom, force) { const actif = force === undefined ? !soi.classes.has(nom) : !!force; actif ? soi.classes.add(nom) : soi.classes.delete(nom); return actif; },
      add(nom) { soi.classes.add(nom); }, remove(nom) { soi.classes.delete(nom); }, contains: nom => soi.classes.has(nom)
    };
  }
  addEventListener(ev, fn) { this.handlers[ev] = fn; }
  setAttribute(k, v) { this.attrs[k] = v; }
  querySelector() { return this._sous || (this._sous = new Elt('sous')); }
  append(...n) { this.children.push(...n); }
  prepend(n) { this.children.unshift(n); }
  get lastChild() { const c = this.children; return { remove() { c.pop(); } }; }
  getContext() { return new Proxy({}, { get: () => () => {}, set: () => true }); }
  a(classe) { return this.classes.has(classe); }
  clic() { if (this.handlers.click) this.handlers.click(); }
  changer() { if (this.handlers.change) this.handlers.change(); }
}

function creerIhm() {
  const elements = new Map();
  const boutonsMode = ['rapide', 'normal', 'lent'].map(m => { const e = new Elt('mode-' + m); e.dataset.mode = m; return e; });
  const boutonsScenario = ['absente', 'inclinee', 'defectueux', 'hors-plage', 'surchauffe'].map(s => { const e = new Elt('sc-' + s); e.dataset.scenario = s; return e; });
  const systeme = new Elt('system');
  const document = {
    getElementById: id => { if (!elements.has(id)) elements.set(id, new Elt(id)); return elements.get(id); },
    createElement: () => new Elt('nouveau'),
    querySelector: () => systeme,
    querySelectorAll: sel => sel === '.btn-mode' ? boutonsMode : sel === '[data-scenario]' ? boutonsScenario : []
  };
  const horloge = { t: 0 };
  const intervalles = [], delais = [], oscillateurs = [], stockage = new Map();
  class AudioFactice {
    constructor() { this.currentTime = 0; this.state = 'running'; this.destination = {}; }
    createOscillator() { const o = { type: '', frequency: { value: 0 }, connect() {}, disconnect() {}, start() {}, stop() {} }; oscillateurs.push(o); return o; }
    createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, disconnect() {} }; }
    resume() { return Promise.resolve(); }
  }
  const globaux = {
    document, window: { AudioContext: AudioFactice },
    localStorage: { getItem: k => (stockage.has(k) ? stockage.get(k) : null), setItem: (k, v) => stockage.set(k, v) },
    performance: { now: () => horloge.t },
    setInterval: (fn, ms) => { intervalles.push({ fn, ms }); return intervalles.length; },
    setTimeout: (fn, ms) => { delais.push({ fn, ms }); return delais.length; },
    Cuiseur3D: { mettreAJour() {}, vue() { return false; } }
  };
  const L = charger(['profils.js', 'signaux.js', 'simulateur.js', 'scenarios.js', 'hal.js', 'controleur.js', 'graphique.js', 'app.js'],
    ['PROFILS', 'Graphique', 'formater', 'controleur: () => controleur'], globaux);
  const el = id => document.getElementById(id);
  return {
    L, el, boutonsMode, boutonsScenario, systeme, horloge, intervalles, delais, oscillateurs, stockage,
    // fait avancer l'horloge du navigateur et exécute la boucle principale (toutes les 100 ms)
    avancer(ms) { horloge.t += ms; intervalles[0].fn(); },
    frequences: () => oscillateurs.map(o => o.frequency.value),
    formes: () => oscillateurs.map(o => o.type)
  };
}
module.exports = { creerIhm };

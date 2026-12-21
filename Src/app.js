// Interface du cuiseur et horloge de simulation.
const $ = id => document.getElementById(id);
const nvm = (() => {
  let memoire = false;
  return {
    lire() { try { return localStorage.getItem('cuiseur.cycleEnCours') === '1'; } catch { return memoire; } },
    ecrire(v) { memoire = !!v; try { localStorage.setItem('cuiseur.cycleEnCours', v ? '1' : '0'); } catch {} }
  };
})();
const sim = new Simulateur();
let controleur = new Controleur(new HAL(sim), nvm);
const scenarios = new Scenarios(sim);
let vitesse = 1, enCoupure = false;
let tempsSim = 0, dernierEtat = null, dernierFin = controleur.finId;
let etatRiz = 'attente', rizTrempe = 0, rizCuisson = 0;
let messageApp = '', messageFin = 0, audio = null;
function formater(s) {
  if (s === null) return '--:--:--';
  const n = Math.max(0, Math.ceil(s));
  return [Math.floor(n / 3600), Math.floor(n / 60) % 60, n % 60].map(v => String(v).padStart(2, '0')).join(':');
}
function journal(texte, genre = 'action') {
  const li = document.createElement('li');
  li.className = 'ev-' + genre;
  const time = document.createElement('time'), span = document.createElement('span');
  time.textContent = formater(tempsSim);
  span.textContent = texte;
  li.append(time, span);
  $('journal').prepend(li);
  while ($('journal').children.length > 60) $('journal').lastChild.remove();
}
function contexteAudio() {
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return null;
    if (!audio) audio = new Audio();
    if (audio.state === 'suspended') audio.resume().catch(() => {});
    return audio;
  } catch { return null; }
}
function bip(freq, duree, type, delai, volume) {
  const a = contexteAudio();
  if (!a) return;
  const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + delai;
  o.type = type; o.frequency.value = freq;
  o.connect(g); g.connect(a.destination);
  g.gain.setValueAtTime(volume, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  o.start(t); o.stop(t + duree + 0.05);
  o.onended = () => { o.disconnect(); g.disconnect(); };
}
function sonFin() { SIGNAUX.fin.forEach(note => bip(...note)); }
function sonErreur() { SIGNAUX.erreur.forEach(note => bip(...note)); }
function rendre() {
  const e = controleur.lireEtat(), attente = e.etat === 'attente';
  if (e.etat !== dernierEtat) {
    if (dernierEtat !== null) journal('État : ' + e.etat, e.etat === 'erreur' ? 'erreur' : 'etat');
    if (e.etat === 'erreur') { sonErreur(); journal('Signal d’erreur', 'erreur'); }
    if (dernierEtat === 'attente' && !attente && e.etat !== 'erreur') { rizTrempe = 0; rizCuisson = 0; }
    dernierEtat = e.etat;
  }
  if (e.finId !== dernierFin) { rizCuisson = 1; sonFin(); journal('Cuisson terminée · signal de fin', 'fin'); }
  dernierFin = e.finId;
  $('ecran').classList.toggle('erreur', e.etat === 'erreur');
  $('ecran').classList.toggle('eteint', enCoupure);
  if ($('etat').textContent !== e.etat.toUpperCase()) $('etat').textContent = e.etat.toUpperCase();
  $('temps').textContent = formater(e.restantAffiche);
  $('lampeOp').classList.toggle('on', e.enOperation);
  $('operationText').textContent = e.etat === 'erreur' ? 'Erreur' : e.enOperation ? 'En opération' : 'Au repos';
  $('systemText').textContent = enCoupure ? 'Alimentation coupée' : e.etat === 'erreur' ? 'Intervention requise' : e.enOperation ? 'Cycle en cours' : 'Système prêt';
  document.querySelector('.system').classList.toggle('error', e.etat === 'erreur');
  const info = e.etat === 'erreur' ? e.cause + ' · Annuler pour réinitialiser' :
    messageApp && performance.now() < messageFin ? messageApp : e.mode ? 'Mode ' + PROFILS[e.mode].nom : 'Aucun mode choisi';
  $('info').textContent = info;
  const duree = e.etat === 'trempage' || e.etat === 'cuisson' ? (e.trempage ? CONSTANTES.TREMPAGE_S : 0) + PROFILS[e.mode].duree :
    e.etat === 'maintien au chaud' ? CONSTANTES.MAINTIEN_S : 0;
  const progression = duree ? Math.max(0, Math.min(100, Math.round(100 * (1 - e.restantAffiche / duree)))) : 0;
  $('cycleProgress').style.setProperty('--progress', progression + '%');
  $('cycleProgress').setAttribute('aria-valuenow', String(progression));
  document.querySelectorAll('.btn-mode').forEach(b => {
    const actif = b.dataset.mode === e.mode;
    b.classList.toggle('actif', actif); b.setAttribute('aria-pressed', String(actif)); b.disabled = !attente || enCoupure;
    b.querySelector('small').textContent = (PROFILS[b.dataset.mode].duree / 60).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) + ' min';
  });
  for (const [id, label, value] of [['chkTrempage','lblTrempage',e.trempage],['chkMaintien','lblMaintien',e.maintien]]) {
    $(id).checked = value; $(id).disabled = !attente || enCoupure; $(label).classList.toggle('desactive', !attente || enCoupure);
  }
  $('btnStart').disabled = !attente || enCoupure;
  $('btnAnnuler').disabled = attente || enCoupure;
  document.querySelectorAll('.scenario-buttons button').forEach(b => { b.disabled = enCoupure; });
  if (e.etat === 'trempage') rizTrempe = 1 - controleur.restant / CONSTANTES.TREMPAGE_S;
  if (e.etat === 'cuisson') rizCuisson = Math.min(1, 1 - controleur.restant / PROFILS[e.mode].duree);
  etatRiz = e.etat;
  $('thermo').textContent = sim.temperature.toFixed(1).replace('.', ',') + ' °C';
  Cuiseur3D.mettreAJour({
    etat:e.etat, enOperation:e.enOperation, erreur:e.etat === 'erreur',
    chauffage:sim.chauffage, temperature:sim.temperature, marmite:scenarios.marmite,
    vapeur:(e.etat === 'cuisson' || e.etat === 'maintien au chaud') && sim.temperature > 70,
    coupure:enCoupure, rizTrempe, rizCuisson, etatTexte:e.etat,
    tempsTexte:formater(e.restantAffiche), infoTexte:info
  });
  Graphique.mettreAJour({mode:e.mode, etat:e.etat, consigne:e.consigne, temperature:sim.temperature});
}
function agir(fn) { if (enCoupure) return; contexteAudio(); messageApp = ''; fn(); rendre(); }
document.querySelectorAll('.btn-mode').forEach(b => b.addEventListener('click', () => agir(() => {
  if (controleur.choisirMode(b.dataset.mode)) journal('Mode choisi : ' + PROFILS[b.dataset.mode].nom);
})));
$('chkTrempage').addEventListener('change', () => agir(() => {
  controleur.activerTrempage($('chkTrempage').checked);
  journal('Trempage ' + (controleur.trempage ? 'activé' : 'désactivé'));
}));
$('chkMaintien').addEventListener('change', () => agir(() => {
  controleur.activerMaintien($('chkMaintien').checked);
  journal('Maintien au chaud ' + (controleur.maintien ? 'activé' : 'désactivé'));
}));
$('btnStart').addEventListener('click', () => agir(() => {
  if (controleur.demarrer()) journal('Cycle démarré');
  else { messageApp = controleur.message; messageFin = performance.now() + 4000; journal('Démarrage refusé : ' + messageApp, 'erreur'); }
}));
$('btnAnnuler').addEventListener('click', () => agir(() => {
  if (controleur.annuler()) { rizTrempe = 0; rizCuisson = 0; journal('Cycle annulé'); }
}));
const nomsScenarios = {
  absente:'Marmite retirée', inclinee:'Marmite mal placée',
  defectueux:'Capteur défectueux', 'hors-plage':'Capteur hors plage',
  surchauffe:'Surchauffe à 145 °C'
};
$('selVitesse').addEventListener('change', () => {
  vitesse = Number($('selVitesse').value);
  journal('Vitesse de simulation : ×' + vitesse);
});
document.querySelectorAll('[data-scenario]').forEach(b => b.addEventListener('click', () => agir(() => {
  const nom = b.dataset.scenario;
  if (!scenarios.injecter(nom)) return;
  $('scenarioStatus').textContent = 'Incident actif : ' + nomsScenarios[nom];
  journal('Simulation : ' + nomsScenarios[nom], 'erreur');
  controleur.tick(0);
})));
$('btnRetablir').addEventListener('click', () => agir(() => {
  scenarios.retablir();
  $('scenarioStatus').textContent = 'Conditions normales';
  journal('Conditions normales rétablies');
}));
$('btnCoupure').addEventListener('click', () => agir(() => {
  enCoupure = true;
  sim.chauffage = false;
  $('scenarioStatus').textContent = 'Alimentation coupée · rétablissement dans 2 secondes';
  journal('Simulation : coupure de courant', 'erreur');
  setTimeout(() => {
    controleur = new Controleur(new HAL(sim), nvm);
    controleur.signalerCoupure();
    dernierFin = controleur.finId;
    enCoupure = false;
    $('scenarioStatus').textContent = 'Alimentation rétablie · ' + (scenarios.actif === 'normal' ? 'conditions normales' : nomsScenarios[scenarios.actif]);
    journal('Alimentation rétablie', 'etat');
    rendre();
  }, 2000);
}));
document.querySelectorAll('.vues button').forEach(b => b.addEventListener('click', () => {
  const r = Cuiseur3D.vue(b.dataset.vue);
  if (b.dataset.vue === 'auto') { b.classList.toggle('actif', !!r); b.setAttribute('aria-pressed', String(!!r)); }
  else document.querySelectorAll('.vues button:not(#btnAuto)').forEach(x => x.classList.toggle('actif', x === b));
}));
let dernier = performance.now();
setInterval(() => {
  const maintenant = performance.now();
  // Rattrape les secondes écoulées lorsque l’onglet est en arrière-plan.
  let dt = Math.min(Math.max(0, (maintenant - dernier) / 1000) * vitesse, 86400);
  dernier = maintenant;
  while (dt > 1e-9) {
    const d = Math.min(dt, 1);
    if (!enCoupure) controleur.tick(d);
    sim.tick(d); tempsSim += d;
    if (!enCoupure) Graphique.echantillon(d, controleur.etat, sim.temperature);
    dt -= d;
  }
  rendre();
}, 100);
setInterval(() => { if (controleur.etat === 'erreur') sonErreur(); }, 2000);
journal('Cuiseur prêt', 'etat');
rendre();

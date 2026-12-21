// Incidents injectés dans le matériel simulé pour les démonstrations.
class Scenarios {
  constructor(sim) {
    this.sim = sim;
    this.marmite = 'ok';
    this.actif = 'normal';
    this.surchauffeForcee = false;
  }
  retablir() {
    this.marmite = 'ok';
    this.sim.marmitePresente = true;
    this.sim.etatCapteur = 'normal';
    if (this.surchauffeForcee) this.sim.temperature = this.sim.ambiante;
    this.surchauffeForcee = false;
    this.actif = 'normal';
  }
  injecter(nom) {
    if (!['absente','inclinee','defectueux','hors-plage','surchauffe'].includes(nom)) return false;
    this.retablir();
    this.actif = nom;
    if (nom === 'absente' || nom === 'inclinee') {
      this.marmite = nom;
      this.sim.marmitePresente = false;
    } else if (nom === 'defectueux' || nom === 'hors-plage') {
      this.sim.etatCapteur = nom;
    } else {
      this.sim.temperature = 145;
      this.surchauffeForcee = true;
    }
    return true;
  }
}

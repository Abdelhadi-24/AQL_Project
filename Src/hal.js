// Interface matérielle du contrôleur. Le simulateur fournit les entrées et sorties.
class HAL {
  constructor(materiel) { this.materiel = materiel; }
  get marmitePresente() { return this.materiel.marmitePresente; }
  lireTemperature() { return this.materiel.lireTemperature(); }
  get chauffage() { return this.materiel.chauffage; }
  set chauffage(actif) { this.materiel.chauffage = !!actif && this.marmitePresente; }
}

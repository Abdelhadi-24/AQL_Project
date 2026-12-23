// Matériel simulé : marmite, élément chauffant, capteur de température
class Simulateur {
  constructor(alimentation = { tension: 110, frequence: 60 }) {
    const { tension, frequence } = alimentation;
    if (!((tension === 110 && frequence === 60) ||
          (tension === 220 && (frequence === 50 || frequence === 60))))
      throw new Error('Configuration d’alimentation non prise en charge');
    this.alimentation = { tension, frequence };
    this.ambiante = 25;      // °C
    this.puissance = 250;    // W
    this.capacite = 450;     // J/°C (marmite + riz + eau) : réglé pour que 250 W suffise à suivre la figure 1
    this.pertes = 0.9;       // W/°C
    this.temperature = this.ambiante;
    this.chauffage = false;          // relais de l'élément chauffant
    this.marmitePresente = true;     // capteur sous la marmite
    this.etatCapteur = 'normal';     // 'normal' | 'defectueux' | 'hors-plage'
  }

  tick(dt) {
    const p = this.chauffage && this.marmitePresente ? this.puissance : 0;
    this.temperature += ((p - this.pertes * (this.temperature - this.ambiante)) / this.capacite) * dt;
  }

  // Ce que le logiciel voit : null si le capteur est défectueux
  lireTemperature() {
    if (this.etatCapteur === 'defectueux') return null;
    if (this.etatCapteur === 'hors-plage') return -50;
    return this.temperature;
  }
}

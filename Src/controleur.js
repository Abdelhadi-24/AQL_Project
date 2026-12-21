// Le « cerveau » du cuiseur : machine à états, régulation, sécurité
class Controleur {
  // simulateur : le matériel ; nvm : mémoire non volatile { lire(), ecrire(bool) }
  constructor(simulateur, nvm, profils = PROFILS) {
    this.sim = simulateur;
    this.nvm = nvm;
    this.profils = profils;
    this.etat = 'attente';        // attente | trempage | cuisson | maintien au chaud | erreur
    this.mode = null;             // rapide | normal | lent ; aucun mode tant que l'utilisateur n'en choisit pas (EF-02)
    this.trempage = false;
    this.maintien = false;
    this.restant = 0;             // secondes restantes dans la phase courante
    this.cause = '';
    this.consigne = null;         // température visée en ce moment (°C), null si pas de chauffage
    this.message = '';
    this.messageRestant = 0;
    this.finId = 0;               // augmente à chaque fin de cuisson (signal sonore)
    this.sim.chauffage = false;

    // Coupure de courant : si un cycle n'était pas terminé, on passe en erreur sans reprendre
    if (this.nvm.lire()) this._erreur('Coupure de courant');
  }

  // ----- Commandes utilisateur -----
  choisirMode(mode) {
    if (this.etat !== 'attente' || !Object.hasOwn(this.profils, mode)) return false;
    this.mode = mode;
    return true;
  }

  activerTrempage(actif) {
    if (this.etat !== 'attente') return false;
    this.trempage = !!actif;
    return true;
  }

  activerMaintien(actif) {
    if (this.etat !== 'attente') return false;
    this.maintien = !!actif;
    return true;
  }

  demarrer() {
    if (this.etat !== 'attente') return false;
    if (!this.sim.marmitePresente) {
      this.message = 'Marmite absente ou mal placée : démarrage refusé';
      this.messageRestant = 4;
      return false;
    }
    if (!this.mode) {
      this.message = 'Aucun mode choisi : démarrage refusé';
      this.messageRestant = 4;
      return false;
    }
    this.nvm.ecrire(true);
    if (this.trempage) this._entrer('trempage', CONSTANTES.TREMPAGE_S);
    else this._entrer('cuisson', this.profils[this.mode].duree);
    return true;
  }

  annuler() {
    if (this.etat === 'attente') return false;
    this._retourAttente();
    return true;
  }

  // Appelé au rétablissement de l’alimentation.
  signalerCoupure() {
    this._erreur('Coupure de courant');
  }

  // ----- Boucle : appelée régulièrement, dt = secondes écoulées -----
  tick(dt) {
    if (this.messageRestant > 0) {
      this.messageRestant -= dt;
      if (this.messageRestant <= 0) this.message = '';
    }
    if (this.etat === 'erreur') {
      this.sim.chauffage = false;
      return;
    }

    // Les défauts de température restent surveillés au repos.
    const t = this.sim.lireTemperature();
    if (t === null || Number.isNaN(t) || t < CONSTANTES.PLAGE_MIN_C || t > CONSTANTES.PLAGE_MAX_C)
      return this._erreur('Capteur de température défectueux ou hors plage');
    if (t >= CONSTANTES.LIMITE_C) return this._erreur('Limite de 140 °C atteinte');
    if (this.etat === 'attente') {
      this.sim.chauffage = false;
      return;
    }
    if (!this.sim.marmitePresente) return this._erreur('Marmite retirée ou déplacée');

    // Régulation : le cuiseur suit la courbe du mode choisi (figure 1)
    if (this.etat === 'cuisson') {
      const p = this.profils[this.mode];
      this.consigne = consigneProfil(p, p.duree - this.restant);
      this._reguler(t, this.consigne);
    } else if (this.etat === 'maintien au chaud') {
      this.consigne = CONSTANTES.CONSIGNE_MAINTIEN_C;
      this._reguler(t, this.consigne);
    } else {
      this.consigne = null;
      this.sim.chauffage = false; // trempage : pas de chauffage
    }

    // Temps
    this.restant -= dt;
    if (this.restant <= 0) this._finPhase();
  }

  // Ce que l'écran doit afficher
  lireEtat() {
    return {
      etat: this.etat,
      mode: this.mode,
      trempage: this.trempage,
      maintien: this.maintien,
      restantAffiche: this._restantAffiche(),
      enOperation: this.etat !== 'attente',
      cause: this.cause,
      consigne: this.consigne,
      message: this.message,
      finId: this.finId
    };
  }

  // ----- Interne -----
  _restantAffiche() {
    if (this.etat === 'trempage') return this.restant + this.profils[this.mode].duree; // jusqu'à la fin de cuisson
    if (this.etat === 'cuisson' || this.etat === 'maintien au chaud') return this.restant;
    return null;
  }

  _reguler(t, consigne) {
    if (t < consigne - 1) this.sim.chauffage = true;
    else if (t >= consigne) this.sim.chauffage = false;
  }

  _entrer(etat, duree) {
    this.etat = etat;
    this.restant = duree;
  }

  _finPhase() {
    if (this.etat === 'trempage') {
      this._entrer('cuisson', this.profils[this.mode].duree);
    } else if (this.etat === 'cuisson') {
      this.sim.chauffage = false;       // arrêt automatique
      this.finId++;                     // signal sonore de fin de cycle
      if (this.maintien) this._entrer('maintien au chaud', CONSTANTES.MAINTIEN_S);
      else this._retourAttente();
    } else if (this.etat === 'maintien au chaud') {
      this._retourAttente();
    }
  }

  _retourAttente() {
    this.sim.chauffage = false;
    this.consigne = null;
    this.etat = 'attente';
    this.restant = 0;
    this.cause = '';
    this.nvm.ecrire(false);
  }

  _erreur(cause) {
    this.sim.chauffage = false;   // état sûr : chauffage coupé
    this.consigne = null;
    this.etat = 'erreur';
    this.restant = 0;
    this.cause = cause;
  }
}

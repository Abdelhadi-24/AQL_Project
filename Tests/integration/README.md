# Tests d'intégration (CT-01 à CT-18)

Ces tests exécutent les 18 cas des « Cas et procédures de test d'intégration » sur le logiciel assemblé comme dans `index.html`
(profils, simulateur, scénarios, HAL, Contrôleur, signaux, graphique, `app.js`), en pilotant l'IHM avec un navigateur simulé.

Depuis la racine du dépôt (au même niveau que `Src/` et `Tests/`), avec Node.js 18 ou plus récent :
```
node --test Tests/integration/integration.test.js
```
Résultat attendu : `# pass 18` et `# fail 0`.

Pour tout exécuter (unitaires et intégration) : `node --test`. Résultat attendu : `# pass 201` et `# fail 0`.

Ces tests utilisent les outils partagés de `Tests/unitaires/` (`_chargeur.js`, `_domfactice.js`) : gardez les deux dossiers ensemble.

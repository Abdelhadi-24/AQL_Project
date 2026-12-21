# Tests unitaires du logiciel du cuiseur de riz

Les tests sont écrits avec le module de test intégré à Node.js (`node:test`) : aucune installation de paquet n'est nécessaire.

## Prérequis
- Node.js version 18 ou plus récente (`node --version`).

## Exécution (depuis la racine du dépôt, au même niveau que `Src/` et `Tests/`)
```
node --test
```
Tous les fichiers `*.test.js` sont trouvés automatiquement. Pour un seul composant :
```
node --test Tests/unitaires/controleur_securite.test.js
```
Résultat attendu : `# pass 183` et `# fail 0`.

## Organisation
| Fichier de test | Composant (Conception) |
|---|---|
| `hal.test.js` | HAL |
| `simulateur.test.js`, `scenarios.test.js` | Matériel simulé |
| `profils.test.js`, `controleur_thermique.test.js` | Thermique |
| `controleur_cycle.test.js` | Cycle |
| `controleur_securite.test.js` | Sécurité |
| `controleur_persistance.test.js` | Persistance |
| `signaux.test.js`, `ihm.test.js` | IHM |

`_chargeur.js` et `_domfactice.js` sont des outils partagés (chargement du code de `Src/` sans le modifier, navigateur simulé pour l'IHM).

## Écart connu
Le test de suivi des courbes distingue les montées et paliers (± 5 °C, exigence ENF-01.4) des descentes rapides (± 8 °C) : le simulateur n'a pas de refroidissement actif. Cet écart est consigné dans le compte rendu du 20-12-2026 (question 1) en attendant la décision de FFE.

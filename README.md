# Projet AQL – Logiciel de cuiseur à riz intelligent

**Application en ligne :** [Accéder au cuiseur à riz intelligent](https://cuiseur-de-riz.vercel.app/)

Logiciel embarqué pour un cuiseur à riz intelligent, développé par l’équipe **Road Runner** pour le client **FFE (Food For Everyone)**.

Le projet suit le guide **ISO/CEI TR 29110-5-1-2** (Profil de base pour les très petites entités), qui comprend deux processus :
**PM** (Gestion de projet) et **SI** (Mise en œuvre du logiciel).

## Équipe

| Rôle | Membre |
|---|---|
| Gestionnaire de projet (PM) | Zidane Anaïs Melyssa |
| Chef technique (TL) | Kaddour Abdelhadi Said |
| Analyste (AN) | Meberbeche Sarah |
| Concepteur (DES) | Bouzourine Achraf Rayan |
| Programmeur (PR) | Issad Abdelmalek |
| Programmeur (PR) | Reguieg Selma |

## Structure du dépôt

> **Remarque :** Chaque dossier de document situé **directement** dans `Gestion-de-projet/` et `Mise-en-oeuvre/` contient la version la plus récente du document correspondant. Les versions précédentes sont stockées dans le sous-dossier `versions-anterieures/` correspondant. Certains dossiers contiennent également des documents de revue, notamment les versions **Auteur** et **Réviseur**, qui regroupent les observations formulées et leur traitement.
>
> **Exemple :** Pour trouver la dernière version du plan de projet, ouvrez `Gestion-de-projet/plan-de-projet/`. Pour consulter une version antérieure, ouvrez `Gestion-de-projet/plan-de-projet/versions-anterieures/`. Pour consulter les documents de revue associés, ouvrez le sous-dossier `revues-plan/` correspondant.

```
AQL_Project/
├── README.md                          # Présentation du projet, équipe, navigation dans le dépôt et utilisation de GitHub
│
├── Client/
│   ├── enonce-des-travaux/            # Énoncé des travaux v2.0 (révisé) + courbes de cuisson (documents fournis par FFE)
│       └── version-anterieure/        # Énoncé non révisé
│
├── Gestion-de-projet/                 # Processus PM
│   ├── plan-de-projet/                # Comprend les directives de livraison + la stratégie de contrôle des versions
│   │   └── versions-anterieures/      # Versions précédentes du plan de projet
│   │   └── revues-plan/               # Revues du plan 
│   ├── demandes-de-changement/
│   │   └── versions-anterieures/      # Versions précédentes des demandes de changement (initiée, évaluée)
│   ├── enregistrements-de-reunion/    # Réunions de l'équipe et du client
│   ├── registre-des-corrections/      # Registre des corrections
│   ├── enregistrements-d-avancement/  # Rapports d'avancement
│   │   └── versions-anterieures/      # Versions précédentes des rapports d'avancement
│   ├── resultats-de-verification/     # Résultats de vérification
│   └── enregistrement-de-reception/   # Procès-verbal de réception signé (clôture)
│
├── Mise-en-oeuvre/                    # Processus SI
│   ├── specification-des-exigences/   # Spécification des exigences
│   │   └── versions-anterieures/      # Versions précédentes de l'analyse des exigences
│   │   └── revues-specs/              # Revues des specifications
│   ├── conception-du-logiciel/        # Conception du logiciel
│   │   └── versions-anterieures/      # Versions précédentes de la conception du logiciel
│   │   └── revues-con/                # Revues du conception
│   ├── enregistrement-de-tracabilite/ # Matrice de traçabilité
│   │   └── versions-anterieures/      # Versions précédentes de la matrice de traçabilité
│   ├── cas-et-procedures-de-test/     # Cas et procédures de test
│   │   └── versions-anterieures/      # Versions précédentes des cas et procédures de test
│   │   └── revues-cas/                # Revues des cas et plan (procedure)
│   ├── rapport-de-test/               # Rapport de test
│   ├── documentation-utilisateur/     # Documentation utilisateur
│   │   └── versions-anterieures/      # Versions précédentes de la documentation utilisateur
│   ├── guide-d-operation/             # Guide d'utilisation
│   │   └── versions-anterieures/      # Versions précédentes du guide d'operation
│   ├── documentation-maintenance/     # Documentation de maintenance
│   │   └── versions-anterieures/      # Versions précédentes de la documentation de maintenance
│   ├── resultats-de-verification/     # Rapports et verifications du SRS, de la conception, des cas de test et de la documentation
│   └── resultats-de-validation/       # Validation du SRS par le client
│
├── Src/                               # Composants logiciels
│
└── Tests/
    ├── unitaires/                     # Tests unitaires
    │   └── revues-cas/                # Revues des cas de test
    └── integration/                   # Tests d'intégration exécutables
```

### Où placer un fichier ?

- Un document de **gestion de projet** (plan, compte rendu de réunion, rapport d'avancement, demande de changement, etc.) doit être placé dans `Gestion-de-projet/`.
- Un document relatif au **logiciel** (exigences, conception, cas de test, manuels, etc.) doit être placé dans `Mise-en-oeuvre/`.
- Le **code** doit être placé dans `Src/` et les **tests exécutables** dans `Tests/`.
- Tout document reçu du client doit être placé dans `Client/`.
# AQL Project – Smart Rice Cooker Software

Embedded software for a smart rice cooker, developed by the **Road Runner** team for the client **FFE (Food For Everyone)**.
The project follows the **ISO/CEI TR 29110-5-1-2** guide (Basic profile for Very Small Entities), which has two processes:
**PM** (Project Management) and **SI** (Software Implementation).


## Team

| Role | Member |
|---|---|
| Gestionnaire de projet (PM) | Zidane Anaïs Melyssa |
| Chef technique (TL) | Kaddour Abdelhadi Said |
| Analyste (AN) | Meberbeche Sarah |
| Concepteur (DES) | Bouzourine Achraf Rayan |
| Programmeur (PR) | Issad Abdelmalek |
| Programmeur (PR) | Reguieg Selma |

## Repository structure

> **Note:** Each document folder directly inside `Gestion-de-projet/` and `Mise-en-oeuvre/` contains the most up-to-date version of its document. Previous versions are stored in the corresponding `versions-anterieures/` subfolder.
>
> **Example:** To find the latest version of the project plan, open `Gestion-de-projet/plan-de-projet/`. To consult an older version, open `Gestion-de-projet/plan-de-projet/versions-anterieures/`.

```
AQL_Project/
├── README.md                          # Project overview, team, repository navigation, and GitHub usage
│
├── Client/
│   └── enonce-des-travaux/            # Énoncé des travaux v2.0 + cooking curves (input from FFE)
│
├── Gestion-de-projet/                 # PM process
│   ├── plan-de-projet/                # Includes Directives de livraison + Stratégie de contrôle des versions
│   │   └── versions-anterieures/      # Previous versions of the project plan
│   │   └── revues-plan/
│   ├── demandes-de-changement/
│   │   └── versions-anterieures/      # Previous versions of change requests
│   ├── enregistrements-de-reunion/    # Team and client meetings
│   ├── registre-des-corrections/      # Correction log
│   ├── enregistrements-d-avancement/  # Progress reports
│   │   └── versions-anterieures/      # Previous versions of progress reports
│   ├── resultats-de-verification/     # Verification results
│   └── enregistrement-de-reception/   # Signed acceptance record (closure)
│
├── Mise-en-oeuvre/                    # SI process
│   ├── specification-des-exigences/   # Requirements specification
│   │   └── versions-anterieures/      # Previous versions of requirements analysis
│   │   └── revues-specs/
│   ├── conception-du-logiciel/        # Software design
│   │   └── versions-anterieures/      # Previous versions of software design
│   ├── enregistrement-de-tracabilite/ # Traceability matrix
│   │   └── versions-anterieures/      # Previous versions of the traceability matrix
│   ├── cas-et-procedures-de-test/     # Test cases and procedures
│   │   └── versions-anterieures/      # Previous versions of test cases and procedures
│   ├── rapport-de-test/               # Test report
│   ├── documentation-utilisateur/     # User documentation
│   │   └── versions-anterieures/	   # Previous versions of user doc
│   ├── guide-d-operation/             # Operation guide
│   │   └── versions-anterieures/	   # Previous versions of operation guide
│   ├── documentation-maintenance/     # Maintenance documentation
│   │   └── versions-anterieures/	   # Previous versions of maintenance doc
│   ├── resultats-de-verification/     # SRS, design, test cases, and documentation reviews
│   └── resultats-de-validation/       # Client validation of the SRS
│
├── Src/                               # Software components
│
└── Tests/
    ├── unitaires/                     # Unit tests
    └── integration/                   # Executable integration tests
```

### Where do to put a file?

- A **management** document (plan, meeting notes, progress report, change request...) goes in `Gestion-de-projet/`.
- A **software** document (requirements, design, test cases, manuals...) goes in `Mise-en-oeuvre/`.
- **Code** goes in `Src/`, **executable tests** in `Tests/`.
- Anything received from the client goes in `Client/`.
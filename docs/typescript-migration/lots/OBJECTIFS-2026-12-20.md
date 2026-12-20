# Objectifs de qualification et critères de sortie

Traiter les chantiers indépendants en parallèle, sans appels payants ni traitements lourds locaux. Les CI sont liées au SHA ; ne pas assimiler un candidat vert à une porte intégralement close. Ne pas toucher au moteur C++ ni aux sources applicatives dans ces lots d'outillage générique.

| Objectif | Critère de sortie | État vérifié |
|---|---|---|
| Q-PNPM | Six suites vertes sur le candidat pnpm exact, test WebKit intact, aucune suppression de contrôle | 5/6 tentative 1 ; timeout WebKit ; diagnostic isolé identique 50651164448 vert ; tentative 2 du seul job en échec en cours (50644025422). Versions et intégrités identiques npm/pnpm. |
| Q-G1-CLI | Captures réelles de CLI, empreintes source avant/après, carte exacte, fusion vérifiée au rapport global et compteurs non cibles inchangés | Proof Node enfant 50650410083 vert ; vrai CLI 50651809465 vert, check-format et coverage-inventory 100 % à partir de 0 % seul ; recomposition globale en préparation. |
| Q-G1 | 100 % quatre métriques sur tout périmètre active dûment instrumenté ; pas de compteurs incohérents, périmètre validé, pas d'exclusion inventée | 268 sélectionnés vert 50649800318 ; trois modules supplémentaires 100 % prêts à sélectionner ; deux CLI isolés 100 % en attente intégration ; 52 encore à qualifier avant intégration CLI (ne pas décompter une preuve partielle). Quatre modules hors sélection avec 9 compteurs négatifs : diagnostic isolé Node22 requis. |
| Q-BUDGET | Claims partagés persistants, réservation atomique, identité/cap exacts, audit et autorité réelle protégée ; limite financière fournisseur vérifiée avant POST | 91 tests et réel deux-runners 50649351201 verts sur budget fictif : un claim 60/100, reste 40. Dépôt public : autorité réelle privée/protégée à décider et provisionner, aucune dépense réelle ni clé exposée ; POST interdit. |

## Discipline de travail

- Une seule écriture par lot et integration séquentielle des candidats ; tâches indépendantes sur runners distants.
- Prioriser tests déterministes et scripts ; modèles seulement lorsque nécessaire, aucun appel de génération avant qualification du budget réel.
- En cas d'échec, isoler la cause et relancer juste le job concerné si justifié ; ne pas neutraliser tests, contrôles ou délais.
- Ne pas déclarer G1 fermé si mesures incompatibles, absent registry, tests manuels/proofs ou modules non qualifiés.
- Avant nouveau lot : lire preuves CI du SHA, actualiser `MIGRATION_TYPESCRIPT.md` et relais, rendre explicite tout blocage. Aucun suivi autonome d'agent après fermeture de la session ; les CI distantes, elles, poursuivent leur exécution.

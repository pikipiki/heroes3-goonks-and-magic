# Objectifs de qualification et critères de sortie

Traiter les chantiers indépendants en parallèle, sans appels payants ni traitements lourds locaux. Les CI sont liées au SHA ; ne pas assimiler un candidat vert à une porte intégralement close. Ne pas toucher au moteur C++ ni aux sources applicatives dans ces lots d'outillage générique.

| Objectif | Critère de sortie | État vérifié |
|---|---|---|
| Q-PNPM | Six suites vertes sur le candidat pnpm exact, test WebKit intact, aucune suppression de contrôle | 5/6 tentative 1 ; timeout WebKit ; diagnostic isolé identique 50651164448 vert ; tentative 2 étape navigateur rouge sur un autre test WebKit (50644025422); A/B ciblé [50655894164](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50655894164) en cours. Versions et intégrités identiques npm/pnpm. |
| Q-G1-CLI | Captures réelles de CLI, empreintes source avant/après, carte exacte, fusion vérifiée au rapport global et compteurs non cibles inchangés | Proof Node enfant 50650410083 vert ; vrai CLI 50651809465 vert, check-format et coverage-inventory 100 % à partir de 0 % seul ; recomposition globale et conservation des compteurs validées sur `d94e3363`, CI 50652712226 verte ; extension à d’autres CLI en préparation. |
| Q-G1 | 100 % quatre métriques sur tout périmètre active dûment instrumenté ; pas de compteurs incohérents, périmètre validé, pas d'exclusion inventée | 268 sélectionnés vert 50649800318 ; trois modules supplémentaires 100 % prêts à sélectionner ; deux CLI isolés 100 % en attente intégration ; 52 encore à qualifier avant intégration CLI (ne pas décompter une preuve partielle). Candidat `d94e3363` : sélection 273 (5 preuves préalables, à requalifier), quatre nouveaux outils à inventorier dans la mesure ; quatre modules hors sélection avec 9 compteurs négatifs, job Node22 isolé 50652712226 réussi (4/4 à 100 %, aucun négatif, cartes identiques au rapport mixte précédent) ; intégration globale restant à qualifier. |
| Q-BUDGET | Claims partagés persistants, réservation atomique, identité/cap exacts, audit et autorité réelle protégée ; limite financière fournisseur vérifiée avant POST | 91 tests et réel deux-runners 50649351201 verts sur budget fictif : un claim 60/100, reste 40. Dépôt public : autorité réelle privée/protégée à décider et provisionner, aucune dépense réelle ni clé exposée ; POST interdit. |

## Discipline de travail

- Une seule écriture par lot et integration séquentielle des candidats ; tâches indépendantes sur runners distants.
- Prioriser tests déterministes et scripts ; modèles seulement lorsque nécessaire, aucun appel de génération avant qualification du budget réel.
- En cas d'échec, isoler la cause et relancer juste le job concerné si justifié ; ne pas neutraliser tests, contrôles ou délais.
- Ne pas déclarer G1 fermé si mesures incompatibles, absent registry, tests manuels/proofs ou modules non qualifiés.
- Avant nouveau lot : lire preuves CI du SHA, actualiser `MIGRATION_TYPESCRIPT.md` et relais, rendre explicite tout blocage. Aucun suivi autonome d'agent après fermeture de la session ; les CI distantes, elles, poursuivent leur exécution.

## Prochaine qualification après 50652712226

1. Vérifier les artefacts globaux et isolés du **même SHA**, leurs empreintes et l'identité de toutes les cartes des quatre règles. Conserver intégralement le rapport Vitest mixte d'origine et le diagnostic des anomalies.
2. Pour ces quatre règles, utiliser une preuve d'exécution directe distincte, uniquement si les cartes, sources, périmètres et SHA concordent et si les compteurs indépendants sont positifs et les quatre métriques complètes. Ne pas additionner des compteurs négatifs ni les transformer en zéro. Qualifier la recomposition ou les contrôles par partition dans une CI de contrat reproductible avant de promouvoir la sélection.
3. Après la mesure globale, recalculer la liste `G1-next-batches-2026-12-20.json`. Premier lot générique CLI : validateur d'imports et vérification de couverture, puis contrôles Git et lint ; couverture authentique des processus enfants et tests de contrat sur petits dépôts isolés.
4. Ne relancer ni le job pnpm complet ni une CI G1 déjà en cours uniquement pour obtenir un nouveau log. Seuls une preuve nouvelle ou un diagnostic d'échec justifient un nouveau candidat.

- **Checkpoint exact 50652712226** : 273 sélectionnés validés, 54 actifs hors sélection; objectif immédiat 277 sélectionnés après intégration des 4 règles isolées, puis nouveaux lots. Aucun décompte artificiel ni retrait. Graphify vert.

## Objectifs de sortie de la migration, ordre et dépendances

- M1 — G0/G1 : inventaire exhaustif et preuves 100 % intégrées. Qualification des 277 modules, puis 2 CLI supplémentaires et contrôles génériques restants. Vérifier les consommateurs existants (`tests/quality/package.json` couverture directe et `pages.yml`) : ne pas fusionner une sélection dont le gate Pages n'utilise pas les preuves par partition. La procédure unifiée doit conserver les résultats et le seuil strict sur toutes les partitions, y compris les preuves séparées.
- M2 — G2/G4 : achever le rapprochement de toutes les preuves visuelles et d'absence DOM dans les catalogues existants ; les contrôles génériques de reporting peuvent avancer indépendamment. Aucun seuil visuel augmenté, aucun test neutralisé. G3 maintenue.
- M3 — G5 : qualifier pnpm et workflow d'intégration sur un seul SHA propre, vérification des preuves exactes et des consommateurs avant passage à P02. Préserver la référence du dernier déploiement réussi. Pas de modification C++.
- M4 — Migration TypeScript : aucune conversion avant G0–G5 ; segmenter par contrats stables, conserver les interfaces TypeScript et ESM, tester les frontières. Étude Rust seulement sur composants réellement mesurés et susceptibles de bénéficier du portage, sans réécriture générale.
- H — Harness et budget : qualification de contrat sur données fictives établie; aucun POST DeepSeek payant avant stockage d'autorité protégé et plafond fournisseur vérifié. Scripts et runner distant avant modèle. Journal exact de décisions, sans promesse de zéro erreur universelle.

- G2/G4 : conserver dans le dépôt `G2-evidence-50638115226.json` et `G4-baseline-50638115226.json`, rapprochements existants du SHA main déjà vérifiés (4 680 captures, 26 suites, zéro différence ; G4 93 diagnostics, 22 fichiers et 24 couples). Ces métriques sont des preuves partielles et ne ferment pas G2/G4. Aucune capture ni source applicative copiée.

- Enchaînement conditionnel lancé : attendre le run 50655299023, télécharger et vérifier trois artefacts successifs du même SHA et leurs objets bruts, sélectionner seulement les nouveaux modules réellement entièrement mesurés, publier ensuite le candidat cumulatif quatre CLI. Si run rouge, SHA inattendu, carte/compteur non concordant ou branche déjà modifiée, aucune publication. Processus local léger limité aux API et vérification de rapports ; aucun build lourd local ni appel modèle.

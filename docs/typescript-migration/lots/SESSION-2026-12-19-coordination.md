# Préparation de la migration après les ajouts WoG et mobile

## Reprise du 19 décembre 2026

Codex sur macOS, branche `main`, base `69f5ec1c270787cb3d78c8314d3d1a31505d3bbd`. Compteur non exposé. Point préventif après lecture du [relais précédent](SESSION-2026-12-18-quatre-lots-era-wog.md#publication-groupée) et comparaison Git. Le dossier local non suivi `work/browser-tests/wog-repro-out/` reste intact et hors commit.

Demande de planification et de coordination. Aucun port de code ni changement de moteur. La préparation P01 continue. La conversion P02 reste bloquée.

## Vérifications de départ

- Graphify et Git ont situé le dernier changement de P01-09 à `0d8c2c62`. Depuis cette base, 102 ajouts et 148 modifications JS, MJS ou JSX jusqu’à `69f5ec1c`.
- Le [run Pages 50495140305](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50495140305) de `69f5ec1c` a réussi. Les six suites et le déploiement sont verts. Le journal de qualité donne 1 536 tests Vitest dans 332 fichiers et quatre mesures à 100 % sur la sélection. Storybook a validé 10 tests.
- Sept ajouts dans `web/` et `scripts/` manquent à la fois au CSV historique et à la sélection Vitest. Leur absence de ces deux listes ne dit rien du nombre de tests qui les exécutent.

## Point préventif après inventaire

Mise à jour de `MIGRATION_TYPESCRIPT.md`, `plan.md`, `g0-scope-registry.md` et `handover.md`. Le diagnostic du registre a été exécuté et retrouve les sept chemins. La sélection élargie à 263 modules est en cours de mesure avec deux workers, sans modification de la configuration. L’index Git du checkout est protégé en écriture. Utiliser une copie Git temporaire sur la même base et les hooks installés du dépôt pour contrôler l’index. Le réseau du terminal ne résout pas github.com. Vérifier le SHA via GitHub avant publication.

## Couverture élargie

Sur la base de code `69f5ec1c` et le seul diff documentaire de cette session, macOS et Node 24.24.0, `npm run build:ui` réussit. Vitest 5.0.5 avec V8, deux workers et 263 chemins explicites, termine les **1 536 tests des 332 fichiers sans échec ni saut** en 166,61 s. Les seuils par fichier à 100 % font sortir la commande avec le code **1**. Le rapport ci-dessous contient les sept ajouts. Les 256 fichiers habituels atteignent les quatre seuils dans ce même essai. Rejouer le [diagnostic G0 en mode mesure](../g0-scope-registry.md#diagnostic-court-depuis-la-racine). Les chiffres sont des éléments couverts sur le total.

| Module | Lignes | Instructions | Fonctions | Branches |
| --- | ---: | ---: | ---: | ---: |
| `web/artifact-swap-return.mjs` | 29/29 | 34/34 | 9/9 | 22/22 |
| `web/creature-detail-tabs.mjs` | 25/25 | 25/26 | 8/8 | 11/12 |
| `web/hill-fort-bridge.mjs` | 13/44 | 13/49 | 3/6 | 9/36 |
| `web/hill-fort.mjs` | 12/119 | 12/132 | 2/20 | 0/123 |
| `scripts/mod-assets.mjs` | 29/33 | 31/38 | 4/4 | 14/22 |
| `scripts/verify-web-inputs.mjs` | 0/11 | 0/11 | 0/0 | 0/6 |
| `scripts/wasm-native/pack-engine.mjs` | 0/9 | 0/9 | 0/0 | 0/4 |
| Ensemble des 263 modules | 11 531/11 693 | 23 197/23 381 | 3 700/3 721 | 19 811/19 980 |

Le Fortin représente 150 des 169 branches non parcourues par Vitest. Les scénarios Playwright et les exécutions Node séparées ne s’ajoutent pas à cette mesure. `node --test tests/mod-assets.test.mjs` passe (1 test) et `node scripts/verify-web-inputs.mjs` réussit. Le paquet moteur n’a pas été régénéré. Le journal local comporte des avertissements de canvas jsdom. Le journal de CI initial contient encore des avertissements React `act(...)`, à traiter séparément.

## Parcours à rejouer

Exemples constatés à la base du bilan. Les fichiers de tests de composants sont sous `tests/quality/`, les scénarios navigateur sous `work/browser-tests/`. La liste accompagne les [critères P06](../plan.md#p06-migrer-les-écrans-vers-react-typescript-par-parcours). Elle ne certifie pas tous les états, langues et appareils.

| Lot | Contrôles de départ |
| --- | --- |
| P06-01 | `town-machine-fleets.dom.test.mjs`, `market-loan-bank.dom.test.mjs`, `weekly-context-rail-e2e.mjs` |
| P06-02 | `artifact-swap-return.test.mjs`, `hero-equipment-native-e2e.mjs`, `hero-exchange-native-e2e.mjs` |
| P06-03 | `creature-presentation-details.dom.test.mjs`, `troop-equipment-native-e2e.mjs`, `hill-fort-native-e2e.mjs`. Vérifier séparément le Fortin, sans invocation directe de ce fichier dans Pages |
| P06-04 et P07 | `map-rail-fit-e2e.mjs` et les huit parcours de `wog-four-lots-classic-native-e2e.mjs` sur le paquet public, dont le retour sur une partie sauvegardée |
| P06-05 | `battle-performance-native-e2e.mjs` avec le ralentissement ×2 de la CI et `wog-opening-summons-native-e2e.mjs` |
| P06-06 | `wog-options-classic.dom.test.mjs`, `wog-options-stability-e2e.mjs` et les [72 paires des formulaires de campagne](SESSION-2026-12-19-inventaire-local.md#contrôles-de-formulaires-de-campagne) |
| P08 et P09 | Vérifications des ressources et des entrées web, empaquetage sur fixtures uniquement, classement séparé des prototypes sous `work/browser-tests/prototypes/troop-sheet/` |

## Point préventif après mesure

Ajout de [coordination.md](../coordination.md) et mise à jour des résultats du registre et du point d’entrée. `npm --prefix tests/quality run lint` réussit. Le run de départ a aussi contrôlé les empreintes des fichiers publics `index.html`, `game.html`, `asset-manifest.json`, `engine-build.json` et `web/mobile.mjs`. Les octets WASM n’ont pas été téléchargés séparément. Ni jeu, ni test, ni seuil, ni abonnement modifiés. Aucun appel de modèle externe payant, aucune installation. Les propositions d’effort et de budget ne sont pas un paramétrage.

## Reste et prochaine action

Reprendre P01-09 en testant la détection d’un module absent sur une fixture de registre, puis intégrer `artifact-swap-return.mjs` comme premier cas déjà à 100 %. Raccorder le rapport par zone et les contrôles bloquants. Priorité suivante au Fortin, puis à la garde de clic de `creature-detail-tabs.mjs` et aux trois scripts. Requalifier les autres ajouts et changements de rôle, puis les portes G0 et G1. Maintenir G3 et finir G2, G4 et G5 avant tout pilote. Les anciens jalons et l’évaluation du relais Node gardent leur propre révision.

## Validation documentaire et publication

Le diff se limite au point d’entrée, au plan, au registre G0, au protocole de relais, au guide de coordination et à cette fiche. Contrôles réussis sur la base de départ avec ces six documents, 52 liens locaux, cinq pointeurs de reprise, chemins des tests cités, extrait de diagnostic G0, `git diff --cached --check` et pré-commit installé (relais, composants, commentaires C++, lint indexé et format). Les contrôles de publication habituels restent applicables. Aucune modification visuelle, compilation C++ ou exécution locale des suites Playwright et Storybook dans cette session.

Le checkout d’origine ne permet pas la création de `.git/index.lock`. L’index de validation utilise une copie Git temporaire du même commit, les six mêmes fichiers du répertoire de travail et les hooks du checkout. Pour la publication par GitHub, vérifier l’arbre et le parent puis suivre le workflow du nouveau SHA. Retrouver la révision par l’historique de cette fiche et son [workflow Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/workflows/pages.yml). Le résultat distant se consigne au relais suivant. Avant de reprendre depuis le checkout initial, comparer ces documents au distant et réconcilier la branche locale sans écraser d’autres modifications. En cas de retour arrière, restaurer uniquement les documents de ce lot avec un nouveau relais.

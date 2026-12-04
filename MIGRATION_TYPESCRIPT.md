# Migration TypeScript et relais entre assistants

Ce fichier est le point d’entrée commun à lire à chaque nouvelle session et après toute reprise de contexte. Il porte l’état courant de la migration de Heroes Goonk. Les conversations et mémoires propres aux outils ne remplacent pas cet état versionné.

La cible de l’interface est **React avec TypeScript strict et MUI**. Les écrans, menus et dialogues passent progressivement à des composants `.tsx` réutilisables. Les règles de jeu, le pont natif, les workers et le rendu canvas restent derrière des contrats TypeScript. Le moteur WebAssembly demeure propriétaire de l’état du jeu et des animations. Le relais Node suit sa migration TypeScript et DDD.

## État courant

| Champ | Valeur |
| --- | --- |
| Mise à jour | 2026-12-04 (relais 5 % P01-09, G0 qualifié, **157 modules à 100 %**, B00 relais `5637a95` à **96,98 %**, gate qualité C++ spécifié) |
| État | Préparation de la migration en cours avec les tests (relais 5 % figé) |
| Périmètre réalisé | P00 à P00-03, P01-01a, mesure P01-01b et **qualification G0 complète** (0 `to_review` sur 1 500 entrées + [g0-scope-registry.md](docs/typescript-migration/g0-scope-registry.md)). **157 modules à 100 %** avec Vitest (10 `src/ui/*`, 130 `web/*` dont 22 `web/ui/*`, et **17 scripts** `scripts/*` dont 8 `scripts/era-bridge/*`) + 32 derniers modules frontend caractérisés (mesure globale Vitest V8 frontend : **98,26 % lignes, 94,80 % instructions, 95,73 % fonctions, 89,49 % branches**) + `amethyst.mjs` (99,54 % B), `banks.mjs` (99,74 % B), `def-frame.mjs`, `audit.mjs`, `compatibility/build.mjs`, `dedupe-local-test-assets.mjs`, 3 ponts navigateur caractérisés V8 CDP, 48 comparaisons natives, Storybook testé, **0 constat sur 1 056 cas téléphone et 352 cas iPad**. Spécification du **gate qualité C++ (`work/vcmi-wasm`)** ajoutée dans [quality-gates.md](docs/typescript-migration/quality-gates.md) |
| Lot en cours | P01 (gel 5 % — relais ouvert). Clôture G1 (`scripts/` restants, 32 modules frontend partiels), B00 relais (`5637a95`, 96,98 % / 33 tests), G2/G4 et mise en place du gate qualité C++ |
| Responsable actif | Relais ouvert (gel 5 %) — dernier passage Antigravity (Gemini), 4 décembre 2026 |
| Prochaine action | Vérifier GitHub Pages sur `7b8902fa` (`47376967453`) et ce SHA, puis au choix du propriétaire : (A) implémenter le gate qualité C++ décrit dans [quality-gates.md](docs/typescript-migration/quality-gates.md) (`.github/workflows/cpp-quality-gate.yml`, `.clang-tidy` ciblé `lib/era/` + `server/era/` + `test/era/`, GoogleTest + ASan/UBSan + `llvm-cov`, `Cppcheck`, `work/vcmi-wasm/AGENTS.md`, `CODEOWNERS`), ou (B) poursuivre la clôture P01 (branches des modules frontend partiels, scripts actifs restants et G2/G4) avant P02 |
| Base de code inventoriée | `af811174e73b743e8b777da37162331223c3673f` |
| Dernier relais | [P01-09](docs/typescript-migration/lots/P01-09.md) |
| Avancement du code | 0 fichier applicatif converti. Mode strict et règles ESLint TypeScript vérifiés par les tests du socle |
| Porte avant migration | G0 qualifié ; G1 à G5 à clôturer. Mesure Vitest V8 frontend à 98,26 % de lignes (157 modules verrouillés à 100 % dont 17 scripts), mesure Node relais à **96,98 %** (`5637a95`). Derniers scripts, branches frontend restantes et scénarios G2/G4 à clôturer |
| Backend | B00 quasi-clos : **33 tests Node réussis** sur `5637a95` (**96,98 % lignes/instructions, 90,07 % branches, 95,69 % fonctions** ; 4 modules à 100 % lignes : `bake-hosted-catalogue`, `turn-push`, `hosted-scenarios`, `hosted-seats` ; `native-match` 99,46 %, `hosted-match-pool` 98,92 %, `checkpoint-store` 96,48 %, `server` 89,76 %). Le refactoring DDD suit la clôture des portes G1 à G5 |

Le statut de publication du dernier commit se lit dans GitHub Actions : un push ne prouve pas qu’un déploiement a réussi. Le relais indique ce qui a réellement été exécuté et distingue les résultats historiques des validations courantes.

Avant **chaque commit**, actualiser puis indexer ce fichier et la fiche liée dans « Dernier relais ». La fiche contient le delta du commit, les validations réellement exécutées, ce qui reste à faire et la prochaine action. Cette règle vaut pour tous les assistants et complète les checkpoints d’approche de la limite de tokens.

## Relais avant épuisement des tokens

Appliquer le [protocole écrit](docs/typescript-migration/handover.md) à **10 %, 5 % et 3 % du budget restant** : premier relais complet, actualisation avec gel des modifications, puis sauvegarde finale et restitution. Il doit couvrir tous les changements réalisés et tout le reste à faire. Sans compteur fiable, écrire des checkpoints préventifs fréquents et noter cette limite ; ne jamais attendre une coupure ni inventer un pourcentage. Cette règle vaut pour chaque LLM et client, y compris Antigravity.

## Lecture et reprise obligatoires

1. Lire ce fichier depuis le checkout courant, même s’il figurait déjà dans une conversation.
2. Lire `AGENTS.md`, puis les éventuels `AGENTS.md` du périmètre touché. Les règles UI, données privées et publication s’appliquent à tous les assistants.
3. Vérifier la branche, `git status --short`, `git log -5 --oneline` et les différences locales. Ne pas effacer ni embarquer les modifications d’un autre travail.
4. Lire le [plan complet](docs/typescript-migration/plan.md), puis le dernier relais et la fiche du lot à reprendre. Ne pas charger tout l’inventaire si quelques chemins suffisent.
5. Réconcilier le statut avec les fichiers et commits présents. Un résultat de test n’est valable que pour la révision et l’environnement indiqués.
6. Pour une demande de migration, annoncer le lot, les fichiers prévus et les validations ; renseigner ici le responsable et le lot en cours avant de modifier le code. Pour toute autre demande, conserver le chantier en l’état.
7. Consulter Graphify avant les recherches dans le code, selon `AGENTS.md`. Si l’outil manque sur ce poste, consigner cette limite et utiliser des recherches ciblées ; ne pas inventer un résultat du graphe.

Un seul assistant écrit sur un même lot à la fois. Un nom dans cette fiche est une réservation documentaire, pas un verrou informatique. Ne jamais reprendre le lot d’un autre assistant actif sur la seule base du temps écoulé ; établir le relais ou obtenir l’arrêt explicite de l’autre session.

## Ordre des phases

| Phase | Objet | Dépendances | État |
| --- | --- | --- | --- |
| P00 | Préparer plan, inventaire et relais commun | Aucune | Préparé |
| P01 | Installer le socle qualité, atteindre 100 % et établir les baselines visuelles G0 à G5 | P00 | P01-01a vérifié, mesures initiales P01-01b, contrôle de useEffect en P01-04. Catalogue et caractérisation à poursuivre |
| P02 | Ajouter la chaîne TypeScript et un pilote sans changer les URL publiques | P01, G0 à G5 validées | Bloqué par les portes qualité |
| P03 | Typer les contrats moteur, événements, identifiants et données externes | P02 | À faire |
| P04 | Migrer les fonctions pures et modèles métier par petites grappes | P03 | À faire |
| P05 | Migrer la bibliothèque vers React TypeScript, typer ses adaptateurs MUI et supprimer `src/ui` après déplacement | P04 | À faire |
| P06 | Migrer les écrans et leurs interactions vers React TypeScript, par groupe de parcours | P05 | À faire |
| P07 | Migrer démarrage, stockage, workers et multijoueur | P03, P06 | À faire |
| P08 | Migrer générateurs et scripts actifs de construction et d’audit | P02 ; coordination avec P04 à P07 | À faire |
| P09 | Migrer tests, outils navigateur et prototypes actifs | Outillage P02 ; au fil de P04 à P08 | À faire |
| B00 à B06 | Caractériser puis refactorer le backend Node en DDD et le typer | G0 à G5 avant refactoring | À faire |
| C01 à C04 | Auditer et réduire les commentaires, créer ADR et issues, fermer les exceptions | G0 à G5 avant nettoyage | Audit sémantique à faire |
| P10 | Fermer la dette de typage et valider la version complète | P03 à P09, B06, C04 | À faire |

Chaque phase devient plusieurs lots, par exemple `P06-01`. Les dépendances sont des portes de validation ; le temps passé et le nombre de fichiers renommés ne prouvent pas l’achèvement d’une phase.

## Documents de référence

- [Plan complet et critères de sortie](docs/typescript-migration/plan.md) : stratégie, lots, tests, risques, retour arrière.
- [Inventaire initial](docs/typescript-migration/inventory-baseline.csv) : tous les `.mjs` et `.jsx` suivis à la base indiquée, avec empreintes ; les catégories restent à qualifier en P01.
- [Exigences qualité bloquantes](docs/typescript-migration/quality-gates.md) : Modern Web Guidance, Google/Airbnb, absence de useEffect, retrait DOM, couverture 100 %, Vitest, Storybook, Playwright et Netlify.
- [Évaluation du backend et DDD](docs/typescript-migration/backend-assessment.md) : constats, frontières et lots B00 à B06.
- [Empreintes de goonk-country](docs/typescript-migration/reference-goonk-country.json) : référence exacte et périmètre lu.
- [Commentaires, ADR et ratchet](docs/typescript-migration/comment-policy.md) : catégories, skill delete-comment et contrôle CI.
- [P00-03](docs/typescript-migration/lots/P00-03.md) : estimation mesurée et mise en place du contrôle, sans nettoyage global.
- [Protocole de relais](docs/typescript-migration/handover.md) : prise en charge, arrêt, preuve, publication et modèle de fiche.
- [P00-02](docs/typescript-migration/lots/P00-02.md) : exigences complémentaires et limites ; [P00](docs/typescript-migration/lots/P00.md) conserve la préparation initiale.

Ne pas dupliquer l’état courant dans `CLAUDE.md`, `GEMINI.md`, les règles Cursor ou Antigravity. Ces fichiers restent des pointeurs vers cette page. Les fiches de lots sont des historiques de preuves ; seul ce fichier choisit le prochain travail.

## Règles à préserver pendant la migration

- Avant toute conversion ou refonte du code, valider G0 à G5 : 100 % lignes/instructions/fonctions/branches sur le code actif JS concerné, baselines visuelles et règles bloquantes ; ne pas assimiler ce 100 % à une couverture C++/WASM.
- Ne pas introduire de useEffect applicatif ; imposer sa détection ESLint. Démonter les éléments inutiles quand possible par leur propriétaire, sans supprimer les nœuds React ou natifs arbitrairement.
- Bloquer les nouveaux `setTimeout` par ESLint et réduire la référence des appels historiques sous tests.
- Reprendre l’[arborescence de goonk-country](docs/typescript-migration/plan.md#arborescence-du-frontend-react) sous `src` avec `components`, `containers`, `hooks`, `i18n`, `providers` et `utils`. Colocaliser le `.tsx`, le CSS spécifique, la story `.stories.tsx` et les tests dans le dossier du composant. Storybook découvre les stories dans `src/components` et `src/containers`.
- Préserver les règles de jeu, identifiants, commandes du moteur, sauvegardes, animations et apparence. Un correctif fonctionnel découvert est traité séparément et explicitement.
- Les navigateurs continuent à recevoir du JavaScript ESM. Une source TypeScript n’est pas un module directement publiable.
- Ne pas renommer globalement les `.mjs` en `.ts`. Les URL `.mjs`, leurs chemins relatifs, les workers, le cache hors ligne et les empreintes des preuves ont des consommateurs existants.
- Faire hériter les futurs projets TypeScript de `tsconfig.strict.json` et appliquer `strict: true` au relais. Interdire tout `any`, tout cast et toute assertion non nulle. Utiliser les gardes de type et `satisfies`. Interdire aussi `@ts-nocheck`, `declare module '*'` et les exclusions destinées seulement à faire passer le contrôle.
- Les 54 fichiers `.ts` de `work/vcmi-wasm/launcher/translation/` sont des catalogues XML Qt : les exclure du compilateur TypeScript et les conserver intacts.
- Générés, tiers et preuves historiques sont classés et justifiés, pas convertis mécaniquement. Un généré `.mjs` peut rester `.mjs` si sa source typée et sa reproduction sont identifiées.
- Tout lot de code terminé exige des contrôles pertinents, une fiche de relais, un commit et un push vers `origin/main`, puis la vérification de GitHub Pages, conformément à `AGENTS.md`.
- Un test non exécuté, ignoré ou bloqué reste explicitement tel quel. « Aucune régression observée dans les contrôles exécutés » ne signifie pas une garantie universelle.

## Phrase de reprise commune

À coller dans ChatGPT, Claude, Gemini, Antigravity ou Cursor si la lecture automatique n’est pas disponible :

> Dans le dépôt Heroes Goonk à jour, lis d’abord AGENTS.md et MIGRATION_TYPESCRIPT.md, puis les documents et le dernier relais qu’il indique. Résume le lot actuel, sa dernière validation et la prochaine action concrète. Si je te demande de poursuivre la migration, reprends uniquement le prochain lot autorisé, préserve le comportement, exécute ses validations et actualise le même point d’entrée avec un relais complet. Respecte les relais écrits à 10 %, 5 % et 3 % de tokens restants, ou les checkpoints préventifs si le compteur manque. Ne marque jamais un test non exécuté comme réussi.

Les agents qui ouvrent le dépôt peuvent lire ces fichiers. Dans un chat web sans accès au dépôt, fournir ces documents à jour et les sources nécessaires ; le chat ne peut pas découvrir les changements Git tout seul. Une configuration de lecture est une instruction, pas une garantie que tous les produits ou toutes les versions l’exécuteront : vérifier à la reprise que l’assistant cite le bon lot et la bonne base.

# Migration TypeScript et relais entre assistants

Ce fichier est le point d’entrée commun à lire à chaque nouvelle session et après toute reprise de contexte. Il porte l’état courant de la migration de Heroes Goonk. Les conversations et mémoires propres aux outils ne remplacent pas cet état versionné.

La cible de l’interface est **React avec TypeScript strict et MUI**. Les écrans, menus et dialogues passent progressivement à des composants `.tsx` réutilisables. Les règles de jeu, le pont natif, les workers et le rendu canvas restent derrière des contrats TypeScript. Le moteur WebAssembly demeure propriétaire de l’état du jeu et des animations. Le relais Node suit sa migration TypeScript et DDD.

## État courant

| Champ | Valeur |
| --- | --- |
| Mise à jour | 21 décembre 2026. Candidat qualité isolé, sans déploiement. Base de qualification G1 `4feb93ee1687e174e027dd92a3e38d6b9d7b60e2`. |
| Lot en cours | P01 en préparation. P01-09 pour le périmètre et les tests, P01-03 pour les références visuelles, P01-05 pour le démontage DOM |
| Responsable actif | Disponible pour reprise. Un seul rédacteur à la fois, transfert écrit avant de changer d’outil |
| Prochaine action | Qualifier les quatre nouveaux outils génériques sur la base pnpm 299. P02 bloquée ; aucun passage de porte anticipé. |
| Dernier relais | [Candidat cumulatif 306](docs/typescript-migration/lots/G1-cumulative-306-2026-12-21.md) |
| Avancement du code | 0 fichier applicatif converti. TypeScript strict et React/MUI, ESM public conservé. Pas de port Rust ni de modification C++ dans ce chantier |
| Porte avant migration | **P02 bloquée**. G0 et G1 à revalider sur les ajouts, G3 déjà qualifiée à maintenir, G2, G4 et G5 à clôturer. Aucun passage automatique à la conversion |
| Preuve de couverture | [CI cumulative G1 299](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50697259615) réussie sur `8df9c42b05699e68efdbbd6e349ffa6a126ae618` ; 296 sur 327 sources à preuve coverage requise, plus 3 supplémentaires. Candidat pnpm/G1 intégré à requalifier. G1 demeure ouverte. |
| Inventaire | [Base historique](docs/typescript-migration/inventory-baseline.csv) à `af811174`, 1 500 entrées. Au bilan, 2 060 MJS/JSX suivis, dont 560 ajoutés. Qualifier les tests, outils, prototypes et générés avant de chiffrer le portage |
| Backend | B00 qualifié à `ea25acd`, 101 tests et quatre mesures à 100 % sous Node 22 ([CI du relais](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/47697132125)). Vérifier à nouveau son SHA avant B01 |

Suivre le [plan par parcours](docs/typescript-migration/plan.md#p06-migrer-les-écrans-vers-react-typescript-par-parcours) et le [mode de coordination](docs/typescript-migration/coordination.md) pour passer de Codex à Claude Code ou OpenCode. Les [relais antérieurs](docs/typescript-migration/lots/) et l’[historique détaillé avant ce bilan](https://github.com/pikipiki/heroes3-goonks-and-magic/blob/69f5ec1c270787cb3d78c8314d3d1a31505d3bbd/MIGRATION_TYPESCRIPT.md) restent consultables à la demande.

Avant chaque commit, indexer ce fichier et la fiche « Dernier relais » actualisée avec delta, validations, reste et prochaine action. Vérifier le workflow du SHA poussé sur GitHub Pages. Netlify reste suspendu.

## Attentes fixes dans les tests

Le lint `goonk/no-fixed-test-wait` bloque les nouvelles pauses arbitraires dans les tests JS/TS et les parcours navigateur. Enchaîner sur un signal de fin ou un état observable. La référence historique doit décroître ; supprimer les délais par lots validés à distance avant la conversion du périmètre concerné. Voir le [relais dédié](docs/typescript-migration/lots/SESSION-2026-12-20-attentes-tests.md).

## Tests utilisateur et contournements

Appliquer les configurations officielles ESLint Testing Library React et Playwright, et les règles complémentaires `goonk/no-browser-test-bypass`, `goonk/no-dom-test-bypass`, `goonk/no-unawaited-browser-action`. Toute migration de tests remplace les interactions internes par des actions publiques et des assertions observables. Les tests de contrat technique sont séparés ; la référence historique est strictement décroissante. Voir le [relais dédié](docs/typescript-migration/lots/SESSION-2026-12-20-tests-utilisateur.md).

## Relais avant épuisement des tokens

Appliquer le [protocole écrit](docs/typescript-migration/handover.md) à **10 %, 5 % et 3 % du budget restant** : premier relais complet, actualisation avec gel des modifications, puis sauvegarde finale et restitution. Il doit couvrir tous les changements réalisés et tout le reste à faire. Sans compteur fiable, écrire des checkpoints préventifs fréquents et noter cette limite ; ne jamais attendre une coupure ni inventer un pourcentage. Cette règle vaut pour chaque LLM et client, y compris Antigravity.

[Objectifs continus et critères de sortie](docs/typescript-migration/lots/OBJECTIFS-2026-12-20.md).

CI G1 50652712226 verte : 273 sélectionnés, quatre règles isolées à qualifier par partition sur le candidat suivant (277). Voir le [relais](docs/typescript-migration/lots/SESSION-2026-12-20-provider.md).

CI G1 50655299023 verte : 277 sélectionnés. Candidat suivant corpus cumulatif quatre CLI réels, [relais](docs/typescript-migration/lots/SESSION-2026-12-20-provider.md).

## Lecture et reprise obligatoires

1. Lire ce fichier depuis le checkout courant, même s’il figurait déjà dans une conversation.
2. Lire `AGENTS.md`, puis les éventuels `AGENTS.md` du périmètre touché. Les règles UI, données privées et publication s’appliquent à tous les assistants.
3. Vérifier la branche, `git status --short`, `git log -5 --oneline` et les différences locales. Ne pas effacer ni embarquer les modifications d’un autre travail.
4. Lire le [plan complet](docs/typescript-migration/plan.md), puis le dernier relais et les sections pertinentes de la fiche du lot à reprendre. Ne pas charger tout l’inventaire si quelques chemins suffisent.
5. Réconcilier le statut avec les fichiers et commits présents. Un résultat de test n’est valable que pour la révision et l’environnement indiqués.
6. Pour une demande de migration, annoncer le lot, les fichiers prévus et les validations ; renseigner ici le responsable et le lot en cours avant de modifier le code. Pour toute autre demande, conserver le chantier en l’état.
7. Consulter Graphify avant les recherches dans le code, selon `AGENTS.md`. Si l’outil manque sur ce poste, consigner cette limite et utiliser des recherches ciblées ; ne pas inventer un résultat du graphe.

Un seul assistant écrit sur un même lot à la fois. Un nom dans cette fiche est une réservation documentaire, pas un verrou informatique. Ne jamais reprendre le lot d’un autre assistant actif sur la seule base du temps écoulé ; établir le relais ou obtenir l’arrêt explicite de l’autre session.

Le propriétaire demande de poursuivre les lots de migration séquentiellement avec un seul assistant. Les relais entre outils reprennent le dernier lot depuis ce point d’entrée.

## Ordre des phases

| Phase | Objet | Dépendances | État |
| --- | --- | --- | --- |
| P00 | Préparer plan, inventaire et relais commun | Aucune | Préparé |
| P01 | Installer le socle qualité, atteindre 100 % et établir les baselines visuelles G0 à G5 | P00 | En cours. G0 et G1 à revalider sur le delta. G3 à maintenir. G2, G4 et G5 à clôturer |
| P02 | Ajouter la chaîne TypeScript et un pilote sans changer les URL publiques | P01, G0 à G5 validées | Bloqué par les portes qualité |
| P03 | Typer les contrats moteur, événements, identifiants et données externes | P02 | À faire |
| P04 | Migrer les fonctions pures et modèles métier par petites grappes | P03 | À faire |
| P05 | Migrer la bibliothèque vers React TypeScript, typer ses adaptateurs MUI et supprimer `src/ui` après déplacement | P04 | À faire |
| P06 | Migrer les écrans et leurs interactions vers React TypeScript, par groupe de parcours | P05 | À faire |
| P07 | Migrer démarrage, stockage, workers et multijoueur | P03, P06 | À faire |
| P08 | Migrer générateurs et scripts actifs de construction et d’audit | P02 ; coordination avec P04 à P07 | À faire |
| P09 | Migrer tests, outils navigateur et prototypes actifs | Outillage P02 ; au fil de P04 à P08 | À faire |
| B00 à B06 | Caractériser puis refactorer le backend Node en DDD et le typer | G0 à G5 avant refactoring | B00 qualifié sur la base indiquée. B01 à B06 à faire après validation des portes |
| C01 à C04 | Auditer et réduire les commentaires, créer ADR et issues, fermer les exceptions | G0 à G5 avant nettoyage | Audit préparatoire P01-07 terminé. 1 468 commentaires classés, aucun retrait. Nettoyage après les portes qualité |
| P10 | Fermer la dette de typage et valider la version complète | P03 à P09, B06, C04 | À faire |

Chaque phase devient plusieurs lots, par exemple `P06-01`. Les dépendances sont des portes de validation ; le temps passé et le nombre de fichiers renommés ne prouvent pas l’achèvement d’une phase.

## Estimation de durée, modèles et effort par phase

La [fourchette du 4 décembre](https://github.com/pikipiki/heroes3-goonks-and-magic/blob/69f5ec1c270787cb3d78c8314d3d1a31505d3bbd/MIGRATION_TYPESCRIPT.md#estimation-de-durée-modèles-et-effort-par-phase) de 125 à 280 heures d’agent incluait le backend et les commentaires. Elle précède les nouveaux parcours. Refaire le calcul après trois lots vérifiés puis le pilote P02, en séparant travail, revue, CI et attentes de quota. Les [réglages et mesures proposés](docs/typescript-migration/coordination.md) se fondent sur le risque de chaque lot.

## Documents de référence

- [Plan complet et critères de sortie](docs/typescript-migration/plan.md) : stratégie, lots, tests, risques, retour arrière.
- [Inventaire initial](docs/typescript-migration/inventory-baseline.csv) : tous les `.mjs` et `.jsx` suivis à la base indiquée, avec empreintes ; voir le [registre G0](docs/typescript-migration/g0-scope-registry.md) pour les catégories et ajouts.
- [Exigences qualité bloquantes](docs/typescript-migration/quality-gates.md) pour le lint, les tests, le cycle de vie du DOM et GitHub Pages.
- [Comparaisons visuelles](docs/visual-comparisons.md) : référence = dernier déploiement vert, ligne `Visual-change:` pour un changement voulu, bruits de capture neutralisés.
- [Publication P01-06](docs/typescript-migration/lots/P01-06.md) pour les contrôles bloquants Pages et l’historique des aperçus.
- [Évaluation du backend et DDD](docs/typescript-migration/backend-assessment.md) : constats, frontières et lots B00 à B06.
- [Empreintes de goonk-country](docs/typescript-migration/reference-goonk-country.json) : référence exacte et périmètre lu.
- [Commentaires, ADR et ratchet](docs/typescript-migration/comment-policy.md) : catégories, skill delete-comment et contrôle CI.
- [Audit sémantique P01-07](docs/typescript-migration/lots/P01-07.md) : inventaire, décisions à conserver et suivi des contournements.
- [P00-03](docs/typescript-migration/lots/P00-03.md) : estimation mesurée et mise en place du contrôle, sans nettoyage global.
- [Protocole de relais](docs/typescript-migration/handover.md) : prise en charge, arrêt, preuve, publication et modèle de fiche.
- [P00-02](docs/typescript-migration/lots/P00-02.md) : exigences complémentaires et limites ; [P00](docs/typescript-migration/lots/P00.md) conserve la préparation initiale.

Ne pas dupliquer l’état courant dans `CLAUDE.md`, `GEMINI.md`, les règles Cursor ou Antigravity. Ces fichiers restent des pointeurs vers cette page. Les fiches de lots sont des historiques de preuves ; seul ce fichier choisit le prochain travail.

## Règles à préserver pendant la migration

- **Google Modern Web Guidance** : consulter le [skill officiel référencé dans les portes qualité](docs/typescript-migration/quality-gates.md) et les [guides Google](https://developer.chrome.com/docs/modern-web-guidance/guides) avant chaque décision UI ou navigateur. Adapter aux navigateurs pris en charge, à React/MUI, à TypeScript strict et aux règles du dépôt.

- Avant toute conversion ou refonte du code, valider G0 à G5 : 100 % lignes/instructions/fonctions/branches sur le code actif JS concerné, baselines visuelles et règles bloquantes ; ne pas assimiler ce 100 % à une couverture C++/WASM.
- Ne pas introduire de useEffect applicatif ; imposer sa détection ESLint. Démonter les éléments inutiles quand possible par leur propriétaire, sans supprimer les nœuds React ou natifs arbitrairement.
- Bloquer les nouveaux `setTimeout` par ESLint et réduire la référence des appels historiques sous tests.
- Reprendre l’[arborescence de goonk-country](docs/typescript-migration/plan.md#arborescence-du-frontend-react) sous `src` avec `components` (présentation, dumb), `containers` (logique applicative, smart), `pages` (assemblage des écrans), `hooks`, `i18n`, `providers` et `utils`. Nommer chaque composant de logique avec le suffixe `Container`. Appliquer BEM (`block__element--modifier`) aux classes CSS créées ou renommées pendant la migration. Colocaliser le `.tsx`, le CSS spécifique, la story `.stories.tsx` et les tests dans le dossier du composant. Storybook découvre les stories dans `src/components` et `src/containers`.
- Préserver les règles de jeu, identifiants, commandes du moteur, sauvegardes, animations et apparence. Un correctif fonctionnel découvert est traité séparément et explicitement.
- Les navigateurs continuent à recevoir du JavaScript ESM. Une source TypeScript n’est pas un module directement publiable.
- Ne pas renommer globalement les `.mjs` en `.ts`. Les URL `.mjs`, leurs chemins relatifs, les workers, le cache hors ligne et les empreintes des preuves ont des consommateurs existants.
- Faire hériter les futurs projets TypeScript de `tsconfig.strict.json` et appliquer `strict: true` au relais. Interdire tout `any`, tout cast et toute assertion non nulle. Utiliser les gardes de type et `satisfies`. Interdire aussi `@ts-nocheck`, `declare module '*'` et les exclusions destinées seulement à faire passer le contrôle.
- Les 54 fichiers `.ts` de `work/vcmi-wasm/launcher/translation/` sont des catalogues XML Qt : les exclure du compilateur TypeScript et les conserver intacts.
- Générés, tiers et preuves historiques sont classés et justifiés, pas convertis mécaniquement. Un généré `.mjs` peut rester `.mjs` si sa source typée et sa reproduction sont identifiées.
- Tout lot de code terminé exige des contrôles pertinents, une fiche de relais, un commit et un push vers `origin/main`, puis la vérification de GitHub Pages, conformément à `AGENTS.md`.
- Un test non exécuté, ignoré ou bloqué reste explicitement tel quel. « Aucune régression observée dans les contrôles exécutés » ne signifie pas une garantie universelle.

## Phrase de reprise commune

À coller dans Codex, Claude Code, OpenCode, Gemini, Antigravity ou Cursor si la lecture automatique n’est pas disponible :

> Dans le dépôt Heroes Goonk à jour, lis d’abord AGENTS.md et MIGRATION_TYPESCRIPT.md, puis les documents et le dernier relais qu’il indique. Résume le lot actuel, sa dernière validation et la prochaine action concrète. Si je te demande de poursuivre la migration, reprends uniquement le prochain lot autorisé, préserve le comportement, exécute ses validations et actualise le même point d’entrée avec un relais complet. Respecte les relais écrits à 10 %, 5 % et 3 % de tokens restants, ou les checkpoints préventifs si le compteur manque. Ne marque jamais un test non exécuté comme réussi.

Les agents qui ouvrent le dépôt peuvent lire ces fichiers. Dans un chat web sans accès au dépôt, fournir ces documents à jour et les sources nécessaires ; le chat ne peut pas découvrir les changements Git tout seul. Une configuration de lecture est une instruction, pas une garantie que tous les produits ou toutes les versions l’exécuteront : vérifier à la reprise que l’assistant cite le bon lot et la bonne base.


### Candidat G1 cumulatif 303 — 21 décembre 2026

Base pnpm `7309a328e7770d71126f3f8b493fdbe76e589de2` et CI 50698868470 verte. Quatre sources génériques épinglées, tests réels en CI et sélection portée à 303 sous réserve de la qualification complète. Aucun changement de code applicatif, de C++, ni de seuil. Pas de publication de produit.

### Correction cumulative 303 — partition native et CSS

La CI 50777402187 est rouge sur trois cartes vides et deux branches CSS. Trois mesures natives exactes du candidat 1faa9872 sont vertes sur 50779831028 ; recomposition des cartes vides validée sans modifier les 326 autres cartes. Nouvelle branche : `quality/pnpm-g1-cumulative-303-native-20261221`. Les trois preuves sont régénérées sur le même SHA et le même run, avec les dépendances épinglées du lock pnpm ; conservation de la partition antérieure et contrôle final des compteurs. CSS : deux gardes redondantes sont candidates à simplification, vérification d’équivalence sur le parent par le parseur réel. Aucune promotion avant CI, aucun changement main.

### Candidat 304 : Git/ESLint

Lot indépendant générique, candidat source exact déjà qualifié par 50778459068 pour les diagnostics ESLint à intervalles valides. Test dans un dépôt Git temporaire, lecture des vrais diagnostics ESLint, capture enfant liée aux sources et recomposition CLI existante. 304 sélectionnés seulement si CI cumulative verte. La branche 303 reste à qualifier indépendamment ; aucune fusion.

CI 50782113119 : le test fonctionnel Git passe ; la capture de scripts anonymes Ajv est refusée par le garde existant. Correction strictement limitée à une invocation liée au fichier candidat et au fixture exact, aux deux dépendances ESLint/Ajv observées, forme et empreinte de script anonyme inchangées ; aucune contribution des scripts anonymes aux compteurs.

### 305 propositions DeepSeek — qualification isolée

Deux générations terminées 50783167258, aucun retry. La proposition AST est corrigée pour supprimer la lecture du fichier source et couvrir le contrat de déduplication du visiteur AST ; Storybook est soumise au test réel et à la mesure native. Aucun changement produit.

### Candidat 306

Deux modules génériques supplémentaires : import-guard-ast (121/121 branches) et Storybook config (29/29 lignes, 1/1 branche) qualifiés en isolation 50784131429. Native Storybook mesurée dans le checkout exact avec dépendances pnpm verrouillées ; même procédure de rapprochement fail-closed des cartes vides. Preuves 304 et 305 exactes requises avant qualification cumulative.


### Candidat cumulatif 307 (qualification en cours)

Configuration Vitest exacte de 306 mesurée en isolation : 3 tests, 109/109 lignes/instructions, 3/3 fonctions, 18/18 branches ([50821829301](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/50821829301)). Sélection candidate 307, nouvelle preuve native obligatoirement produite au SHA et au run du candidat ; réconciliation limitée à la carte manquante ou vide. Pas de modification applicative ni de publication, preuves G0–G5 encore ouvertes. [Relais 307](docs/typescript-migration/lots/G1-cumulative-307-2026-12-21.md).

Cumulative 307 retry: exact CSS reference existed but was outside the six-commit shallow checkout. Increase CSS job checkout depth to 16 only; preserve strict ancestor and behavior validation. See lot record.

Native Vitest configuration same-run reconciliation: run 50835524611 at 4242e8229a989d91727182278fef681b58c4e95c proved 109/109 lines and statements, 3/3 functions and 18/18 branches; global gate remains open (23 unselected, 89 incomplete metric rows). A separate G0 classification candidate records the newly added standalone fixture as active_test, matching the existing native test role. No production conversion.


[Candidate 308 source-bound AST relay](docs/typescript-migration/lots/G1-candidate-308-AST.md). No gate closure until exact same-run evidence is verified.

# Migration TypeScript et relais entre assistants

Ce fichier est le point d’entrée commun à lire à chaque nouvelle session et après toute reprise de contexte. Il porte l’état courant de la migration de Heroes Goonk. Les conversations et mémoires propres aux outils ne remplacent pas cet état versionné.

La cible de l’interface est **React avec TypeScript strict et MUI**. Les écrans, menus et dialogues passent progressivement à des composants `.tsx` réutilisables. Les règles de jeu, le pont natif, les workers et le rendu canvas restent derrière des contrats TypeScript. Le moteur WebAssembly demeure propriétaire de l’état du jeu et des animations. Le relais Node suit sa migration TypeScript et DDD.

## Orchestration obligatoire à chaque reprise

Cette consigne s’applique à Claude Code et à Codex dès la lecture de ce fichier. L’assistant actif pilote le chantier. À chaque nouveau lot, il vérifie les jobs déjà lancés, détermine quelles tâches ont des fichiers et des dépendances disjoints, puis applique la répartition suivante.

1. **DeepSeek exécute les lots indépendants et cadrés**, notamment les réécritures de tests dont le comportement attendu est établi. Utiliser jusqu’à quatre lots en parallèle dans des checkouts isolés, avec un seul rédacteur par lot. Un diagnostic de traces dont la cause reste à établir revient à l’assistant actif. Appliquer le [guide des modèles et efforts](docs/typescript-migration/coordination.md#moduler-leffort-par-signal-observable).
2. **Claude, assistant actif, revoit avant et après** les lots délégués admis par le harness (décision de Franky, 22 décembre 2026). Il lit les consignes, puis le diff complet, et ne lance plus de relecture par l’API OpenAI. Les contrôles automatiques et les parcours Chromium et WebKit restent obligatoires. Utiliser **OpenCode pour les tâches complexes** si sa voie est qualifiée pour les opérations du lot. Partir de la boucle de revue et des preuves de qualification (`tools/migration-harness/OPENAI-OPENCODE-LOOP.md`) et du pont de dispatch V2 (`tools/migration-harness/REVIEWED-DISPATCH.md`). Reprendre le workflow privé qualifié avec un nouveau dossier de lot et les entrées exactes à revoir. Les anciens runs servent de preuves et leurs réservations ne sont pas réutilisables.
3. **Vérifier le budget avant chaque vague.** Lire en consultation seule le registre partagé en vigueur dans `pikipiki/heroes-goonk-budget-ledger`. Vérifier les appels restants, la marge après réservations en cours et l’éligibilité du lot à la voie choisie. Quand ces contrôles et la revue préalable passent, lancer la vague dans l’enveloppe déjà autorisée, sans demander d’accord supplémentaire. Si un contrôle bloque, consigner le motif précis et poursuivre les travaux indépendants permis. Toute nouvelle dépense hors enveloppe exige une autorisation distincte. L’abonnement Claude authentifie le pilote et le registre existant borne les appels DeepSeek et Codex API.
4. **Réduire le contexte et valider à distance.** Consulter Graphify avant les lectures de code et agréger les preuves avec des appels d’outils filtrés. Exécuter les validations lourdes sur GitHub Actions et les parcours Playwright lorsque le lot touche le comportement ou le rendu. Après revue, intégrer les lots en séquence, mettre à jour `docs/typescript-migration/progress.log` et enchaîner sur le prochain lot autorisé. Les portes G0 à G5 restent préalables à la conversion.

Le dossier `tools/migration-harness/` et `progress.log` restent hors Git, dans le checkout principal du propriétaire. Une session qui travaille dans un clone les lit à cet endroit.

## État courant

| Champ | Valeur |
| --- | --- |
| Mise à jour | 23 décembre 2026. Version en ligne : `429ef11e` (vingt-cinq lots réunis), [publication verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51270043138). Sur cette version : [G3 verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51284299600), [scripts natifs de G4 verts, dix sur dix](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51284303851), [G2 à 26 témoins sur 41](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51284295332). Parcours du vrai moteur pour les campagnes, le combat, le siège, le score, le sort d’aventure et la suppression de la sauvegarde sur `quality/agent-moteur-combat-20261223`, dans `combat-1.txt`. |
| Lot en cours | P01 — clôture de G2 et de G4. Les 185 variantes du catalogue ont une preuve. [Minuteries héritées](docs/typescript-migration/lots/TIMERS-2026-12-22.md) : 32 appels restants dans `web/`, dont ceux qui demandent un acquittement du moteur C++. |
| Publication plus courte | La qualification joue aussi le jeu assemblé et les parcours de `quality`. La publication reprend les contrôles déjà verts sur le même code, selon les [conditions de reprise](docs/visual-comparisons.md#résultats-repris-de-la-qualification). À confirmer sur une qualification puis une publication réelles. |
| Responsable actif | Disponible pour reprise. Un seul rédacteur à la fois, transfert écrit avant de changer d’outil |
| Prochaine action | Vérifier la publication sans changement du jeu, première à reprendre les contrôles d’une [qualification verte](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51288288388) sur `b360fc00`. Lots réunis : cinq parcours de joueur réécrits, raccourci de publication, relectures de G2, preuve de couverture à jour. Ils sont déjà intégrés. Sur la version publiée, rejouer G2 : les 15 témoins en écart, [relus](docs/typescript-migration/lots/G2-rejeu-2026-12-22.md#relecture-du-23-décembre), se comparent à la publication précédente et doivent redevenir verts. Les huit règles de masquage restantes sont [bornées par un parcours](docs/typescript-migration/lots/G4-revue-masquages-2026-12-22.md#exceptions-bornées-23-décembre), à jouer en qualification. Ensuite, valider G0 à G5 sur cette révision. Ensuite seulement, réunir `quality/agent-choix-20261223` (déjà fusionnée dans `quality/agent-matrice-20261223`, avec `quality/agents-20261222`) et `quality/agent-cartes-20261223`, qui changent le jeu. P02 attend cette validation. La [matrice des parcours](docs/typescript-migration/player-journeys.json) exigée par G1 existe sur `quality/agent-matrice-20261223` et bloque la CI ; il reste ses 44 manques à combler. Les parcours avec le vrai moteur ont leur job parallèle `engine` : un fichier de liste par lot dans `tests/quality/engine-journeys/`, lu par `qualify-lot.yml` et `pages.yml`. |
| Dernier relais | [Styles et contrôles qui masquent](docs/typescript-migration/lots/G4-styles-masquants-2026-12-22.md) |
| Avancement du code | 0 fichier applicatif converti. TypeScript strict et React/MUI, ESM public conservé. Pas de port Rust ni de modification C++ dans ce chantier |
| Porte avant migration | **P02 bloquée**. G0 à G5 exigent une preuve commune avant la première conversion. |
| Preuve de couverture | [330/330 exacts avec le démontage du rail](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50948149001). Quatre seuils à 100 %. |
| Inventaire | [Base historique](docs/typescript-migration/inventory-baseline.csv) à `af811174`, 1 500 entrées. Au bilan, 2 060 MJS/JSX suivis, dont 560 ajoutés. Qualifier les tests, outils, prototypes et générés avant de chiffrer le portage |
| Backend | B00 qualifié à `ea25acd`, 101 tests et quatre mesures à 100 % sous Node 22 ([CI du relais](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/47697132125)). Vérifier à nouveau son SHA avant B01 |

Suivre le [plan par parcours](docs/typescript-migration/plan.md#p06-migrer-les-écrans-vers-react-typescript-par-parcours) et le [mode de coordination](docs/typescript-migration/coordination.md) pour passer de Codex à Claude Code ou OpenCode. Les [relais antérieurs](docs/typescript-migration/lots/) et l’[historique détaillé avant ce bilan](https://github.com/pikipiki/heroes3-goonks-and-magic/blob/69f5ec1c270787cb3d78c8314d3d1a31505d3bbd/MIGRATION_TYPESCRIPT.md) restent consultables à la demande.

Avant chaque commit, indexer ce fichier et la fiche « Dernier relais » actualisée avec delta, validations, reste et prochaine action. Vérifier le workflow du SHA poussé sur GitHub Pages. Netlify reste suspendu.

## Attentes fixes dans les tests

Le lint `goonk/no-fixed-test-wait` bloque les nouvelles pauses arbitraires dans les tests JS/TS et les parcours navigateur. Enchaîner sur un signal de fin ou un état observable. La référence historique doit décroître ; supprimer les délais par lots validés à distance avant la conversion du périmètre concerné. Voir le [relais dédié](docs/typescript-migration/lots/SESSION-2026-12-20-attentes-tests.md).

## Tests utilisateur et contournements

Appliquer les configurations officielles ESLint Testing Library React et Playwright, et les règles complémentaires `goonk/no-browser-test-bypass`, `goonk/no-dom-test-bypass`, `goonk/no-unawaited-browser-action`. Toute migration de tests remplace les interactions internes par des actions publiques et des assertions observables. Les tests de contrat technique sont séparés ; la référence historique est strictement décroissante. Voir le [relais dédié](docs/typescript-migration/lots/SESSION-2026-12-20-tests-utilisateur.md).

## Exception temporaire du 22 décembre 2026

Accordée par Franky pour employer un surplus de tokens, **du 22 décembre au soir au 23 décembre à 6 h**. Ensuite, la règle normale reprend : aucune conversion avant la validation de G0 à G5.

- **Permis :** convertir en TypeScript les modules simples (calculs, modèles, contrats) sans accès au DOM, sur des branches non publiées `quality/agent-ts-*-20261222`.
- **Interdit :** publier ces conversions, convertir un écran, changer un comportement, déclarer P02 ouverte.
- **Méthode :** la source `src/browser/*.mts` génère le `.mjs` déjà servi, comme dans l’essai `pilot/typescript-on-release-20261222`. Chaque module exige types stricts, tests, couverture à 100 % et preuve d’équivalence avec le fichier d’origine.
- **Après G0 à G5 :** rejouer chaque lot sur la révision commune, refaire ses preuves, puis publier par petits lots. Un module dont l’original a changé entre-temps est à reconvertir.
- **Reprise par Codex, Claude ou Antigravity :** lire le [guide de conversion](docs/typescript-migration/guide-conversion-module.md), puis les registres `TS-*-modules-2026-12-22.md` sur ces branches. Une branche sans registre est à considérer comme non vérifiée. Le lot B (16 modules, `cf0e703d`) a passé une relecture indépendante sans différence de comportement.

## Relais avant épuisement des tokens

Appliquer le [protocole écrit](docs/typescript-migration/handover.md) à **10 %, 5 % et 3 % du budget restant** : premier relais complet, actualisation avec gel des modifications, puis sauvegarde finale et restitution. Il doit couvrir tous les changements réalisés et tout le reste à faire. Sans compteur fiable, écrire des checkpoints préventifs fréquents et noter cette limite ; ne jamais attendre une coupure ni inventer un pourcentage. Cette règle vaut pour chaque LLM et client, y compris Antigravity.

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

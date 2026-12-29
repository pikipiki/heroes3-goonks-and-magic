# Consignes de travail pour Heroes Goonk

## Point d’entrée commun et relais TypeScript

À chaque nouvelle session et après reprise de contexte, lire `MIGRATION_TYPESCRIPT.md` à la racine du dépôt avant de travailler. Ce fichier centralise la progression et mène au plan et au dernier relais pour ChatGPT/Codex, Claude, Gemini, Antigravity et Cursor. Vérifier le checkout et les validations consignées avant toute reprise ; actualiser ce même point d’entrée et la fiche du lot à chaque relais de migration. Ne pas commencer la migration lors d’une demande sans rapport avec celle-ci. Les règles ci-dessous et les `AGENTS.md` du périmètre restent applicables.

Les exigences complémentaires sont dans `docs/typescript-migration/quality-gates.md` : référence `goonk-country`, skill Google Modern Web Guidance, conventions Google/Airbnb adaptées, Vitest, Storybook, Playwright, Netlify et Graphify. Ne pas commencer la conversion ou la refonte avant les portes de couverture totale et de non-régression visuelle prévues par ce plan. Ne pas introduire de `useEffect` applicatif ; son interdiction doit devenir bloquante dans ESLint, sans contournement par alias ou hook maison. Démonter les éléments inutiles quand possible au lieu d'empiler des couches de masquage, sous le contrôle du propriétaire React ou natif du nœud. Le backend Node suit un DDD ciblé avec ports et adaptateurs ; ne pas réécrire implicitement le moteur C++.

Relais écrit obligatoire avant épuisement des tokens, pour tout assistant : à 10 % restants, enregistrer tous les changements et le reste à faire ; à 5 %, actualiser et figer les changements fonctionnels ; à 3 %, sauvegarder et relire le relais final puis rendre la main. Suivre `docs/typescript-migration/handover.md` et mettre à jour le même point d’entrée. Si le compteur n’est pas exposé, écrire des checkpoints préventifs fréquents selon ce protocole, sans inventer un pourcentage ni attendre la coupure. Une règle de prompt ne constitue pas un détecteur automatique universel.

Avant chaque commit, ajouter au commit la mise à jour de `MIGRATION_TYPESCRIPT.md` et de la fiche « Dernier relais » qu’il référence. Documenter le delta, les validations, le reste à faire et la prochaine action. Pour un travail hors migration, utiliser une fiche de session selon le protocole et conserver les positions des lots. Le hook installé par `node scripts/install-ui-hook.mts` vérifie les fichiers indexés.

TypeScript utilise `strict: true`. Les projets du jeu héritent de `tsconfig.strict.json` et le relais reprend le même réglage dans sa configuration. Interdire `any` explicite ou implicite, les casts `as Type` et `<Type>valeur`, les assertions `as const` et l’assertion non nulle `!`. Pour les entrées externes, partir de `unknown`, valider à l’exécution et laisser le compilateur affiner le type. Utiliser une annotation ou `satisfies` pour vérifier une valeur connue. Un ternaire n’a qu’un seul niveau : ESLint refuse un ternaire placé dans un autre dans tout fichier TypeScript. Utiliser alors un `if`, une fonction ou une variable nommée.

Ne pas ajouter de HTML écrit en texte dans l’interface (`renderMarkup`, `innerHTML`, `insertAdjacentHTML`, `dangerouslySetInnerHTML`). Le linter compte ces écritures par fichier et leur nombre ne peut que baisser, jusqu’à zéro à la fin de P06.

Ne pas écrire de valeur en dur dans une fonction. Déclarer une constante nommée en haut du module, ou la placer dans un module de réglages partagé quand plusieurs modules l’utilisent. Une valeur qui dépend de l’environnement ou que Franky doit pouvoir ajuster (adresse, délai, limite, mode) est un réglage passé en paramètre, avec une valeur par défaut. `pnpm run lint` compte les nombres autres que 0, 1 et 2 et les adresses web dans les fonctions des sources TypeScript. Un nouveau fichier part de zéro et la référence `tests/quality/hard-coded-value-baseline.json` ne peut que baisser. Les ordres du moteur passent par une fonction ou une constante nommée, jamais par leur numéro.

Interdire `setTimeout` dans les nouvelles sources applicatives et les scripts. Le lint couvre aussi les alias, réexports et propriétés calculées résolubles. Réduire les usages hérités un par un sous tests. Préférer un événement de fin, un acquittement du moteur ou un état d’attente explicite selon le besoin.

Dans les tests JS/TS et les parcours navigateur, interdire les attentes fixes (`waitForTimeout`, `setTimeout` et les auxiliaires `wait`, `sleep`, `delay` à durée numérique). Enchaîner dès la fin observable de l’action précédente avec les promesses, événements, acquittements, assertions réessayées et conditions d’état. Les délais maximums de sécurité et les horloges simulées déterministes restent autorisés. ESLint interdit toute nouvelle occurrence ; la référence historique est à réduire sans supprimer les assertions ni rendre les tests instables.

Les tests de comportement UI suivent les recommandations officielles Testing Library et Playwright via `tests/quality/test-interaction-policy.mjs`. Utiliser les requêtes accessibles, `userEvent`, les locators et assertions réessayées. Interdire les nouveaux `evaluate`/`evaluateHandle`/`$eval`/`$$eval`, accès DOM directs, événements synthétiques, locators CSS/XPath bruts, clics forcés et actions navigateur non attendues dans les périmètres lintés. Les tests de contrat technique du moteur ou de fixtures demandent une frontière explicite et une justification revue, jamais une dispense globale ni une preuve E2E fondée sur une mutation interne. Les occurrences historiques sont recensées par règle ; aucune nouvelle dette autorisée.

Le propriétaire donne son accord permanent pour publier les modifications vérifiées de Heroes Goonk sur GitHub Pages. Terminer chaque lot vérifié par un commit et un push vers `origin/main`, sans redemander son accord. Vérifier le résultat du workflow Pages. Si un contrôle échoue, diagnostiquer et corriger la cause, puis relancer la publication.

GitHub Pages est la seule cible de publication et de suivi pour ce chantier. Le propriétaire a suspendu les déploiements Netlify pour préserver son quota. Toute reprise d’un déploiement Netlify nécessite sa demande explicite.

Les comparaisons visuelles de `pages.yml` prennent pour référence le dernier déploiement GitHub Pages réussi ; ne jamais épingler de SHA de référence. Un changement visuel voulu se déclare dans le message du commit par une ligne `Visual-change: <suite>` qui nomme chaque suite ; `all` est refusé et toute suite non déclarée qui change bloque. Le comparateur tolère l’anticrénelage et au plus 32 pixels isolés par écran (groupes de 4 au plus) ; ne pas relever ces seuils. `tests/quality/ci-linux.sh` reproduit les comparaisons dans l’image Linux de la CI. Lire [le guide des comparaisons visuelles](docs/visual-comparisons.md) avant de corriger un écart de pixels.

Ne pas inclure de code de diagnostic temporaire dans les versions publiées. Le propriétaire a explicitement demandé d’intégrer les données du jeu pour ce déploiement de test. Elles sont versionnées dans `game-data/` par morceaux vérifiés ; ne jamais ajouter les sauvegardes, paramètres locaux ou identifiants.

Pour les changements du moteur, suivre également `work/vcmi-wasm/AGENTS.md` et vérifier la compilation WebAssembly en natif, sans Docker : `bash scripts/wasm-native/setup.sh` une fois, puis `bash scripts/wasm-native/build-engine.sh` (`-j4`, repli automatique en `-j2` si la mémoire libre passe sous 15 %). Une seule compilation lourde à la fois.

Pour les écrans mobiles et iPad en paysage, privilégier une colonne de commandes à droite (titre et fermeture inclus) lorsqu'un en-tête réduit trop la hauteur du contenu. Ne pas dupliquer les boutons « Retour » ; la croix ferme le panneau et la navigation reste dans la zone d’actions ; permettre le défilement vertical des panneaux dont le contenu ne tient pas, sans désactiver ce geste sur un ancêtre.

## Copies temporaires de contrôle sur le Mac

Créer les copies destinées uniquement à un contrôle avec `node tests/quality/local-check-workspace.mts <révision> -- <commande> [arguments]`. Le lanceur vérifie l’espace libre avant la création et retire sa copie propre après la commande, même en cas d’échec. Une copie avec des changements, un nouveau commit ou un processus encore actif est conservée et son chemin est affiché.

Garder les branches de travail et les preuves à conserver hors des copies de contrôle. Pour libérer un ancien checkout de préparation, vérifier son périmètre et son état Git avant de réduire les fichiers suivis matérialisés avec la sélection sparse. Ne pas supprimer d’autres dossiers temporaires par leur préfixe.

## Docker Desktop et workers Claude

Quand un lot utilise Docker sur le Mac, appliquer le [skill de fermeture](.agents/skills/release-docker-desktop/SKILL.md) dès que le dernier contrôle Docker est terminé. Fermer Docker Desktop automatiquement s’il est inoccupé pour rendre les ressources aux workers Claude. Garder l’application ouverte lorsqu’un autre projet ou une autre session utilise le moteur.

## Commentaires et décisions

Le périmètre JS/TS suit `docs/typescript-migration/comment-policy.md` et l’ADR 0001 : audit Tautology/Excuse/Stale/Decision Record, nettoyage progressif sous tests, décisions en ADR et contournements suivis par issues. Le skill canonique est `.agents/skills/delete-comment/SKILL.md`, invoqué via `/delete-comment` ou `$delete-comment` selon le client. Le contrôle `node scripts/check-comments.mjs check` refuse les nouveaux commentaires et une référence non réduite après suppression ; la CI vérifie aussi la décroissance de la référence. Préserver les obligations légales, directives et annotations réellement utilisées ; ne pas effacer de commentaire mécaniquement ni modifier les preuves pour faire passer le contrôle. Le C++ ERA (`work/vcmi-wasm/lib/era`, `server/era`, `test/era`) suit la même politique avec `node scripts/check-cpp-comments.mjs check` et sa référence `docs/typescript-migration/cpp-comment-baseline.json`.

## Taille et nommage des sources

Limiter les nouveaux fichiers et fonctions à 300 et 80 lignes utiles et découper par composant ou responsabilité. Choisir des noms explicites pour les données et leurs variantes. Donner au moins trois caractères à chaque variable et paramètre, y compris en déstructuration, et quatre dans les sources TypeScript. Les clés des contrats gardent leur orthographe. Lancer `npm --prefix tests/quality run lint` après l’installation du package de tests. Réduire les suppressions ESLint historiques lors des corrections de dette.

Organiser le frontend React comme `goonk-country/src` avec `src/components` (présentation, dumb), `src/containers` (logique applicative, smart), `src/pages` (assemblage des écrans), `src/hooks`, `src/i18n`, `src/providers` et `src/utils`. Le [plan de migration](docs/typescript-migration/plan.md#arborescence-du-frontend-react) définit le rôle de chaque dossier et prévoit la suppression de `src/ui` à la fin de P05.

Le nom de chaque composant de logique dans `src/containers/` se termine par `Container`, par exemple `RecruitmentContainer.tsx`.

Colocaliser chaque composant React TypeScript avec ses styles, stories et tests dans un dossier portant son nom. Utiliser par exemple `src/components/recruitment/RecruitmentCard/RecruitmentCard.tsx`, `RecruitmentCard.types.ts`, `RecruitmentCard.css`, `RecruitmentCard.stories.tsx` et `RecruitmentCard.test.tsx`. Le composant importe sa feuille locale. Nommer les classes CSS créées ou renommées pendant la migration selon BEM (`block__element--modifier`). Storybook découvre les stories dans `src/components` et `src/containers`. Le thème MUI, les tokens, les styles partagés et la configuration Storybook restent communs.

### Règles d’écriture vérifiées par le linter

Ces règles valent pour les sources TypeScript de `src/` et de `tests/quality/`. Elles bloquent le nouveau code. L’ancien code garde une référence, `tests/quality/writing-rule-baseline.json`, qui ne peut que baisser.

- **Textes affichés** : ils sont dans `src/i18n/fr.json` et `src/i18n/en.json`, jamais dans le code. Un composant demande un texte par sa clé.
- **Accolades** : tout `if`, `else`, `for` ou `while` a ses accolades. Prettier fixe la mise en forme.
- **Imports** : les `import type` sont séparés et regroupés après les autres imports.
- **Types de retour** : chaque fonction déclarée écrit le sien.
- **Noms** : composant React, classe, type et interface en `PascalCase` ; fonction en `camelCase` ; hook en `use` suivi de `PascalCase` ; constante globale immuable en `UPPER_SNAKE_CASE`.
- **Lignes vides** : une ligne vide après un bloc `if`, `for`, `while`, `switch`, `try` ou une classe, avant et après chaque fonction, et avant un `return` qui suit une autre instruction. Les constantes qui se suivent restent collées. Dans un test, une ligne vide sépare les constantes, les actions et les `expect` ; les `expect` qui se suivent restent collés.
- **Fonctions** : une fonction nommée se déclare avec `function`, comme le recommande Google. Une constante fléchée reste permise si elle porte une annotation de type.
- **Objets** : aucune fonction définie dans la valeur d’un objet, ni dans un `return { … }`. Déclarer la fonction avant, puis donner son nom à l’objet.
- **Noms parlants** : au moins quatre lettres pour chaque variable et paramètre, y compris en déstructuration. `data`, `info`, `item`, `stuff` et `temp` sont refusés.
- **Lisibilité** : une étape intermédiaire porte un nom qui dit ce qu’elle contient dans le jeu. Au plus deux étapes de collection dans une expression (`map`, `filter`, `reduce`, `new Set`, `Object.entries`, `[...liste]`), et une seule dans un `return`. Un `return` mélange au plus deux groupes de conditions. Au plus deux fonctions l’une dans l’autre en argument, hors tests.
- **Objets renvoyés** : `return { size, underground }`. Un calcul, un appel, un ternaire ou un texte à trous passe d’abord dans une constante nommée.
- **Conditions nommées** : dans un ternaire, plusieurs conditions passent d’abord dans une constante, par exemple `const isKnownSize = size !== undefined && KNOWN_SIZES.includes(size)`. Un `if`, un argument ou un affichage en porte au plus deux.
- **Conditions explicites** : `filter((unit) => unit !== null)` et non `filter(Boolean)`. Pas de `!!valeur`. Demander directement à un `Set` avec `has()`.
- **Pas de détour pour le linter** : ne pas créer une fonction ou un type qui ne sert qu’à faire passer une règle. Le but est un code facile à lire, pas un code court. Ce point se vérifie à la relecture.
- **Fonctions dans une fonction** : une fonction interne qui calcule une valeur sort de la fonction qui l’entoure et reçoit ce qu’elle lit, par exemple `isWaiting(players, choice)`. Elle reste à l’intérieur si elle dépend d’un paramètre de cette fonction, change son état, agit dessus sans rien renvoyer, lit plus de deux de ses valeurs ou est donnée à un autre module.
- **Propriétés vides** : un repère s’écrit seul, `data-compact-title`, jamais `data-compact-title=""`. Une propriété sans valeur est absente ou `undefined`, pas `''`. Exceptions : `alt=""` pour une image décorative et `value` pour un champ vide.
- **Types d’un module** : dans son fichier `.types.mts` ou `.types.ts`, à côté du module, par exemple `campaign-pictures.types.mts`. Seul un type lu depuis une valeur avec `typeof`, comme celui d’un schéma Zod, peut rester avec elle.
- **Types d’un composant** : dans un fichier `Composant.types.ts` à côté du composant, jamais dans le `.tsx`. Un `.types.ts` ne contient que des types.

- **Tests d’un composant React** : `render()` et `screen` de `@testing-library/react`, `userEvent.setup()` de `@testing-library/user-event`, et les assertions de `jest-dom` comme `toBeInTheDocument()`. Chercher d’abord par rôle et par nom. Écrire `within(menu)` là où la requête est lue, sans fonction qui ne fait que le renvoyer. Ne pas importer `src/main.tsx`, `react-dom/client` ni un montage maison, et ne pas créer d’élément à la main : ESLint le refuse.
- **Stories** : `Meta` et `StoryObj` de `@storybook/react-vite` donnent les types, sans interface écrite à la main. Une story nomme les propriétés qu’elle lit, par exemple `({ args: { onChoose }, canvas, userEvent })`, et ne reçoit jamais `args` entier : ESLint le refuse.

Les règles de lignes vides, de fonctions, d’objets, de noms et de types ont leur propre référence, `tests/quality/code-structure-baseline.json`. Les règles de lisibilité, d’objets renvoyés et de conditions valent aussi pour les scripts, les tests et le JavaScript encore écrit à la main. Leur référence est `tests/quality/readability-baseline.json`. Les fichiers produits dans `web/` ne sont pas contrôlés : relire leur source `.mts`.

**Aucun nouveau JavaScript écrit à la main.** Tout nouveau fichier est en TypeScript : code du jeu, tests, outils et parcours de navigateur. Le linter refuse un nouveau `.mjs`, `.js`, `.cjs` ou `.jsx`. Il compte les anciens par dossier dans `tests/quality/handwritten-javascript-baseline.json`, et ce nombre ne peut que baisser. Seule exception : les `.mjs` que la construction produit à partir de `src/browser` et de `src/scripts`, car le navigateur ne lit que du JavaScript. Node 22.18 et plus lance directement un outil `.mts` ; ses types se vérifient avec `tsconfig.quality.json`.

Appliquer aussi SOLID avec mesure : une responsabilité par module, et des dépendances reçues par les propriétés ou les paramètres. Ne pas ajouter de classe ni d’interface seulement pour suivre le principe. Ce point se vérifie à la relecture.

## Bibliothèque UI obligatoire

Avant toute modification d’interface, lire `docs/ui-components.md`. Réutiliser les vrais composants MUI de `src/components/material/components.mts`, le thème unique `src/styles/theme.mts` et, pour les fabriques natives existantes, `web/ui/material-components.mjs`. Toute nouvelle interface, tout nouveau bouton, menu, sélecteur, en-tête ou zone d’actions doit être composé à partir de cette bibliothèque. Si un composant manque, l’ajouter à la bibliothèque puis le réutiliser ; ne pas dupliquer le HTML/CSS d’un écran existant.

Appliquer les règles de Material Design 3 à la structure, aux états et à l’accessibilité, avec le thème Heroes III et des boutons rectangulaires à angles droits (aucun bouton en pilule). Ne jamais animer dimensions, positions ou tailles de police. Ne jamais utiliser `!important` dans le CSS ni dans les styles de thème (`src/styles/theme.mts`, `web/**/*.css`, `src/**/*.css`) ; gérer la priorité exclusivement par l’ordre des `@layer` (`tokens`, `mui`, `components`, `legacy-*`, `screen-layouts`, `ui-composition`) et la spécificité. Ne pas mettre de styles inline (`style="..."` ou `element.style`) dans le JS/HTML ; utiliser des classes CSS propres (convention BEM `block__element--modifier` pour les nouvelles classes) ou les propriétés des composants MUI. Les titres et libellés utilisent les rôles du thème commun ; `web/ui/tokens.css` est généré par `npm run build:ui`. Ne pas recréer des imitations CSS des composants fournis par MUI. Comparer les mêmes écrans avant/après, avec les mêmes données et dimensions, avant publication. En portrait : titre + croix en haut, actions globales en bas, et les modales ne recouvrent jamais `.mobile-top` (menu, ressources, calendrier) ni ne dupliquent ces informations dans leur en-tête. En paysage mobile : titre + croix et actions à droite. Aucun bouton « Retour » dans un en-tête. Ne jamais couper un mot en français ou en anglais : retours uniquement entre les mots, sans césure ni `overflow-wrap:anywhere`. Les contrôles contextuels restent près de leur contenu ; les actions secondaires nombreuses passent dans « Plus ».

Ne jamais masquer un élément inutile à l’arrache avec `hidden` ou `display: none` en CSS : supprimer ou ne pas rendre l’élément directement à sa source.

Installer et conserver le hook par `node scripts/install-ui-hook.mts`, après `npm ci --prefix tests/quality --ignore-scripts`. Le pré-commit vérifie le relais, les composants UI, ESLint et Prettier. Les contrôles de code lisent les fichiers indexés par Git. Prettier exige le format de `goonk-country` pour les nouveaux fichiers JS, TS, JSX, TSX et CSS et le maintient sur les fichiers déjà conformes. Après formatage, indexer de nouveau le fichier. Le hook ne dispense pas de vérifier les interactions et les deux orientations/langues. Ne jamais désactiver le hook pour publier une duplication de composants.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- When graphify-out/graph.json exists, run `graphify query "<question>"` before your first grep, search or source-file read for a codebase question, and put this rule in every subagent prompt that explores code. Read raw files only for lines the graph or an earlier read already located. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. When the answer is under a Markdown heading, `graphify section "<heading>"` prints that section's text, so the .md need not be opened. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
- A committed graphify-out/graph.json is rewritten whole on every build, so a large diff to it in a pull request is expected. Do not flag it as churn or suggest skipping the graph rebuild or its hooks.

### Utilisation dans Heroes Goonk / WoG

- Graphify est installé avec `pipx install graphifyy` ; le CLI est `graphify` (au besoin `/Users/sevenone./.local/bin/graphify`). La compétence projet est dans `.codex/skills/graphify/SKILL.md`.
- Le cache persistant `graphify-out/` reste local et ignoré par Git. Ne pas le publier, ni le lire en entier. `.graphifyignore` exclut les données binaires, les sorties et les audits générés.
- Sur un nouveau poste seulement, initialiser avec `graphify extract . --code-only --max-workers 4`. Ici, réutiliser l’index existant ; après des modifications ou un pull, lancer `graphify update .`, sans `--force`. Les hooks Git locaux maintiennent aussi l’index après commit, checkout, merge et rebase.
- Pour le port WoG, commencer par une question précise ou un symbole : `graphify query "SourceCampaignProcessor::beginTurn"`, `graphify explain "SourceCampaignProcessor.cpp"`, puis lire les lignes utiles. Les requêtes sont bornées par `.graphifyrc`.
- L’index AST sert à naviguer, pas à prouver la conformité ERA. Les macros C++ peuvent être partiellement comprises ; les formats non pris en charge, notamment les scripts ERM et les documents non indexés, nécessitent une lecture ou recherche ciblée. En cas de réponse absente/incomplète, cette recherche ciblée est autorisée ; ne pas relancer une analyse globale du dépôt.

### Référence visuelle de la refonte MUI

La référence demandée par le propriétaire est l’interface **avant les composants**, au commit `7e7633ea31754d40959fa16eceb2ac69b747164f`, et non le HEAD déjà refactorisé. Conserver les dimensions des personnages, les cadrages, les icônes et les éléments d’information. Corriger directement les chevauchements et incohérences, sans demander une validation intermédiaire pour chaque ajustement. La typographie et les finitions partagées sont définies dans `src/styles/control-finish.mts` et `src/styles/theme.mts` ; les feuilles d’écran consomment les tokens générés. Ne pas redéfinir une taille de police fixe dans un écran.

Les adaptateurs natifs utilisent `renderMarkup`, `createUIElement` et `createUIField` de `web/ui/material-components.mjs`. Ils produisent les vrais contrôles MUI tout en conservant les commandes du moteur. Les shells natifs, champs sources des sélecteurs et canvas sont des frontières d’adaptation ; ne pas remplacer le rendu animé par les illustrations fixes du catalogue. Les mutations natives de `disabled`, `value`, `checked`, `min` et `max` doivent rester fonctionnelles après la migration.

Pour les comparaisons : `UI_COMPARE_BASELINE=1 UI_COMPARE_REF=7e7633ea31754d40959fa16eceb2ac69b747164f node work/browser-tests/material-screen-matrix-e2e.mjs`. Utiliser `UI_CAPTURE_ALL=1`, `UI_CAPTURE_DIR` et `UI_REPORT_PREFIX` pour isoler les artefacts de chaque exécution. `material-real-prototypes-e2e.mjs` capture le vrai moteur avec `REAL_UI_REF` pour la référence, puis sans cette variable pour la version modifiée. Les poses animées peuvent différer : comparer aussi les dimensions des surfaces de personnages, avec une tolérance d’arrondi de deux pixels. Garder les captures hors de Git et hors du jeu publié. `node scripts/build-ui-review.mjs` construit la revue avant/après locale à partir des captures vérifiées.

Dernière consigne visuelle du propriétaire : une **seule bordure dorée de 1 px** sur les boutons et cartes, sans biseau ni traits intérieurs. Conserver seulement une ombre extérieure discrète et les animations MUI. Les textes de tous les boutons (y compris leurs enfants et états) sont en graisse normale `400`, jamais en gras. Les panneaux de carte, y compris la variante `HeroesPanel ornate`, suivent cette bordure fine ; un cadre de fenêtre native ne doit pas être confondu avec une carte.

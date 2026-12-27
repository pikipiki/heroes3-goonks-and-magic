# Exigences de qualité avant la migration

Ces exigences complètent le [plan](plan.md) à la demande du propriétaire le 3 décembre 2026. Elles sont des conditions de passage, pas des contrôles déjà installés. Aucun fichier applicatif ne passe en TypeScript avant validation de P01 et des portes ci-dessous. Le statut courant reste dans [le point d’entrée](../../MIGRATION_TYPESCRIPT.md).

## Référence Google et conventions communes

La référence Google demandée est [Modern Web Guidance](https://developer.chrome.com/docs/modern-web-guidance/guides). Le [skill officiel](https://github.com/GoogleChrome/modern-web-guidance/blob/9eb7c2884b645e85d6da1731fcaa96f5146f01a6/skills/modern-web-guidance/SKILL.md) est référencé à `9eb7c2884b645e85d6da1731fcaa96f5146f01a6`. Le CLI vérifié le 5 décembre 2026 est `modern-web-guidance@1.0.3`, avec l’identifiant de skill `2026_11_26-0b45137d`. Le point d’entrée commun donne cette référence à chaque assistant. L’exécution a été vérifiée depuis Codex. L’ouverture depuis Claude, Gemini, Antigravity et Cursor reste à constater dans leurs clients respectifs.

Pour un changement UI ou de logique navigateur, consulter le skill puis rechercher et lire les guides correspondant au besoin avant de choisir une solution. Pour ce travail documentaire, les guides JS, architecture CSS et adaptation au format ont été consultés. Le skill ne s’applique pas à la conception DDD serveur ou au simple paramétrage TypeScript. Les règles Modern Web Guidance sont adaptées au support navigateur du projet et aux vrais composants MUI : pas de remplacement des composants de la bibliothèque, d’animation des dimensions ou de cast `any` généralisé pour suivre un exemple récent. Les règles explicites du propriétaire et du dépôt restent prioritaires.

Le choix de grille du salon suit le guide `css-layout`. Le cas vérifié utilise `npx -y modern-web-guidance@1.0.3 search 'adapt responsive card grid' --skill-version 2026_11_26-0b45137d`, puis `npx -y modern-web-guidance@1.0.3 retrieve 'css-layout,form-factor-adaptation,css'`. Les contrôles existants restent dans leurs couches CSS et la grille ajuste le nombre de colonnes à la largeur du contenu en paysage.

Compléter avec le [guide TypeScript Google](https://google.github.io/styleguide/tsguide.html), les [revues Google](https://google.github.io/eng-practices/review/reviewer/) et les [bonnes pratiques Airbnb](https://github.com/airbnb/javascript). Résoudre les conflits une fois dans une configuration locale explicite : sécurité de types et lisibilité, conventions JS/React, puis formatage Prettier. Les règles du propriétaire, MUI et les frontières natives passent avant les exemples génériques des guides.

Reprendre de `goonk-country` : configurations app/tests/Node/Storybook séparées, mode strict, ESLint avec analyse des types, Prettier, fonctions et modules cohérents, limites de 300 lignes utiles par fichier et 80 par fonction. Les sorties générées et tiers ont une justification séparée, sans exception couvrant un dossier applicatif entier. Le nommage doit être parlant. Le contrôle de trois caractères s’applique aux liaisons locales et préserve les clés des contrats natifs.

Le format de référence observé est : guillemets simples, pas de point-virgule ajouté par Prettier, virgules finales et largeur 80. Cette décision de formatage prime sur les détails contradictoires des guides Google/Airbnb ; les règles sémantiques restent actives. Ne pas reformater tous les fichiers historiques dans le commit qui installe les outils. Les règles Airbnb doivent être adaptées à l’ESLint et au TypeScript retenus : ne pas forcer une ancienne configuration ou des peer dependencies incompatibles.

Prettier 3.9.10 applique `prettier.config.mjs`. Exécuter `npm --prefix tests/quality run lint:staged` et `npm --prefix tests/quality run check:format` pour reproduire le contrôle pré-commit sur l’index. Un fichier JS, TS, JSX, TSX ou CSS nouveau doit être formaté. Dès qu’un fichier historique a été formaté, le contrôle maintient sa conformité. Pour formater un fichier précis, lancer `tests/quality/node_modules/.bin/prettier --write chemin` puis l’indexer. La CI applique la même règle entre les commits d’un push. ESLint vérifie la croissance du cliquet de suppressions avant d’accepter les diagnostics hérités.

## Socle technique commun

| Outil | Usage dans Heroes Goonk | Précaution |
| --- | --- | --- |
| TypeScript strict | Contrats et sources migrées, environnements séparés | Conserver ESM, URL publiques, types du bridge et compatibilité Node/navigateurs |
| ESLint et Prettier | Règles Google/Airbnb adaptées, contrôles locaux spécifiques et zéro avertissement sur le périmètre accepté | Inventaire initial des violations ; aucun contournement global |
| Vitest et couverture V8 | Tests JS existant avant conversion, puis tests TS ; projets Node, DOM et navigateur distincts | Importer et mesurer aussi les fichiers sans test ; conserver les tests Node natifs pendant la transition |
| Testing Library | Comportement des composants, accessibilité et démontage | Tester l’absence du DOM, pas uniquement l’invisibilité |
| Storybook et intégration Vitest | Catalogue des vrais composants MUI et états d’écrans | Une story n’est pas une preuve d’exécution du moteur |
| Playwright | Parcours et comparaisons visuelles Chromium/WebKit, FR/EN et formats mobiles | Garder les contrôles du vrai moteur et les paramètres de capture stables |
| GitHub Pages | Build frontal, parcours du paquet et contrôle de publication | Vérifier CSP, COOP/COEP dans le paquet servi et préserver workers, cache et données publiques |
| Graphify | Dépendances et recherche avant chaque lot, mise à jour après changement | Ne pas confondre le graphe avec une preuve de conformité ou de couverture |

Vite peut servir Storybook et Vitest comme dans la référence ; son adoption pour le jeu entier dépend du pilote et de la préservation des artefacts WASM/ESM. La demande de même technologie ne justifie pas une rupture des URL ou du moteur. Netlify ne remplace pas automatiquement le service Node persistant sur Render : WebSockets, processus VCMI et checkpoints ont un cycle de vie distinct.

Les versions installées dans `goonk-country` incluent des versions alpha/canary. Reprendre les outils et principes, pas ces versions aveuglément. Vérifier la compatibilité puis fixer les versions exactes et le lockfile dans P01. Le poste courant utilise Node 22.11.0, alors que la référence demande au moins 22.12.0 : résoudre cet écart avant installation, sans conclure que les versions récentes fonctionneront sur le poste actuel.

### Taille des modules et nommage

Respecter 300 lignes utiles par fichier et 80 par fonction. Découper par composant, responsabilité ou contrat. Choisir des noms qui rendent le rôle des données reconnaissable, par exemple `upgradedCreature` et `baseCreature`, `viewportWidth` et `canvasWidth`. Chaque variable et chaque paramètre comporte au moins trois caractères. Cette règle couvre aussi les liaisons courtes d’une déstructuration. Les clés des objets et champs du moteur gardent leur orthographe, par exemple `const {id: heroId} = hero`.

Appliquer l’[arborescence de goonk-country](plan.md#arborescence-du-frontend-react) sous `src` avec `components` (présentation, dumb), `containers` (logique applicative, smart), `pages` (assemblage des écrans), `hooks`, `i18n`, `providers` et `utils`. Vérifier que chaque composant de logique dans `src/containers/` porte le suffixe `Container`. Regrouper le composant, son CSS spécifique, ses stories Storybook et ses tests dans un dossier au nom du composant. Le nom de base des fichiers est commun, par exemple `RecruitmentCard.tsx`, `RecruitmentCard.css`, `RecruitmentCard.stories.tsx` et `RecruitmentCard.test.tsx`. La feuille est importée par le composant, utilise les tokens et respecte l’ordre des couches. Vérifier la convention BEM (`block__element--modifier`) pour les classes CSS créées ou renommées. Storybook découvre les stories colocalisées dans `src/components` et `src/containers`. Les thèmes, tokens, styles partagés et réglages Storybook restent au niveau commun. À P05, vérifier le chargement de la feuille et la découverte de la story depuis au moins un composant du pilote.

Le [lot P01-01a](lots/P01-01a.md) installe le lint ESLint sur les sources suivies des zones `src`, `web`, `scripts`, `tests`, `work/browser-tests` et `docs/design-prototypes`. La CI applique les limites, le minimum de trois caractères en JS et en TS et le contrôle de croissance des suppressions historiques. Ces suppressions enregistrent les violations déjà présentes par fichier et par règle. Une modification dans un fichier déjà signalé appelle une revue de sa taille et de ses responsabilités même si le nombre d’erreurs reste identique.

### Contrats TypeScript

`tsconfig.strict.json` active `strict: true`. Le test du socle exécute le compilateur avec ce réglage et vérifie le rejet d’un paramètre implicitement `any` et d’un `null` incompatible. Chaque futur projet TypeScript du jeu hérite de cette configuration de base. Le backend reprend ce réglage dans son dépôt. Le contrôle `tsc --noEmit` des sources applicatives entre dans la CI à P02.

ESLint interdit déjà `any` explicite et les assertions et casts `as Type`, `<Type>valeur`, `as const` et `!` dans les fichiers TypeScript. La règle est vérifiée aussi pour les doubles casts via `unknown`, les annotations génériques et le JSX. Les entrées externes passent par `unknown` et une validation à l’exécution. Les annotations, les unions discriminées et `satisfies` permettent de préserver les contrats. Compléter ce contrôle à P02 par des règles typées pour empêcher la propagation du `any` provenant d’une API tierce.

## G0 Périmètre et outillage reproductibles

Créer P01-01 : classer l’inventaire et établir la matrice des règles, environnements, responsabilités, exclusions et parcours. Ajouter le backend Node du dépôt `heroes-goonk-relay` à son propre inventaire et noter son SHA ; ne pas le dissimuler dans le total frontal de 1 500 entrées. Conserver les preuves historiques et exclure les traductions XML Qt du compilateur.

Installer les outils de qualité pour analyser et tester le code JavaScript existant sans convertir de source applicative. Définir les commandes futures de lint, formatage, architecture, tests, couverture, Storybook et comparaison visuelle ; elles doivent être reproductibles dans la CI et sur un autre poste. Ne pas supprimer l’ancien runner tant que sa découverte et ses assertions n’ont pas leur équivalent.

Sortie G0 : périmètre actif explicite, configurations compatibles, règle Google installée ou accès documenté reproductible aux guides, première mesure de lint et couverture, aucune migration démarrée.

#### Première mesure par périmètre

Depuis la racine du jeu, utiliser une version de Node compatible avec le paquet de tests.

```sh
npm ci
npm ci --prefix tests/quality --ignore-scripts
npm --prefix tests/quality run baseline
npm --prefix tests/quality run baseline -- relay /chemin/vers/heroes-goonk-relay
npm --prefix tests/quality run coverage
```

Le quatrième appel attend un checkout du relais avec ses dépendances et un accès aux sockets locales pour `npm test`. À défaut de chemin, il utilise le dépôt voisin. Le runner historique produit quatre rapports dans `tests/quality/coverage-baseline/`. Ils portent sur les fichiers JS, MJS et JSX suivis de `web` et `src`, ceux de `scripts`, les adaptateurs JavaScript du moteur et les modules racine du relais. Les tests sont hors dénominateur. `inventory.json` contient le SHA, l’état des modifications suivies, la version de Node et les chemins attendus. c8 inclut les sources jamais chargées avec des plages synthétiques à zéro. Les totaux d’instructions ou de branches restent préliminaires tant que les modules et leurs sources de génération n’ont pas tous été caractérisés.

Les catalogues générés présents dans ces dossiers sont encore comptés. Finaliser leur qualification ainsi que celle des outils de `work/browser-tests` et des prototypes actifs avant de figer le registre G0. Le rapport Vitest dans `tests/quality/coverage/` applique le seuil par fichier aux modules explicitement couverts. Les deux ensembles de mesures ne sont pas additionnés.

| Fichiers de l’inventaire | Provenance et traitement |
| --- | --- |
| `web/campaign-media-data.mjs`, `web/campaign-movie-data.mjs` | Déclarations générées par `scripts/era-bridge/campaigns/import-media.mjs` et `convert-movies.mjs` à partir des médias de référence. |
| `web/creature-combat-profiles-data.mjs`, `web/goonk-hero-portraits-data.mjs` | Générés par `scripts/build-creature-combat-profiles.mjs` et `scripts/build-goonk-hero-portraits.mjs`. |
| `web/goonk-hd-portraits-data.mjs`, `web/spell-icons-data.mjs` | Générés par `scripts/pack-goonk-hd-portraits.mjs` et `scripts/pack-spell-icons.mjs`. |
| `web/castle-hd-portraits-data.mjs`, `web/faction-hd-portraits-data.mjs` | Les modules construisent les correspondances d’atlas. Ils restent parmi les sources à caractériser. |
| `work/vcmi-wasm/lib/html5/{dialogs,opfs-worker,libopfs}.js` | Adaptateurs actifs. `libopfs.js` provient d’Emscripten et comporte des modifications locales depuis `8e6c2a97`. Les trois fichiers ont un rapport V8 séparé du C++. |
| `work/vcmi-wasm/lib/html5/mini-lz4.js` | Copie de MiniLZ4 avec avis MIT dans l’en-tête, présente depuis l’import initial et sans modification depuis. Hors de la mesure initiale des adaptateurs. |
| Quatre modules sous `outputs/native-evidence` et `outputs/wog-priorities-0.4.147` | Harnais de preuves historiques qui gardent leur révision et leur empreinte. |

Les générateurs et les catalogues restent inclus dans la mesure préliminaire jusqu’à preuve de reproduction. La mesure du pont JavaScript ne couvre pas les corps embarqués sous forme de chaînes s’ils ne sont pas exécutés avec un nom de source stable. Le navigateur devra instrumenter les workers et sources effectivement chargées pour valider G1.

## G1 Couverture totale avant conversion

Créer P01-02 : compléter la suite de caractérisation sur le code actuel. La cible demandée est **100 % des lignes, instructions, fonctions et branches**, globalement et par fichier du code actif first-party JS/JSX à migrer : frontend, adaptateurs, logique métier, scripts actifs et backend Node. Les tests ne sont pas eux-mêmes le dénominateur de couverture ; les fichiers jamais importés doivent tout de même apparaître dans le rapport. Des sous-totaux frontend, scripts et backend restent visibles et ne se compensent pas par une moyenne globale.

Fixer `coverage.include` à partir du registre explicite, employer V8 et produire LCOV, JSON et synthèse texte. Les seuils à 100 % et le contrôle par fichier doivent bloquer la CI. Mesurer aussi la découverte des tests : un runner qui oublie les anciens `.test.mjs` n’améliore pas la couverture. Les tests Node encore nécessaires sont conservés et leurs résultats restent visibles ; l’instrumentation doit agréger réellement les exécutions pertinentes, pas présumer que Vitest les a mesurées.

Les dépendances tierces, binaires et fichiers générés ne sont pas du code applicatif écrit à la main. Chaque exclusion indique le générateur/source contrôlé, la raison et la preuve de reproduction. Aucun code actif difficile à tester ne sort du dénominateur sans une décision explicite du propriétaire. Ne pas employer `coverage ignore`, des tests sans assertions utiles, des mocks qui remplacent la logique à tester ou des seuils abaissés pour obtenir 100 %.

Dans les tests unitaires, simuler le transport HTTP à sa frontière. Un faux `fetch` ou client de stockage peut résoudre une réponse, rejeter une erreur réseau ou laisser le test décider quand la promesse se résout. Exercer le traitement réel de ces résultats et vérifier les appels attendus. Les deux projets Vitest installent un faux `fetch` par défaut. Les catalogues facultatifs de démarrage renvoient une réponse 503 en mémoire si le test ne fournit pas son propre scénario. Tout autre appel `fetch` inattendu est rejeté et fait échouer la suite même si le code testé intercepte l’erreur. Pour les deux lecteurs de fichiers hérités qui utilisent `XMLHttpRequest` synchrone, les tests remplacent la classe par une fixture en mémoire qui respecte ce contrat. Les tests d’intégration de transport et les parcours navigateur peuvent utiliser des sockets et des serveurs locaux.

La couverture de code n’énumère pas tous les comportements possibles. La matrice doit couvrir tous les parcours actifs inventoriés, leurs états d’échec, annulation et reprise. Elle se trouve dans [player-journeys.json](player-journeys.json) et `tests/quality/player-journeys.test.mjs` la contrôle. La suite historique réussit avec 1 023 cas sur macOS en incluant les sources WoG et l’archive contenant `zobjcts.txt`. Les sept fichiers natifs ignorés sur cette plateforme ont passé leurs 22 tests ciblés sous Linux avec ASan et UBSan. La suite intégrée sous Linux avec ces mêmes archives donne ensuite 1 030 réussites et aucun saut. Les commandes et preuves datées figurent dans les [relais P01-08](lots/P01-08.md#réactivation-des-tests-era-locaux) et [P01-09](lots/P01-09.md#validation-des-bâtiments-wog-dorigine). G1 reste ouverte pour les branches et cas du périmètre actif sans preuve vérifiée.

Vitest ne mesure pas le moteur C++/WASM. Ses parcours et tests natifs restent obligatoires ; une mesure de couverture native éventuelle utilise une instrumentation adaptée et un rapport distinct. Ne jamais présenter le 100 % JavaScript comme un 100 % du moteur natif. Toute migration/refonte du moteur C++ exige sa propre référence et une décision de périmètre ; elle ne commence pas implicitement avec ce chantier.

Sortie G1 : quatre métriques à 100 % sur chaque périmètre actif JS, suite complète découverte, matrice des parcours et preuve native appropriée, rapports rattachés au SHA et au moteur testés. Si la cible n’est pas atteinte, poursuivre les tests de caractérisation ; ne pas commencer P02.

## G2 Référence visuelle et DOM vérifiée

Créer P01-03 : produire les stories des composants réels, leurs interactions et les écrans de référence avant de changer leur code. Les snapshots sont comparés automatiquement avec Playwright ; les captures simplement présentes sur disque ne constituent pas un test de non-régression.

La matrice comprend FR/EN, portrait et paysage, petites hauteurs, mobile et iPad, Chromium et WebKit, thèmes/états pertinents, cas vides, chargement, erreur, désactivation et contenus longs. Les paramètres exacts, données, polices, DPR, tailles et artefacts sont fixés. Établir la référence fonctionnelle au SHA courant et conserver la référence visuelle obligatoire de `AGENTS.md` ; ne pas régénérer les baselines pour accepter un écart sans l’examiner.

Pour les animations natives, synchroniser ou figer une pose lorsque le moteur le permet ; sinon comparer des surfaces déterministes, leur géométrie, puis vérifier séparément que l’animation joue. Tout masque est borné et motivé ; ne pas masquer les personnages, boutons ou zones à risque pour faire passer l’image. Les tolérances de différence sont définies avant la conversion, avec les fichiers expected/actual/diff inspectables. La tolérance de deux pixels des surfaces de personnages prévue dans `AGENTS.md` reste applicable.

Storybook reste le catalogue des composants existants. Les assertions d’accessibilité et d’interaction complètent les snapshots. Le build empaqueté dans GitHub Actions vérifie les vrais chemins, les politiques et les médias. Les captures sont jointes à des artefacts CI identifiables. Leur commande permet de les régénérer après expiration.

Sortie G2 : baselines stables, comparaisons automatiques bloquantes, tous les écrans actifs inventoriés rattachés à des scénarios ; aucun snapshot manquant n’est considéré comme réussi.

## G3 Interdire useEffect dans le code applicatif

Le [lot P01-04](lots/P01-04.md) ajoute la règle bloquante ESLint `goonk/no-use-effect` aux sources first-party JS/MJS/JSX/TS/MTS/TSX analysées. Elle bloque les imports, alias, réexports, propriétés et clés calculées résolues statiquement, avec des tests valides et invalides. La règle s’applique aux nouveaux fichiers TypeScript qui remplaceront progressivement ces sources. Tout accès dynamique au hook reste interdit par la règle de projet et relève aussi de la revue.

La règle vise le code applicatif du dépôt, pas les internals installés de React ou MUI. Aucun contournement avec un hook maison qui réexporte l’effet. Ne pas remplacer automatiquement `useEffect` par `useLayoutEffect` ou `useInsertionEffect` ; leurs usages existants dans les adaptateurs natifs exigent une revue séparée et des preuves de nécessité. Leurs noms ne constituent pas une autorisation de contourner la politique.

Le [lot P01-08](lots/P01-08.md) applique aussi `goonk/no-set-timeout` aux sources et scripts du jeu. ESLint bloque les nouveaux usages de `setTimeout`, avec une référence initiale des occurrences héritées destinée à décroître. Une transition de jeu doit s’appuyer sur l’événement ou l’état qui l’autorise. Les échéances et reprises réseau existantes demandent des tests avant modification.

La règle `goonk/no-fixed-test-wait` couvre `tests` et `work/browser-tests`, JS et TS. Interdire les pauses arbitraires entre actions ; attendre un état observable, la résolution de la promesse, un événement de fin ou une assertion réessayée. Les timeouts de sécurité et horloges simulées restent autorisés. Le cliquet bloque les nouveaux diagnostics même à nombre constant, sur les lignes modifiées. La dette historique est à réduire par lots vérifiés à distance.

La politique de tests UI du 20 décembre active les deux plugins ESLint officiels, Testing Library React et Playwright, avec avertissements bloquants et règles complémentaires du dépôt. Les parcours utilisateur ne doivent pas exécuter de code arbitraire dans le navigateur, manipuler le DOM ou l’état interne, ni contourner les vérifications d’interactivité. Préférer les rôles accessibles, labels et textes ; les identifiants de test sont un repli explicite lorsque nécessaire. Les preuves techniques de contrats et fixtures sont distinctes des parcours utilisateur. Voir le [relais et les sources officielles](lots/SESSION-2026-12-20-tests-utilisateur.md).

Préférer valeurs dérivées pendant le rendu, gestionnaires d’événements, composants contrôlés, réinitialisation d’identité par `key`, refs avec cycle de nettoyage explicite et `useSyncExternalStore` pour les sources externes. Ni le corps du rendu ni `useMemo` ne doivent recevoir les effets déplacés. Les souscriptions doivent être libérées, y compris lors des remontages et changements de paramètres.

Le lecteur `MediaViewer` remonte maintenant la source avec une clé React. Les tests navigateur vérifient l’état de lecture et les erreurs par source avec le réglage de son conservé. Les `useLayoutEffect` des adaptateurs sont à examiner individuellement. « Pas de useEffect » est la règle du propriétaire.

Sortie G3 : lint bloquant éprouvé sur les variantes d’écriture, usages applicatifs traités, aucun `eslint-disable` global ni régression de cycle de vie. La suppression des effets est un lot JS caractérisé, distinct du renommage TypeScript.

G3 est qualifiée. Le [relevé P01-04 du 5 décembre](lots/P01-04.md#sortie-de-g3-le-5-décembre-2026) rattache le lint, les essais de cycle de vie et les douze mesures avant rendu encore nécessaires au code actuel. La qualification de couverture demeure suivie dans G1.

## G4 Retirer les éléments inutiles plutôt que les masquer

Créer P01-05 : définir la propriété DOM et les exceptions natives, puis contrôler le code par ESLint et les feuilles CSS par Stylelint ou une règle de dépôt équivalente testée. Signaler les nouvelles couches de `display: none`, `hidden` et styles/sx de masquage servant seulement à conserver une interface inactive montée. Ne pas permettre le contournement via `visibility`, opacité ou attribut ARIA.

Le [lot P01-05](lots/P01-05.md) bloque les nouveaux `display: none`, `visibility: hidden` et `content-visibility: hidden` en CSS. La CI compare les sélecteurs, les conditions d’application et le nombre de déclarations au commit précédent, ou au premier état de référence sur un lancement manuel. ESLint vérifie les attributs `hidden` et les propriétés de masquage statiques dans `style` et `sx` des composants React. Le champ fichier attaché à l’action d’import conserve son ouverture native. Le [relais P01-09](lots/P01-09.md#extension-g4-aux-écritures-du-dom-natif) ajoute `goonk/no-hidden-native-ui` dans `web` et `src`. Cette règle relève les écritures de `hidden`, les appels `setAttribute` et `toggleAttribute` correspondants, ainsi que les écritures de style dont la valeur de masquage est résoluble. La règle analyse aussi les déclarations CSS écrites dans `style`, `style.cssText` ou `setAttribute("style", …)` quand leur valeur est résoluble. Les suppressions initiales n’augmentent plus après l’ajout de la règle. Les chaînes de balisage, valeurs calculées à l’exécution et vérifications concrètes de la propriété des nœuds demandent des contrôles complémentaires.

Le [contrôle du balisage](lots/P01-05.md#masquage-dans-le-balisage-natif) couvre à présent les chaînes de HTML résolubles aux appels de rendu et aux écritures directes. Huit diagnostics historiques constituent sa référence initiale. Les expressions dont le contenu ne peut pas être déterminé statiquement nécessitent encore des tests de démontage.

Dans React, utiliser le rendu conditionnel et le démontage par React ; **ne pas appeler `node.remove()` sur un nœud possédé par React**. Dans une fabrique impérative, retirer ses propres nœuds et libérer listeners, timers, observers, ressources et pointeurs. Une animation de sortie MUI peut se terminer puis démonter via son mécanisme de sortie ; conserver les animations sans accumulation de panneaux invisibles.

Les frontières du moteur, canvas et contrôles natifs qui doivent rester attachés ne sont pas supprimés au hasard. Documenter les cas où le retrait casserait une commande, le focus, la lecture assistée ou un état requis. L’exception porte sur un composant/sélecteur précis et dispose d’un test ; elle n’autorise pas des couches de masquage supplémentaires sur tous ses ancêtres. Les règles ne modifient pas les dépendances MUI et ne rendent pas illégitimes leurs mécanismes internes.

Le lint détecte les constructions connues ; il ne peut pas prouver seul l’absence de nœuds inutiles. Compléter avec Testing Library (`queryBy…` absent) et Playwright (`toHaveCount(0)`) après fermeture/remplacement, plus focus, absence d’écouteurs actifs et cycles ouvrir/fermer répétés. Distinguer « absent » de « présent mais invisible » et contrôler le nombre de panneaux/nœuds après plusieurs cycles.

Sortie G4 : règles positives/négatives testées, composants inactifs démontés quand possible, exceptions natives bornées, état accessible et commandes préservés.

## G5 Publication et maintien des exigences

Rendre bloquants dans GitHub Actions la couverture, le lint, l’architecture, la construction Storybook, les interactions, les snapshots et le build du jeu. Documenter les commandes et les exécuter depuis un checkout propre. Vérifier la révision publiée sur GitHub Pages et le manifeste de l’artefact public. Depuis le 5 décembre 2026, toute validation de publication du chantier passe par Pages. Le propriétaire a suspendu les déploiements Netlify pour préserver le quota.

Ne pas déplacer le backend persistant vers des fonctions Netlify par simple analogie avec `goonk-country`. Son hébergement reste une décision d’architecture distincte. Un jeu frontend publié avec succès ne valide ni le code ni le déploiement d’un autre dépôt.

**P02 reste bloquée tant que G0 à G5 ne sont pas validées.** La préparation du plan ne valide aucune de ces portes. La quantité de travail de couverture et d’outillage est à mesurer ; l’estimation précédente de quelques jours ne constitue plus un engagement avec ces exigences renforcées.

## Commentaires et décisions

La [politique des commentaires](comment-policy.md), l’ADR 0001 et le skill `delete-comment` complètent ces exigences. Le contrôleur autonome est installé sans effacer les commentaires existants. P01-07 classe les commentaires ; C01 à C04 procèdent au nettoyage après les portes de caractérisation. Le futur ESLint doit reprendre l’interdiction et son ratchet sans rendre la référence plus permissive. Aucun `eslint-disable`, directive de couverture ou avis légal n’est supprimé sans examen de ses effets.

## Gate qualité C++ (`work/vcmi-wasm`)

Pour les évolutions C++ du moteur (`work/vcmi-wasm/`), un gate bloquant dédié (workflow CI séparé déclenché sur `paths: ['work/vcmi-wasm/**']`, distinct de `pages.yml` et sans réécriture implicite d’upstream VCMI) complète les portes JS/TS :

- **Références prioritaires** : C++ Core Guidelines (sûreté, ownership RAII/Rule of Zero, concurrence), puis Google C++ Style Guide (style et conventions), et C++ Best Practices (Jason Turner).
- **Périmètre strict + ratchet** : `work/vcmi-wasm/` contenant ~3 900 fichiers upstream VCMI hérités et 349 fichiers propres (`lib/era/`, `server/era/`, `test/era/`), les contrôles stricts s’appliquent sur `lib/era/`, `server/era/`, `test/era/` et sur les fichiers C++ du diff, sans casser sur la dette historique upstream.
- **Contrôles bloquants visés** :
  1. `clang-format --dry-run --Werror` sur les fichiers C++ touchés (pré-commit + CI).
  2. `clang-tidy` strict (`clang-analyzer-*`, `bugprone-*`, `performance-*`, `modernize-*`, `cppcoreguidelines-*`, `readability-function-size`, `readability-function-cognitive-complexity`) avec `WarningsAsErrors` sur notre périmètre propre et refus des nouveaux `NOLINT` sans justification suivie.
  3. Compilation native `-Wall -Wextra -Wpedantic -Werror` sur une cible CMake dédiée aux tests autonomes (`test/era/`).
  4. `Cppcheck --error-exitcode=1` sur notre périmètre et le diff C++.
  5. GoogleTest avec **AddressSanitizer + UndefinedBehaviorSanitizer** (et job séparé **ThreadSanitizer** pour le code multithreadé).
  6. Couverture `llvm-cov` (seuil progressif / ratchet >= 80 % sur le nouveau code) + contrôle des cycles d’`#include` et de la duplication (< 3 % sur le nouveau code).
  7. Mise à jour de `work/vcmi-wasm/AGENTS.md` (standards C++20+, vérifications obligatoires, interdictions) et protection des fichiers de configuration/CI (`.github/CODEOWNERS` + règles de branche GitHub).
- **Adaptations explicites** : `include-what-you-use` uniquement sur les headers autonomes sans PCH `StdInc.h` ; mutation testing (`Mull`) en job asynchrone/nightly sur `test/era/` plutôt qu’en blocage synchrone initial.

## Références de vérification

- [Guide React sur les effets évitables](https://react.dev/learn/you-might-not-need-an-effect) et [useSyncExternalStore](https://react.dev/reference/react/useSyncExternalStore).
- [Restrictions d’import ESLint](https://eslint.org/docs/latest/rules/no-restricted-imports) : base du contrôle, à compléter pour les accès indirects.
- [Couverture Vitest](https://vitest.dev/config/coverage) : inclusion explicite des fichiers et seuils par fichier.
- [Tests visuels Storybook](https://storybook.js.org/docs/writing-tests/visual-testing) et [comparaisons Playwright](https://playwright.dev/docs/test-snapshots).
- Guides Google consultés : [JavaScript](https://developer.chrome.com/docs/modern-web-guidance/guides/js/js), [architecture CSS](https://developer.chrome.com/docs/modern-web-guidance/guides/css/css), [adaptation au format](https://developer.chrome.com/docs/modern-web-guidance/guides/user-experience/form-factor-adaptation).

## Copie temporaire pour un contrôle local

Sur macOS ou Linux, le lanceur vérifie qu’il reste au moins 6 Gio sur le volume temporaire et celui du dépôt. `GOONK_CHECK_MIN_FREE_GIB` permet d’ajuster ce seuil. La copie démarre sur la révision indiquée et le processus reçoit son propre dossier temporaire.

```sh
node tests/quality/local-check-workspace.mts HEAD -- git status --short
```

Les archives ZIP et GZ et les PNG de `outputs/` restent hors de la copie par défaut. Utiliser `GOONK_CHECK_INCLUDE_OUTPUTS=1` pour un contrôle qui a besoin de ces fichiers. Conserver les rapports à garder dans un chemin explicite hors de cette copie.

Le nettoyage se fait après la sortie de la commande, y compris après un échec ou une interruption gérée. Git vérifie l’état de la copie avant le retrait et le lanceur conserve les copies modifiées, les commits ajoutés et les processus encore actifs. Les répertoires d’une autre session restent hors du périmètre. Une interruption forcée du lanceur peut laisser une copie à examiner.

`pnpm --dir tests/quality run ci:local` utilise désormais un dossier temporaire distinct par suite et le retire après la suite. Le résumé reste dans `goonk-ci-local/history.log` sous le dossier temporaire du système. Ajouter `--keep-scratch` pour garder les fichiers temporaires d’un diagnostic.

# Lot TypeScript B : ville, menus et contrats d’écran, 22 décembre 2026

Branche `quality/agent-ts-b-20261222`, non publiée. Franky a autorisé cette conversion pour la nuit du 22 au 23 décembre ; les portes G0 à G5 restent ouvertes et la règle normale (aucune conversion avant elles) s’applique ensuite. Marche à suivre : [guide de conversion](../guide-conversion-module.md). Décisions reprises des anciens commentaires : [ADR 0004](../../adr/0004-town-and-menu-browser-modules.md).

## Modules convertis

La source est `src/browser/<module>.mts`, le module servi reste `web/<module>.mjs`. « Même code » : après minification par esbuild, l’ancien et le nouveau fichier sont identiques, donc seuls la mise en page, les noms locaux et les commentaires ont changé. « Restructuré » : la dernière colonne dit pourquoi.

| Module | Cas comparés | Code | À relire |
| --- | ---: | --- | --- |
| `game-text` | 20 020 | même code | |
| `runtime-manifest` | 28 912 | restructuré | Les contrôles du moteur passent dans une garde de type ; l’empreinte du nom est lue par déstructuration. |
| `menu-launch` | 5 077 | restructuré | Garde de type sur les actions 20, 23 et 47. |
| `cheat-codes` | 978 | même code | |
| `high-score-presentation` | 20 001 | restructuré | `filter(Boolean)` devient une garde de type. |
| `scenario-title` | 40 051 | même code | `isVisibleScenario` accepte un nom absent : `mobile.mjs` et `online-lobby.mjs` lui passent `selectedMap` avant tout choix de carte. |
| `scenario-details` | 61 205 | restructuré | Valeur par défaut `NaN` pour `width`, `height`, `players` et `humans`, comparés d’abord avec `>` ou `Number.isInteger`, qui les écartent comme `undefined`. `castleChoices` et `humanSeats` restent facultatifs, car `===` et le texte affiché distinguent les deux. |
| `setup-choice-icons` | 23 | restructuré | Paramètres inutilisés nommés. `difficultyIcon(1.5)` rend `undefined`, comme avant ; le type le dit. |
| `town-action-icons` | 63 | restructuré | L’icône de repli a sa constante. |
| `town/eighth/building-art` | 2 | même code | |
| `town-building-sizes` | 2 | même code | |
| `town-building-layout` | 16 137 | restructuré | `pack` est découpé en quatre fonctions. L’ordre des calculs décimaux ne change pas. |
| `town-building-summary` | 10 126 | restructuré | Clé locale lue par `replace(/^.*:/s, '')` au lieu de `split(':').at(-1)`. Preuve native liée. |
| `faction-art` | 2 403 | même code | Preuve native liée. |
| `ui/contracts` | 4 | même code | Preuve native liée. |
| `ui/radar-chart` | 2 001 | restructuré | L’enregistrement est créé avec son observateur au lieu de le recevoir ensuite. Preuve native liée. |

## Fichiers non convertis

| Module | Raison | Générateur | Type |
| --- | --- | --- | --- |
| `town/building-art` | généré | `work/browser-tests/build-town-portrait-art.mjs`, qui lit les données du jeu | `src/browser/town/building-art.d.mts` |
| `ui/radar-runtime` | généré, importé par `ui/radar-chart` | `pnpm run build:ui` (`scripts/build-ui.mjs`), depuis `src/ui/radar-runtime.mjs` | `src/browser/ui/radar-runtime.d.mts` |
| `town-building-crops` | données, 438 lignes une fois mises en forme | aucun trouvé dans le dépôt ; le commentaire parle de limites alpha précalculées | `src/browser/town-building-crops.d.mts` |
| `temporary-startup` | données, 3 460 lignes une fois mises en forme | aucun trouvé dans le dépôt | `src/browser/temporary-startup.d.mts` |
| `town-building-names` | 717 lignes une fois mises en forme, presque tout en données | aucun trouvé dans le dépôt | `src/browser/town-building-names.d.mts` |

`town-building-names` contient aussi `localizedTownBuildingName`. La convertir demande de séparer les données dans un nouveau fichier, donc une nouvelle adresse servie : à décider en P04.

Les types des données ont été confrontés aux vrais modules avec `tsc` et `allowJs`, puis par un contrôle à l’exécution de chaque ligne de `town-building-crops` et `temporary-startup`. Le type de `radar-runtime` a été écrit en lisant `src/ui/radar-runtime.mjs` et ses deux appelants ; aucun outil ne le vérifie.

## Preuves

Base de comparaison : `origin/main` à `1a642c8d`.

| Contrôle | Résultat |
| --- | --- |
| Types stricts, puis module émis identique à sa source | verts ; huit appels volontairement faux refusés sur huit |
| `compare.mjs`, 16 modules | aucune différence |
| Contre-épreuve : 101 altérations d’opérateurs dans les modules émis, hors données et `game-text`, sans opérateur à altérer | 99 détectées par une différence, 1 par une boucle qui ne finit plus, 1 sans effet possible (une bande de hauteur nulle, trop petite pour recevoir un bâtiment) |
| Vitest complet sur le serveur de test Linux | 396 fichiers, 1 898 tests verts avec ces modules. Second passage complet sur `89d65bb0`, serveur très chargé : 1 896 verts et 2 arrêts à la limite de 20 s (`hero-exchange-viewport`, `pre-commit-quality`), verts trois fois de suite une fois relancés seuls |
| Couverture V8 des 16 modules et des 4 modules de données | 100 % en lignes, instructions, fonctions et branches |
| Tests Node (`tests/*.test.mjs`) sur le même serveur | 970 verts, 55 ignorés, 10 en échec ; les mêmes 10 échouent avec les anciens modules |
| Tests liés aux preuves natives, sur le Mac : `node --test` sur les 42 fichiers `tests/*.test.mjs` qui citent `assert-native-source-bindings` | 106 au total : 102 verts, 4 ignorés, aucun échec. Trois ignorés demandent un compilateur Linux et Boost, le quatrième les sources TUM d’origine |
| 29 écrans, 6 formats de téléphone, français et anglais, Chromium et WebKit | 696 captures avant et après, identiques au pixel ; aucune anomalie relevée |

Aucun test existant n’a été modifié. Les captures viennent de l’état simulé de la matrice d’écrans, pas d’une partie réelle. Tablette, ordinateur et comparaisons officielles de GitHub : non exécutés.

## Reprendre ce lot

Depuis la racine d’un clone neuf :

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm --dir tests/quality install --frozen-lockfile --ignore-scripts
pnpm run build:ui
pnpm --dir tests/quality run check:types
node docs/typescript-migration/evidence/ts-b/compare.mjs 1a642c8d .
node docs/typescript-migration/evidence/ts-b/compare.mjs 1a642c8d . menu-launch
```

Sans `build:ui`, `compare.mjs` et une partie de Vitest s’arrêtent sur `ERR_MODULE_NOT_FOUND` (`web/ui/mui-runtime.mjs`).

`compare.mjs` prend la révision de référence, le dossier du candidat, puis des noms de modules facultatifs. Il extrait l’ancien module avec `git show`, compare les noms exportés et chaque résultat (valeurs, ordre des clés, erreurs), puis le code minifié. Il sort en erreur à la première différence. Après une fusion dans `main`, garder `1a642c8d` comme référence.

Le guide a été suivi dans un clone neuf le 22 décembre : installation, `build:ui`, comparaison des 16 modules, types, contrôles de l’étape 5 et couverture de `scenario-title` passent.

## Points ouverts

- Les quatre modules liés à une preuve native (`town-building-summary`, `faction-art`, `ui/contracts`, `ui/radar-chart`) ont une nouvelle empreinte dans `tests/fixtures/era-gameplay/wog-source-transitions.json`. Trois y entrent pour la première fois. Le scénario natif n’a pas été rejoué : l’accord repose sur l’équivalence ci-dessus. Ces modules sont dans un commit à part, facile à écarter.
- Le hook et les workflows de publication ne lancent pas encore `check:types` (voir ADR 0002).
- `docs/ui-audit/component-needs.json` garde les anciennes empreintes de `high-score-presentation` et `scenario-details`. Aucun test du dépôt ne les compare ; elles se régénèrent avec `scripts/audit-ui-components.mjs`.

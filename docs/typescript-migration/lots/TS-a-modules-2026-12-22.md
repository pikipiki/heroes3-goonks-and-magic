# Lot TypeScript A : combat, sorts, armées et créatures

22 décembre 2026. Branche `quality/agent-ts-a-20261222`, non publiée. Exception accordée par Franky pour la nuit du 22 au 23 décembre ; G0 à G5 restent ouvertes et P02 reste bloquée pour `main`.

## Règle suivie

La source typée est dans `src/browser/<nom>.mts`. `tests/quality/browser-modules.mjs` génère `web/<nom>.mjs`, servi à la même adresse. Ne jamais modifier le `.mjs` à la main. Aucun `any`, `as`, `as const` ni `!`. Voir l’[ADR 0002](../../adr/0002-browser-typescript-pilot.md). Les décisions portées par les anciens commentaires sont dans l’[ADR 0003](../../adr/0003-battle-and-army-module-decisions.md).

## Modules

Référence de comparaison : `origin/main` à `1a642c8d`. « Cas » renvoie aux noms du script `TS-a-equivalence.mjs`.

| Module | Cas d’équivalence | Tests existants | État |
| --- | --- | --- | --- |
| `battle-phase` | capabilities, team | `battle-phase`, `battle-capabilities` | converti |
| `battle-action` | action | `battle-action`, `battle-presentation` | converti |
| `battle-autocombat` | autocombat | `battle-autocombat`, `battle-capabilities` | converti |
| `spell-targeting` | cancel, cell, recovery | `spell-targeting`, `battle-capabilities` | converti |
| `spell-schools` | schools | `spell-schools`, `battle-capabilities` | converti |
| `spell-scroll` | scroll | `spell-scroll`, `spell-scroll-henchman` | converti |
| `mobile-layout` | region, defaults, scene, reason, affordable, drag, hex, town, whole | `mobile-layout`, `battle-presentation` | converti |
| `battle-scene` | fit, close, focus, range, grid, unit, settings | `native-battle`, `battle-rendering`, `browser-typed-data` | converti |
| `battle-siege` | targets, picker, allies, crosshair, fortifications | `battle-siege` | converti, dessin de la porte dans `battle-siege-gate` |
| `army-transfer` | transfer | `army-transfer` | converti |
| `artifact-swap-return` | swap | `artifact-swap-return` | converti |
| `creature-power` | score, traits, factor, morale | `creature-power` | converti, séparé en `creature-combat-traits` et `creature-stack-damage` |
| `creature-exchange-advisor` | advice | `creature-exchange-advisor`, `creature-exchange-advisor-verdicts` | converti, séparé en `creature-exchange-report` et `creature-team-compatibility` |
| `creature-preview-source` | previews | `creature-preview-source`, `battle-presentation` | converti |
| `hero-transition` | ready, opens, transition | `hero-transition`, `transitions-and-recruits` | converti |

Cinq modules servis sont nouveaux. Les anciens fichiers, une fois mis en forme, dépassaient 300 lignes ou 80 lignes par fonction. Les exports des quinze modules d’origine n’ont pas changé. La construction du site copie tout `web/` et versionne les imports, sans liste à tenir.

Fichiers de types seulement, sans module servi :

- `battle-state.d.mts` : état de combat lu par ces modules ;
- `creature-combat-profiles-data.d.mts` : types écrits à la main des données générées par `scripts/build-creature-combat-profiles.mjs`. `browser-typed-data.test.mjs` vérifie que les données suivent ces types.

## Preuves

- Équivalence : 30 000 tours, 1 230 000 comparaisons d’anciens et de nouveaux modules, aucune différence de résultat, d’appel, d’ordre de dessin ni de type d’erreur. Les noms, le nombre de paramètres et les valeurs des exports sont identiques.
- Contre-épreuve : 29 défauts introduits un par un dans les modules générés, tous détectés. Certains ne le sont qu’à partir de quelques milliers de tours ; garder 30 000.
- Serveur Linux, suite Vitest complète : 397 fichiers, 1 904 tests verts. Les 20 modules du lot sont à 100 % en lignes, instructions, fonctions et branches.
- Un cas manquait : la meilleure pile à échanger n’était jamais testée ailleurs qu’en première position. Il est ajouté à `creature-exchange-advisor-verdicts`.
- Tests Node du lot : 151 verts. Tests de liaison : 102 verts, 4 ignorés. Aucun module du lot n’est lié à une preuve native.
- Navigateurs : `combat-view-regression` et `battle-director` verts trois fois de suite en Chromium et WebKit. Treize écrans de combat, sorts, ville, armée et recrutement capturés avant et après, en français et en anglais, dans les deux moteurs : 312 paires identiques à l’octet.
- Non vérifié : le moteur natif, le relais, une vraie partie et les comparaisons officielles de GitHub.

## Différences voulues dans le code, sans effet observé

- Un accès de tableau hors limites donnait `undefined` dans un calcul, donc `NaN`. `Number(...)` donne le même `NaN`.
- `addInfo` peut être un nombre, une liste ou un objet : `Object(valeur)[rang]` lit la même chose que `valeur?.[rang]`.
- `configureMobileBattle` : un fichier de réglages JSON qui n’est pas un objet (`null`, `5`, `"texte"`) levait déjà une `TypeError` sans rien écrire. Seul le message change.
- Dans `swapAdvice`, une réduction remplace une variable vide au départ. En cas d’égalité, la première pile reste choisie ; un test le fixe et échoue si `>` devient `>=`.
- `src/browser/array-find-last.d.mts` déclare seulement `findLast` et `findLastIndex`, car `hero-transition` utilise déjà `findLast` dans la version servie. `ES2023.Array` aurait aussi autorisé `toSorted`, `toReversed`, `toSpliced` et `with`, qui demandent Chrome 110, alors que `scripts/build-ui.mjs` vise Chrome 100 et Safari 16.4. `findLast` demande Chrome 97 et Safari 15.4 ([données de compatibilité MDN](https://github.com/mdn/browser-compat-data/blob/main/javascript/builtins/Array.json)). `tsc` refuse ces méthodes (essai avec `toSorted`, `toSpliced` et `with`).
- `spellSchoolIndex` accepte une école absente : `web/spellbook.mjs` part de `book={}`. `findIndex` avec `===` remplace `indexOf` et rend toujours `-1` dans ce cas.

## À revoir

- Les types d’état décrivent ce que les modules lisent. Ils ne valident pas l’état reçu du moteur : cette frontière revient à P03. Les champs que le code teste par `=== true` ou par leur présence sont en `unknown`.
- `hero-transition` et `creature-preview-source` déclarent chacun leur `PreviewUnit` ; à réunir quand l’état global sera typé.
- `opensMobileWindow` garde ses numéros de commande bruts ; les nommer relève de P03.
- L’équivalence couvre des entrées tirées au hasard et les tests existants. Ce n’est pas une preuve pour toute entrée possible.
- `check:types` devra entrer dans `pages.yml` au moment de P02. Aujourd’hui, seuls les workflows des branches d’essai le lancent.

## Reprendre

```sh
node_modules=tests/quality/node_modules/.bin
$node_modules/tsc -p tsconfig.browser.json
node tests/quality/browser-modules.mjs
node tests/quality/browser-modules.mjs --check
node docs/typescript-migration/lots/TS-a-equivalence.mjs 1a642c8d46807113de499db120595a54e6231d8d 30000
cd tests/quality && node_modules/.bin/vitest run --maxWorkers=2 creature battle spell mobile-layout transitions artifact-swap army-transfer browser-modules browser-typed
```

Pour un nouveau module : écrire `src/browser/<nom>.mts`, ajouter la ligne dans `tests/quality/browser-modules.mjs`, générer, lancer `node lint.mjs --prune-suppressions` et `node scripts/check-comments.mjs shrink`, puis comparer avec l’ancienne version.

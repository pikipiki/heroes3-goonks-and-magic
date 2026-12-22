# Convertir un module du navigateur en TypeScript

Guide commun à Codex, Claude et Antigravity. Il a servi aux seize modules du [lot B](lots/TS-b-modules-2026-12-22.md), qui donne un exemple de chaque cas.

**Avant de commencer.** Aucune conversion n’est permise avant la fermeture de G0 à G5. Les lots de la nuit du 22 au 23 décembre 2026 sont une exception accordée par Franky, sur des branches non publiées. L’état des portes est dans [MIGRATION_TYPESCRIPT.md](../../MIGRATION_TYPESCRIPT.md).

## Principe

- La source typée est `src/browser/<chemin>.mts`. Elle génère `web/<chemin>.mjs`, à la même adresse et avec les mêmes exports.
- `tests/quality/browser-modules.mjs` contient la liste des modules et l’émetteur. Le `.mjs` émis reste suivi par Git ; on ne le modifie plus à la main.
- Une conversion ne change aucun comportement. Un défaut découvert se note dans la fiche du lot et se corrige ailleurs.

Le choix est expliqué dans l’[ADR 0002](../adr/0002-browser-typescript-pilot.md).

## 0. Installer les outils

Depuis la racine, une fois par clone, puis `build:ui` après chaque changement dans `src/ui/` :

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm --dir tests/quality install --frozen-lockfile --ignore-scripts
pnpm run build:ui
```

`build:ui` crée `web/ui/mui-runtime.mjs` et `web/ui/radar-runtime.mjs`, que Git ignore. Sans eux, `compare.mjs` et une partie de Vitest s’arrêtent sur `ERR_MODULE_NOT_FOUND`. Sauf mention contraire, toutes les commandes de ce guide partent de la racine. Le clone doit contenir la révision de référence : un clone superficiel ne l’a pas.

## 1. Choisir le module

```sh
graphify query "<module>"
git grep -n "<module>.mjs"
git grep -n "web/<chemin>.mjs" -- scripts work/browser-tests tests/fixtures
```

| Ce que tu trouves | Quoi faire |
| --- | --- |
| Un script écrit ce fichier | Ne pas convertir. Écrire un `.d.mts` et noter le générateur. |
| Plus de 300 lignes de données une fois mis en forme | Ne pas convertir. Écrire un `.d.mts`. |
| L’empreinte du fichier figure dans une preuve native | Convertir en dernier, dans un commit à part. |
| Il importe un module pas encore converti | Convertir l’autre d’abord, ou lui donner un `.d.mts`. |

Pour compter les lignes : `tests/quality/node_modules/.bin/prettier web/<chemin>.mjs | wc -l`.

## 2. Écrire la source

1. Copier le `.mjs` vers `src/browser/<chemin>.mts` et ajouter les types.
2. Garder les imports en `./autre.mjs`. TypeScript trouve `autre.mts` ou `autre.d.mts` à côté.
3. Importer un type avec `import type`, sinon l’import reste dans le module servi.
4. Ajouter la ligne `source → cible` dans `browserModules`, par ordre alphabétique.
5. Retirer les commentaires. Une décision utile va dans un ADR ; une répétition disparaît.

Règles de typage, vérifiées par ESLint et `tsc` :

- pas de `any`, de `as`, de `as const`, de `<Type>valeur` ni de `!` ;
- une donnée venue du moteur, du réseau ou du stockage est `unknown` ou facultative, puis contrôlée ;
- noms d’au moins trois caractères, fonctions de 80 lignes au plus, fichiers de 300 lignes au plus ;
- le type dit la vérité : si une fonction peut rendre `undefined`, son type le montre.

## 3. Émettre et vérifier les types

```sh
pnpm --dir tests/quality run build:browser
pnpm --dir tests/quality run check:types
```

Écris ensuite un appel volontairement faux dans un fichier temporaire de `src/browser/`. `tsc` doit le refuser. Supprime ce fichier.

## 4. Prouver l’équivalence

Copie le dossier `evidence/ts-c/` pour ton lot et remplace `names` et les cas. Il extrait tous les anciens modules avec `git archive`, donc un module qui en importe d’autres se compare sans préparation ; il compare exports, résultats, appels de dessin et erreurs. `evidence/ts-b/` compare en plus l’ordre des clés et le code minifié ; chaque dépendance doit y être listée.

```sh
node docs/typescript-migration/evidence/<lot>/compare.mjs <SHA de référence> .
```

- Utilise un SHA complet ou court, pas `origin/main`, qui avancera.
- Reprends les cas des tests existants. Ajoute `undefined`, `null`, chaîne vide, `NaN`, `Infinity`, nombres à virgule, `constructor` et `__proto__`.
- Tire les valeurs aléatoires avant l’appel, avec une graine fixe. Un tirage fait pendant l’appel donne deux entrées différentes et une fausse différence.
- Pour un module avec état, rejoue la même suite d’actions des deux côtés et compare le journal.
- « same minified code » veut dire que seuls noms locaux, commentaires et mise en page ont changé. « restructured code » demande une explication dans la fiche.

**Contre-épreuve.** Modifie le `.mjs` émis dans une copie de `web/` (`===` en `!==`, `+` en `-`), puis donne le dossier qui contient cette copie à la place du `.`. La comparaison doit échouer. Vérifie d’abord que la copie intacte passe, sinon un outil en panne ressemble à un défaut détecté.

## 5. Contrôler le lot

```sh
export QUALITY_BASE=$(git rev-parse origin/main)
node scripts/check-comments.mjs shrink
node scripts/check-comments.mjs check --base $QUALITY_BASE
node tests/quality/scope-reconcile.mjs
node tests/quality/check-format.mjs --base $QUALITY_BASE
(cd tests/quality && node lint.mjs --prune-suppressions && node lint.mjs)
(cd tests/quality && node check-dom-css.mjs)
```

Un nouveau `.mjs` demande une entrée dans `inventory-current.json` et une dans `tests/quality/covered-tooling-modules.json` ; sans la seconde, sa couverture n’est pas exigée. Les `.mts` n’en ont pas encore.

Lance ensuite Vitest avec la couverture du module, les tests Node qui l’importent, puis les écrans concernés dans Chromium et WebKit. Sur une machine partagée, ces étapes vont sur le serveur de test ou GitHub Actions.

```sh
tests/quality/node_modules/.bin/vitest run --config tests/quality/vitest.config.mjs \
  --coverage --coverage.include=web/<chemin>.mjs
```

Si une preuve native contient l’empreinte du module, ajoute la nouvelle empreinte dans `tests/fixtures/era-gameplay/wog-source-transitions.json`, garde l’ancienne dans `previous`, puis relance les tests qui utilisent `assert-native-source-bindings`. Dis dans la fiche si le scénario natif a été rejoué.

## Critères d’acceptation

- [ ] `check:types` passe et refuse l’appel faux.
- [ ] La comparaison est égale et la contre-épreuve échoue.
- [ ] Lignes, instructions, fonctions et branches du module sont à 100 %, sans test affaibli.
- [ ] Les tests existants passent sans modification.
- [ ] Les écrans concernés sont identiques avant et après dans les deux navigateurs.
- [ ] La fiche du lot donne source, preuve, tests, couverture, état et points à relire.

## Erreurs fréquentes

| Problème | Solution qui garde le comportement |
| --- | --- |
| `split(':').at(-1)` peut être `undefined` pour `tsc` | `replace(/^.*:/s, '')`. Ne pas ajouter `?? ''` : cette branche ne sert jamais et fait baisser la couverture. |
| Un nombre facultatif est comparé avec `>` | Valeur par défaut `NaN`, seulement si la valeur ne sert qu’à des comparaisons d’ordre (`<`, `>`, `<=`, `>=`) : `NaN` et `undefined` y donnent toujours `false`, alors que `0` changerait `>=`. Avec `===` ou dans un texte (`${valeur}`), les deux diffèrent : garder `undefined` dans le type. |
| `tableau[indice]` avec un indice facultatif | Ne pas écrire `tableau[Number(indice)]` : `null` devient `0` et rend le premier élément. Lire `Object.fromEntries(Object.entries(tableau))[String(indice)]`, ou chercher l’indice avec `===`. |
| Une méthode récente manque dans les types | Vérifier d’abord les navigateurs visés dans `scripts/build-ui.mjs`. Si elle y existe, la déclarer seule, comme dans `src/browser/array-find-last.d.mts`. Ne pas ajouter une bibliothèque ES entière. |
| `match()` peut rendre `null` | `const [, partie] = texte.match(motif) ?? []`, si un test couvre l’absence de résultat. |
| `Map.has()` ne précise pas le type | Garde `(valeur: unknown): valeur is Type => table.has(valeur)`. |
| `filter(Boolean)` garde `undefined` dans le type | Garde de type nommée. |
| Une fonction qui lève toujours une erreur ne précise rien | L’annoter : `const fail: () => never = () => { … }`. |
| Un objet est complété après sa création | Le créer complet. Vérifier l’ordre des appels avec la comparaison. |
| `Missing initializer in const declaration` dans un `.d.mts` | Écrire `export declare const`, que le contrôle des commentaires sait lire. |
| `ERR_PNPM_IGNORED_BUILDS` pendant une commande ou un commit | `pnpm` a relancé une installation. Restaurer `tests/quality/pnpm-workspace.yaml` avec Git, puis relancer la deuxième commande de l’étape 0. |
| « suppressions left » au lint | `node lint.mjs --prune-suppressions` : le module émis respecte mieux les règles, la dette baisse. |

## Rejouer les lots après G0 à G5

1. Vérifier dans `MIGRATION_TYPESCRIPT.md` que les six portes sont fermées sur une même révision.
2. Partir de cette révision. Pour chaque module, comparer son `.mjs` actuel à celui de la référence du lot : `git diff <SHA de référence> HEAD -- web/<chemin>.mjs`.
3. Sans différence, reprendre le `.mts` du lot. Avec une différence, la reporter dans le `.mts` ; ne jamais écraser une correction récente avec l’ancien module émis.
4. Émettre, puis refaire les étapes 3 à 5 avec la nouvelle révision comme référence. Les anciens résultats ne comptent pas pour elle.
5. Fusionner les listes communes (`browser-modules.mjs`, `inventory-current.json`, `covered-tooling-modules.json`) à la main. Régénérer `comment-baseline.json` avec `shrink` et `eslint-suppressions.json` avec `--prune-suppressions`.
6. Ajouter `check:types` à `pages.yml` avec le premier groupe publié (P02). Aujourd’hui, seuls les workflows des branches d’essai le lancent.
7. Publier par petits groupes et vérifier GitHub Pages après chacun.

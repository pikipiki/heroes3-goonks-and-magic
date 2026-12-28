# Convertir un module du navigateur en TypeScript

Guide commun à Codex, Claude et Antigravity. Il a servi aux seize modules du lot B, qui donne un exemple de chaque cas : fiche `docs/typescript-migration/lots/TS-b-modules-2026-12-22.md` sur la branche `quality/agent-ts-b-20261222`.

**Avant de commencer.** Les outils cités plus bas arrivent avec [P02](lots/P02-2026-12-24.md), qui convertit trois modules pilotes et classe ceux de l’essai du 22 décembre. L’état des portes et le prochain lot autorisé sont dans [MIGRATION_TYPESCRIPT.md](../../MIGRATION_TYPESCRIPT.md).

## Principe

- La source typée est `src/browser/<chemin>.mts`. Elle génère `web/<chemin>.mjs`, à la même adresse et avec les mêmes exports.
- `tests/quality/browser-modules.mjs` émet chaque `.mts` trouvé dans `src/browser/`, sans liste à tenir. Le `.mjs` émis reste suivi par Git ; on ne le modifie plus à la main.
- Une conversion ne change aucun comportement. Un défaut découvert se note dans la fiche du lot et se corrige ailleurs.

Le choix est expliqué dans l’[ADR 0002](../adr/0002-browser-typescript-modules.md).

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
4. Dans `inventory-current.json`, inscrire la source avec le rôle `active_source` et le contrôle `emitted`, puis son `.mjs` avec le rôle `generated_reproducible`. Le `.mjs` reste dans la sélection de couverture.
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

`browser-modules.test.mjs` vérifie que `tsc` refuse des appels faux aux modules pilotes. Pour un nouveau contrat, écris un appel faux dans un fichier temporaire de `src/browser/`, constate le refus, puis supprime ce fichier.

## 4. Prouver l’équivalence

Ajoute `evidence/browser-modules/cases/<chemin>.mjs`, qui fournit les cas du module, et inscris-le dans l’inventaire. `compare.mjs` extrait l’ancien `web/` avec Git, puis compare exports, résultats, ordre des clés et erreurs.

```sh
node docs/typescript-migration/evidence/browser-modules/compare.mjs <SHA de référence> . <chemin>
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

Chaque nouveau `.mjs` et chaque `.mts` demande une entrée dans `inventory-current.json`. Les `.d.mts` n’en ont pas : `tsc` les lit, le navigateur ne les reçoit pas.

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
5. Fusionner `inventory-current.json` à la main. Régénérer `comment-baseline.json` avec `shrink` et `eslint-suppressions.json` avec `--prune-suppressions`.
6. Publier par petits groupes et vérifier GitHub Pages après chacun.

## Lancer un lot avec le circuit A

Sur la branche `automation/circuit-a` du dépôt privé, le
[guide du circuit A](https://github.com/pikipiki/heroes-goonk-budget-ledger/blob/automation/circuit-a/direct/GUIDE.md)
donne les commandes pour compter et lancer jusqu’à vingt contrats sur le
dernier commit publié. `python3 direct/run.py` scelle le lot et attend le
rapport GitHub authentifié. La commande de reprise apparaît dès le
lancement. Le guide explique aussi la relecture des diffs, les PR de
trois à six modules et la qualification commune avant Pages et Safari.

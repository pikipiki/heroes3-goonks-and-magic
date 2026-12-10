# File d’attente locale des comparaisons visuelles

Ce guide décrit `tests/quality/visual-queue.mjs`. L’outil rejoue en local la matrice d’écrans de `pages.yml` (`compare-screen-matrix.mjs`, 25 suites, environ 4 500 captures), mais il ne capture que ce que vos changements peuvent toucher. Il enregistre chaque étape sur disque. Il reprend après un échec et écrit lui-même un rapport.

La CI applique la même analyse à la matrice : elle choisit seule, suite par suite, entre version courte et version complète (voir [le guide des comparaisons visuelles](visual-comparisons.md)). Les autres suites et les contrôles fonctionnels de la CI ne changent pas. L’outil local sert à obtenir le même verdict plus tôt, sur le poste.

## Les deux versions

```bash
# Version courte : seulement les écrans que les changements peuvent toucher
npm --prefix tests/quality run visual -- short

# Version complète : toute la matrice, Chromium et WebKit, FR et EN, toutes les largeurs
npm --prefix tests/quality run visual -- full

# Voir ce que ferait la version courte, sans lancer de navigateur
npm --prefix tests/quality run visual -- plan
```

- La référence est le dernier déploiement Pages réussi, comme en CI (`gh` doit être connecté). Sinon l’outil prend `origin/main`. `--base <réf>` force une autre référence.
- La première version complète sur une référence construit la carte des dépendances. La version courte en a besoin. Sans carte, elle passe d’elle-même en version complète.
- Les lignes `Visual-change:` des commits locaux non poussés comptent, ainsi que `GOONK_VISUAL_CHANGES`.
- Filtres possibles : `--suite market,tavern`, `--screen market-pending`, `--engine webkit`, `--lang fr`, `--width 820`.
- Sur le Mac de Franky, une seule exécution à la fois. Un verrou empêche deux processus de traiter la même file.

## Comment la version courte garde la garantie

Un écran n’est sauté que si l’outil peut prouver qu’il est inchangé. Au moindre doute, il est capturé.

1. **Carte des dépendances.** Lors des captures de référence, le runner enregistre pour chaque capture (`UI_DEPENDENCY_DIR`, voir `work/browser-tests/screen-dependency-recorder.mjs`) :
   - tous les fichiers `web/…` demandés par la page (styles, modules, images, polices) ;
   - toutes les balises, tous les id, toutes les classes et tous les noms d’attribut présents dans le DOM depuis le chargement, y compris ceux qui n’ont existé qu’un instant.

   La carte réunit ces données sur les deux moteurs, les deux langues et toutes les largeurs. Un écran dont une variante manque est traité comme absent de la carte, donc capturé.

2. **Analyse des changements** par rapport à la référence (fichiers modifiés, non commités ou non suivis compris) :

| Fichier modifié                                                                                      | Écrans recapturés                                                                                                                                                                                                                    |
| ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `web/**/*.css`                                                                                       | Écrans ayant chargé la feuille **et** dont le DOM peut correspondre à une règle ajoutée, retirée, modifiée ou déplacée. Les sélecteurs de l’ancienne et de la nouvelle version sont vérifiés. L’ordre compte, à cause de la cascade. |
| `@font-face`, `@keyframes`, `@import`, `:root`, CSS illisible                                        | Tous les écrans qui chargent la feuille                                                                                                                                                                                              |
| Autre fichier `web/` (module, image, JSON)                                                           | Tous les écrans qui l’ont chargé                                                                                                                                                                                                     |
| `src/**`                                                                                             | Écrans qui chargent `web/ui/mui-runtime.mjs`, `radar-runtime.mjs` ou `tokens.css`                                                                                                                                                    |
| `work/browser-tests/<x>-screen-cases.mjs`                                                            | Les suites dont ce fichier fournit les cas (lu dans le graphe d’import)                                                                                                                                                              |
| Runner, routes, comparaison, `package*.json`, `scripts/build-ui*`, case files importés par le runner | Version complète                                                                                                                                                                                                                     |
| Nouvel écran absent de la carte                                                                      | Cet écran                                                                                                                                                                                                                            |
| Documentation, moteur C++, autres tests                                                              | Rien                                                                                                                                                                                                                                 |

3. **Cache des références.** Les captures de référence sont gardées par commit dans `~/.cache/goonk-visual/baseline/<empreinte>/<sha>/`. L’empreinte combine la plateforme, les versions de Playwright et le contenu des outils de capture. Si l’un de ces éléments change, tout est recapturé. On ne compare jamais deux captures faites par des outils différents. Ce cache local complète le cache CI existant (artefacts `visual-baseline-<suite>` et `GOONK_VISUAL_SKIP`), qui ne change pas.

Limites connues :

- Les suites hors matrice (`storybook`, `hosted-library`, `army-quotes`, `session-recovery`, `temporary-boot`) ne sont pas dans la carte. Pour elles, utilisez `ci-local.mjs` ou laissez la CI trancher.
- Un écart propre à Linux n’apparaît qu’en CI. La référence et la version courante sont capturées sur la même machine, donc la comparaison locale reste valable.

## File d’attente persistante

Chaque exécution crée `~/.cache/goonk-visual/runs/<date>-<mode>/` :

- `queue.json` : un job par processus de capture (suite × format × largeur × langue × moteur × groupe d’écrans), avec son statut, ses tentatives et ses résultats. Le fichier est réécrit de façon atomique à chaque étape.
- `logs/<job>.log` : sortie complète de chaque tentative.
- `actual/`, `differences/` : captures courantes et images d’écart.
- `summary.md`, `summary.json` : rapport final.

Un job de référence n’est créé que si la capture manque dans le cache. Les captures de référence et courantes d’un même écran utilisent le même runner, celui de la version courante, comme en CI.

Quand une tentative échoue, l’outil classe l’échec :

| Classement                                                        | Nouvelle tentative automatique           |
| ----------------------------------------------------------------- | ---------------------------------------- |
| `navigateur-planté`, `délai-dépassé`, `processus-tué`, `inconnu`  | Oui, jusqu’à 3 tentatives (`--attempts`) |
| `assertion`, `environnement` (navigateur absent, module manquant) | Non : c’est déterministe                 |

Un job dont la référence a échoué est marqué `skipped`, avec la raison. Un job réussi après un échec apparaît comme **instable** dans le rapport.

## Reprendre et diagnostiquer sans tout relancer

```bash
# Reprendre après une interruption (Ctrl+C, veille, plantage) : les jobs finis ne sont pas rejoués
npm --prefix tests/quality run visual -- resume

# Relancer seulement les jobs en échec de la dernière exécution
npm --prefix tests/quality run visual -- retry
# … ou seulement ceux d’un moteur, d’un écran, d’une largeur
npm --prefix tests/quality run visual -- retry --engine webkit --width 820

# Sans aucun navigateur : relire le verdict, détailler un job, comprendre un choix
npm --prefix tests/quality run visual -- report
npm --prefix tests/quality run visual -- show            # tous les jobs en échec, avec la fin de leur journal
npm --prefix tests/quality run visual -- show market~phone-360
npm --prefix tests/quality run visual -- explain tavern-empty

# Mini-exécution isolée : un écran, un moteur, une langue, une largeur
npm --prefix tests/quality run visual -- diagnose --suite market --screen market-pending --engine webkit --lang fr --width 820
```

- Pour chaque échec, le rapport donne la commande `diagnose` exacte qui le rejoue seul.
- Les références déjà en cache ne sont jamais recapturées. Un `diagnose` ne lance donc souvent qu’un seul navigateur.
- `--run <dossier>` cible une exécution plus ancienne que la dernière.

## Doublons de tests visuels

```bash
npm --prefix tests/quality run visual -- duplicates
```

Le rapport (`~/.cache/goonk-visual/duplicates.md`) distingue :

- **Vrais doublons** : deux écrans aux pixels identiques sur tous les moteurs, toutes les langues et toutes les largeurs. L’un des deux n’apporte aucune garantie de pixels. Ses assertions peuvent encore servir : l’outil signale, il ne supprime rien. Ce contrôle demande une version complète en cache.
- **Captures jetées** : `setup` est capturé dans le groupe standard puis écrasé par la capture isolée. Il y a 32 captures de trop par passe dans `compare-screen-matrix.mjs`. La file locale ne fait pas cette capture inutile ; la CI la garde tant que ce n’est pas validé.
- **Suites comparées deux fois** par `pages.yml`, et suites jamais comparées.
- **Même état et mêmes actions** sous deux noms : ce sont seulement des candidats, car chaque écran a ses propres assertions.

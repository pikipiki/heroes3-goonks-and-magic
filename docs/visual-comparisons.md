# Comparaisons visuelles de GitHub Pages

Ce guide s’applique à tous les assistants et contributeurs : Claude, Codex, Antigravity, Gemini, Cursor et les humains. Le workflow `.github/workflows/pages.yml` bloque la publication quand un écran change sans l’avoir annoncé. Ce document explique contre quoi chaque commit est comparé et comment déclarer un changement voulu.

## Référence : le dernier déploiement réussi

- Une étape commune, « Build the last deployed version as visual reference », cherche le dernier run Pages réussi sur `main` avec `gh run list`.
- Elle construit ce commit une seule fois dans `$GOONK_VISUAL_REFERENCE`. Son SHA est dans `$GOONK_VISUAL_REFERENCE_SHA`.
- Toutes les comparaisons utilisent ce répertoire : matrice d’écrans, Storybook, bibliothèque hébergée, devis d’amélioration, reprise de session et démarrage temporaire.
- **N’épinglez jamais de SHA de référence dans `pages.yml`**, ni de fichier copié depuis un ancien commit. Un commit est comparé uniquement à ce qui est en ligne. Seuls ses propres changements apparaissent comme écarts.
- Si plusieurs commits attendent leur déploiement, ils sont comparés ensemble au dernier vert. Les déclarations de tous ces commits comptent.
- Le premier run réussi après un commit devient la nouvelle référence. Il n’y a rien à mettre à jour à la main.

## Captures réutilisées et comparaisons sautées

- Chaque job publie ses captures candidates dans l’artefact `visual-baseline-<suite>`, gardé 30 jours. Le run suivant télécharge celui du dernier run vert et s’en sert comme référence (`$GOONK_VISUAL_BASELINE`). Il ne capture donc plus que la version courante, ce qui divise environ par deux la durée des comparaisons de la matrice. Si une capture manque, par exemple pour un écran nouveau ou un premier run, la référence est recapturée depuis `$GOONK_VISUAL_REFERENCE`.
- Si aucun fichier visuel n’a changé depuis le dernier run vert, les étapes `Compare …` sont sautées (`GOONK_VISUAL_SKIP=1`) et les captures précédentes sont republiées telles quelles. Sont considérés comme visuels `web/`, `src/`, `work/browser-tests/`, `tests/quality/`, `scripts/build-ui*`, `package.json`, `package-lock.json` et `pages.yml`. Un commit de documentation ou du moteur C++ ne relance donc que les contrôles fonctionnels.
- **Choix automatique entre version courte et complète** : pendant la passe candidate, la matrice enregistre, pour chaque capture, les fichiers chargés et le DOM vu (`deps-*.json`, publiés avec les captures, plus `baseline-sha.txt`). Au run suivant, `compare-screen-matrix.mjs` compare le commit de ces captures au commit courant. Il ne recapture que les écrans que les changements peuvent toucher ; les autres reprennent les captures du dernier run vert, et leur comparaison reste dans le rapport. Dès que la preuve manque, la suite repasse en version complète : changement d’outil de capture, de Playwright, d’un paquet ou de `build-ui`, CSS illisible ou global (`@font-face`, `@keyframes`, `:root`), carte absente ou incomplète. Les règles sont détaillées dans [le guide de la file d’attente visuelle](visual-queue.md). La variable de dépôt `GOONK_VISUAL_IMPACT=0` force la version complète.
- Une ligne `Visual-change:` n’est reconnue que si elle contient uniquement des noms de suites séparés par des virgules.

## Résultats repris de la qualification

La publication ne rejoue pas un contrôle que la qualification `qualify/**` a déjà réussi sur le même code. L’étape « Accept the results already qualified on the same code » lit le run nommé par `COVERAGE_EVIDENCE_RUN` dans `pages.yml`, puis applique `tests/quality/qualification/reuse-rules.mjs`. Un contrôle est repris seulement si toutes ces conditions sont vraies :

- l’API GitHub confirme un run `qualify-lot.yml` réussi, du même dépôt, au SHA épinglé, dont tous les jobs sont verts ;
- entre ce SHA et le commit publié, seuls changent `MIGRATION_TYPESCRIPT.md`, les fiches `docs/typescript-migration/lots/` et les numéros de preuve de l’étape de couverture dans `pages.yml` ;
- chaque archive reprise vient de ce run et correspond à l’empreinte donnée par l’API ;
- les comparaisons ont utilisé le dernier déploiement réussi actuel et les mêmes déclarations `Visual-change:` ;
- les captures de la suite sont complètes, et la suite est déclarée si et seulement si elle a changé ;
- pour le jeu assemblé, la publication reconstruit le paquet de test et obtient la même empreinte.

Sinon, `tests/quality/qualified.sh` lance le contrôle comme avant, et le journal donne la raison après « Runs again ». Les captures reprises sont republiées dans `visual-baseline-<suite>` pour le run suivant.

La publication rejoue toujours : le lint, les ratchets, Vitest, la preuve de couverture, Storybook, les ponts de stockage, les devis d’armée, la reprise de session, le cycle de vie, la construction et `verify:web`. Elle vérifie aussi les fichiers en ligne après le déploiement.

`tests/quality/packaged-checks.sh` et `tests/quality/quality-journeys.sh` portent la liste des contrôles du jeu assemblé et des parcours. Les deux workflows les appellent ; un contrôle s’ajoute donc à un seul endroit.

Les parcours avec le vrai moteur sont listés dans `tests/quality/engine-journeys/<partie>.txt`, une ligne `nom du contrôle|script|VARIABLE=valeur` chacun. Chaque fichier devient une partie parallèle du job `engine` de `qualify-lot.yml`, limitée à 12 minutes. La publication les reprend selon les mêmes conditions, ou les rejoue toutes à la suite. Un nouveau lot ajoute son propre fichier, sans toucher aux workflows.

## Déclarer un changement visuel voulu

Ajoutez au message du commit une ligne de ce type, en début de ligne :

```text
Visual-change: market
Visual-change: market, gameplay
```

- Le nom est celui de la suite passée au script de comparaison. Pour `compare-screen-matrix.mjs`, c’est le troisième argument (`market`, `campaigns`, `hero-exchange-split`, etc.). Sans argument, c’est `gameplay`, qui correspond aux écrans du menu de jeu.
- Les autres noms sont `storybook`, `hosted-library`, `army-quotes`, `session-recovery` et `temporary-boot`.
- Pour une suite déclarée, les écarts sont publiés dans l’artefact de l’étape, puis la publication continue.
- Pour un écran nouveau qui n’existe pas encore dans la référence, l’échec de capture de la référence est toléré si la suite est déclarée. La passe candidate doit quand même réussir.
- **Toute suite non déclarée dont un écran change bloque le déploiement.** C’est la protection contre les régressions.
- **`Visual-change: all` est refusé** : le workflow s’arrête et demande de nommer les suites. Pour une refonte globale, listez toutes les suites touchées ; chacune garde son rapport d’écarts, et les captures du commit deviennent la référence une fois déployé.

Le module `tests/quality/visual-changes.mjs` lit ces déclarations dans `GOONK_VISUAL_CHANGES`. Les scripts de comparaison l’utilisent pour leur code de sortie.

## Bruits neutralisés une fois pour toutes

Ne compensez pas ces écarts au cas par cas. Ils sont traités dans les outils communs :

- **Tolérance de couleur** : jusqu’à 8 niveaux par canal RVB, avec l’alpha strict (`tests/quality/storybook-pixels.mjs`). Elle absorbe les dégradés, mais pas un changement de couleur visible.
- **Anticrénelage et pixels isolés** (`tests/quality/visual/pixel-tolerance.mjs`, choix du propriétaire le 10 décembre 2026) :
  - un pixel situé sur un bord adouci entre deux zones unies, dans l’une ou l’autre capture, est compté comme anticrénelage et toléré ;
  - restent tolérés au plus **32 autres pixels par écran**, à condition qu’aucun groupe de pixels voisins n’en compte plus de **4** ;
  - au-delà, tous les pixels changés bloquent. Un vrai changement d’écran (survol, bordure, décalage, texte) touche des centaines ou des milliers de pixels groupés et reste bloquant ;
  - les pixels tolérés apparaissent en orange dans l’image des écarts, les pixels bloquants en rouge.
- **Réglages communs de lancement** : `work/browser-tests/stable-capture.mjs` lance tous les navigateurs de comparaison. Dans Chromium, le lissage LCD du texte est coupé (`--disable-lcd-text`) : il variait selon la composition des calques et produisait des reflets de quelques pixels.
- **Racines remises en haut** : avant chaque capture de la matrice, la fenêtre, `#mobile-viewport` et `#mobile-app` reviennent en haut (décalage de 28 px observé dans WebKit).
- **Capture sans état d’interaction** : `work/browser-tests/material-screen-matrix-e2e.mjs` passe à Playwright une feuille propre à la capture. Elle retire les contours de focus et masque les ondes MUI. Sur mobile, la souris virtuelle sort de la fenêtre avant chaque capture pour supprimer le survol. Cette feuille n’est jamais servie au jeu.
- **Délais** : délai Playwright par défaut de 15 s dans le runner de la matrice, parce que les serveurs GitHub sont plus lents qu’un poste local.

## Double capture et navigateur planté

- Quand un écran de la matrice diffère de la référence, `compare-screen-matrix.mjs` recapture une fois les écrans concernés dans `repeat/`. Si les deux captures du même commit diffèrent entre elles, le rapport écrit « Capture instable sur … ». L’écart **reste bloquant** : il signale un défaut de l’outil de capture à corriger, et les deux images sont dans l’artefact (`actual/` et `repeat/`).
- Un test navigateur dont le navigateur se ferme ou plante (« Target page, context or browser has been closed ») est relancé **une seule fois** par `work/browser-tests/retry-browser-crash.mjs`. La relance est signalée par un avertissement dans GitHub Actions. Un deuxième échec, ou tout échec d’assertion, bloque.

- Quand les deux captures candidates concordent et que la référence provient d’un artefact, la matrice recapture les écrans concernés depuis le dernier déploiement réussi. Le rapport conserve l’écart initial et le résultat de la nouvelle comparaison. Tout écart confirmé et toute capture candidate instable restent bloquants.

Si un écart apparaît alors que le code de l’écran n’a pas changé, reproduisez-le localement en capturant deux fois la même révision. Si l’écart persiste, il vient de l’outil de capture : corrigez la cause dans le runner commun, pas dans l’écran.

## Validation locale rapide

Pour valider un changement CSS sans relancer toute la matrice, utilisez la file d’attente locale : `npm --prefix tests/quality run visual -- short`. Elle ne capture que les écrans que le changement peut toucher, reprend après un échec et écrit son rapport. Voir [le guide de la file d’attente visuelle](visual-queue.md).

## Réplique locale de la CI

Avant de pousser, `tests/quality/ci-local.mjs` exécute sur le poste les mêmes étapes que `pages.yml`. Il relit le workflow lui-même, donc il ne peut pas en diverger.

```bash
npm --prefix tests/quality run ci:local -- --suite packaged-game
```

- `--suite <nom>` (répétable) choisit parmi `quality`, `town-campaign`, `troop-management`, `hosted`, `gameplay` et `packaged-game`. Sans cette option, les six suites passent l’une après l’autre ; comptez plusieurs heures.
- `--step <texte>` limite l’exécution aux étapes dont le nom contient ce texte. La référence visuelle est toujours construite. Les étapes de construction préalables, comme « Test and build the public game », ne sont pas rejouées : un filtre trop étroit peut donc tester un moteur ancien.
- `--list` affiche les étapes d’une suite. `--keep-going` continue après une étape en échec.
- Le script teste l’arbre de travail, modifications non commitées comprises. Les lignes `Visual-change:` des commits locaux non poussés sont prises en compte, de même que `GOONK_VISUAL_CHANGES`.
- Le port d’une étape qui déclare `PORT` est remplacé par un port libre quand il est occupé. Les sorties vont dans le dossier temporaire du système, sous `goonk-ci-local/`. L’historique des résultats est dans `history.log`.
- Les étapes `uses:` (checkout, artefacts) et les installations sont ignorées. Elles supposent les navigateurs Playwright déjà installés, ainsi que `gh` connecté et `ruby` disponibles.
- Les rendus macOS et Linux diffèrent légèrement. Comme la référence et la version courante sont capturées sur la même machine, la comparaison locale reste valable, mais un écart propre à Linux n’apparaît qu’en CI. Pour le voir avant de pousser, utilisez la commande Linux ci-dessous.

## Comparer sous Linux comme la CI

`tests/quality/ci-linux.sh` copie l’arbre de travail (fichiers non suivis compris, hors fichiers ignorés) dans l’image Playwright de la CI, dont la version est lue dans `package-lock.json`. Il installe les dépendances, construit `build:ui`, puis lance la commande. Avec `--ref`, il prépare aussi ce commit dans `/ref`. Les sorties sont dans `$TMPDIR/goonk-ci-linux/`, monté sur `/out`.

```bash
tests/quality/ci-linux.sh --ref origin/main --platform linux/amd64 -- node tests/quality/compare-screen-matrix.mjs /ref /out/market market
```

- `--platform linux/amd64` reproduit exactement les serveurs GitHub ; sans cette option, un Mac Apple Silicon exécute l’image ARM, plus rapide mais avec de rares écarts propres à ARM.
- Docker Desktop doit être lancé ; fermez-le ensuite avec le skill `release-docker-desktop` s’il est inoccupé.

## Reproduire localement

```bash
node tests/quality/compare-screen-matrix.mjs <répertoire-de-référence> <répertoire-de-sortie> [suite]
```

- Le répertoire de référence est un export du commit à comparer, avec `npm ci` et `npm run build:ui`. Le runner de capture vient toujours de la version courante.
- Passer la version courante comme référence vérifie la stabilité des captures : le résultat attendu est 0 écart.
- `GOONK_VISUAL_CHANGES=market` simule une déclaration.
- Les sorties contiennent `expected/`, `actual/`, `differences/` et `comparison.json`. Gardez-les hors de Git.

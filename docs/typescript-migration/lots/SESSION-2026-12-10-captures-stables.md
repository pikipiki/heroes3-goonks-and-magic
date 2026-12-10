# Session du 10 décembre 2026 — Captures stables

Claude Code, branche `captures-stables` créée depuis `origin/main` `3c549c21`, dans le worktree de `rangs-v2`. Compteur non exposé. Le lot de migration reste [P01-09](P01-09.md) et aucune phase ne change. Le jeu ne change pas : seuls les outils de comparaison et de test sont touchés. Le propriétaire a choisi « Stabiliser + petite tolérance » et autorisé Docker, le commit et le push pour ce lot.

## Constat

Sur 30 runs `pages.yml` du 6 au 10 décembre, 1 succès, 14 échecs et 14 annulations. Sur 12 échecs analysés, 11 venaient d’écarts de pixels, 5 de délais dépassés et 3 d’un navigateur fermé. Les écarts du jour : survol résiduel après `tap()`, lissage LCD du texte et racine décalée de 28 px dans WebKit.

## Delta

- Comparateur (`tests/quality/storybook-pixels.mjs`, `tests/quality/visual/pixel-tolerance.mjs`) : les pixels d’anticrénelage (bord adouci entre deux zones unies, dans l’une ou l’autre capture) sont tolérés. Au plus 32 autres pixels par écran le sont aussi, sans groupe de plus de 4 pixels voisins. Au-delà, tout bloque. Les pixels tolérés sont en orange dans l’image des écarts. Résultats sur les images réelles du jour : reflet LCD du démarrage, 8 pixels tolérés ; survol de `hero-exchange-split`, 752 et 335 pixels bloquants ; décalage de la guilde, 94 843 pixels bloquants.
- `Visual-change: all` est refusé par `pages.yml` ; `visual-changes.mjs`, `visual/ci-impact.mjs` et `visual/report.mjs` ne reconnaissent plus `all`.
- Double capture (`tests/quality/visual/stability.mjs`) : un écran de la matrice en écart est recapturé une fois dans `repeat/`. Si les deux captures du même commit diffèrent, le rapport écrit « Capture instable sur … ». L’écart reste bloquant.
- Lancement commun (`work/browser-tests/stable-capture.mjs`) : la matrice et les cinq autres comparaisons lancent leurs navigateurs avec les mêmes réglages. Le lissage LCD est désormais coupé dans Chromium sur tous les écrans, et plus seulement pour la construction et `town-army-split`. Toutes les captures Chromium de la matrice changent une fois, uniquement sur le bord des textes : les suites sont déclarées par leur nom dans le commit.
- Relance unique (`work/browser-tests/retry-browser-crash.mjs`) : les 29 tests navigateur autonomes de `pages.yml` sont relancés une seule fois si le navigateur se ferme ou plante, avec un avertissement GitHub. La matrice avait déjà cette relance (`screen-capture-process.mjs`).
- Vitest : le transport sans réseau sert un catalogue de traduction vide et valide au lieu d’une erreur 503. Le message « Translation catalogue unavailable » disparaît (30 occurrences dans le dernier run vert). Le vrai dictionnaire n’est pas servi : il traduisait les textes en cours de test et rendait 4 tests dépendants du moment de chargement.
- `tests/quality/ci-linux.sh` lance une commande dans l’image Playwright de la CI, sur une copie de l’arbre de travail et, avec `--ref`, d’un commit de référence.
- Documentation : `docs/visual-comparisons.md` et `AGENTS.md`.

## Validations

- Comparateur sur les images réelles du jour : reflet LCD toléré (8 pixels), survol (752 et 335 pixels) et décalage de 28 px (94 843 pixels) bloquants.
- 1 476 tests Vitest, couverture 100 % sur les quatre mesures ; nouveaux tests du comparateur, de la double capture et de la relance unique. 0 message « Translation catalogue unavailable ».
- `lint`, `check:dom`, `check:format`, ratchet des commentaires JS (1 468, aucun ajout).
- `tests/quality/ci-linux.sh --ref HEAD --platform linux/amd64` : `compare-screen-matrix.mjs` sur `hero-exchange-split`, ancienne version contre nouvelle, 96 comparaisons, 0 écart.
- Chromium ARM dans la même image, 54 écrans à 360 px : couper le lissage LCD change le bord des textes de tous les écrans. Les suites de la matrice sont donc déclarées par leur nom dans le commit. Docker Desktop est refermé.

## Reste à faire

- Avertissements `act(...)` de React : ils n’apparaissent que sous Linux avec Node 22 (57 « not configured » et 57 « not wrapped » dans le run 48531423872), aucun sous Node 26 sur le Mac. Avec `IS_REACT_ACT_ENVIRONMENT` activé pour tous les tests DOM, 285 avertissements « not wrapped in act » apparaissent dans une trentaine de fichiers, surtout les adaptateurs natifs MUI (`src-ui-runtime-*`). Les corriger puis rendre l’avertissement bloquant fait l’objet d’un lot séparé, à proposer au propriétaire.
- Versions de Playwright : la racine utilise `playwright-core` 1.56.1, `tests/quality` `playwright` 1.65.2. Les comparaisons visuelles passent par la version racine, identique à l’image Docker de `ci-linux.sh`, sauf `compare-storybook.mjs` qui utilise la version de `tests/quality`. Aligner les deux versions change les navigateurs de toutes les captures : à faire dans un lot dédié.
- Réduire le parallélisme des navigateurs sur le runner : non traité dans ce lot.

## Prochaine action

Suivre le run Pages du commit jusqu’à la publication.

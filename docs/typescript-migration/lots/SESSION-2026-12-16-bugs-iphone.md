# Session du 16 décembre 2026 — retours iPhone

Claude Code, checkout principal `main` au-dessus de `7fee1a81`, sans push. Compteur non exposé. Les positions des lots TypeScript sont conservées. Reproductions avec le paquet local (`prepare:web`, `build-site`) dans Chromium et WebKit, en 390×844 et 844×390.

## Delta

- Déplacement d’artefact vers une case occupée : le moteur échange les objets et garde l’ancien en main, si bien que la barre « Déplacement » restait affichée après « Valider ». `web/artifact-swap-return.mjs` repose l’objet déplacé dans sa case d’origine, ou dans la première case libre du sac, dès que l’échange est visible. La barre se ferme. Tests `artifact-swap-return.test.mjs`.
- Sac du héros : dans WebKit, l’icône d’une case du sac, de hauteur `100%` dans une rangée de grille, était peinte sous sa boîte et recouvrait le nom. La hauteur de l’icône reprend celle de sa rangée (`--ui-touch` moins `--ui-space-2`), le nom s’affiche en entier sous l’icône.

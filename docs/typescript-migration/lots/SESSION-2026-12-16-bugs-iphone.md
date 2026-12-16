# Session du 16 décembre 2026 — retours iPhone

Claude Code, checkout principal `main` au-dessus de `7fee1a81`, sans push. Compteur non exposé. Les positions des lots TypeScript sont conservées. Reproductions avec le paquet local (`prepare:web`, `build-site`) dans Chromium et WebKit, en 390×844 et 844×390.

## Delta

- Déplacement d’artefact vers une case occupée : le moteur échange les objets et garde l’ancien en main, si bien que la barre « Déplacement » restait affichée après « Valider ». `web/artifact-swap-return.mjs` repose l’objet déplacé dans sa case d’origine, ou dans la première case libre du sac, dès que l’échange est visible. La barre se ferme. Tests `artifact-swap-return.test.mjs`.
- Sac du héros : dans WebKit, l’icône d’une case du sac, de hauteur `100%` dans une rangée de grille, était peinte sous sa boîte et recouvrait le nom. La hauteur de l’icône reprend celle de sa rangée (`--ui-touch` moins `--ui-space-2`), le nom s’affiche en entier sous l’icône.
- Commandant : le bouton « Arbre de spécialisation » fermé reçoit la classe `primary` (bouton plein rouge) ; ouvert, il garde son rôle de retour. Salle de recrutement : « Tout recruter » (« Tout » en paysage) reçoit la classe `primary`. Tests DOM adaptés.

- « Tout recruter » de la salle de recrutement restait doré : `mobile-compact.css` imposait un fond doré à `[data-recruit-all]` et à la confirmation, et la reconstruction de l’en-tête en portrait perdait la classe `primary`. La règle est retirée, la classe est remise au rendu de la salle et à la reconstruction de l’en-tête ; test DOM `mobile-construction`.

- Fenêtre de recrutement de l’habitation (double tap sur le Nid royal d’Adibou), portrait : sous WebKit, la hauteur `max-content` de la seconde carte ignorait son image (`aspect-ratio`) ; la carte « Adibou royal / II » était écrasée et son image débordait sur « Adibou / I ». En portrait, les cartes se partagent la hauteur à parts égales et l’image remplit l’espace restant de sa carte. Vérifié en 430×932, 390×844, 360×780 et 320×568.

- Armée en paysage 932×430 (iPhone 14 Pro Max) : la case « Scinder » n’était empilée au-dessus de son libellé que pour les paysages de 420 px de haut au plus. Au-delà, case et libellé restaient côte à côte dans une colonne de 87 px et « Retour » recouvrait la fin du mot. La disposition empilée s’applique désormais à tout paysage. Vérifié en 932×430 (ouverture directe et rotation depuis 430×932), 844×390, 568×320, 1180×820 et 1366×1024.

## Non reproduits

- Guilde des voleurs après fermeture et rotation : la vue se redessine correctement en WebKit 390×844 puis 844×390, ouverte ou fermée. Le scintillement au défilement n’a pas été observé.

## Validations

- Vitest : `artifact-swap-return`, `hero-equipment*`, `dialog-presentation-commander`, `creature-presentation-recruit` passent. Hook pré-commit (lint indexé, Prettier, ratchets) passé.
- Vrai moteur, paquet local, WebKit : échange d’artefact puis « Valider » ferme la barre ; noms du sac entiers en 390×844 et 844×390 ; boutons rouges du commandant et de la salle.
- Non exécutés : matrice visuelle complète et CI Pages (aucun push).

## Reste à faire

- Obtenir de Franky la route ou une capture précise pour les trois cas non reproduits.
- Pousser sur demande de Franky, avec `Visual-change:` pour les suites touchées (`troop-management`, `town-campaign`).

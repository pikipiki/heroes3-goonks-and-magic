# Session du 16 décembre 2026 — retours iPhone

Claude Code, checkout principal `main` au-dessus de `7fee1a81`, sans push. Compteur non exposé. Les positions des lots TypeScript sont conservées. Reproductions avec le paquet local (`prepare:web`, `build-site`) dans Chromium et WebKit, en 390×844 et 844×390.

## Delta

- Déplacement d’artefact vers une case occupée : le moteur échange les objets et garde l’ancien en main, si bien que la barre « Déplacement » restait affichée après « Valider ». `web/artifact-swap-return.mjs` repose l’objet déplacé dans sa case d’origine, ou dans la première case libre du sac, dès que l’échange est visible. La barre se ferme. Tests `artifact-swap-return.test.mjs`.
- Sac du héros : dans WebKit, l’icône d’une case du sac, de hauteur `100%` dans une rangée de grille, était peinte sous sa boîte et recouvrait le nom. La hauteur de l’icône reprend celle de sa rangée (`--ui-touch` moins `--ui-space-2`), le nom s’affiche en entier sous l’icône.
- Commandant : le bouton « Arbre de spécialisation » fermé reçoit la classe `primary` (bouton plein rouge) ; ouvert, il garde son rôle de retour. Salle de recrutement : « Tout recruter » (« Tout » en paysage) reçoit la classe `primary`. Tests DOM adaptés.

- « Tout recruter » de la salle de recrutement restait doré : `mobile-compact.css` imposait un fond doré à `[data-recruit-all]` et à la confirmation, et la reconstruction de l’en-tête en portrait perdait la classe `primary`. La règle est retirée, la classe est remise au rendu de la salle et à la reconstruction de l’en-tête ; test DOM `mobile-construction`.

- Fenêtre de recrutement de l’habitation (double tap sur le Nid royal d’Adibou), portrait : sous WebKit, la hauteur `max-content` de la seconde carte ignorait son image (`aspect-ratio`) ; la carte « Adibou royal / II » était écrasée et son image débordait sur « Adibou / I ». En portrait, les cartes se partagent la hauteur à parts égales et l’image remplit l’espace restant de sa carte. Vérifié en 430×932, 390×844, 360×780 et 320×568.

- Armée en paysage 932×430 (iPhone 14 Pro Max) : la case « Scinder » n’était empilée au-dessus de son libellé que pour les paysages de 420 px de haut au plus. Au-delà, case et libellé restaient côte à côte dans une colonne de 87 px et « Retour » recouvrait la fin du mot. La disposition empilée s’applique désormais à tout paysage. Vérifié en 932×430 (ouverture directe et rotation depuis 430×932), 844×390, 568×320, 1180×820 et 1366×1024.

- Guilde des voleurs après verrouillage puis rotation : la capture iPhone montre une application de 430 px de large sur toute la hauteur d’un paysage de 932×430, soit la géométrie produite quand Safari rend au réveil un `visualViewport` carré (430×430) alors que l’orientation et la mise en page sont déjà en paysage. `anchorMobileViewport` gardait ce carré. Une fenêtre visible carrée est désormais réparée par la taille alignée sur l’orientation, et ne sert plus à juger les unités CSS. Le chien de garde de 250 ms réécrivait aussi `inset`, `left`, `top`, `data-orientation` et `data-notch-side` à chaque passage, même sans changement, ce qui invalidait la mise en page de toute l’application pendant le défilement : seules les valeurs modifiées sont écrites. Test `mobile-viewport.dom.test.mjs`. Simulation WebKit (page masquée, rotation 430×932 → 932×430, réaffichage) : vue correcte, plus aucune réécriture de `#mobile-viewport` pendant le défilement. Le vrai Safari iOS reste à vérifier sur l’appareil.

- Correctif du run Pages 49889551045 (12 commits poussés avec l'accord de Franky) : les empreintes des fichiers validés (`dialog-presentation.mjs`, `creature-presentation.mjs`, `mobile-compact.css`, `recruitment-view.css`, `reference-layout.css`) sont mises à jour dans les validations ERA ; en 320×568, les portraits des formes à recruter gardent 42 px au moins (la liste défile) au lieu de 17 px, conformément au contrôle « Evolution portraits use a square surface with room to paint » ; les déclarations `Visual-change:` utilisent les noms de suites de comparaison (`commander-level`, `gameplay`) et non les noms de jobs.

## Validations

- Vitest complet avec couverture : 1 493 tests, seuils de 100 % tenus. Hook pré-commit (lint indexé, Prettier, ratchets) passé.
- Vrai moteur, paquet local, WebKit : échange d’artefact puis « Valider » ferme la barre ; noms du sac entiers en 390×844 et 844×390 ; boutons rouges du commandant et de la salle.
- Non exécutés : matrice visuelle complète et CI Pages (aucun push).

## Reste à faire

- Vérifier sur l’iPhone la guilde après verrouillage et rotation : la simulation navigateur ne reproduit pas les valeurs de Safari au réveil.
- Suivre le run Pages du correctif jusqu’au déploiement.

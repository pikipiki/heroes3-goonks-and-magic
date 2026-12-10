# Session du 10 décembre 2026 — Rangs v2 de la fiche créature

Claude Code, branche `rangs-v2` créée depuis `origin/main` `ce0bd542`, dans un worktree séparé. Compteur non exposé. Le lot de migration reste [P01-09](P01-09.md) et aucune phase ne change. Le propriétaire valide la branche avant toute fusion dans `main`.

## Delta

- Fiche créature : le bloc d’expérience remplace l’ancien accordéon par un aperçu de rang (`web/creature-rank-preview.mjs`). Un Slider choisit le rang. Deux onglets, verticaux en paysage, montrent le détail avec Chips de gain et jauges, ou le radar des cinq forces. Les valeurs du détail partent de la grille du haut, bonus de héros compris, plus l’écart entre le rang choisi et le rang actuel. Le radar et les jauges restent sur les valeurs de rang.
- Moteur : `MobileBridge.cpp` ajoute `stats` (attaque, défense, dégâts min/max, PV, vitesse) à chaque entrée `experienceRanks`, calculées sur un aperçu rattaché aux effets globaux. Archive `outputs/vcmi-wasm-goonk-0.4.313-rank-stats-engine.tar.gz` (SHA-256 `02926b141f7c16fc34f980b59ea0119db63549b763baf6282b804894bc7c6826`), sélectionnée par `prepare-web.mjs`.
- Goonk : les créatures Goonk n’avaient aucun bonus de rang. Chaque créature reçoit le barème WoG de son niveau (`crexpbon.txt`, lignes −1 à −7 : attaque, défense, dégâts max et min) et +5 % de PV par rang, comme Adibou. Les 22 créatures sans profil ERA reçoivent la courbe d’expérience des créatures d’origine du même niveau. Le niveau 7 final reprend la courbe des niveaux 7 améliorés. Sans profil ERA, la limite de rang native décale tous les bonus d’un rang. `scripts/goonk-experience-profiles.mjs` produit ces profils pour `build-adibou.mjs`.
- Runtime MUI : Chip `data-ui-tone`, LinearProgress `data-buffer`, repères de Slider `data-marks`.
- Empreintes des fiches de validation ERA et liaison historique de l’archive moteur actualisées.

## Validations

- `ninja -j32 html5` réussi dans Docker (volumes `dec6-opfs`), Docker Desktop refermé ensuite.
- 1 463 tests Vitest, couverture 100 % sur les quatre mesures, `web/creature-rank-preview.mjs` et `scripts/goonk-experience-profiles.mjs` ajoutés aux modules qualifiés.
- `check:dom`, `lint`, `check:format`, ratchets de commentaires JS et C++, porte qualité C++ (`--run-standalone`).
- `npm test` : 1 030 tests, tous verts quand les dépendances de `work/browser-tests` sont présentes.
- `prepare:web`, `build:web`, `verify:web`.
- `troop-equipment-native-e2e.mjs` avec le moteur reconstruit, Chromium en français et WebKit en anglais. DioupDioup (`goonk:bobopeExalted`, niveau 6) : rang 0 21/20, 26–36, 176 PV ; rang 5 25/24, 30–41, 220 PV ; rang 6 26/25, 31–42, 229 PV ; rang 10 30/29, 34–45, 264 PV. L’Archer garde ses valeurs.

## Correctif des captures « hero-exchange-split »

Les runs Pages 48450152534 et 48452681235 échouaient sur `hero-exchange-split` en Chromium : la case cible ou le bouton Confirmer gardait sa bordure de survol (`#ffe9a8`). Reproduit dans Docker (`mcr.microsoft.com/playwright:v1.56.1-noble`, Ubuntu 24.04) : 5 captures sur 28. Après un `tap()`, Chromium garde la dernière position tactile. Il réapplique `:hover` à cet endroit lors d’un recalcul de survol, déclenché par exemple par le style injecté à la capture, même après `mouse.move`. Les deux dernières actions du scénario passent donc par `click()`. Les touchers précédents restent tactiles.

Contrôles dans le même conteneur : 0 survol sur 40 captures instrumentées puis 50 captures non instrumentées, toutes largeurs (320 à 1180). Les images sont identiques au pixel près aux captures propres obtenues avec `tap()`. WebKit capture aussi les six cas. Docker Desktop est refermé.

## Correctif de l’écran de démarrage « Données prêtes »

Le run Pages 48521709075 échouait aussi sur `chromium-820-install-ready` (8 pixels), comme le dernier run vert, où l’écart n’était passé que par `Visual-change: all`. Les deux images sont capturées dans le même run. Les pixels en écart sont des franges bleutées de l’antialiasing sous-pixel (LCD) du texte, que Chromium active ou non selon la composition des calques (la barre de progression est animée). Reproduit sous Ubuntu 24.04 avec Docker : 22 captures sur 57 différaient d’une capture du même code. Avec `--disable-lcd-text`, déjà employé par la matrice d’écrans, 0 écart sur 72 captures. `compare-temporary-boot.mjs` complet, 3 fois : 64 comparaisons, 0 écart. Docker Desktop est refermé.

Le même run échoue sur `thieves-rankings` en WebKit (320, 360 et 430 px, environ 100 000 pixels). Les largeurs touchées changent d’un run à l’autre : l’écart est intermittent. Sur les images de la CI, tout l’écran est remonté d’exactement 28 px, et le fond de l’application apparaît sous le cadre. Une racine de l’application était donc défilée au moment de la capture. Le défaut ne se reproduit pas dans Docker : six essais en ARM et en x86, écran seul et séquence complète de 54 écrans. La préparation des captures remettait déjà la fenêtre, `#mobile-viewport` et `#mobile-app` en haut, mais seulement pour le grimoire et l’inspection de combat. Elle le fait maintenant avant chaque capture. Sur les 54 écrans, en WebKit et en Chromium à 360 px, aucune capture ne change. L’efficacité sur la CI reste à confirmer par le prochain run.

## Reste à faire

- Fusion dans `main` approuvée par le propriétaire, puis suivi des jobs GitHub Pages.
- Les paliers d’XP des créatures Goonk suivent maintenant les courbes ERA par niveau (par exemple 105 000 XP au rang 10 pour le niveau 6, contre 103 200 auparavant).

## Prochaine action

Contrôler le run GitHub Pages du push de `rangs-v2` et du correctif sur `main`.

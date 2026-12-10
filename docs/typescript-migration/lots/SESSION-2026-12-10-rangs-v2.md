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

## Reste à faire

- Revue du propriétaire puis fusion éventuelle dans `main`, suivie des jobs GitHub Pages.
- Les paliers d’XP des créatures Goonk suivent maintenant les courbes ERA par niveau (par exemple 105 000 XP au rang 10 pour le niveau 6, contre 103 200 auparavant).

## Prochaine action

Attendre la décision du propriétaire sur `rangs-v2`.

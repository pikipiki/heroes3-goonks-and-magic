# Dette de tests, parcours natifs (lot C), 22 décembre 2026

Branche `quality/agent-parcours-c-20261222`, partie de `1ca38085` et de G2. But : remplacer les attentes fixes et les contournements des parcours avec le vrai moteur par l’état que le moteur publie. Aucun changement du jeu, du moteur ni des preuves archivées.

## Méthode

- `native-journey.mjs` ouvre le jeu, choisit un scénario et passe par les libellés de l’interface en français et en anglais.
- `native-published-state.mjs` suit l’événement `goonk-state` émis par le moteur. Le test attend un mode, un solde ou une armée. Il ne lit plus la page par `evaluate`.
- `native-map-overlay.mjs` sert la carte d’essai par un proxy local. Il remplace l’écriture dans le système de fichiers du moteur. L’empreinte du catalogue est recalculée pour ce seul proxy ; le site testé n’est pas modifié.
- `native-hero-sheet.mjs` regroupe la fiche du héros. Les cartes d’essai sont dans `adibou-native-fixture.mjs` et `native-showcase-fixture.mjs`.

Le site d’essai doit être construit avec `GOONK_TEST_ORIGIN`, sinon la règle CSP bloque les scripts sur l’adresse locale.

## Avancement

| Parcours | Attentes avant → après | Contournements avant → après | État |
| --- | --- | --- | --- |
| `army-upgrades` | 0 → 0 | 10 → 1 | Réécrit |
| `adibou` | 5 → 0 | 18 → 0 | Réécrit |
| `hero-army-details` | 0 → 0 | 4 → 0 | Réécrit |
| `hero-spellbook` | 0 → 0 | 11 → 0 | Réécrit |
| `tavern-army-details` | 0 → 0 | 8 → 0 | Réécrit |
| `troop-equipment` | 0 | 7 | À faire |
| `troop-deployment` | 0 | 9 | À faire |
| `battle-target-picker` | 0 | 12 | À faire |
| `battle-performance` | 0 | 9 | À faire |
| `wog-four-lots-classic` | 0 | 5 | À faire |

Le contournement gardé dans `army-upgrades` envoie une confirmation périmée au moteur. Aucun bouton ne permet ce cas.

## Passages

Au moment de ce premier dépôt, chaque parcours réécrit est passé une fois sur WebKit. `army-upgrades` et `adibou` sont aussi passés une fois sur Chromium. Les trois autres n’ont pas atteint le menu en 240 secondes sur Chromium, serveur saturé. Les trois passages de suite sont en cours.

## Assertions modifiées

- `adibou` : le mode `ADIBOU_BASELINE`, sans appelant, est retiré. Les images du combat passent par le bouton « Cibles » au lieu d’une commande interne.
- `army-upgrades` : le panneau final « aucune évolution disponible » est maintenant vérifié.
- `tavern-army-details` : l’ancien parcours échouait déjà sur WebKit avant ce lot (menu `.hero-army-dock-tools .ui-overflow-trigger` absent). La réécriture passe par le bouton visible « Fiche ».

## Parcours liés à une preuve par leur empreinte, non touchés

`wog-henchmen`, `wog-mithril-enhancements`, `wog-options169`, `era-learning-stone`, `wog-henchmen-campaign`, `wog-mithril-university-native-cases`, `wog-source-artifact-native-assembly-cases`, `native-ui-actions`, `town-construction`.

Ils gardent leur dette tant que la preuve n’est pas rejouée avec le moteur.

## Orphelins

Sur 267 fichiers de la liste, 12 sont appelés par un workflow. Les 255 autres ne le sont pas, dont 116 sans aucune référence dans le dépôt. Ils portent 1 313 attentes fixes et 2 015 contournements. Deux d’entre eux servent d’auxiliaires à un parcours appelé : `battle-tactics-native-interaction.mjs` et `troop-rank-native-check.mjs`. Aucun n’est supprimé.

## Observation

En anglais, l’état du moteur nomme la garnison « Garnison » alors que l’écran affiche « Garrison ». Pour le reproduire : ouvrir une ville en anglais et lire `armies[0].name`.

## Prochaine commande

Réécrire `troop-equipment-native-e2e.mjs`, puis lancer chaque parcours réécrit trois fois sur Chromium et WebKit, et une contre-épreuve par type de réécriture.

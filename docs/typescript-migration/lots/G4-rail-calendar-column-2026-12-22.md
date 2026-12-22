# Colonne du calendrier dans le rail des modales

La publication [50964763149](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50964763149) du rail du hall a échoué dans la suite `town-campaign`. Seize écrans « score de campagne, défaite » en paysage diffèrent de la référence, dans Chromium et WebKit, en français et en anglais.

Le retrait du bouton de fermeture inactif a remplacé `:has(>[data-ui-rail-close][hidden])` par `:not(:has(>[data-ui-rail-close]))`. Ce sélecteur est moins spécifique. La règle générale `.ui-modal-rail-chrome:not([hidden])` de `phone-composition.css` l’emportait donc et donnait 48 px au calendrier au lieu de 40 px. Les ressources étaient resserrées d’autant.

Le correctif ajoute `:not([hidden])` au sélecteur et retrouve la spécificité d’origine. Aucun changement visuel n’est attendu sur ces écrans.

La vue stratégique reste retenue. Son retrait hors combat laisse 37 tests Vitest en échec, car leurs fixtures cherchent le canvas stratégique avant le montage. Ces fixtures sont à corriger avant sa promotion.

`purchase-context.css` est lié au témoin natif du source 127. Le [rejeu 50968207710](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50968207710) sur le commit `851be1d3`, qui porte ce même CSS, retrouve l’avertissement, la récompense, la sauvegarde et la limite quotidienne. L’attestation est mise à jour avec ses empreintes.

La suite `troop-management` a échoué pour la même cause sur 32 écrans de niveau du commandant. Avec le correctif, huit familles d’écrans de campagne et de ville sont identiques à la référence ([50968570655](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50968570655)), ainsi que les niveaux du commandant ([50969779664](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50969779664)).

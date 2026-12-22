# Colonne du calendrier dans le rail des modales

La publication [50964763149](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50964763149) du rail du hall a échoué dans la suite `town-campaign`. Seize écrans « score de campagne, défaite » en paysage diffèrent de la référence, dans Chromium et WebKit, en français et en anglais.

Le retrait du bouton de fermeture inactif a remplacé `:has(>[data-ui-rail-close][hidden])` par `:not(:has(>[data-ui-rail-close]))`. Ce sélecteur est moins spécifique. La règle générale `.ui-modal-rail-chrome:not([hidden])` de `phone-composition.css` l’emportait donc et donnait 48 px au calendrier au lieu de 40 px. Les ressources étaient resserrées d’autant.

Le correctif ajoute `:not([hidden])` au sélecteur et retrouve la spécificité d’origine. Aucun changement visuel n’est attendu sur ces écrans. Les comparaisons que l’échec avait empêchées dans la même suite sont exécutées sur la branche de qualification avant le nouveau push.

La vue stratégique reste retenue. Son retrait hors combat laisse 37 tests Vitest en échec, car leurs fixtures cherchent le canvas stratégique avant le montage. Ces fixtures sont à corriger avant sa promotion.

La branche de qualification compare huit familles d’écrans au dernier déploiement réussi.

Le premier passage des comparaisons s’est arrêté à l’installation des navigateurs. `ubuntu-latest` désigne maintenant Ubuntu 26.04, que la version de Playwright du dépôt ne prend pas en charge. Le workflow fixe `ubuntu-24.04`.

La suite `troop-management` a échoué ensuite sur 32 écrans de niveau du commandant, avec les mêmes écarts au pixel près. Cette famille est comparée à part avec le correctif.

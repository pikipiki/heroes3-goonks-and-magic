# Dette des tests DOM, 22 décembre 2026

Règle visée : `goonk/no-dom-test-bypass` dans `tests/quality/*.dom.test.mjs`. Départ : 2 990 occurrences dans 202 fichiers, à `05d13a1f`. Maintenant : 1,628 occurrences, 45 fichiers réécrits. Aucun fichier de `web/` ni de `src/` ne change.

## État

- Fait : quatre groupes réécrits, chaque fichier vert trois fois de suite sur le serveur.
- En cours : campagne de mutation comparée (675 défauts tirés au hasard, joués sur l’ancien puis le nouveau test). Sur les 130 premiers, 69 étaient attrapés avant et 66 le sont encore. Les trois pertes, toutes dans `lobby-choices`, sont rétablies : valeur de `data-setting` et arrêt immédiat de l’ouverture en attente. Chaque défaut fait de nouveau échouer le test.
- Prochaine commande : lire `/ephemeral/w/dom-a-mut1.jsonl` sur le serveur, corriger les tests, puis relancer la couverture complète avec `/ephemeral/w/ag-dom-a-full.sh`.

## Couverture

Après les groupes 1 et 2, 395 fichiers et 1 894 tests passent. La comparaison des 334 modules montrait deux pertes : `web/hero-equipment.mjs` (3 instructions, 1 branche) et `web/mobile.mjs` (1 instruction, 1 branche). Les deux tests sont corrigés ; la mesure complète est à refaire. `web/hill-fort.mjs` et `web/hill-fort-bridge.mjs` étaient déjà sous 100 % au départ.


## Fichiers réécrits

La colonne « signaux » compte les appels aux aides de `browser-signal-fixtures.mjs`. Ce sont des événements qu’un geste ne produit pas dans jsdom (image en erreur, page masquée, clic déjà en file). Ils sont déplacés dans une aide nommée, pas supprimés : il faut les retrancher du gain affiché par le lint.

| Fichier | Avant | Après | Signaux |
| --- | --- | --- | --- |
| mobile-battle-and-gestures | 63 | 1 | 6 |
| lobby-choices | 59 | 1 | 1 |
| mobile-army-and-exchange | 55 | 0 | 1 |
| hero-equipment-army-selection | 51 | 0 | 0 |
| mobile-town-and-battle | 49 | 0 | 0 |
| online-lobby-views | 49 | 0 | 0 |
| mobile-menus-and-map | 47 | 0 | 3 |
| town-building-menu-detail | 47 | 0 | 0 |
| hero-equipment-army | 45 | 0 | 0 |
| scenario-filters | 43 | 0 | 0 |
| spellbook-render | 41 | 0 | 5 |
| lobby-choices-refresh | 38 | 0 | 0 |
| mage-guild | 38 | 0 | 5 |
| mobile-dialogs-and-town | 38 | 0 | 4 |
| army-panel-refresh | 37 | 0 | 0 |
| cave-builder | 36 | 0 | 0 |
| hosted-match-create-catalog | 36 | 0 | 1 |
| session-recovery-install | 36 | 0 | 8 |
| campaign-dialog-and-guild | 35 | 0 | 1 |
| mobile-construction | 34 | 0 | 0 |
| progression-choices | 34 | 0 | 3 |
| troop-deployment-panel | 34 | 0 | 4 |
| hero-equipment-edges | 32 | 0 | 0 |
| creature-presentation-recruit | 30 | 0 | 0 |
| dialog-presentation-commander | 30 | 0 | 3 |
| hosted-turn-notifications-startup | 30 | 0 | 0 |
| marketplace | 30 | 0 | 4 |
| troop-panels | 30 | 0 | 1 |
| town-building-menu-projects | 29 | 0 | 1 |
| creature-presentation-details | 28 | 0 | 0 |
| town-building-menu-lifecycle | 27 | 0 | 0 |
| dialog-presentation-message | 26 | 0 | 1 |
| hosted-castles | 21 | 0 | 2 |
| hosted-match-create-submit | 21 | 0 | 1 |
| hosted-turn-notifications-late-socket | 12 | 0 | 0 |
| hosted-turn-notifications-edges | 11 | 0 | 0 |
| hosted-turn-notifications-presence | 11 | 0 | 0 |
| hosted-turn-notifications-scenario | 11 | 0 | 0 |
| hosted-turn-notifications-join | 7 | 0 | 0 |
| hosted-turn-notifications-views | 7 | 0 | 1 |
| hosted-turn-notifications-invitations | 6 | 0 | 0 |
| hosted-turn-notifications-seat-flows | 6 | 0 | 0 |
| hosted-turn-notifications-delete-retry | 5 | 0 | 2 |
| hosted-turn-notifications-recovery | 5 | 0 | 0 |
| hosted-turn-notifications-alerts | 4 | 0 | 0 |

Les deux occurrences restantes portent sur un champ caché vidé par le moteur et sur un bouton radio non coché. Elles vérifient un contrat interne qu’aucun geste n’atteint.

## Aides ajoutées

- `mobile-user-fixtures.mjs` : boutons par nom, clavier, listes MUI, gestes tactiles.
- `mobile-game-fixtures.mjs` : ouverture et fermeture de l’écran de jeu.
- `browser-signal-fixtures.mjs` : signaux du navigateur.
- `hosted-player-fixtures.mjs` : code de place, parties enregistrées, suppression.
- `town-menu-player-fixtures.mjs` : menu de construction.

## Correspondance des assertions

- Un sélecteur CSS devient un rôle et un nom, un libellé ou un texte exact. Une absence se vérifie avec la même requête.
- Un clic direct devient `userEvent.click`. La touche Entrée remplace le clic pour les boutons qui se retirent eux-mêmes, car `userEvent` échoue sur un nœud détaché.
- Une valeur écrite dans un champ devient une saisie ou un collage. Un choix de liste passe par la liste MUI ou par `selectOptions`.
- Les croix de fermeture se cherchent sous « Fermer » ou « Close » : la mise en page remplace le libellé propre au module.
- `hosted-turn-notifications-edges` ne saute plus la suppression quand le bouton manque : l’ancien test la rendait facultative.
- `troop-deployment-panel` ne force plus une option désactivée. La troupe devient indéployable par une mise à jour de l’état.
- `lobby-choices-refresh` et `mobile-menus-and-map` attendent la confirmation du moteur avant de changer un champ désactivé.

## Laissés tels quels

- `battle-dual-view-pointer` (32) : contrat technique du pointeur sur un canvas à géométrie simulée.
- `mobile-lobby-settings` (28) : contrôle surtout l’état interne des sélecteurs natifs (`dataset.updating`, `disabled`).

## Observations sur le jeu, vues dans jsdom seulement

- Geste à deux doigts en combat : si le premier doigt reste immobile, son relâchement compte comme un appui et sélectionne une case.
- Le champ `#hero-army-split-num` n’a pas de nom accessible.

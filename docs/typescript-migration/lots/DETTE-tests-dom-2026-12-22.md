# Dette des tests DOM, 22 décembre 2026

Règle visée : `goonk/no-dom-test-bypass` dans `tests/quality/*.dom.test.mjs`. Départ : 2 990 occurrences dans 202 fichiers, à `05d13a1f`. Maintenant : 1,628 occurrences, 45 fichiers réécrits. Aucun fichier de `web/` ni de `src/` ne change.

## État

- Fait : quatre groupes réécrits, chaque fichier vert trois fois de suite sur le serveur. Signaux ramenés à ceux du navigateur, compteur bloquant ajouté. `mobile-town-and-battle` et `online-lobby-views` sont alignés sur G4.
- En cours : mesure finale de couverture et rejeu final des 463 défauts que les anciens tests attrapaient.
- Prochaine commande : lire sur le serveur `/ephemeral/w/ag-dom-a-cov/full.log` et `/ephemeral/w/dom-a-replay.jsonl`.

## Lot G4

G4 (`d95adea4`) n’est pas encore dans `quality/agents-20261222`, et sa fusion touche un conflit de preuves ERA (`wog-source-transitions.json`) qui ne relève pas de ce lot. Un essai de fusion, non poussé, passe : 48 fichiers, 273 tests, avec les deux tests alignés. À l’intégration, garder la version de cette branche pour ces deux fichiers et ajouter une ligne dans `online-lobby-views`, après `expect(lobby.classic).toBe(true)` :

```js
expect(refresh).toHaveBeenCalledExactlyOnceWith()
```

Elle échoue tant que `web/online-lobby.mjs` n’a pas la version de G4.


## Fichiers réécrits

La colonne « signaux » compte les appels aux événements que le navigateur émet lui-même (voir plus bas). Ils ne sont pas supprimés : il faut les retrancher du gain affiché par le lint.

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
| mage-guild | 38 | 0 | 2 |
| mobile-dialogs-and-town | 38 | 0 | 3 |
| army-panel-refresh | 37 | 0 | 0 |
| cave-builder | 36 | 0 | 0 |
| hosted-match-create-catalog | 36 | 0 | 1 |
| session-recovery-install | 36 | 0 | 7 |
| campaign-dialog-and-guild | 35 | 0 | 0 |
| mobile-construction | 34 | 0 | 0 |
| progression-choices | 34 | 0 | 0 |
| troop-deployment-panel | 34 | 0 | 0 |
| hero-equipment-edges | 32 | 0 | 0 |
| creature-presentation-recruit | 30 | 0 | 0 |
| dialog-presentation-commander | 30 | 0 | 0 |
| hosted-turn-notifications-startup | 30 | 0 | 0 |
| marketplace | 30 | 0 | 0 |
| troop-panels | 30 | 0 | 0 |
| town-building-menu-projects | 29 | 0 | 0 |
| creature-presentation-details | 28 | 0 | 0 |
| town-building-menu-lifecycle | 27 | 0 | 0 |
| dialog-presentation-message | 26 | 0 | 0 |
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
- `hosted-player-fixtures.mjs` : code de place, parties enregistrées, suppression.
- `town-menu-player-fixtures.mjs` : menu de construction.

## Signaux du navigateur conservés

`browser-signal-fixtures.mjs` ne garde que ces événements. Une première version y cachait aussi des `change`, `input`, clics et touches qu’un joueur peut produire : la relecture l’a refusé. Ils passent maintenant par une vraie saisie, un vrai choix ou un vrai clic.

| Signal | Pourquoi il reste |
| --- | --- |
| `error` sur une image | Le navigateur l’émet quand le fichier manque. jsdom ne charge pas les images. |
| `visibilitychange`, `blur`, `focus`, `pageshow` | Changement d’onglet ou retour sur la page, sans action dans la page. |
| `resize`, `orientationchange` | Taille de la fenêtre et rotation de l’appareil. |
| `storage` | Émis par un autre onglet. |
| `pointercancel` | Le système reprend le geste (appel, défilement). |
| `close` sur un dialogue | Émis après `close()`. jsdom n’a pas les dialogues natifs, les tests les simulent. |
| `cancel` sur un dialogue | Émis par le navigateur après Échap ou le geste retour. jsdom ne le fait pas. |
| `goonk-open-army` | Exception : événement interne du jeu. `web/mobile.mjs` l’écoute, mais rien dans le dépôt ne l’émet. À supprimer avec son écouteur. |

`node lint.mjs` compte ces appels et tout `dispatchEvent` ou `fireEvent` placé hors des tests DOM, y compris sous un alias. Il échoue si un fichier dépasse `browser-signal-baseline.json`, si la référence n’est pas baissée après une réduction, ou si elle monte par rapport à `QUALITY_BASE`. `node lint.mjs --prune-suppressions` la baisse. Contre-épreuve : une référence abaissée d’une unité fait échouer le lint.

## Correspondance des assertions

- Un sélecteur CSS devient un rôle et un nom, un libellé ou un texte exact. Une absence se vérifie avec la même requête.
- Un clic direct devient `userEvent.click`. La touche Entrée remplace le clic pour les boutons qui se retirent eux-mêmes, car `userEvent` échoue sur un nœud détaché.
- Une valeur écrite dans un champ devient une saisie ou un collage. Un choix de liste passe par la liste MUI ou par `selectOptions`.
- Les croix de fermeture se cherchent sous « Fermer » ou « Close » : la mise en page remplace le libellé propre au module.
- `hosted-turn-notifications-edges` ne saute plus la suppression quand le bouton manque : l’ancien test la rendait facultative.
- `troop-deployment-panel` ne force plus une option désactivée. La troupe devient indéployable par une mise à jour de l’état.
- La copie du code personnel dans `hosted-turn-notifications-edges` vérifie maintenant le texte copié. Une première réécriture avait perdu cette étape ; la couverture complète l’a montré.
- Le second doigt se relève avec `userEvent`. La simulation neutralise `preventDefault` sur cet appui, sinon `userEvent` n’émet pas le relâchement.
- `mobile-town-and-battle` appuyait sur « Retour » dans le marché, que G4 retire. Il utilise maintenant un bouton resté d’un ancien écran et vérifie la commande 74, ce que l’ancien test ne faisait pas.
- `lobby-choices-refresh` et `mobile-menus-and-map` attendent la confirmation du moteur avant de changer un champ désactivé.

## Laissés tels quels

- `battle-dual-view-pointer` (32) : contrat technique du pointeur sur un canvas à géométrie simulée.
- `mobile-lobby-settings` (28) : contrôle surtout l’état interne des sélecteurs natifs (`dataset.updating`, `disabled`).

## Observations sur le jeu, vues dans jsdom seulement

- Geste à deux doigts en combat : si le premier doigt reste immobile, son relâchement compte comme un appui et sélectionne une case.
- Le champ `#hero-army-split-num` n’a pas de nom accessible.

# Dette des tests DOM, second lot, 22 décembre 2026

Règle visée : `goonk/no-dom-test-bypass` dans 75 fichiers `tests/quality/*.dom.test.mjs`. Ce lot suit la [première fiche](DETTE-tests-dom-2026-12-22.md) et réutilise ses auxiliaires. Branche : `quality/agent-dom-b-20261222`, qui contient les trois commits de `quality/agent-dom-a-20261222`.

État initial : 75 fichiers et 274 tests verts sur le serveur Linux.

## Reprise

- Fait : groupes 1 à 4 ci-dessous.
- En cours : les sept tests `hero-exchange-*` de la liste, puis `mobile-battle-spell-effects`.
- Prochaine commande : `node tests/quality/node_modules/.bin/vitest run --config tests/quality/vitest.config.mjs --project dom <fichier>`, puis `node lint.mjs --prune-suppressions` dans `tests/quality`.

## Méthode

Un fichier est retenu après quatre contrôles : trois passages verts de suite, aucune exception restante, aucune instruction ni branche perdue par rapport aux anciens tests du même groupe, et au moins un défaut volontaire détecté.

Les signaux du navigateur (perte de capture, changement de langue, page masquée) passent par `browser-signal-fixtures.mjs`. `native-contract-signals.mjs` envoie un formulaire sans la validation du navigateur, pour vérifier la garde du module. `game-menu-player-fixtures.mjs` ouvre le menu du jeu par ses boutons.

## Groupe 1

| Fichier | Exceptions supprimées | Changement notable |
| --- | --- | --- |
| `battle-dual-view-pointer` | 32 | Deux doigts réels au lieu de numéros de pointeur choisis. Le test des annulations est séparé de celui des flèches. |
| `mobile-lobby-settings` | 28 | Difficulté, château et sauvegarde choisis dans les commandes visibles. |
| `army-upgrades` | 26 | Boutons et dialogue par rôle. |
| `mobile-tavern` | 25 | La rumeur est ouverte par son bouton. |
| `campaign-views` | 24 | Listes MUI réelles. Le focus du bonus est vérifié en plus. |
| `hero-equipment-artefact-permissions` | 23 | Emplacements désignés par leur nom. |
| `dialog-presentation-campaign` | 22 | Boutons désignés par leur libellé. |
| `online-login-and-i18n` | 22 | La connexion passe dans `online-login-submission`, avec saisie au clavier et touche Entrée. Le texte transmis au moteur est vérifié. |
| `game-menu-settings` | 21 | Cases, listes et interrupteur du son actionnés comme un joueur. |
| `mobile-autosave-cancel-selection` | 20 | Sauvegarde choisie dans la fenêtre de choix. |
| `game-menu` | 12 | Fermeture par Échap depuis l’élément actif. |
| `game-menu-transitions` | 5 | Navigation par libellés. |

Défauts volontaires : 22 sur 22 détectés, au moins un par fichier.

Assertions modifiées :

- `mobile-autosave-cancel-selection` : MUI rend le focus au bouton supprimé, ce qui n’a pas d’effet. Le test vérifie que le module ne le demande pas et que ce bouton n’a pas le focus.
- `game-menu` : la touche `a` remplace Entrée pour vérifier que le menu garde les touches, car Entrée active le bouton sélectionné.

## Groupe 2

| Fichier | Exceptions supprimées | Changement notable |
| --- | --- | --- |
| `mobile-native-controls` | 27 | Commandes du bas de l’écran et du menu « Plus » désignées par leur nom. |
| `mobile-army-upgrade-entry` | 17 | Devis lu dans son dialogue. |
| `mobile-spell-targeting` | 17 | Cible touchée au doigt sur la scène ou choisie dans la liste. |
| `creature-rank-preview` | 16 | Rang choisi aux flèches du clavier. Le vrai radar est rendu et son nom est vérifié. |
| `creature-rank-preview-controls` | 10 | Même curseur, touche Fin pour un rang inconnu. |
| `mobile-weekly-recruits` | 16 | Tableau lu par ses cellules. |
| `mobile-army-closed-receipt` | 15 | Transferts désignés par leur libellé. |
| `src-ui-runtime-interactions` | 18 | Clavier et clics réels sur les composants MUI. |
| `src-ui-runtime-lifecycle` | 17 | Double clic réel sur la confirmation. |

Défauts volontaires : 19 détectés, au moins un par fichier. Quatre essais ont d’abord survécu :

- `mobile-army-closed-receipt` cherchait « Déplacement non confirmé. », un message que le jeu n’affiche plus. L’ancien test ne pouvait donc pas échouer sur ce point. Il cherche maintenant « Aucun changement confirmé » et détecte un minuteur oublié.
- `creature-rank-preview-controls` vérifie maintenant l’aperçu juste après la saisie dans un champ étranger.
- Les deux autres défauts ne visaient pas le code exercé par le test : ils ont été remplacés par des défauts qui le visent.

Assertions modifiées :

- `mobile-spell-targeting` : le bouton « Cast » doit nommer le gobelin, au lieu de comparer la valeur interne `440,240`.
- `src-ui-runtime-interactions` : le curseur avance d’un cran au clavier, de 4 à 5, au lieu de recevoir 7. Les deux événements attendus sont inchangés.
- `rank-slider-fixtures.mjs` envoie les flèches par `signalKey`, car les touches de userEvent font échouer MUI dans jsdom (`member view is not of type Window`).

Couverture : `battle-dual-view.mjs` et `town-portrait.mjs` étaient parcourus par hasard par ces fichiers. Avec leurs propres tests dans la mesure, aucune perte.

## Groupe 3

| Fichier | Exceptions supprimées | Changement notable |
| --- | --- | --- |
| `town-portrait-paint` | 15 | Bâtiments désignés par leur nom, survolés et touchés comme un joueur. |
| `creature-presentation-advice` | 14 | Bouton de conseil désigné par son nom. |
| `hero-equipment-variants` | 14 | Onglets et actions du compagnon désignés par leur libellé. |
| `hero-equipment-state-retention` | 13 | Défilement lu sur la région nommée. |
| `src-ui-game-battle` | 14 | Les rappels `onSelect`, `onSchool` et `onInspect` sont maintenant vérifiés, ainsi que l’annulation des confirmations. |
| `creature-advice-dialog` | 13 | Pression commencée dans le dialogue et relâchée dehors, au lieu d’événements sans type de pointeur. L’état ouvert ou fermé est vérifié après chaque geste. |

Défauts volontaires : 10 détectés, au moins un par fichier. Un onzième, l’attribut `hidden` ajouté au balisage du bouton de conseil, n’a pas été détecté par `creature-presentation-advice`.

Couverture : aucune perte sur les 333 modules mesurés.

## Groupe 4

| Fichier | Exceptions supprimées | Changement notable |
| --- | --- | --- |
| `mobile-commander-dialog` | 11 | Compétence choisie dans la liste, passage à la vue classique et retour par les boutons nommés. |
| `spellbook-reuse` | 11 | École et type de sorts choisis par la liste et les onglets. |
| `troop-actions-panel` | 11 | Dialogue, fiche et message lus par leur rôle. |
| `recruitment-families-paths` | 13 | Quantité saisie au clavier. Le bouton « Bâtiment requis » est maintenant vérifié inactif. |
| `dialog-presentation-paint` | 11 | Récompenses désignées par leur nom. |
| `troop-management` | 10 | Boutons désignés par leur libellé. |
| `boot-screen` | 9 | Avis de fin de chargement lu par son rôle ; il est vérifié présent avant l’entrée en jeu. |
| `ui-popup-menu` | 8 | Le focus est vérifié après chaque touche et la fermeture après chaque signal. Avant, seule la fermeture finale l’était. |
| `mobile-menu-lifecycle` | 8 | Les cinq difficultés et le bouton « Nouvelle aventure » sont désignés par leur nom. |

Défauts volontaires : 12 sur 12 détectés, au moins un par fichier.

Couverture : aucune perte sur les 333 modules mesurés, tests propres de `battle-dual-view` compris. Sans eux, trois branches de ce module atteintes par hasard ne le sont plus.

Les signaux du moteur (`goonk-state`) passent par `announceGameState` dans `native-contract-signals.mjs`.

## Défauts du jeu constatés en jsdom, à confirmer dans un navigateur

1. **Réglages, vitesse des héros.** Le menu ne doit pas changer la valeur affichée pendant que le joueur a la liste sous le focus. La garde compare le focus à l’ancien champ natif, masqué par MUI. Reproduire : régler 150, placer le focus sur la liste, recevoir un état à 50. L’affichage passe de « Normale » à « Très rapide ». Source : `web/game-menu.mjs`, `document.activeElement!==speed`.
2. **Préparation de campagne.** Après le choix d’un scénario, le focus du clavier retombe sur la page au lieu de rester sur la liste. La même confusion entre champ natif et liste MUI l’explique. Source : `web/campaign-setup.mjs`, `selectFocused`.

Les deux tests gardent la vérification sur le champ natif, sans s’adapter au défaut.

Le dictionnaire `web/i18n-dictionary.json` n’est pas chargé dans les tests mobiles. Des libellés français y restent donc visibles en anglais, comme « Changer la vue du combat ». Le jeu les traduit : ce n’est pas un défaut.

## Fichiers laissés tels quels

- `touch-interactions` : contrat technique de `menu-press.mjs` et `mobile-press.mjs`. Il exige des événements avec un `detail`, un type de pointeur et un numéro précis, qu’une action de joueur ne permet pas de choisir.
- `town-building-menu-projects` : déjà en cours de réécriture dans le lot dom-a.

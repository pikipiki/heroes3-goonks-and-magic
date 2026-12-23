# Dette des tests DOM, second lot, 22 décembre 2026

Règle visée : `goonk/no-dom-test-bypass` dans 75 fichiers `tests/quality/*.dom.test.mjs`. Ce lot suit la [première fiche](DETTE-tests-dom-2026-12-22.md) et réutilise ses auxiliaires. Branche : `quality/agent-dom-b-20261222`, qui contient les trois commits de `quality/agent-dom-a-20261222`.

État initial : 75 fichiers et 274 tests verts sur le serveur Linux.

## Reprise

- Fait : groupes 1 à 7 ci-dessous.
- Terminé : signaux simulés, cinq défauts du jeu et mutations survivantes. Reste la qualification sur GitHub après réunion.
- Prochaine commande : `node tests/quality/node_modules/.bin/vitest run --config tests/quality/vitest.config.mjs --project dom <fichier>`, puis `node lint.mjs --prune-suppressions` dans `tests/quality`.

## Méthode

Un fichier est retenu après quatre contrôles : trois passages verts de suite, aucune exception restante, aucune instruction ni branche perdue par rapport aux anciens tests du même groupe, et au moins un défaut volontaire détecté.

Les signaux du navigateur (perte de capture, changement de langue, page masquée) passent par `browser-signal-fixtures.mjs`. La liste et les raisons sont dans « Signaux simulés ». `game-menu-player-fixtures.mjs` ouvre le menu du jeu par ses boutons.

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
- `rank-slider-fixtures.mjs` envoie les flèches par `pressSliderKey`, car les touches de userEvent font échouer MUI dans jsdom (`member view is not of type Window`).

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

Les signaux du moteur (`goonk-state`) passent par `announceGameEvent` dans `browser-signal-fixtures.mjs`.

## Groupe 5

| Fichier | Exceptions supprimées | Changement notable |
| --- | --- | --- |
| `hero-exchange-advice` | 10 | Les conseils se demandent, se lisent et se ferment par les boutons du dialogue nommé. |
| `hero-exchange-commands` | 4 | Objets et troupes choisis dans l’échange, quantités saisies au clavier. Chaque commande envoyée au moteur reste comparée. |
| `hero-exchange-command-guards` | 2 | Sélection, onglets et menu manipulés en joueur. Les clics tardifs restent envoyés à des contrôles déjà retirés. |
| `hero-exchange-joining-receipt` | 2 | Confirmation annulée par son bouton « Cancel » ; le dialogue est ensuite vérifié absent. |
| `hero-exchange-closed-content` | 1 | Le menu des actions s’ouvre en joueur ; le panneau fermé est vérifié entièrement vide. |
| `hero-exchange-held-receipt` | 1 | Transfert et fermeture demandés par les boutons nommés ; tous les contrôles sont vérifiés inactifs pendant l’attente. |
| `hero-exchange-lifecycle` | 1 | Sélection, partage et renvoi par les boutons et le menu. Le conseil périmé reçoit un clic tardif. |

Défauts volontaires : 9 sur 12 détectés, au moins un par fichier. Les trois survivants sont maintenant détectés : `hero-exchange-advice` ferme tard un ancien conseil avant une campagne, et `hero-exchange-held-receipt` revient à la vue mobile pendant l’attente et vérifie que l’inventaire n’est pas reconstruit.

L’auxiliaire `hero-exchange-player-fixtures.mjs` ouvre l’échange et nomme ses contrôles.

## Groupe 6

| Fichier | Exceptions supprimées | Changement notable |
| --- | --- | --- |
| `mobile-battle-spell-effects` | 9 | Titres, santé et statistiques lus par leur rôle et leur infobulle. |
| `creature-presentation-paint` | 7 | L’aperçu animé est désigné par son nom. |
| `mobile-portrait-assets` | 7 | Onglets et portrait désignés par leur nom. |
| `src-ui-kit-and-fitted` | 7 | Les valeurs reçues par `onChange` sont maintenant vérifiées. Avant, seul l’appel l’était. |
| `mobile-adibou-royal-nest` | 6 | Le bouton d’aide, puis le bâtiment requis, sont désignés par leur nom. |
| `mobile-campaign-intro` | 6 | La vidéo est désignée par son nom et quittée par « Continue ». |
| `mobile-visibility-recovery` | 6 | Les signaux du navigateur passent par les auxiliaires communs. |
| `ui-layout-adapters` | 6 | La position de défilement est vérifiée après chaque geste. Avant, le test ne vérifiait pas l’effet. |
| `mobile-battle-result-receipt` | 5 | Le résultat est lu par son titre et confirmé par son bouton. |
| `hero-equipment-army-owner` | 4 | Troupes, case de séparation et quantité désignées par leur rôle. |
| `mobile-battle-overview-reentry` | 4 | Le toucher de la vue d’ensemble passe par `userEvent.pointer`. |

Défauts volontaires : 13 sur 13 détectés, au moins un par fichier.

## Groupe 7

| Fichier | Exceptions supprimées | Changement notable |
| --- | --- | --- |
| `mobile-battle-autocombat-timeout` | 3 | Bouton et message lus par leur texte. |
| `mobile-desktop-boundary` | 3 | La page entière est comparée avant et après le chargement. |
| `mobile-online-controls` | 3 | Chaque commande en ligne est désignée par son libellé. |
| `mobile-spellbook-reuse` | 3 | Sort choisi et relancé par son bouton. |
| `portraits-and-previews` | 3 | Les aperçus du moteur passent par `announceGameEvent`. |
| `ui-battle-losses` | 2 | Les signaux de préférence passent par les auxiliaires communs. |
| `ui-kingdom-chrome` | 3 | Les éléments de la fixture sont gardés en référence au lieu d’être recherchés. |
| `mobile-optional-art-preload` | 4 | Titre et nouvelle aventure désignés par leur nom. |
| `mobile-viewport-compatibility` | 4 | Changement de vue par le bouton nommé. |
| `ui-widgets` | 4 | Le bouton désactivé est maintenant vérifié sans effet. La section du héros se choisit dans la liste. |
| `mobile-battle-vertical-plane` | 4 | Gestes par `userEvent.pointer`. L’annulation du premier doigt est ajoutée. |
| `mobile-battle-ground-spell` | 2 | Refus lu par son texte. |
| `mobile-battle-tactics-occupation` | 2 | Placement par le bouton nommé. |
| `mobile-battle-row-confirmation` | 1 | Ouverture et fermeture par les auxiliaires communs. La préférence de double toucher reste fixée au départ. |
| `mobile-bootstrap-bridge` | 2 | Écran et scène désignés par les auxiliaires communs. |
| `ui-modal-boundary-paths` | 2 | Échap et le fond passent par les auxiliaires communs. |
| `mobile-autosave-delete-success` | 1 | Suppression par le bouton nommé. |
| `town-machine-fleets` | 1 | Achat et état lus par leur rôle. |
| `wog-options-classic` | 3 | Chaque réglage est retrouvé par sa légende, et son numéro d’option est vérifié. |

Défauts volontaires : 24 sur 32 détectés, au moins un par fichier. Les huit survivants ont été repris :

- `ui-modal-boundary-paths`, trois, maintenant détectés. La fenêtre se rouvrait d’elle-même après une fermeture indue ; le test vérifie donc qu’aucune fermeture n’est demandée. Un nouveau cas masque la section d’origine d’une fenêtre déplacée.
- `mobile-viewport-compatibility`, deux, maintenant détectés : un appui tenu pendant un redimensionnement est abandonné, et la vue verticale suit une nouvelle taille sans densité d’écran connue.
- `ui-battle-losses`, `mobile-battle-vertical-plane` et `mobile-battle-row-confirmation`, un chacun : la mutation visait une ligne que ce test n’emprunte pas. Ces trois mutations sont détectées par `game-menu-settings`, `mobile-battle-confirmation` et `ui-battle-losses`.

Dans `mobile-battle-vertical-plane`, une souris appuie en même temps que le doigt. En combat, `web/battle-controls.mjs` arrête un second doigt, que le navigateur annonce comme non principal. Une souris reste principale et atteint la scène, comme dans l’ancien test.

## Couverture de la suite entière

Après les corrections du jeu et la réunion avec `quality/agents-20261222` (`666e79c3`) : 246 fichiers et 1 022 tests DOM réussis, sans mesure de couverture. La dernière mesure date d’avant cette réunion, sur `e11fd5fd` : les modules corrigés sont à 100 %, sauf deux branches de démarrage de `hero-equipment.mjs` que la suite DOM ne couvrait déjà pas avant. Six tests y avaient dépassé leur délai sur un serveur chargé ; ils passent relancés seuls.

Premier lot :

Comparaison des 241 fichiers DOM avec la base `1ca38085` : aucune perte sur 333 modules, 996 tests réussis.

Un premier passage montrait deux branches de `web/mobile.mjs` perdues, que les comparaisons par groupe n’avaient pas vues. L’une venait du groupe 2 : `mobile-spell-targeting` ne lisait plus le repère « + Sort · Allié » en français. Il le vérifie maintenant dans les deux langues. L’autre venait de `mobile-battle-vertical-plane`, corrigé comme indiqué au groupe 7.

## Signaux simulés

Les signaux qu’un joueur peut produire sont devenus de vraies actions : flèches, Entrée, Échap et Tab au clavier, choix de liste, champ quitté, clic. Le module `native-contract-signals.mjs` est supprimé. Les signaux restants sont regroupés dans `browser-signal-fixtures.mjs`, où le lint les compte. La référence monte pour `boot-screen`, `portraits-and-previews`, `online-login-submission` et ce module : leurs signaux venaient d’un module que le compteur ne voyait pas.

| Signal ajouté au module | Pourquoi il reste |
| --- | --- |
| `announceGameEvent` | Événements émis par le jeu (`goonk-state`, `goonk-map-preview`, langue, préférences), sans geste direct dans ces tests. |
| `announceDocumentReady` | `DOMContentLoaded` est émis par le navigateur au chargement. |
| `reportScroll`, `turnWheel` | jsdom ne fait pas défiler, et `userEvent` n’a pas de molette. |
| `moveTouches` | `userEvent` émet des événements `pointer`, jamais `touchmove`. |
| `losePointerCapture` | Émis par le navigateur quand il reprend le doigt. |
| `pressSliderKey` | Le curseur MUI recopie l’événement de `userEvent`, et jsdom refuse cette copie (« member view is not of type Window »). |
| `repeatPendingSubmit` | Second envoi pendant l’attente. Le navigateur le refuse, car le bouton est inactif ; la garde du module reste vérifiée. |
| `sendLateEvent` | Clic, choix ou envoi reçu par un contrôle déjà retiré. Un joueur ne peut plus l’atteindre ; l’auxiliaire refuse un contrôle encore affiché. |

## Défauts du jeu corrigés

Reproduits dans Chromium et WebKit réels sur le serveur, avec le moteur simulé des parcours, puis vérifiés après correction. Chaque test échoue quand la correction est retirée.

| Défaut | Correction | Test |
| --- | --- | --- |
| La vitesse des héros changeait sous le focus : la garde lisait l’ancien champ natif, masqué par MUI. | `game-menu.mjs` : la garde lit le focus de la liste MUI. La valeur du moteur s’affiche au premier état reçu après la sortie du champ. | `game-menu-settings` |
| Le focus clavier retombait sur la page après le choix d’un scénario. Même perte pour la difficulté, quand le moteur répondait. | `campaign-setup.mjs` : le focus revient sur la liste reconstruite. | `campaign-views` |
| Sans créature active, le bouton de la fiche s’annonçait « Voir la fiche de ». | `mobile.mjs` : « Voir la fiche ». | `mobile-battle-spell-effects` |
| La quantité à scinder et ses boutons − et + n’avaient pas de nom utile. | `hero-equipment.mjs` : « Quantité à scinder », « Diminuer la quantité », « Augmenter la quantité », avec les mots déjà employés dans l’échange. | `hero-equipment-army-selection` |
| En combat, un premier doigt immobile comptait comme un appui après un geste à deux doigts. | `battle-controls.mjs` annonce le second doigt (`goonk-second-touch`) ; `mobile.mjs` et `battle-dual-view.mjs` abandonnent alors l’appui en cours. | `mobile-battle-second-finger` |

Limites de la vérification en navigateur :

- Quantité à scinder : les noms sont vérifiés en français et en anglais après correction ; leur absence avant l’a été en jsdom.
- Deux doigts : vrais contacts dans Chromium. WebKit reçoit des événements simulés, car Playwright n’y envoie pas deux doigts.
- Deux doigts, vue de combat : seul l’écran d’action de la vue classique a été essayé. La scène native est couverte en jsdom. La vue verticale n’a pas pu être essayée, car le moteur simulé ne fournit pas ses plans.
- Le script d’essai n’est pas versionné.

Le dictionnaire `web/i18n-dictionary.json` n’est pas chargé dans les tests mobiles. Des libellés français y restent donc visibles en anglais, comme « Changer la vue du combat ». Le jeu les traduit : ce n’est pas un défaut.

## Fichiers laissés tels quels

- `touch-interactions` : contrat technique de `menu-press.mjs` et `mobile-press.mjs`. Il exige des événements avec un `detail`, un type de pointeur et un numéro précis, qu’une action de joueur ne permet pas de choisir.
- `town-building-menu-projects` : réécrit dans `quality/agent-dom-a-20261222`, sans exception restante. À prendre dans cette branche.

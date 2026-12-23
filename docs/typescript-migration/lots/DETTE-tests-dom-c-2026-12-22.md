# Dette des tests DOM, lot C, 22 décembre 2026

Règle visée : `goonk/no-dom-test-bypass` dans les 74 fichiers `tests/quality/*.dom.test.mjs` confiés au lot C. Départ : `2a238679`, 241 fichiers DOM et 996 tests verts. Aucun fichier de `web/` ni de `src/` ne change.

## État

- Fait : les 72 fichiers du tableau. Les deux autres viennent du lot A.
- En cours : rien.
- Prochaine commande : aucune dans ce lot. Relire puis intégrer la branche `quality/agent-dom-c-20261222`.

## Fichiers réécrits

La colonne « signaux » compte les événements que jsdom ne produit pas par un geste (langue ou atlas changé, redimensionnement, début de glisser). Ils passent par une aide nommée et se retranchent du gain affiché par le lint.

<!-- table -->

| Fichier | Avant | Après | Signaux |
| --- | --- | --- | --- |
| src-ui-game-forms-media | 28 | 0 | 7 |
| recruitment-families | 27 | 0 | 1 |
| lobby-options | 25 | 0 | 2 |
| wog-options | 25 | 0 | 0 |
| src-ui-runtime-markup | 24 | 0 | 0 |
| town-services | 23 | 0 | 0 |
| game-menu-session | 22 | 0 | 0 |
| game-menu-online | 21 | 0 | 0 |
| hero-equipment-tabs | 21 | 0 | 2 |
| hero-equipment-army-permissions | 20 | 0 | 0 |
| mobile-town-troop-actions | 20 | 0 | 0 |
| market-loan-bank | 17 | 0 | 1 |
| mobile-map-preview | 17 | 0 | 1 |
| src-ui-controls | 17 | 0 | 3 |
| town-views | 17 | 0 | 0 |
| mobile-battle-confirmation | 16 | 0 | 0 |
| ui-rail-chrome | 16 | 0 | 0 |
| mobile-battle-initial-snapshot | 15 | 0 | 3 |
| ui-navigation-dock | 15 | 0 | 0 |
| hero-equipment-command-guards | 14 | 0 | 0 |
| mobile-battle-tactics-picker | 14 | 0 | 0 |
| src-ui-game-setup | 14 | 0 | 0 |
| hero-equipment-split-permissions | 13 | 0 | 0 |
| mithril-and-boot | 13 | 0 | 1 |
| src-ui-game-services | 13 | 0 | 0 |
| notifications-and-code-copy | 12 | 0 | 0 |
| hero-exchange-edges | 11 | 0 | 1 |
| mobile-mage-guild-native-view | 11 | 0 | 0 |
| src-ui-runtime-rank-widgets | 11 | 0 | 0 |
| army-panel-moves | 10 | 0 | 0 |
| hero-equipment-empty-army | 10 | 0 | 0 |
| mobile-tavern-bridge | 10 | 0 | 0 |
| ui-menus-and-docks | 10 | 0 | 0 |
| mobile-battle-precision | 9 | 0 | 0 |
| mobile-battle-resurrection-preview | 8 | 0 | 0 |
| mobile-random-map | 8 | 0 | 0 |
| war-machine-cards | 8 | 0 | 0 |
| mobile-battle-command-guards | 7 | 0 | 0 |
| progression-and-portraits | 7 | 0 | 3 |
| src-ui-runtime-overlays | 7 | 0 | 0 |
| mobile-and-battle-controls | 6 | 0 | 7 |
| mobile-map-gesture-owner | 6 | 0 | 0 |
| session-recovery-state | 6 | 0 | 1 |
| battle-dual-view-layout | 5 | 0 | 0 |
| install-and-ui-tokens | 5 | 0 | 0 |
| mobile-bootstrap-document | 5 | 0 | 1 |
| hero-equipment-henchman-transition | 4 | 0 | 1 |
| hero-exchange-joining | 4 | 0 | 0 |
| mobile-battle-overview | 4 | 0 | 0 |
| mobile-delayed-options | 4 | 0 | 0 |
| mobile-town-classic-camera | 4 | 0 | 0 |
| src-ui-runtime-dialog-slots | 4 | 0 | 0 |
| hero-exchange-advice-receiving-rights | 3 | 0 | 1 |
| mobile-battle-blur-move | 3 | 0 | 1 |
| mobile-map-pinch-release | 3 | 0 | 0 |
| mobile-sheet-close | 3 | 0 | 0 |
| native-army-keyboard-activation | 3 | 0 | 0 |
| root-size | 3 | 0 | 3 |
| ui-screen-repeat | 3 | 0 | 0 |
| hero-equipment-classic-wog | 2 | 0 | 0 |
| hero-exchange-dismissal-owner | 2 | 0 | 0 |
| hero-exchange | 2 | 0 | 0 |
| mobile-battle-retreat | 2 | 0 | 0 |
| mobile-battle-view-mount | 2 | 0 | 0 |
| src-ui-runtime-detached-slider | 2 | 0 | 0 |
| ui-dialog-and-purchase | 2 | 0 | 0 |
| hero-exchange-advice-boundary | 1 | 0 | 0 |
| hero-exchange-early-roster | 1 | 0 | 0 |
| hero-exchange-immediate-receipt | 1 | 0 | 0 |
| hero-exchange-viewport | 1 | 0 | 0 |
| mobile-battle-long-press | 1 | 0 | 0 |
| radar-runtime-pointer | 1 | 0 | 0 |

72 fichiers sur 74. Exceptions supprimées : `goonk/no-dom-test-bypass` 704, `testing-library/render-result-naming-convention` 14, `testing-library/no-unnecessary-act` 5.

<!-- fin -->

`creature-presentation-details` et `creature-presentation-recruit` figurent dans la liste, mais le lot A les a déjà réécrits (`5f00e0d0`). Ils restent inchangés ici pour éviter un conflit.

## Aides ajoutées

- `panel-player-fixtures.mjs` : clics et saisies dans un panneau, doigt posé et relevé sur une surface.
- `battle-player-fixtures.mjs` : commandes de combat, menu « Autres actions », choix de cible.
- `game-menu-player-fixtures.mjs` : boutons du menu du jeu, par nom, en français et en anglais.
- `react-player-fixtures.mjs` : relie `userEvent` aux mises à jour de React.
- `cloneable-event-fixtures.mjs` : MUI recopie l’événement natif et jsdom refuse la fenêtre fournie par `userEvent`. L’aide rend la copie possible.
- `exchange-player-fixtures.mjs` : troupes, objets, conseil et confirmation dans l’échange entre héros.
- `dom-signal-fixtures.mjs` : signaux du navigateur ou du jeu.
- `touch-player-fixtures.mjs` : plusieurs doigts sur une surface. Ces gestes restent des événements envoyés par l’aide et ne comptent pas dans la colonne « signaux » : `userEvent` retient `pointerup` tant qu’un autre doigt touche l’écran, contrairement à un navigateur. Utilisée par `mobile-map-gesture-owner`, `mobile-map-pinch-release` et `mobile-and-battle-controls`.

## Assertions modifiées

- `town-services` : l’absence de la classe `.hall-stock` devient la liste exacte des stocks affichés.
- `src-ui-game-forms-media` : le formulaire envoyé est comparé en entier. Le curseur avance avec les flèches.
- `recruitment-families` : le choix passe de Château à Rempart, car choisir de nouveau l’option active n’envoie rien.
- `wog-options` : les règles se trouvent par leur texte. L’index envoyé au moteur reste vérifié. Le second essai attend que la case soit redessinée.
- `hero-equipment-tabs` : l’ancien test croyait vérifier la commande 62 à la pose d’un objet, mais lisait un appel antérieur. Le nouveau vérifie que rien ne part avant « Valider ».
- `market-loan-bank` : l’envoi refusé passe par la touche Entrée, bouton désactivé.
- `mobile-map-preview` : l’identifiant du doigt vient du navigateur simulé. La capture et la libération doivent porter le même.
- `src-ui-controls` : ordre, libellé et état des onglets et des options, puis choix d’un onglet.
- `src-ui-game-setup` : liste exacte et ordonnée des appels. Le retour n’améliore aucune troupe.
- `mobile-battle-confirmation` : l’icône de rempart est lue dans le texte du bouton de validation.
- `src-ui-game-services` : liste exacte des échanges demandés, quantité comprise. Le retour n’échange et ne supprime rien.
- `army-panel-moves` : la touche Entrée quitte le champ sans envoyer de déplacement. L’ancien test ne lisait que `defaultPrevented`.
- `src-ui-runtime-rank-widgets` : la jauge publie aussi sa valeur, 20.
- `mobile-battle-precision` : l’icône de rempart est lue dans le texte du bouton de validation.
- `hero-exchange-edges` : le message de fin nomme les troupes laissées. La quantité scindée s’arrête à 5.
- `hero-exchange` : l’assertion sur le nom du héros disparaît, car le test trouve déjà l’objet par « Lys <Rouge>, Hache ».
- `mobile-battle-resurrection-preview` : le nom et les points de vie de la troupe sont lus à l’écran, dans le panneau, au lieu de deux classes CSS.
- `mobile-map-gesture-owner` : le doigt étranger touche d’abord la page hors de la carte. Le clic droit sur l’aperçu est aussi refusé en ville et avant le dessin suivant quand le jeu ne fournit plus d’aperçu. Dans un dialogue, le test vérifie que l’aperçu quitte la page, au lieu d’envoyer un clic droit à un élément démonté.
- `mobile-battle-retreat` et `mobile-sheet-close` : la retraite et les villes passent par le menu « Autres actions ». Après fermeture de la liste des villes, le focus revient sur ce menu.
- `native-army-keyboard-activation` : l’appui et le relâchement sont vérifiés pour chaque touche. L’ouverture reste prouvée par `click()`, car `userEvent` donne au clic du clavier un type de pointeur que le jeu prend pour un toucher.
- `src-ui-runtime-overlays` : Échap dans une fenêtre imbriquée appelle la fermeture une seule fois.
- `src-ui-runtime-dialog-slots` : le champ reçoit une vraie saisie, puis perd le focus.
- `ui-dialog-and-purchase` : Échap doit maintenant déclencher le bouton de fermeture. L’ancien test ne lisait pas ce résultat.

`radar-runtime-pointer` promet dans son titre une infobulle réservée aux pointeurs précis, mais ne vérifie que la présence du graphique, avant comme après. À compléter dans un navigateur.

## Preuves

- Trois passages verts de suite par fichier sur le serveur.
- Contre-épreuve : les mêmes défauts, tirés au hasard dans les modules testés, sont joués sur l’ancien puis le nouveau test.

| Groupe | Défauts joués | Attrapés avant | Encore attrapés |
| --- | --- | --- | --- |
| 1 (formulaires, recrutement, salon, WoG, services, menu du jeu) | 195 | 99 | 99 |
| 2 (héros, marché, carte, réglages, ville) | 194 | 68 | 67 |
| 3 (combat, rail, dock, choix du héros) | 195 | 65 | 65 |
| 4 (échange entre héros, armée, mithril, taverne, guilde) | 260 | 103 | 103 |
| 5 (carte aléatoire, gestes, reprise, machines de guerre) | 247 | 82 | 78 |
| 6 (derniers fichiers, `battle-controls` rejoué) | 256 | 91 | 91 |

Le groupe 2 avait perdu un défaut dans `web/material-select.mjs`. `town-views` vérifie de nouveau que le champ remplacé quitte la page, et 15 autres défauts donnent le même résultat avant et après.

Le groupe 5 avait perdu quatre défauts dans `web/battle-controls.mjs`. Le clic de compatibilité et le second doigt sont de nouveau vérifiés ; ce module est rejoué dans le groupe 6.

Couverture de la suite complète, 72 fichiers réécrits : 1 924 tests verts. Tous les modules de `web/` et `src/` sont à 100 %, sauf `web/hill-fort.mjs` et `web/hill-fort-bridge.mjs`, dans le même état avec les anciens tests. Les mesures intermédiaires avaient révélé quatre branches perdues (`hero-equipment`, `market-loan-bank`, `services.jsx`, `mobile`), couvertes de nouveau.

Deux cas longs de `hero-exchange-edges` et `hero-exchange-viewport` ont échoué dans deux mesures complètes, serveur très chargé. Le délai de 20 s est la cause supposée : ils prenaient déjà 7 à 8 s seuls. Chacun est coupé en deux, sans perdre d’assertion. Les 19 fichiers `hero-exchange` sont ensuite verts trois fois de suite, et la suite complète aussi.

`origin/main` a avancé d’un commit (`45b1ef05`) après la création de la branche. Le lint se compare donc à `1ca38085`. À l’intégration, réunir `MIGRATION_TYPESCRIPT.md`, la fiche G4 et `eslint-suppressions.json`.

## Défauts du jeu

Aucun défaut de règle. Une remarque d’accessibilité : dans l’échange, « Actions sur la troupe » a le rôle `menu`, mais ses entrées gardent le rôle `button` au lieu de `menuitem`. Pour le voir : onglet Troupes, choisir une troupe, ouvrir « Actions ».

Le second essai d’une option WoG semblait muet dans jsdom : Chromium et WebKit renvoient bien la commande.

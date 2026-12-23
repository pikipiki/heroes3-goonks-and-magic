# Dette des tests DOM, lot C, 22 décembre 2026

Règle visée : `goonk/no-dom-test-bypass` dans les 74 fichiers `tests/quality/*.dom.test.mjs` confiés au lot C. Départ : `2a238679`, 241 fichiers DOM et 996 tests verts. Le premier envoi ne changeait ni `web/` ni `src/` ; la suite corrige `web/ui/menu.mjs`.

## État

- Fait : les 72 fichiers du tableau, puis la suite ci-dessous (réunion avec les lots A et B, aides communes, entrées de menu, infobulle du radar, 13 derniers fichiers).
- Prochaine commande : `pnpm --dir tests/quality run lint`, puis intégrer `quality/agent-dom-c-20261222`.

## Fichiers réécrits

La colonne « signaux » donne le nombre inscrit dans `browser-signal-baseline.json`. Ces événements passent par `browser-signal-fixtures.mjs`, faute de geste équivalent dans jsdom.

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
| mithril-and-boot | 13 | 0 | 0 |
| src-ui-game-services | 13 | 0 | 1 |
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
| mobile-and-battle-controls | 6 | 0 | 6 |
| mobile-map-gesture-owner | 6 | 0 | 0 |
| session-recovery-state | 6 | 0 | 1 |
| battle-dual-view-layout | 5 | 0 | 0 |
| install-and-ui-tokens | 5 | 0 | 0 |
| mobile-bootstrap-document | 5 | 0 | 1 |
| hero-equipment-henchman-transition | 4 | 0 | 0 |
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

- `battle-player-fixtures.mjs` : commandes de combat, menu « Autres actions », choix de cible.
- `game-menu-pages-fixtures.mjs` : boutons du menu du jeu, par nom, en français et en anglais.
- `react-player-fixtures.mjs` : relie `userEvent` aux mises à jour de React.
- `cloneable-event-fixtures.mjs` : MUI recopie l’événement natif et jsdom refuse la fenêtre fournie par `userEvent`. L’aide rend la copie possible.
- `exchange-player-fixtures.mjs` : troupes, objets, conseil et confirmation dans l’échange entre héros.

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

Aucun défaut de règle. Le menu « Actions sur la troupe » annonçait ses entrées comme des boutons : corrigé dans la suite.

Le second essai d’une option WoG semblait muet dans jsdom : Chromium et WebKit renvoient bien la commande.

## Suite du lot

### Aides communes

`panel-player-fixtures.mjs`, `dom-signal-fixtures.mjs` et `touch-player-fixtures.mjs` sont supprimés. Les gestes passent par `mobile-user-fixtures.mjs`, les signaux par `browser-signal-fixtures.mjs`. `touchGestures` suit maintenant chaque doigt : quand un autre doigt reste posé, `userEvent` retient `pointerup`, et l’aide envoie alors ce relâchement (`liftFinger`).

| Signal ajouté | Raison |
| --- | --- |
| `goonk-artifacts`, `goonk-portraits`, `goonk-hd-portraits` | Annoncés par le chargement du jeu, pas par le joueur |
| `liftFinger` | Relâchement que `userEvent` retient tant qu’un autre doigt touche l’écran |
| `sendCompatibilityClick` | Clic que le navigateur ajoute après un toucher |
| `startNativeDrag` | Début de glisser du navigateur, absent de jsdom |
| `changeCanvasContext` | Perte et retour du contexte graphique |
| `reportPlayback` | Lecture vidéo, absente de jsdom |
| `clearFilePick` | Choix de fichier vidé par le navigateur |

Dans les tests repris, les autres signaux sont la fenêtre (taille, orientation, focus), la fin du chargement de la page, une préférence changée dans un autre onglet, le défilement, une image en échec, une fenêtre fermée et un événement tardif sur un élément déjà retiré. La référence `browser-signal-baseline.json` gagne ces fichiers et `browser-signal-fixtures.mjs` passe de 16 à 22. `origin/main` n’a pas encore cette référence.

### Menu « Actions sur la troupe »

`web/ui/menu.mjs` donne le rôle `menuitem` aux entrées sans rôle de tout menu. Deux menus étaient concernés : l’échange entre héros et la page d’armée. `ui-menu-entries.dom.test.mjs` vérifie les deux, et la liste des sources liées est à jour.

Suite sur `quality/agent-menuitem-20261223` : `adibou-native-e2e` et `army-management-native-e2e` cherchent maintenant un `menuitem`. Quatre anciens parcours (`hero-paths-withdrawal-*`, `tum-earned-xp-upgrade`, `tum-nine-town-stabilization`) visent encore `.army-transfer-tools button` et ne suivent plus le menu « Plus ». Aucun workflow ne les lance.

### Infobulle du radar

`radar-runtime-pointer` survole le graphique : l’infobulle « Gold », « Red 5 » apparaît avec un pointeur précis, et aucune sans pointeur précis. La taille du graphique vient d’une feuille de style du test, car jsdom ne calcule pas la mise en page.

### Derniers fichiers

| Fichier | Avant | Après | Signaux |
| --- | --- | --- | --- |
| online-lobby-match | 25 | 0 | 2 |
| mobile-battle-touch-boundary | 24 | 0 | 7 |
| mobile-native-dialog-and-recruit-quantity | 20 | 0 | 0 |
| mobile-battle-preview | 18 | 0 | 0 |
| mobile-town-command-guards | 18 | 0 | 1 |
| ui-screen-composition | 17 | 0 | 3 |
| mobile-map-accessibility | 14 | 0 | 0 |
| runtime-pages | 12 | 0 | 0 |
| mobile-hero-carousel | 11 | 0 | 2 |
| town-building-menu-list | 10 | 0 | 0 |
| mobile-town-portrait-receipt | 6 | 0 | 0 |
| lobby-choices | 1 | 0 | 1 |
| mobile-battle-and-gestures | 1 | 0 | 6 |

Il ne reste que `touch-interactions` (21), réservé aux contrats techniques.

Assertions modifiées :

- `mobile-battle-preview` : seul le premier doigt est capturé en combat. L’ancien test envoyait un second doigt sans `isPrimary`, ce qu’un navigateur ne fait pas.
- `mobile-map-accessibility` : hors de la carte, l’aperçu a quitté la page. L’ancien test envoyait une touche à l’élément retiré. En ville, en paysage, l’aperçu reste affiché : une flèche n’y donne aucun ordre.
- `mobile-native-dialog-and-recruit-quantity` : la saisie passe par le clavier. Vider le champ envoie la quantité 0, « 1.5 » n’envoie que 1 et « 6 » n’envoie rien au-delà du stock.
- `runtime-pages` : la suppression échoue d’abord, puis réussit avec le même bouton. L’ancien test réactivait de force un bouton que la page laisse désactivé.
- `online-lobby-match` : la recherche annonce « 1 map ». Le faux avis d’invitation, étranger à cet écran, n’est plus lu.
- `ui-screen-composition` : les flèches, Début et Fin déplacent vraiment le focus entre les onglets. L’ancien test ne vérifiait rien.
- `hero-exchange-edges` : un clic tardif arrive sur « Fermer » déjà verrouillé et n’envoie aucun ordre.
- `online-login-submission` : le formulaire demande un second envoi pendant l’attente, sans second appel au moteur.
- `game-menu` : la fin de fermeture arrive après la réouverture et ne vide pas le menu.
- `lobby-choices` et `mobile-battle-and-gestures` : l’événement `change` vient d’un champ sans rapport, saisi au clavier. L’ancien visait une option non cochée ou un choix vide désactivé, inaccessibles au joueur.

### Preuves de la suite

- Tests de liaison : 106 tests, 102 verts, 4 ignorés, aucun échec.
- Trois passages verts de suite sur les 57 fichiers de la suite, 217 tests.
- 422 modifications volontaires dans 13 modules : les nouveaux tests refusent toutes celles que les anciens refusaient, sauf une. `town-building-menu-list` vérifie de nouveau que le menu garde son panneau. Rôle de menu et infobulle du radar : contre-épreuve séparée, refusée.
- La mesure de couverture a révélé quatre gardes perdues dans `game-menu`, `hero-exchange`, `mobile` et `online-login`. Chacune a un contrôle, vérifié en retirant la garde.
- `campaign-dialog-and-guild` dépassait 20 s sous charge. Ses contrôles de la guilde sont dans `thieves-guild-comparisons`, en trois parcours, avec la même couverture du module.
- Réunion avec `quality/agents-20261222` (`54bf34fd`, puis `c95a0f9c`). La feuille de construction se ferme par « Fermer » et n’a plus qu’un « Retour ». Le second envoi du formulaire de connexion passe par `requestSubmit`, donc le signal `repeatPendingSubmit` est retiré. Tests de liaison après réunion : 102 verts, 4 ignorés.
- Dans `mobile-town-command-guards`, « Retour » est pressé au clavier. À la souris, `userEvent` envoie encore un clic au bouton déjà retiré, et la feuille se ferme. Chromium et WebKit n’envoient pas ce clic (essai séparé, souris et toucher).

### Deux parcours dépassés, sans régression du jeu

`wog-campaign-army-layout-e2e` et `army-accessible-e2e` échouaient aussi sur la version en ligne `18222ad3`, sur les mêmes assertions. Ils passent maintenant par le vrai module mobile et des gestes visibles, dans Chromium et WebKit. Aucun code du jeu n’a changé.

- « Terminer » envoie la commande 1, le bouton OK de la fenêtre native, qui répond au serveur. L’ancien test attendait 93. Le nouveau exige un seul OK et aucune commande 93.
- Un second appui sur une troupe choisie ouvre sa fiche. L’ancien test attendait une désélection. Fermer puis rouvrir la feuille efface le choix.
- « Les deux armées tiennent sans défilement » est retiré : la feuille défile déjà en ligne, en portrait comme en paysage. Chaque emplacement doit rester atteignable et ne pas passer sous « Scinder ».
- La variante « carte » est retirée : aucune action de la carte n’ouvre cette feuille. L’événement `goonk-open-army` n’a plus d’émetteur dans `web/`.
- L’absence de portrait repeint pendant l’attente est vérifiée par `hero-exchange-portrait-frame.dom.test.mjs`. Le blocage de `touch-action` n’est plus lu dans les styles : un vrai glissement le vérifie dans Chromium, pas dans WebKit.

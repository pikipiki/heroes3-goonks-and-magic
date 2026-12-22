# Revue des masquages CSS, 22 décembre 2026

Chaque déclaration de `web` et `src` qui cache un élément a été relue. Le relevé ouvre 146 écrans de la matrice à cinq tailles et note les éléments réellement cachés. Il reste 123 déclarations : 103 gardées, 11 candidates au retrait et 9 à reprendre.

## Contrôle bloquant

`check:dom` enchaîne maintenant deux contrôles. `check-dom-css.mjs` suit `display: none`, `visibility: hidden` et `content-visibility: hidden`. `check-concealment.mjs` refuse les contournements :

- `opacity: 0` et `filter: opacity(0)` ;
- `clip-path` et `clip` qui ne laissent rien voir ;
- `text-indent`, marges et positions très loin de l’écran ;
- `translate`, `transform` et `scale` qui sortent l’élément de l’écran ou le réduisent à rien.

Les cas légitimes sont dans `tests/quality/concealment-exceptions.json`, avec leur raison. La liste ne peut que raccourcir par rapport à la base, et une exception devenue inutile bloque aussi.

Limites :

- Le contrôle lit la feuille de style, pas la page. Il ne sait pas si l’élément est interactif, donc il signale tout.
- Une valeur portée par une variable CSS n’est pas résolue.
- Les styles écrits en JavaScript ne sont pas lus. `src/ui/theme.mjs` rend transparents la case à cocher et le bouton radio natifs sous le dessin de MUI.

## Règles supprimées

| Règle | Écran | Raison |
| --- | --- | --- |
| `.battle-strategic-view` et `.battle-view-tag` cachés hors double vue (six déclarations) | Combat | Montés seulement en double vue, en portrait |
| `#mobile-overview` caché en combat (deux déclarations) et pendant la connexion (deux) | Combat, connexion | Déjà démonté |
| `.battle-view` caché hors combat (deux déclarations) | Tous, recrutement | Déjà démonté |
| `.town-zoom-control` caché en portrait | Ville | Déjà démonté par `mobile.mjs` |
| `.creature-facts h3` (deux) et `.creature-details h3` (deux) | Créature, recrutement | Aucun code ne crée ce titre |
| Texte caché de `.exchange-slot` dans l’échange de troupes (deux) | Échange | Les cartes de troupe n’ont plus cet élément |
| `.guild-field-label` et `.building-control-label` | Guilde des voleurs, construction | Libellé en double de `aria-label`. Le texte est retiré du code |
| `.lobby-native-label`, `.mobile-nav` (service de ville, créature, grimoire), `.dialog-choices`, titre du fortin, image du salon, barre du haut de l’échange, écran de chargement | Selon la règle | Une autre feuille porte déjà la même règle |
| Pied de feuille de la construction | Construction | Remplacée par une règle plus large de la même feuille |

## Règles restantes

« Gardée » : la raison tient. « Candidate au retrait » : l’élément existe sur des écrans de la matrice et la règle ne l’y cache jamais. « À reprendre » : la règle cache un contrôle ou dépend d’un fichier figé.

« Jamais atteinte » signifie seulement que la matrice n’ouvre pas ce cas. Les feuilles d’armée et de construction, par exemple, n’y sont pas ouvertes avec cet état.

| Feuille | Règle | Écran | Raison | Décision |
| --- | --- | --- | --- | --- |
| `army-panel.css` | `.army-slot-count:empty` | Jamais atteinte dans la matrice | Pastille de quantité vide, sans texte | Gardée |
| `army-panel.css` | `#mobile-app[data-sheet=army] .army-upgrade-cell>.army-slot-name` | Jamais atteinte dans la matrice | Cale invisible qui aligne la tuile « Tout améliorer » sur les noms des troupes. Elle ne contient qu’un espace | Gardée |
| `battle-controls.css` | `(orientation:landscape) › html.goonk-mobile #mobile-app[data-mode=battle] .battle-selection` | Élément présent sur 7 écrans, jamais caché | Le paysage affiche l’unité choisie dans le rail | Candidate au retrait |
| `battle-dual-view.css` | `.battle-detail-description` | 7 écrans, dont battle, storage-blocked | Texte de lecteur d’écran, inscrit sur la liste d’exceptions | Gardée |
| `battle-result.css` | `html.goonk-mobile #mobile-app[data-battle-result]>*:not(.battle-result):not(.MuiDialog-root):not([data-ui-dialog-boundary])` | 3 écrans : battle-result, battle-result-defeat, battle-result-no-losses | Le résultat remplace toute l’enveloppe. Les commandes cachées sont inertes | Gardée |
| `boot-screen.css` | `#spinner strong` | Démarrage, hors matrice | Pourcentage en double de la barre de progression | Gardée |
| `boot-screen.css` | `body[data-goonk-boot] #canvas,body[data-goonk-boot] #mobile-app,body[data-goonk-boot] #game-menu-toggle,body[data-goonk-boot] #game-menu` | Démarrage, hors matrice | L’enveloppe ne doit pas apparaître avant la fin du démarrage | Gardée |
| `boot-screen.css` | `#hosting-retry[hidden]` | Démarrage, hors matrice | Bouton de nouvel essai, montré seulement après un échec de l’hébergement | Gardée |
| `boot-screen.css` | `#spinner #status[data-temporary-boot] .temporary-boot-detail:empty` | Démarrage, hors matrice | Ligne de détail vide | Gardée |
| `campaign-catalogue.css` | `#mobile-app[data-mode=campaign] .mobile-nav` | 2 écrans : campaigns, campaign-empty | L’écran a ses propres actions. Barre vide | Gardée |
| `campaign-setup.css` | `#mobile-app:is([data-mode=campaign-scenario],[data-mode=campaign-intro],[data-mode=campaign-loading]) :is(.mobile-nav,#mobile-scene)` | 6 écrans, dont campaign, campaign-setup-scenario | Écran plein, sans carte ni barre. Barre vide | Gardée |
| `commander-tree.css` | `(orientation:portrait) › #mobile-app .dialog-presentation[data-tree=true]>.dialog-copy` | Jamais atteinte dans la matrice | L’arbre des compétences remplace le texte du message | Gardée |
| `commander-tree.css` | `(orientation:landscape) › #mobile-app .dialog-presentation[data-commander-picker=true]>.dialog-copy>p:not(.dialog-choice-description)` | 2 écrans : commander-level-skill, commander-level-tree | Le rail en paysage garde la description du choix et retire le texte d’introduction | Gardée |
| `commander-tree.css` | `(orientation:landscape) › #mobile-app .dialog-presentation[data-tree=true]>.dialog-copy:not([hidden])` | Jamais atteinte dans la matrice | Même raison que la règle en portrait | Gardée |
| `game-calendar.css` | `(orientation:landscape) and (max-height:600px) › #mobile-app[data-mode=map] .mobile-calendar>span:first-child` | Élément présent sur 8 écrans, jamais caché | Le mot « Semaine » cède la place au compteur quand la hauteur manque | Candidate au retrait |
| `game-menu.css` | `#game-menu[data-page=hosted-match] .autosave-status` | Jamais atteinte dans la matrice | L’état de la sauvegarde locale ne concerne pas une partie en ligne | Gardée |
| `game-menu.css` | `#game-menu .hosted-match-settings small:empty,#game-menu .hosted-match-settings p:empty` | Jamais atteinte dans la matrice | Paragraphes vides avant la réponse du serveur | Gardée |
| `h3-theme.css` | `#mobile-app[data-mode=battle] .mobile-resources` | 7 écrans, dont battle, storage-blocked | Aucun achat en combat | Gardée |
| `h3-theme.css` | `#mobile-app[data-town-layout=portrait] #mobile-overview` | Jamais atteinte dans la matrice | La vue d’ensemble en double avec le portrait de la ville. Règle signalée comme voulue | Gardée |
| `h3-theme.css` | `.town-building-name` | Élément présent sur 2 écrans, jamais caché | Étiquette montrée au survol, au focus et en portrait | Gardée |
| `h3-theme.css` | `(max-height:650px) and (orientation:portrait) › .creature-description` | Élément présent sur 2 écrans, jamais caché | Petits téléphones : la description passe sous l’onglet Détails | Candidate au retrait |
| `h3-theme.css` | `#mobile-app:not([data-mode=town]) .town-portrait-buildings` | 13 écrans, dont tavern-empty, tavern-recruitment-unavailable | Liste des bâtiments propre à l’écran de ville | Gardée |
| `hero-equipment.css` | `#mobile-app[data-mode=hero] #mobile-scene,#mobile-app[data-mode=hero] .mobile-nav,#mobile-app[data-mode=hero] .mobile-resources,#mobile-app[data-mode=hero] .mobile-calendar` | 21 écrans, dont hero-army, hero-worn | La fiche du héros affiche ses propres ressources et son calendrier | Gardée |
| `hero-equipment.css` | `.hero-bag-tabs::-webkit-scrollbar` | Élément présent sur 21 écrans, jamais caché | Barre de défilement seulement. Le défilement reste possible | Gardée |
| `hero-equipment.css` | `.hero-body-stage .hero-artifact-slot strong` | 8 écrans, dont hero-army, hero-worn | Nom de l’objet, déjà donné par le libellé du bouton et par la fiche de détail | Gardée |
| `hero-equipment.css` | `.hero-extra-equipment .hero-artifact-slot strong` | 8 écrans, dont hero-army, hero-worn | Même raison que l’emplacement du corps | Gardée |
| `hero-exchange.css` | `#mobile-app[data-mode=hero-exchange] :is(.mobile-resources,.mobile-calendar)` | 5 écrans, dont exchange, hero-exchange-split-troop-tabs | L’échange ne dépense rien | Gardée |
| `hero-exchange.css` | `#mobile-app[data-mode=hero-exchange][data-exchange-view=mobile] :is(.mobile-top,#mobile-scene)` | 5 écrans, dont exchange, hero-exchange-split-troop-tabs | L’échange occupe tout l’écran et porte sa propre fermeture | Gardée |
| `loading-state.css` | `#mobile-app[data-ui-loading=true] :is(.mobile-top,.mobile-nav,.scene-tools,.scene-hint,.mobile-menu,.mobile-overview,.menu-launch-status)` | 6 écrans, dont campaign-setup-loading, campaign-media-loading | Aucune commande utile pendant un chargement | Gardée |
| `loading.css` | `body:has(#asset-loading) #spinner strong` | Jamais atteinte dans la matrice | Le chargement des données affiche son propre titre | Gardée |
| `lobby-choices.css` | `#game-menu .hosted-role-toggle button span` | Jamais atteinte dans la matrice | Coche du rôle non choisi. Elle garde sa place pour que le bouton ne bouge pas | Gardée |
| `lobby.css` | `#mobile-app:is([data-mode=lobby],[data-mode=load]) .mobile-nav` | 2 écrans : setup, load | La préparation a sa propre barre d’actions | Gardée |
| `lobby.css` | `(orientation:landscape) and (max-height:500px) › #mobile-app .lobby-intro` | Élément présent sur 2 écrans, jamais caché | Texte d’introduction, retiré quand la hauteur manque | Candidate au retrait |
| `mage-guild.css` | `#mobile-app[data-mode=mage-guild] .mobile-nav` | 4 écrans, dont mage-guild, mage-guild-sealed-level | La guilde a sa propre barre d’actions | Gardée |
| `mage-guild.css` | `#mobile-app[data-mage-guild-view=mobile] #mobile-scene` | 4 écrans, dont mage-guild, mage-guild-sealed-level | Le moteur lit la taille du canvas pendant que la guilde est ouverte | Gardée |
| `marketplace.css` | `#mobile-app[data-market-view=mobile] :is(.mobile-nav,#mobile-scene,#mobile-overview)` | 5 écrans, dont market, market-shortage | Le marché occupe tout l’écran | Gardée |
| `marketplace.css` | `#mobile-app[data-mode=market] :is(.town-portrait-buildings)` | 4 écrans, dont market-shortage, market-pending | Liste des bâtiments inutile au marché | Gardée |
| `material-select.css` | `select.material-select-source` | 44 écrans, dont setup, load | Sélecteur natif, source du sélecteur MUI affiché. Il n’est pas focalisable | Gardée |
| `mobile-compact.css` | `#mobile-app .dialog-presentation[data-kind=source-campaign]:not([data-native-rewards=true]) .dialog-choices` | 6 écrans, dont reward, campaign-dialog-text | Zone de choix vide : les choix de campagne sont dans la barre d’actions | Gardée |
| `mobile-compact.css` | `(orientation:landscape) › html.goonk-mobile #game-menu[data-page=home]>.game-menu-body` | Jamais atteinte dans la matrice | Le corps du menu est vide sur la page d’accueil | Gardée |
| `mobile-followup.css` | `(orientation:landscape) › html.goonk-mobile #mobile-app[data-target-picker]>.battle-panel` | Jamais atteinte dans la matrice | Le choix de la cible remplace le panneau de combat | Gardée |
| `mobile-followup.css` | `(orientation:landscape) › html.goonk-mobile #mobile-app[data-creature-view=fort] .creature-view-head h2` | Élément présent sur 3 écrans, jamais caché | Le titre est répété par le rail | Candidate au retrait |
| `mobile-followup.css` | `html.goonk-mobile #mobile-app:is([data-mode=creature],[data-mode=fort])>.mobile-nav:empty` | 5 écrans, dont creature, creature-upgrades | Barre vide | Gardée |
| `mobile-refinement.css` | `(orientation:portrait) › #mobile-app .dialog-presentation[data-choices="0"] .dialog-choices` | 10 écrans, dont message, reward | Zone de choix vide | Gardée |
| `mobile-refinement.css` | `(orientation:landscape) › #mobile-app .dialog-presentation[data-choices="0"] .dialog-choices` | 10 écrans, dont message, reward | Zone de choix vide | Gardée |
| `mobile-refinement.css` | `(orientation:landscape) › #mobile-app .lobby-scroll>.lobby-intro` | Jamais atteinte dans la matrice | Introduction déjà reprise par l’en-tête d’écran | Gardée |
| `mobile-refinement.css` | `(orientation:landscape) › #mobile-app[data-mode=menu] .mobile-menu>p` | 16 écrans, dont home, hosted-create-loading | Texte d’accueil, retiré quand la hauteur manque | Gardée |
| `mobile-refinement.css` | `(orientation:landscape) › #mobile-app[data-sheet=army] .sheet-head [data-ui=close-sheet]` | Jamais atteinte dans la matrice | Croix en double de celle du rail. Le pied de la feuille appartient à la bibliothèque d’écrans figée | À reprendre |
| `mobile-refinement.css` | `(orientation:landscape) and (max-width:700px) › #mobile-app .lobby-setting[data-control=map] .lobby-choice-card small` | 2 écrans : setup, load | Précision secondaire de la carte choisie | Gardée |
| `mobile-review.css` | `(orientation:landscape) › #mobile-app[data-mode=town] #mobile-overview` | 5 écrans, dont builder, weekly-roster-town | Vue d’ensemble en double de la ville affichée | Gardée |
| `mobile-review.css` | `html.goonk-mobile #mobile-app[data-dialog-presentation]>.mobile-nav` | 17 écrans, dont commander, commander-tree | Le message porte ses propres actions | Gardée |
| `mobile-tavern.css` | `#mobile-app[data-mobile-tavern] :is(.mobile-nav,#mobile-overview)` | 4 écrans, dont tavern, tavern-empty | La taverne occupe tout l’écran | Gardée |
| `mobile-tavern.css` | `#mobile-app[data-mobile-tavern] #mobile-scene` | 4 écrans, dont tavern, tavern-empty | Le moteur lit la taille du canvas pendant que la taverne est ouverte | Gardée |
| `mobile-upgrade.css` | `#mobile-app .mobile-nav:empty` | 115 écrans, dont home, connecting | Barre vide | Gardée |
| `mobile-upgrade.css` | `(orientation:landscape) › #mobile-app[data-mode=creature] .creature-view-head h2` | Élément présent sur 2 écrans, jamais caché | Le titre est répété par le rail | Candidate au retrait |
| `mobile-upgrade.css` | `(orientation:landscape) › .creature-upgrades>h3` | 1 écran : creature-upgrades | Titre répété par les boutons d’amélioration | Gardée |
| `mobile-upgrade.css` | `(orientation:landscape) and (max-height:400px) › #mobile-app .hero-card-head p` | Élément présent sur 21 écrans, jamais caché | Sous-titre du héros, retiré quand la hauteur manque | Candidate au retrait |
| `mobile-upgrade.css` | `(orientation:landscape) › #mobile-app:is([data-mode=hero],[data-mode=creature],[data-mode=recruit],[data-mode=spellbook],[data-mode=mage-guild],[data-mobile-tavern])>.mobile-top>:not(#game-menu-toggle):not(.mobile-brand)` | 39 écrans, dont hero-army, hero-worn | Le rail de la vue affiche ses ressources et son calendrier. Le menu du jeu reste accessible | Gardée |
| `mobile-upgrade.css` | `(orientation:landscape) and (max-height:400px) › #mobile-app .hero-card-head .hero-face` | Élément présent sur 21 écrans, jamais caché | Portrait en double, retiré quand la hauteur manque | Candidate au retrait |
| `mobile.css` | `#mobile-app` | Élément présent sur 146 écrans, jamais caché | L’enveloppe tactile n’existe que sous `goonk-mobile` | Gardée |
| `mobile.css` | `.goonk-mobile #canvas` | 146 écrans, dont home, connecting | Surface du moteur, inscrite sur la liste d’exceptions | Gardée |
| `mobile.css` | `#mobile-app[data-mode=menu] .mobile-nav,#mobile-app[data-mode=lobby] .mobile-nav` | 17 écrans, dont home, setup | Le menu et la préparation ont leurs propres actions. Barre vide | Gardée |
| `mobile.css` | `#mobile-app[data-mode=load] .mobile-nav` | 1 écran : load | Même raison, pour le chargement d’une partie | Gardée |
| `online-lobby.css` | `#mobile-app[data-mobile-online] :is(.mobile-nav,#mobile-scene)` | 9 écrans, dont online-browser, online-create | Le salon en ligne occupe tout l’écran | Gardée |
| `online-login.css` | `#mobile-app[data-mode=online-login] :is(.mobile-top,.mobile-nav,#mobile-scene)` | 4 écrans, dont login, login-account | La connexion occupe tout l’écran | Gardée |
| `progression.css` | `#mobile-app:is([data-troop-equipment],[data-progression-choice])>.mobile-nav` | 3 écrans : progression-tower, progression-family, progression-banners | Garde la hauteur de la barre, pour que l’image ne bouge pas | Gardée |
| `progression.css` | `#mobile-app[data-troop-deployment]>.mobile-nav` | Jamais atteinte dans la matrice | Même raison, pour le déploiement | Gardée |
| `progression.css` | `#mobile-app[data-troop-actions]>.mobile-nav` | Jamais atteinte dans la matrice | Même raison, pour les actions d’une troupe | Gardée |
| `recruitment-batch.css` | `#mobile-app:is([data-sheet=recruit-all],[data-sheet=recruitment-summary]) .mobile-sheet>footer:not(.recruit-batch-actions)` | Jamais atteinte dans la matrice | Pied de feuille générique en double des actions d’achat et de la croix. Bibliothèque d’écrans figée | À reprendre |
| `recruitment-families.css` | `#mobile-app[data-creature-view=fort] .mobile-nav` | 3 écrans : hall, hall-locked, hall-adibou-sold-out | Le recrutement a sa propre barre d’actions | Gardée |
| `recruitment-view.css` | `html.goonk-mobile #mobile-app[data-mode=recruit] #mobile-scene` | 2 écrans : recruit, recruit-single | Le recrutement occupe tout l’écran | Gardée |
| `storage.css` | `[hidden]` | Page de stockage, hors matrice | Attribut standard de la page autonome de stockage | Gardée |
| `thieves-guild.css` | `#mobile-app[data-town-service]>.mobile-nav` | 5 écrans, dont blacksmith, thieves-rankings | Le service de la ville a sa propre barre d’actions | Gardée |
| `thieves-guild.css` | `(orientation:landscape) › #mobile-viewport #mobile-app .guild-help` | 4 écrans, dont thieves-rankings, thieves-profiles | Légende gardée pour les lecteurs d’écran, inscrite sur la liste d’exceptions | Gardée |
| `thieves-guild.css` | `(orientation:portrait) and (max-height:650px) › #mobile-viewport #mobile-app .town-service[data-kind=thieves-guild]>.ui-action-dock .guild-help` | 4 écrans, dont thieves-rankings, thieves-profiles | Petits téléphones : la légende du radar cède la place aux commandes | Gardée |
| `thieves-guild.css` | `#mobile-viewport #mobile-app .guild-radar-summary` | Jamais atteinte dans la matrice | Équivalent en texte du radar, inscrit sur la liste d’exceptions | Gardée |
| `town-recruitment.css` | `#mobile-app[data-native-fort] #mobile-scene` | Jamais atteinte dans la matrice | Le moteur lit la taille du canvas pendant que le fortin est ouvert | Gardée |
| `ui/action-tile.css` | `.ui-action-tile-caption` | Jamais atteinte dans la matrice | Cale d’alignement vide, hors du panneau d’armée | Gardée |
| `ui/battle-layout.css` | `#mobile-app[data-mode=battle]>.mobile-top>.mobile-brand` | Jamais atteinte dans la matrice | Le nom du jeu cède la place aux commandes du combat | Gardée |
| `ui/battle-layout.css` | `#mobile-app[data-mode=battle] .battle-unit-inspect>span` | 7 écrans, dont battle, storage-blocked | Texte du bouton d’inspection, déjà donné par son libellé accessible | Gardée |
| `ui/components.css` | `.ui-header-return` | Jamais atteinte dans la matrice | Bouton « Retour » en double d’une action de la barre. Créé par la bibliothèque d’écrans figée | À reprendre |
| `ui/components.css` | `(orientation:landscape) › #mobile-app .mobile-menu .lobby-intro.ui-screen-header>img` | 2 écrans : setup, load | Image d’ornement | Gardée |
| `ui/components.css` | `[data-ui-creature-stats][data-compact=true] .ui-stat-full` | 8 écrans, dont commander, commander-tree | La forme courte du nom de la caractéristique est affichée à la place | Gardée |
| `ui/construction-layout.css` | `#mobile-app[data-sheet=build] .building-dock-cost` | Jamais atteinte dans la matrice | Coût en double, montré selon la place disponible | Gardée |
| `ui/construction-layout.css` | `(orientation:landscape) › #mobile-app[data-sheet=build] .building-price>small` | Jamais atteinte dans la matrice | Précision en double du prix | Gardée |
| `ui/construction-layout.css` | `#mobile-app[data-sheet=build] .mobile-sheet>.ui-action-dock:not(.building-actions)` | Jamais atteinte dans la matrice | Pied de feuille générique en double des actions du bâtiment. Bibliothèque d’écrans figée | À reprendre |
| `ui/construction-layout.css` | `(orientation:portrait) › #mobile-app[data-sheet=build] .building-side-info[data-dock-cost=true] .building-price` | Jamais atteinte dans la matrice | Coût déjà affiché dans la barre d’actions | Gardée |
| `ui/creature-overview.css` | `(orientation:landscape) › #mobile-app[data-mode=creature] .ui-creature-overview .creature-facts>h3` | Jamais atteinte dans la matrice | Aucun titre h3 n’est créé dans ce bloc. Feuille liée à une preuve native, non modifiée | À reprendre |
| `ui/creature-overview.css` | `(orientation:landscape) › #mobile-app[data-mode=creature]>.mobile-nav` | 2 écrans : creature, creature-upgrades | Barre vide en paysage | Gardée |
| `ui/creature-overview.css` | `#mobile-app .ui-stat-short` | 4 écrans, dont creature, creature-upgrades | Forme courte, montrée seulement en paysage | Gardée |
| `ui/creature-overview.css` | `(orientation:landscape) › #mobile-app .ui-creature-overview .ui-stat-full` | 4 écrans, dont creature, creature-upgrades | La forme courte est affichée à la place | Gardée |
| `ui/hero-layout.css` | `#mobile-app .hero-equipment-page:is([data-inventory=worn],[data-inventory=backpack])[data-artifact-selected=false]>.hero-artifact-actions` | Jamais atteinte dans la matrice | Aucun objet choisi, donc aucune action | Gardée |
| `ui/hero-layout.css` | `#mobile-app .hero-equipment-page>.hero-artifact-actions:not(:has(button:not(:disabled)))` | Jamais atteinte dans la matrice | Aucune action possible | Gardée |
| `ui/hero-layout.css` | `(orientation:landscape) › #mobile-app .hero-equipment-page:is([data-inventory=worn],[data-inventory=backpack])[data-artifact-selected=false]>.hero-artifact-detail p` | 20 écrans, dont hero-army, hero-worn | Texte d’invite, retiré quand aucun objet n’est choisi | Gardée |
| `ui/hero-layout.css` | `(orientation:portrait) and (max-width:380px) › #mobile-viewport #mobile-app .hero-primary .hero-stat-label-full` | 21 écrans, dont hero-army, hero-worn | Petits téléphones : la forme courte est affichée à la place | Gardée |
| `ui/material-components.css` | `.ui-native-slider input[type=range]` | 2 écrans : recruit, recruit-single | Curseur natif sous le curseur MUI, inscrit sur la liste d’exceptions | Gardée |
| `ui/material-components.css` | `(orientation:landscape) › #mobile-app .mobile-spellbook .spell-workspace>.spell-schools` | Jamais atteinte dans la matrice | Un sélecteur d’école remplace la rangée d’onglets | Gardée |
| `ui/phone-composition.css` | `#mobile-app [data-ui-rail-exit]` | 55 écrans, dont setup, load | Sortie remplacée par la croix du rail, dans le même panneau. `tabIndex` vaut −1 | À reprendre |
| `ui/phone-composition.css` | `#mobile-app .ui-hero-navigation>:is([data-hero-tab],[data-hero-classic],[data-hero-source-rebalance])` | 21 écrans, dont hero-army, hero-worn | Onglets sources recopiés dans le sélecteur du héros. Ils portent les commandes | À reprendre |
| `ui/phone-composition.css` | `#mobile-app .ui-modal-rail-chrome` | Élément présent sur 60 écrans, jamais caché | Bandeau montré seulement quand un rail en a besoin | Gardée |
| `ui/purchase-context.css` | `(orientation:landscape) › #mobile-app[data-ui-purchase=true]>.mobile-top>:is(.mobile-title,.mobile-brand,.hero-mobile-switch,.mobile-calendar,.ui-kingdom-trigger)` | 98 écrans, dont campaign, login | Le contexte d’achat recopie ces informations dans le rail. Feuille figée | Gardée |
| `ui/purchase-context.css` | `(orientation:portrait) › #mobile-app[data-has-resources=true] .ui-purchase-header:is(.ui-purchase-header)>.ui-purchase-resources,#mobile-app[data-has-resources=true] .ui-purchase-header:is(.ui-purchase-header)>.ui-header-calendar` | Élément présent sur 3 écrans, jamais caché | Le royaume est déjà affiché dans la barre du haut. Feuille figée | Candidate au retrait |
| `ui/reference-layout.css` | `(orientation:portrait) › #mobile-app>.mobile-top:has(>.mobile-resources:not([hidden]))>.mobile-brand` | Jamais atteinte dans la matrice | Les ressources prennent la place du nom du jeu | Gardée |
| `ui/reference-layout.css` | `#mobile-app:has(.creature-presentation:not([hidden]))>.battle-panel` | Jamais atteinte dans la matrice | La fiche de la créature remplace le panneau de combat | Gardée |
| `ui/reference-layout.css` | `#mobile-app[data-battle-result]>.mobile-top.mobile-top, #mobile-app[data-dialog-presentation]>.mobile-top.mobile-top, #mobile-app[data-mode=hero-exchange][data-exchange-view=mobile]>.mobile-top.mobile-top` | 25 écrans, dont commander, commander-tree | Le message, le résultat ou l’échange occupe tout l’écran | Gardée |
| `ui/reference-layout.css` | `#mobile-app .army-slot-art::before` | Jamais atteinte dans la matrice | Reflet d’ornement | Gardée |
| `ui/reference-layout.css` | `#mobile-app .hero-stat-label-short` | 21 écrans, dont hero-army, hero-worn | Forme courte, montrée sur les petits écrans | Gardée |
| `ui/reference-layout.css` | `(orientation:landscape) and (max-height:420px) › #mobile-app .hero-card-head>.hero-face` | Élément présent sur 21 écrans, jamais caché | Portrait en double, retiré quand la hauteur manque | Candidate au retrait |
| `ui/reference-layout.css` | `(orientation:landscape) and (max-height:420px) › #mobile-app .hero-card-head p` | Élément présent sur 21 écrans, jamais caché | Sous-titre, retiré quand la hauteur manque | Candidate au retrait |
| `ui/reference-layout.css` | `(orientation:landscape) and (max-height:420px) › #mobile-app .hero-primary .hero-stat-label-full` | 21 écrans, dont hero-army, hero-worn | La forme courte est affichée à la place | Gardée |
| `ui/reference-layout.css` | `(orientation:landscape) and (max-height:420px) › #mobile-app .hero-equipment-page[data-inventory=army]>.hero-artifact-detail` | Jamais atteinte dans la matrice | Aucun objet à décrire dans l’onglet de l’armée | Gardée |
| `ui/screen-layouts.css` | `#mobile-app[data-mode=creature]>.mobile-nav` | 2 écrans : creature, creature-upgrades | Barre vide : la fiche porte ses actions | Gardée |
| `ui/screen-layouts.css` | `#mobile-app .hero-equipment-page[data-inventory=army]:not([data-army-selected=true])>.hero-artifact-detail` | Jamais atteinte dans la matrice | Aucune troupe choisie, donc rien à décrire | Gardée |
| `ui/screen-layouts.css` | `#mobile-app .lobby-native-label` | 2 écrans : setup, load | Sélecteurs natifs recopiés par les cartes de choix | À reprendre |
| `ui/screen-layouts.css` | `#mobile-app:is([data-mode=menu],[data-mode=lobby],[data-mode=load],[data-mode=campaign],[data-mode=campaign-scenario],[data-mode=online-login],[data-mode=online-lobby],[data-mode=connecting],[data-mode=battle],[data-mode=hero-exchange],[data-mode=mage-guild])>.mobile-top>.mobile-resources` | 52 écrans, dont home, connecting | Pas de royaume, ou aucune dépense possible, sur ces écrans | Gardée |
| `ui/screen-layouts.css` | `#mobile-app:is([data-mode=menu],[data-mode=lobby],[data-mode=load],[data-mode=campaign],[data-mode=campaign-scenario],[data-mode=online-login],[data-mode=online-lobby],[data-mode=connecting],[data-mode=hero-exchange])>.mobile-top>.mobile-calendar` | 20 écrans, dont campaign, login | Pas de calendrier utile sur ces écrans | Gardée |
| `ui/screen-layouts.css` | `#mobile-app[data-mode=hero]:not([data-hero-view=classic]) :is(#mobile-scene,.mobile-nav)` | 21 écrans, dont hero-army, hero-worn | La fiche du héros occupe tout l’écran | Gardée |
| `ui/screen-layouts.css` | `#mobile-app[data-mode=connecting] :is(.mobile-top,.mobile-nav,#mobile-scene)` | 1 écran : connecting | Aucune partie ouverte pendant la connexion | Gardée |
| `ui/screen-layouts.css` | `#mobile-app[data-mode=spellbook] :is(#mobile-scene,.mobile-nav)` | 6 écrans, dont spellbook-combat, spellbook-adventure | Le grimoire occupe tout l’écran | Gardée |
| `ui/screen-layouts.css` | `(orientation:landscape) › #mobile-app:is([data-mode=hero],[data-mode=creature],[data-mode=recruit],[data-mode=spellbook],[data-mode=mage-guild],[data-mobile-tavern])>.mobile-top>:not(#game-menu-toggle):not(.mobile-brand)` | 39 écrans, dont hero-army, hero-worn | Même règle que `mobile-upgrade.css`, dans la couche des écrans | Gardée |
| `ui/screen-layouts.css` | `#mobile-app .MuiDialog-paper:has([data-ui-close-only])>.ui-action-dock` | Jamais atteinte dans la matrice | Pied de feuille limité à la fermeture, en double de la croix. Bibliothèque d’écrans figée | À reprendre |
| `ui/surfaces.css` | `:is(.session-recovery,.campaign-media-viewer)[data-ui-app]:not([open])` | Jamais atteinte dans la matrice | État fermé standard d’une fenêtre `dialog` | Gardée |
| `ui/surfaces.css` | `.session-recovery[data-ui-app] footer:not(:has(button:not([hidden])))` | Jamais atteinte dans la matrice | Pied sans bouton disponible | Gardée |

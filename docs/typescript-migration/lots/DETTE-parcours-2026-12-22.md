# Dette des parcours navigateur, premier lot

22 décembre 2026. Périmètre : `work/browser-tests/*-e2e.mjs` hors parcours natifs et hors fichiers confiés à d’autres. Règles visées : `goonk/no-fixed-test-wait` et `goonk/no-browser-test-bypass`. Aucun changement du jeu, du moteur ni des workflows.

## Fichiers réécrits

Les nombres sont les occurrences retirées : contournements, attentes fixes, sélecteurs CSS. Les fichiers réécrits n’ont plus d’exception de lint.

| Parcours | Avant | État initial sur le serveur |
| --- | --- | --- |
| `modal-boundary` | 47 / 5 / 17 | vert |
| `lobby-visual` | 44 / 2 / 55 | échec : écriture dans `/private/tmp`, absent de Linux |
| `newgame-loading-layout` | 30 / 2 / 22 | vert |
| `quick-gestures` | 29 / 9 / 10 | échec : « Move fits the action rail », sa page ne chargeait que `mobile.css` |
| `setup-accordions` | 18 / 0 / 30 | vert |
| `hero-commander-access` | 14 / 5 / 4 | vert |
| `setup-header-layout` | 8 / 1 / 4 | vert |
| `slider-empty-range` | 6 / 0 / 2 | vert |
| `map-exchange-overflow` | 6 / 0 / 4 | vert |
| `recruitment-locale` | 5 / 2 / 3 | vert |
| `header-close-control` | 3 / 1 / 6 | vert |
| `hero-army-card-alignment` | 3 / 0 / 3 | vert |
| `guild-radar` | 15 / 0 / 24 | vert |
| `guild-rankings-layout` | 3 / 0 / 4 | vert |
| `select-upward` | 3 / 0 / 2 | vert |
| `spell-eligibility` | 3 / 0 / 0 | vert |
| `spell-reuse-transition` | 12 / 0 / 14 | vert |
| `commander-tree-layout` | 13 / 1 / 21 | vert |
| `wog-options-layout` | 13 / 2 / 15 | vert |
| `commander-selector` | 9 / 0 / 9 | vert |
| `hero-spellbook` | 17 / 1 / 9 | vert |
| `wog-campaign-form-layout` | 15 / 3 / 6 | vert |
| `wog-campaign-dialog-layout` | 11 / 5 / 3 | vert |
| `wog-options-stability` | 9 / 3 / 4 | vert |
| `campaign-catalogue-layout` | 6 / 1 / 3 | vert |
| `mithril-minimap-overflow` | 10 / 0 / 8 | vert |
| `map-rail-fit` | 3 / 0 / 1 | vert |
| `army-upgrades-ui` | 8 / 1 / 15 | vert |
| `scenario-previews` | 3 / 0 / 8 | vert |
| `hero-equipment` | 14 / 1 / 30 | échec : écriture dans `/private/tmp`. Avec un chemin corrigé, échec sur « Annuler », retiré par le jeu après une confirmation |
| `lobby-income` | 10 / 0 / 2 | échec : écriture dans `/private/tmp`. Vert avec un chemin corrigé |
| `ui-hosting-fallback` | 1 / 0 / 2 | vert |
| `spell-confirmation` | 13 / 0 / 17 | échec : en paysage, le livre de sorts couvre le menu que le test touche |
| `campaign-setup` | 12 / 1 / 13 | échec : indicateur du bonus choisi |
| `hero-movement` | 25 / 4 / 30 | échec : place de la date |
| `spellbook-menu` | 26 / 3 / 53 | échec : le livre couvre le menu en paysage |
| `recruitment-families` | 27 / 10 / 62 | échec : huitième famille inconnue de la fixture |
| `hall-map-layout` | 22 / 14 / 48 | échec : huitième famille inconnue de la fixture |
| `modal-rail-chrome` | 27 / 4 / 6 | échec : bordure de 1 px non prévue |

## Frontière du moteur simulé

`engine-bridge-fixture.mjs` ouvre les vraies feuilles et les vrais modules du jeu. Le test envoie les états depuis Node, la page les transmet par l’événement `goonk-state`, puis rend la main après deux images. Les commandes reviennent à Node par une fonction exposée. Cette page de test contient donc un script, hors du regard du lint : c’est une frontière de fixture assumée, à valider par l’intégrateur. `modal-boundary` et `setup-accordions` y ajoutent un compte rendu technique (couche native du navigateur, style calculé d’un ancien `details`).

## Assertions remplacées

- Position et forme : boîtes des éléments trouvés par rôle ou par texte, au lieu de `getBoundingClientRect` dans la page. Pour l’en-tête de préparation, les textes et les boutons remplacent les conteneurs : la marge intérieure des conteneurs n’est plus mesurée.
- Images décodées : écart de couleur mesuré sur une capture, au lieu de `naturalWidth`.
- Élément conservé entre deux états : même référence dans l’arbre d’accessibilité. Pour l’icône de carte du salon, la carte porte la référence et l’image garde la même source.
- Fond des dialogues : les quatre coins de l’écran s’assombrissent, et un appui sur la commande couverte est intercepté.
- Curseur : place réelle du bouton et couleur du rail, au lieu de l’attribut `style`.
- Titres de carte : un titre long passe à la ligne et un mot très long reste sur une ligne, au lieu des propriétés CSS calculées.
- Radar : avec deux classements communs, le tracé reste absent, en plus du cas sans classement commun.
- Radar : les neuf libellés des axes restent dans le panneau et disparaissent quand le radar n’est pas tracé.
- Difficulté en attente : ses cinq choix sont bloqués, au lieu de `aria-busy` sur la section.
- Cartes de l’armée : bloc de statistiques de même hauteur dans les sept cartes et d’au plus 76 px. Voir plus bas : l’égalité à 76 px est rétablie.
- `modal-boundary` n’accepte plus la variable `MODAL_BOUNDARY_BASELINE`. `MODAL_BOUNDARY_SOURCE` et `REVIEW_OUTPUT` restent.

- Défilement au doigt : vrai geste tactile dans Chromium, molette dans WebKit, puis position du texte mesurée.
- `commander-selector` : la description change à l’image quand on la fait défiler, au lieu de comparer `scrollHeight` et `clientHeight`. La colonne se mesure par ses textes et son illustration. La largeur des attributs est l’écart entre deux libellés voisins, avec le même seuil de 50 px.
- `hero-spellbook` : un nom occupe au plus une ligne par mot, comparé au sort « Haste » ajouté à la page de test. Une coupure dans un nom de deux mots qui tient encore sur deux lignes ne serait pas vue, mais « Resurrection » couvre le mot seul.
- `hero-spellbook` : la stabilité porte sur la puissance et chaque bouton actif du livre, au lieu de tout nœud retiré.
- `map-rail-fit` : les vraies feuilles livrées remplacent le montage de la matrice. Les trois textes du calendrier sont mesurés un par un.
- `wog-options-stability` : la position est lue sur quatre images après chaque état, au lieu d’un relevé continu. Un saut d’une seule image peut échapper.
- `scenario-previews` : la source de l’image est décodée par `sharp` pour lire ses 128 px, puis l’image affichée doit être peinte.
- `army-upgrades-ui` : les refus passent par un nouvel état du moteur, sans recharger la page.

- `hero-equipment` : chaque emplacement accepte un appui sans que la page défile, au lieu de comparer `scrollHeight` et `clientHeight`. Annuler et confirmer sont vérifiés sur deux déplacements distincts, car la confirmation retire les deux boutons.
- `lobby-income` : deux appuis écartés de 46 px en largeur et en hauteur donnent chacun une seule commande, au lieu de la boîte du `label`.
- `spell-confirmation` : les réglages s’ouvrent depuis la carte, livre fermé.

## Contrôles exécutés

Sur le serveur Linux, avec Chromium et WebKit : trois passages verts de suite par parcours, dans leur dernière version. La première série de `wog-options-stability` a échoué trois fois : le test lisait la référence du bouton trop tôt après la confirmation. Il attend maintenant la fin des quatre images, puis passe trois fois.

Un défaut volontaire dans une copie du jeu fait échouer chaque parcours suivant :

| Parcours | Défaut introduit |
| --- | --- |
| `quick-gestures` | commande envoyée deux fois ; combat en un appui imposé |
| `newgame-loading-layout` | contrôle des règles WoG retiré ; coupure libre des mots |
| `lobby-visual` | `aria-busy` retiré ; illustration non mémorisée ; chemin d’image faux |
| `modal-boundary` | Échap ignoré ; focus non rendu ; fond retiré |
| `setup-accordions` | accordéon toujours ouvert |
| `setup-header-layout` | fermeture déclenchée deux fois |
| `spell-eligibility` | texte de cible impossible retiré |
| `spell-reuse-transition` | contrôle du mana retiré |
| `select-upward` | hauteur de menu sans limite |
| `header-close-control` | marqueur posé sur tous les boutons |
| `slider-empty-range` | maximum forcé à 100 |
| `guild-radar` | commande de fermeture changée ; radar tracé dès un classement |
| `guild-rankings-layout` | tableau large de 1 200 px |
| `hero-commander-access` | commande 85 envoyée deux fois |
| `hero-army-card-alignment` | alignement du bas retiré |
| `map-exchange-overflow` | compactage des actions désactivé |
| `recruitment-locale` | libellé « Tout recruter » changé |
| `wog-campaign-dialog-layout` | délai de fermeture du dialogue retiré |
| `wog-campaign-form-layout` | protection du clavier retirée |
| `campaign-catalogue-layout` | commande 53 au lieu de 52 |
| `wog-options-layout` | choix laissés actifs pendant l’attente |
| `wog-options-stability` | message d’attente long |
| `commander-tree-layout` | état sans composant MUI |
| `commander-selector` | description non défilable |
| `mithril-minimap-overflow` | déplacement vers « Plus » retiré |
| `map-rail-fit` | magie placée dans la colonne du nom |
| `hero-spellbook` | noms coupés dans une colonne de quatre cadratins |
| `army-upgrades-ui` | commande 120 au lieu de 121 |
| `scenario-previews` | image d’aperçu non posée |
| `hero-equipment` | déplacement confirmé encore proposé |
| `lobby-income` | commande de revenus envoyée deux fois |
| `ui-hosting-fallback` | bouton « Réessayer » sans composant MUI |
| `spell-confirmation` | choix en un appui imposé |
| `campaign-setup` | largeur de la barre retirée |
| `setup-header-layout` | colonne de droite élargie de 8 px |
| `hero-army-card-alignment` | bloc de statistiques à 80 px |
| `lobby-visual` | nom de carte de nouveau traduisible |
| `hero-movement` | toujours la commande du premier héros ; clé par héros retirée |
| `spellbook-menu` | deux écoles inversées ; deux écoles de même couleur ; sort confirmé remplacé par un autre |
| `recruitment-families` | libellé du bouton « Recruter » remplacé comme avant ; position de la salle oubliée |
| `hall-map-layout` | trois familles par écran ; retour en haut quand la barre du navigateur change |
| `modal-rail-chrome` | ressources décalées sous la croix |

Non détecté : un état « ouvert » forcé dans `web/wog-options.mjs` laisse `setup-accordions` vert. Retirer un des deux contrôles de lecture seule du livre laisse `spell-confirmation` vert, car le second bloque encore le sort.

## Défauts du jeu corrigés le 23 décembre

| Défaut | Cause | Correction |
| --- | --- | --- |
| Barre « Starting scenario » de 0 px pendant le chargement d’une campagne | colonne centrée sans largeur | `web/campaign-setup.css` : largeur de l’écran, 420 px au plus |
| Préparation de partie en 716 x 279 : en-tête et actions 8 px trop à gauche | la marge du menu n’était pas retirée de la colonne de droite, large de 244 px | `web/ui/material-components.css` : même calcul que la carte |
| « Enregistré game », « Démarrage scenario » | libellés absents du dictionnaire, traduits mot à mot | `web/i18n-aliases.json` |
| « Choisir un scénario » alors qu’une sauvegarde est prête | la carte ignorait le nom reçu sans indice | la carte affiche la sauvegarde reçue |
| Noms de cartes traduits mot à mot | l’observateur traduisait aussi les noms | noms marqués `translate="no"`, salon et parties hébergées |
| Un héros apparaît deux fois dans la barre de la carte | deux héros au même niveau de déplacement partageaient la même clé d’affichage | `web/hero-movement.mjs` : une clé par héros |
| Erreur React `removeChild` à chaque achat dans la salle de recrutement | remplacer le texte du bouton « Recruter » supprimait un nœud géré par React | `web/recruitment-families.mjs` : le libellé a son propre nœud de texte |

Aucune traduction officielle de nom de carte n’existe dans les données du dépôt. Les noms déjà traduits par le moteur restent tels qu’il les envoie.

## Listes mises à jour sur place, 23 décembre

| Défaut | Cause commune | Correction à la source |
| --- | --- | --- |
| Ligne doublée, perdue ou mal classée | la clé d’affichage vient du premier attribut `data-*` ; deux voisins pouvaient partager la même | `src/ui/rendered-nodes.mjs` : les clés d’une même liste sont rendues uniques. L’élément garde son identité si son attribut lui est propre |
| Erreur `removeChild` en désactivant un bouton déjà touché | le texte remplacé par le jeu effaçait l’animation de pression, que React voulait ensuite retirer | `src/ui/runtime.mjs` : le jeu reste seul à désactiver ses boutons, React ne retire plus rien |
| Texte remplacé par le jeu, puis liste redessinée | React modifiait un texte détaché de l’écran | `src/ui/rendered-nodes.mjs` : le texte d’origine est remis avant la mise à jour |
| Nom de sauvegarde ou de carte traduit | le nom était écrit comme un libellé du jeu, aussi dans le sélecteur commun | `web/scenario-title.mjs`, `web/material-select.mjs` et `src/ui/runtime.mjs` : nom marqué `translate="no"` |
| Deux barres pendant le chargement d’une campagne | le panneau ajoutait la sienne à celle du bas | `web/campaign-setup.mjs` : seule la barre du bas reste. Elle suit l’état du moteur jusqu’à la carte |

Le moteur n’envoie aucun pourcentage pour le chargement d’une aventure : aucune des deux barres n’était chiffrée.

Listes relues : navigation du jeu et de la carte, fort de la colline, bâtiments, choix du salon, cartes en ligne, accueil. Les autres listes du jeu remplacent tous leurs éléments à la fois et ne peuvent pas en doubler. Preuves : `src-ui-runtime-live-lists.dom.test.mjs` (neuf cas échouent sans la correction) et `save-names.dom.test.mjs`.

Comparaison d’images avec la version précédente, Chromium et WebKit, français et anglais : 456 écrans de jeu, 224 de campagnes et 128 de chargement de campagne. Seuls changent le chargement d’une campagne et l’écran de reprise, où le nom de la sauvegarde n’est plus traduit. Cette comparaison a aussi montré un libellé resté en anglais quand la sauvegarde porte le même texte ; `web/lobby-choices.mjs` ne marque plus que le nom.

Reste à faire dans un fichier réservé : `web/online-lobby.mjs`, ligne 201, affiche le nom de la carte ou de la sauvegarde sans `translate="no"`.

## Assertions renforcées le 23 décembre

- Cartes de l’armée : le bloc de statistiques mesure de nouveau exactement 76 px.
- Préparation de partie : l’en-tête et la zone d’actions sont mesurés comme conteneurs, dans la colonne de droite, avec toutes les feuilles livrées.
- Salon : en français, une carte nommée « Saved game » garde son nom.
- Matrice `campaigns` et parcours `campaign-setup` : une seule barre de chargement, attendue par son nom.

## Parcours déjà rouges

Rejoués sur six versions publiées du 9 au 22 décembre, ils échouaient déjà tous le 9. L’historique antérieur date chaque changement d’écran après la dernière mise à jour du test : les tests sont périmés.

| Parcours | Écran voulu | État |
| --- | --- | --- |
| `hero-movement` | date abrégée depuis le 13 novembre, « M » au lieu de « PM » depuis le 26 novembre, couleur commune des héros depuis le 27 novembre | réécrit |
| `spellbook-menu` | livre défilant depuis le 19 novembre, écoles dans une liste déjà en ligne le 9 décembre, détails dans la colonne de droite depuis le 26 novembre, deux colonnes jusqu’à 360 px depuis le 12 novembre | réécrit |
| `recruitment-families` | huit familles et une quatrième forme au niveau 7 depuis le 2 décembre ; un appui sur une forme verrouillée ne déplace rien | réécrit |
| `hall-map-layout` | date au-dessus des recrues depuis le 13 novembre, deux familles entières en portrait | réécrit |
| `modal-rail-chrome` | bande de 56 px à l’intérieur de la bordure dorée de 1 px | réécrit |

Deux contrôles internes n’ont pas d’équivalent pour un utilisateur dans `modal-rail-chrome` : la croix désactivée pendant une attente du moteur, déjà couverte par `tests/quality/ui-rail-chrome.dom.test.mjs`, et le compteur de la boucle d’événements. La taille fixe de 14 px des statistiques est remplacée par leur géométrie, identique après quatre mises à jour. L’explication du bâtiment requis n’existe plus à l’écran depuis le 17 novembre.

## Laissés tels quels

- `battle-losses`, `battle-spell-estimates`, `storage-progress`, `opfs-bridge`, `libopfs-bridge`, `i18n-singleton`, `offline-install-retry` : contrats techniques de modules ou de stockage, sans action d’utilisateur équivalente.
- `mobile-navigation-rotation` et `ios-standalone-body-clip` : ils simulent la fenêtre visible d’iOS dans la page.
- `hero-transition` et `map-town-transition` : ils mesurent chaque image affichée.
- `goonk-hero-portraits` : il lit les pixels du canvas et une version Git de référence.
- `weekly-context-rail` : il clique sur un bouton déjà détaché, ce qu’un utilisateur ne peut pas faire.
- `wog-options-components` : il compare deux versions Git de l’écran.

## Contrôles du 23 décembre

- Les six parcours réécrits : trois passages verts de suite sous Chromium et WebKit.
- Tests unitaires complets : 1 968 réussis sur 1 969. `hero-exchange-viewport` dépasse 20 secondes sous charge et passe seul en 5 secondes.
- Les sept modules `web/` modifiés gardent leurs quatre mesures à 100 %.
- Comparaison allégée sur le serveur : différences seulement sur la préparation en paysage, le chargement d’une sauvegarde et le chargement d’une campagne. La salle de recrutement et la carte sont identiques sur 104 images.
- `town-building-menu-lifecycle` appelait une fonction renommée pendant la réunion des branches ; le nom est corrigé.

## Les huit derniers parcours rouges, 23 décembre

| Parcours | Cause | État |
| --- | --- | --- |
| `town-actions-menu` | **défaut du jeu** : en portrait, les trois commandes de la ville n’avaient plus la même largeur (« Plus » bloqué à 96 px) depuis le retrait des `!important` du 21 novembre | défaut corrigé, parcours réécrit |
| `heroes-design-system` | serveur externe attendu ; **défaut du jeu** : les transitions continuaient quand l’appareil demande moins d’animations, dans le jeu et dans le catalogue | défaut corrigé, le parcours construit et sert lui-même le catalogue |
| `town-buildings-readable` | périmé : icônes de 20 px prévues jusqu’à 360 px de large | réécrit, légendes et bâtiments relus dans l’image |
| `recruit-variants-stretch` | périmé : le choix de forme n’est plus monté quand il n’y en a qu’une | réécrit |
| `material-menu-lifecycle` | périmé | déjà réécrit dans la branche réunie, vérifié sous les deux moteurs |
| `menu` | périmé : Chrome externe et anciens écrans | réécrit sur le vrai moteur |
| `game-menu-dialog-native` | périmé : jeu servi à part et commandes internes | réécrit sur le vrai moteur |
| `loading` | périmé : Chrome externe, attentes fixes et ancienne liste de cartes | **défaut du jeu** trouvé en le réécrivant, voir ci-dessous ; réécrit sur le vrai jeu |

Autre défaut corrigé : la liste d’un sélecteur désactivé pendant qu’elle est ouverte restait affichée (`web/material-select.mjs`). Le nom automatique « Autosave » s’affiche « Sauvegarde automatique » en français ; un nom saisi par le joueur reste tel quel. Le nom de carte du salon en ligne n’est plus traduit par le navigateur.

Défaut du site publié : le catalogue des fichiers contenait deux versions des quatre cartes Goonk (`001` à `004`), celle de `maps/` et une plus ancienne venue de `game-data`. À chaque lancement, l’une remplaçait l’autre : environ 118 Ko retéléchargés et une version de carte différente d’un lancement à l’autre. `scripts/build-site.mjs` garde la version de `maps/`, et `scripts/verify-site.mjs` refuse maintenant un fichier en double. `game-data` n’est pas modifié.

Contrôles : `town-buildings-readable`, `heroes-design-system`, `menu`, `game-menu-dialog-native`, `material-menu-lifecycle`, `recruit-variants-stretch`, `town-actions-menu`, `lobby-visual` et `loading` passent trois fois de suite sous Chromium et WebKit. Contre-épreuves en échec comme prévu : ancien style des commandes de ville, règle d’animation retirée du catalogue, bâtiments sans image, une forme de recrue plus basse que les autres, code de construction retiré, sauvegarde manuelle coupée, ancien catalogue avec les cartes en double. WebKit n’offre pas de stockage dans ces essais : `loading` y vérifie le mode temporaire. Avec moins d’animations demandées, « Construire » passe de 0,12 s à 0 s. Les écrans `town-construction-list` en 320 et 430 px sont identiques avant et après : la fenêtre recouvre les commandes de la ville.

Soupçon non corrigé : ouvrir « Plus » en ville juste après une mise à jour laisse parfois le focus hors du menu. La cause supposée est le nouveau rendu des commandes dans `web/ui/action-dock.mjs`.

## Reprise

- Fait : les parcours des trois premiers lots, puis les huit derniers parcours rouges.
- En cours : rien.
- Prochaine commande : `node tests/quality/lint.mjs`, puis choisir un parcours encore en dette dans la référence ESLint.

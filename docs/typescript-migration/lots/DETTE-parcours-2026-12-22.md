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
- Cartes de l’armée : bloc de statistiques de même hauteur dans les sept cartes et d’au plus 76 px. L’égalité stricte à 76 px n’est plus vérifiée, car le conteneur n’a pas de rôle.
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

Non détecté : un état « ouvert » forcé dans `web/wog-options.mjs` laisse `setup-accordions` vert. Retirer un des deux contrôles de lecture seule du livre laisse `spell-confirmation` vert, car le second bloque encore le sort.

## Défauts possibles du jeu

- Avec toutes les feuilles livrées, l’en-tête de préparation en 716 x 279 se décale à gauche et son titre sort de 4 px de la colonne de droite. `session-recovery.css` est la cause supposée. Le parcours garde ses quatre feuilles d’origine et ne couvre pas ce cas.
- En français, des noms de cartes sont traduits mot à mot, par exemple « Falasia - A Very Long Complete Carte Nom ».
- L’écran de chargement affiche « Enregistré game » et la carte « Choisir un scénario » alors qu’une sauvegarde est prête.

- La barre « Starting scenario » de l’écran de chargement d’une campagne a une largeur de 0 px en 390 x 844 : elle existe pour un lecteur d’écran mais ne se voit pas. Le centrage de `.campaign-interlude` dans `web/campaign-setup.css` est la cause supposée. `campaign-setup` reste donc dans sa version d’origine, déjà rouge avant ce lot sur l’indicateur du bonus choisi.

## Laissés tels quels

- `battle-losses`, `battle-spell-estimates`, `storage-progress`, `opfs-bridge`, `libopfs-bridge`, `i18n-singleton`, `offline-install-retry` : contrats techniques de modules ou de stockage, sans action d’utilisateur équivalente.
- `mobile-navigation-rotation` et `ios-standalone-body-clip` : ils simulent la fenêtre visible d’iOS dans la page.
- `hero-transition` et `map-town-transition` : ils mesurent chaque image affichée.
- `goonk-hero-portraits` : il lit les pixels du canvas et une version Git de référence.
- `weekly-context-rail` : il clique sur un bouton déjà détaché, ce qu’un utilisateur ne peut pas faire.
- `wog-options-components` : il compare deux versions Git de l’écran.

## Reprise

- Fait : les 33 parcours du tableau.
- En cours : `campaign-setup`, réécrit hors Git, attend la correction de la barre de chargement.
- Prochaine commande : après cette correction, `node work/browser-tests/campaign-setup-e2e.mjs`. Sinon choisir un parcours encore en dette et relever son état.

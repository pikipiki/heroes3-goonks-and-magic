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


## Contrôles exécutés

Sur le serveur Linux, avec Chromium et WebKit : trois passages verts de suite par parcours. `guild-radar` a été renforcé après sa série : deux passages verts dans sa dernière version, le troisième est en cours.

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
| `guild-radar` | commande de fermeture changée |
| `guild-rankings-layout` | tableau large de 1 200 px |
| `hero-commander-access` | commande 85 envoyée deux fois |
| `hero-army-card-alignment` | alignement du bas retiré |
| `map-exchange-overflow` | compactage des actions désactivé |

Non détecté : un état « ouvert » forcé dans `web/wog-options.mjs` laisse `setup-accordions` vert. Contre-épreuves en cours : seuil du radar et libellé de `recruitment-locale`.

## Défauts possibles du jeu

- Avec toutes les feuilles livrées, l’en-tête de préparation en 716 x 279 se décale à gauche et son titre sort de 4 px de la colonne de droite. `session-recovery.css` est la cause supposée. Le parcours garde ses quatre feuilles d’origine et ne couvre pas ce cas.
- En français, des noms de cartes sont traduits mot à mot, par exemple « Falasia - A Very Long Complete Carte Nom ».
- L’écran de chargement affiche « Enregistré game » et la carte « Choisir un scénario » alors qu’une sauvegarde est prête.

## Reprise

- Fait : les 17 parcours du tableau.
- En cours : `wog-campaign-dialog-layout`, `wog-campaign-form-layout`, `campaign-catalogue-layout`, `wog-options-layout`, `wog-options-stability`, `commander-tree-layout`, réécrits hors du commit et en cours de contrôle.
- Prochaine commande : `node tests/quality/lint.mjs --prune-suppressions` après retour de ces six fichiers.

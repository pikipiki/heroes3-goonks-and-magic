# Dette des parcours navigateur, second lot

22 décembre 2026, branche `quality/agent-parcours-b-20261222`. Périmètre : parcours et cas navigateur sans moteur natif confiés à ce lot. Règles visées : `goonk/no-browser-test-bypass` et `goonk/no-fixed-test-wait`. Aucun changement du jeu, du moteur ni des workflows.

## État du lot

- Fait : `weekly-context-rail`, `menu-launch`, `map-rail-fit`, `storage-progress`.
- En cours : `town-army-transfer-packaged`, puis les parcours verts appelés nulle part.
- Prochaine commande : `node tests/quality/lint.mjs --prune-suppressions` depuis `tests/quality` après chaque groupe.

## Fichiers réécrits

Les nombres sont les occurrences retirées : contournements, puis attentes fixes. Tous étaient verts au départ.

| Parcours | Avant | Appelé par |
| --- | --- | --- |
| `weekly-context-rail` | 13 / 0 | `pages.yml` |
| `menu-launch` | 10 / 0 | `pages.yml`, jeu assemblé |
| `storage-progress` | 9 / 0 | `pages.yml`, avec couverture |
| `map-rail-fit` | 3 / 0 | `pages.yml` |

## Auxiliaire

`page-bridge-fixture.mjs` suit le principe de `engine-bridge-fixture.mjs` du premier lot, absent de cette branche. Node envoie les états par une fonction exposée, la page les transmet par l’événement public du moteur, et les commandes reviennent à Node. La page de test contient donc un script : c’est une frontière de fixture assumée. Les deux auxiliaires sont à réunir lors de l’intégration. L’option `publishedOrigin` garde les fichiers du jeu assemblé pour `menu-launch`.

## Assertions remplacées

- Recrues de la semaine : le contenu en paysage est vérifié par la place du tableau et par un défilement à la molette à 16 px du haut et du bas. À 1180 × 820, rien ne défile : le bord bas du panneau n’est plus mesuré. L’appui sur l’ancien bouton détaché devient un appui à sa place, et la référence d’accessibilité prouve qu’un nouveau bouton est monté.
- Lancement du menu : l’horloge simulée du navigateur remplace la redéfinition de `Date.now`.
- Barre de la carte : les boîtes des textes visibles remplacent les mesures dans la page.
- Synchronisation : le nom de fichier vide est vérifié par l’absence de tout nom `.dat`.

## Contre-épreuves

Chaque défaut a été introduit sur le serveur, puis retiré. Le parcours a échoué à chaque fois : fermeture sans commande 88, chiffres trop larges, panneau sans défilement, calendrier de 22 px, magie qui recouvre le nom, délai de relance à 60 s, fenêtre de synchronisation trop précoce, chemin complet du fichier affiché. Retirer seulement la garde de `menu-launch.mjs` contre un second lancement ne fait pas échouer le parcours, car les boutons sont aussi désactivés.

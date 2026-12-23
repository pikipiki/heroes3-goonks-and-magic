# Dette des parcours navigateur, second lot

22 décembre 2026, branche `quality/agent-parcours-b-20261222`. Périmètre : parcours et cas navigateur sans moteur natif confiés à ce lot. Règles visées : `goonk/no-browser-test-bypass` et `goonk/no-fixed-test-wait`. Aucun changement du jeu, du moteur ni des workflows.

## État du lot

- Fait : 31 parcours réécrits, réunis avec `quality/agents-20261222`, deux auxiliaires fondus en un, assertion et défauts manquants rétablis, compteur de scripts de page.
- Huit parcours étaient aussi réécrits par le premier lot. La version du premier lot est gardée : `army-upgrades-ui`, `commander-selector`, `hero-spellbook`, `lobby-income`, `map-rail-fit`, `mithril-minimap-overflow`, `scenario-previews`, `ui-hosting-fallback`. Ce lot apporte donc 23 parcours en propre, soit 236 contournements et 45 attentes fixes.
- Reste : voir « Reste à faire ».
- Prochaine commande : remettre en état ou retirer un parcours orphelin en échec, par exemple `node work/browser-tests/recruitment-families-e2e.mjs`, avant de le réécrire avec `engine-bridge-fixture.mjs`.

## Fichiers réécrits

Les nombres sont les occurrences retirées : contournements, puis attentes fixes. Tous étaient verts au départ, sauf `lobby-income`, arrêté par un dossier de sortie propre au Mac et vert une fois ce chemin changé.

| Parcours | Avant | Appelé par |
| --- | --- | --- |
| `weekly-context-rail` | 13 / 0 | `pages.yml` |
| `menu-launch` | 10 / 0 | `pages.yml`, jeu assemblé |
| `storage-progress` | 9 / 0 | `pages.yml`, avec couverture |
| `map-rail-fit` | 3 / 0 | `pages.yml` |
| `army-upgrades-ui` | 8 / 1 | aucun appel |
| `commander-selector` | 9 / 0 | aucun appel |
| `compact-battle-controls` | 17 / 5 | aucun appel |
| `construction-flow` | 16 / 0 | aucun appel |
| `construction-scroll` | 15 / 8 | aucun appel |
| `creature-power` | 10 / 3 | aucun appel |
| `guild-eight-players` | 15 / 1 | aucun appel |
| `hero-map-composition` | 12 / 6 | aucun appel |
| `hero-spellbook` | 17 / 1 | aucun appel |
| `i18n-singleton` | 5 / 0 | aucun appel |
| `ios-standalone-body-clip` | 10 / 2 | aucun appel |
| `lobby-income` | 10 / 0 | aucun appel |
| `map-town-transition` | 7 / 1 | aucun appel |
| `material-dialog-adoption` | 28 / 10 | aucun appel |
| `material-dialog-select` | 10 / 2 | aucun appel |
| `material-real-gallery` | 1 / 0 | aucun appel |
| `material-surfaces` | 4 / 1 | aucun appel |
| `media-viewer-lifecycle` | 6 / 0 | aucun appel |
| `mithril-information-components` | 6 / 0 | aucun appel |
| `mithril-minimap-overflow` | 10 / 0 | aucun appel |
| `mobile-navigation-rotation` | 20 / 5 | aucun appel |
| `offline-install-retry` | 4 / 0 | aucun appel |
| `offline-release` | 4 / 1 | aucun appel |
| `scenario-previews` | 3 / 0 | aucun appel |
| `town-army-transfer-packaged` | 3 / 0 | `pages.yml`, jeu assemblé |
| `ui-hosting-fallback` | 1 / 0 | aucun appel |
| `wog-options-components` | 11 / 0 | aucun appel |

## Auxiliaire

`engine-bridge-fixture.mjs` sert maintenant aux deux lots ; `page-bridge-fixture.mjs` n'existe plus. Node envoie les états par une fonction exposée, la page les transmet par l'événement public du moteur, et les commandes reviennent à Node. `bridge.emit(nom, détail)` envoie un autre événement, `publishedOrigin` garde les fichiers du jeu assemblé pour `menu-launch`.

La page de test contient des scripts que le lint ne lit pas. `tests/quality/page-scripts.mjs` les compte : scripts intégrés et accès au DOM, minuteries ou événements écrits dans une chaîne de `work/browser-tests`. La référence `page-script-baseline.json` part de 540 occurrences dans 153 fichiers. Elle ne peut que baisser : `lint.mjs` refuse une hausse, une baisse non enregistrée et une référence relevée. `node lint.mjs --prune-suppressions` enregistre les baisses. Ce compteur repère du texte : un mot « document » dans une phrase compte, et un accès écrit autrement lui échappe.

## Assertions remplacées

- Recrues de la semaine : le contenu en paysage est vérifié par la place du tableau et par un défilement à la molette à 16 px du haut et du bas. Le bord bas du panneau est de nouveau mesuré dans tous les formats paysage, dont 1180 × 820, par un relevé de la page de test. L’appui sur l’ancien bouton détaché devient un appui à sa place, et la référence d’accessibilité prouve qu’un nouveau bouton est monté.
- Lancement du menu : l’horloge simulée du navigateur remplace la redéfinition de `Date.now`.
- Barre de la carte : les boîtes des textes visibles remplacent les mesures dans la page.
- Synchronisation : le nom de fichier vide est vérifié par l’absence de tout nom `.dat`.
- Transfert d’armées : le parcours passe par le menu, la carte « Goonks — Trésors de WoG XL », la ville et la feuille « Organiser les armées ». Les totaux sont lus dans les noms accessibles des emplacements.
- Mesures sans équivalent accessible (défilement interne, coupure des mots, classe de la bibliothèque, images décodées, images successives d’une transition) : le script de la page de test les relève et les envoie à Node. Le seuil reste le même. Ce n’est pas une action d’utilisateur ; à garder à cet endroit seulement.
- Options WoG : les captures de l’ancienne version, sans assertion, sont retirées. L’attente de dix secondes passe par l’horloge simulée.
- Aperçus de scénarios : l’attribut `data-preview-error` est remplacé par le texte de remplacement et l’infobulle de l’image.
- Commandant, guilde des voleurs et composition du héros : les colonnes, les alignements, le nombre de fiches et le portrait, sans nom accessible, sont relevés par ce même script.
- Construction : les trois parcours sur ce menu partagent `construction-menu-fixture.mjs`. Le glissement tactile garde les événements de confiance de Chromium.
- Hors ligne : la page de test affiche l’état du service worker, et Node attend ce texte. La réponse lente de 4,5 s est retenue par le serveur pendant que l’horloge simulée avance d’autant.
- Commandes de combat : la hauteur de référence vient toujours du commit `6514aa10`, extrait par `git archive`. Les gardes de 650 ms et de 2 050 ms passent par l’horloge simulée.
- Revenus du salon et galerie : les captures et rapports sans assertion ne sont plus écrits. La galerie vérifie en plus que les 96 images sont montrées une fois.

## Contre-épreuves

Chaque défaut a été introduit sur le serveur, puis retiré. Le parcours a échoué à chaque fois : fermeture sans commande 88, chiffres trop larges, panneau sans défilement, calendrier de 22 px, magie qui recouvre le nom, délai de relance à 60 s, fenêtre de synchronisation trop précoce, chemin complet du fichier affiché.

Suite du lot, défaut par défaut, tous détectés sauf mention contraire : `aria-hidden` ajouté derrière le dialogue, élément parent non rendu, garde de l’observateur de langue retirée, outils recouverts, prix jamais dépliés, amélioration sans créature, double ordre au commandant, sens du transfert d’armées inversé dans le jeu assemblé, son toujours actif, choix de compétence ignoré, mauvais joueur de la guilde, mauvaise page de sorts, option WoG mal numérotée, bibliothèque chargée trop tôt, mauvaise commande de sortie, corps coupé sur iOS, boutons de 40 px dans la barre, croix de 30 px, ordre de construction erroné, geste tactile bloqué sur les étapes, colonne du commandant décalée de 6 px, fiche de guilde décalée, portrait du héros recouvert, comparaison qui ne se ferme pas, installation hors ligne coupée à 4 s, mise à jour jamais appliquée, relance après erreur 503 supprimée, format de galerie faux, infobulle d’aperçu absente, revenu envoyé sous un autre numéro, attendre et défendre inversés.

Trois défauts avaient échappé. Ils sont maintenant détectés :

- `menu-launch`, garde contre un second lancement retirée : après « Nouvelle aventure », un détour par « Multijoueur » puis « Retour » redessine des boutons actifs. Le parcours appuie alors sur « Charger une partie » et refuse une seconde commande.
- `mobile-navigation-rotation`, hauteur visible ignorée : le parcours essaie aussi un navigateur sans unités `dvh`, où cette hauteur est la seule mesure disponible.
- `scenario-previews`, `catalogueOnly` à faux : le parcours ouvre aussi un catalogue avec une carte ajoutée, absente des aperçus livrés, et vérifie que le moteur ne la lit pas.

## Passages

Trois passages verts de suite dans Chromium et WebKit sur le serveur pour chaque parcours du tableau. Après la réunion des deux lots et des deux auxiliaires, les 31 parcours ont été rejoués une fois ; les quatre modifiés l’ont été trois fois. `construction-flow` a échoué une fois sur 20 pendant une forte charge du serveur (fiche « Objectif » absente après 30 s), sans se reproduire en 19 passages : cause non établie. Le transfert d’armées en français dans Chromium dépend de l’installation du jeu : elle a dépassé la limite de 240 s à cause de la charge du serveur.

Les tests de liaison sont verts (102). `wog-options-components` et `mithril-information-components` sont rattachés à leurs preuves natives.

## Reste à faire

- Contrats techniques à laisser : `opfs-bridge*` et `libopfs-bridge*` (workers et fichiers du navigateur), `session-recovery` (système de fichiers du moteur et fermeture brutale), `battle-losses` et `battle-spell-estimates` (fonctions de dessin appelées sans interface), `hero-transition`, `town-entry-flash`, `goonk-hero-portraits` et `adibou-hall` (pixels de canvas).
- Bloqués par un auxiliaire partagé : les `*-screen-cases.mjs` lisent `window.calls` et publient les états depuis `material-matrix-routes.mjs` et `material-audit.mjs`. Ces deux fichiers doivent d’abord exposer un canal d’état et de commandes.
- `commander-tree-layout` appartient au lot voisin `parcours-a`.
- Une centaine de parcours appelés nulle part échouaient déjà au départ : ancienne mise en page, serveurs et chemins locaux figés, fixtures absentes. Décider de leur retrait ou de leur remise en état avant de les réécrire.

# Dette des parcours navigateur, second lot

22 décembre 2026, branche `quality/agent-parcours-b-20261222`. Périmètre : parcours et cas navigateur sans moteur natif confiés à ce lot. Règles visées : `goonk/no-browser-test-bypass` et `goonk/no-fixed-test-wait`. Aucun changement du jeu, du moteur ni des workflows.

## État du lot

- Fait : 31 parcours réécrits, réunis avec `quality/agents-20261222`, deux auxiliaires fondus en un, assertion et défauts manquants rétablis, compteur de scripts de page.
- Huit parcours étaient aussi réécrits par le premier lot. La version du premier lot est gardée : `army-upgrades-ui`, `commander-selector`, `hero-spellbook`, `lobby-income`, `map-rail-fit`, `mithril-minimap-overflow`, `scenario-previews`, `ui-hosting-fallback`. Ce lot apporte donc 23 parcours en propre, soit 236 contournements et 45 attentes fixes.
- Reste : voir « Reste à faire ».
- Prochaine commande : poursuivre les « encore utiles, à réécrire » du tri. Les parcours du vrai moteur utilisent `native-game.mjs` sur le jeu construit.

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

## Orphelins remis en état

Sept parcours « encore utiles » du tri sont réécrits, soit 67 contournements et 13 attentes fixes en moins. Ils échouaient au départ ; leur attente suit maintenant l'écran actuel, dans Chromium et WebKit.

| Parcours | Avant | Ce qui change |
| --- | --- | --- |
| `marketplace-layout` | 9 / 2 | Nom et quantité partagent le même bord gauche, au lieu du même axe : les tuiles sont alignées à gauche. Les deux langues sont ouvertes chacune dans leur page au lieu d'un changement en cours de route. |
| `creature-detail-actions` | 11 / 2 | Chaque évolution est appuyable sur cinq écrans, n'envoie qu'une commande et se bloque ensuite. La taille fixe de l'animation n'est plus vérifiée : l'écran passe à trois colonnes en paysage quand une évolution existe. |
| `landscape-controls` | 9 / 2 | Treize écrans, cinq tailles en paysage : chaque commande nommée est visible, mesure 43 px et reçoit l'appui. Le bord de la colonne droite est à 55 % de la largeur (54 % pour la salle de recrutement) au lieu de la grille interne. La carte répond en haut, au milieu et en bas ; la ville et le combat répondent au centre, leur hauteur n'est plus mesurée ici. |
| `language-matrix` | 8 / 2 | Les 58 états d'écran, les rubriques du héros, les vues de la guilde et trois pages du menu sont lus dans l'arbre accessible, en deux langues et deux orientations. Les sous-états ouverts par sélecteur CSS (constructeur, Mithril, arbre du commandant, scission) ne sont vus que fermés. |
| `all-towns-portrait-webkit` | 5 / 1 | Neuf villes, deux langues, quatre tailles et deux navigateurs au lieu d'un : noms complets, 44 px, aucun recouvrement, un seul ordre par appui, même place dans les deux langues. Les bâtiments restent affichés en paysage, l'ancien parcours les voulait masqués. |
| `progression-layout` | 11 / 0 | Tour d'émeraude et équipement des troupes sur sept tailles : achat bloqué tant que le moteur n'a pas confirmé le choix, actions fixes appuyables, mêmes éléments et même place après 40 mises à jour. Le compte des nœuds remplacés et la largeur défilante n'ont pas d'équivalent accessible. |
| `mobile-wake-review` | 14 / 4 | Refus de la taverne, récompense du coffre, compétence du commandant après un réveil simulé et page des codes, sur cinq tailles. L'encoche simulée et la taille des icônes du commandant ne sont plus vérifiées : l'écran propose maintenant une liste. La salle de recrutement et la fiche du héros ne sont pas reprises ici. |

Trois passages verts de suite dans les deux navigateurs pour chacun. Contre-épreuves, toutes détectées : quantité décalée de 9 px au marché, prix non payable ignoré, placement des bâtiments sans espacement, libellé français dans le marché anglais, barre d'actions descendue de 30 px en paysage, achat permis avant la réponse du moteur, propositions recréées à chaque mise à jour, récompenses du coffre sorties de l'écran, recrutement refusé rendu actif. Une première contre-épreuve du paysage n'était pas vue, car le parcours faisait défiler la page vers la commande : il ne le fait plus que pour le bouton Rumeur.

`town-buildings-readable` reste à réécrire pour les légendes coupées et les dessins ; les zones d'appui et les noms sont repris ci-dessus.

## Bâtisseur ouvert avec un défilement

Le bouton s'active dès que le doigt se lève et l'écran s'ouvre. Le navigateur émule ensuite un `mousedown` au même endroit : il mettait au focus le bouton « Démolir » arrivé sous le doigt, et WebKit faisait défiler la liste pour le montrer entier. Le délai entre les deux explique la variation d'une exécution à l'autre. Le clic émulé était déjà bloqué : aucune démolition n'était choisie. Le focus d'ouverture et la capture ne sont pas en cause.

`web/mobile-press.mjs` refuse maintenant ce `mousedown` lorsqu'il vise un autre élément que le bouton appuyé. La règle vaut pour tous les écrans de jeu.

- `tests/quality/touch-ghost-focus.dom.test.mjs` : échoue sans la correction, et vérifie qu'un appui normal met toujours au focus son bouton. Module à 100 % sur les quatre mesures.
- `work/browser-tests/cave-builder-opening-e2e.mjs` : dix ouvertures identiques par taille (320, 568, 716) et par langue, dans Chromium et WebKit. Échoue sans la correction à 716 × 279 (première ligne à -19 px). Ce parcours n'est pas encore appelé par la CI.
- Matrice WebKit avec et sans la correction : 696 captures, trois différentes, toutes du bâtisseur (568 en, 716 fr et en).

Non vérifié sur un iPhone réel.

## Réunion avec `quality/agents-20261222`

- Le compteur des scripts de page est lancé par `tests/quality/check-browser-signals.mjs`, avec les signaux du navigateur. Sa référence ajoute deux auxiliaires des autres lots : `shell-fixture.mjs` et `recruitment-hall-fixture.mjs`.
- Le décor des parcours de construction n'a plus le pied « Retour », que le jeu ne monte plus.
- Le transfert d'armée garde le message d'attente, le défilement avant l'appui et l'affichage du panneau en cas d'échec.
- `engine-bridge-fixture.mjs` réunit les fonctions des deux versions.

## Menus « Plus » annoncés comme entrées de menu

Rejoué le 23 décembre sur `3977718d`, où les entrées des menus « Plus » ont le rôle `menuitem`. Un passage de chaque parcours dans Chromium et WebKit (`all-towns-portrait-webkit` : WebKit seul) : 67 parcours verts sur 68 (`menu-launch` sur le jeu construit, les autres sur les sources), puis `storage-progress`. Le transfert d’armée sur le jeu construit passe en Chromium français et en WebKit anglais. Aucun de ces parcours ne cherche encore un bouton à la place d’une entrée de menu, donc aucun n’est modifié. `adibou-native` et `army-management-native` sont adaptés sur `quality/agent-menuitem-20261223`.

`hero-movement` échoue dans Chromium et s’arrête là. Il signale un défaut du jeu et reste inchangé.

Deux défauts trouvés, corrigés ensuite sur cette branche après la fusion de `quality/agents-20261222`.

1. **Mithril trop haut quand son icône manque.** Portrait jusqu’à 374 px. Les ressources tiennent en rangées de 14 px, mais le nom affiché à la place de l’icône gardait une ligne de 20 px. La case dépassait la liste de 3 px. Le nom prend maintenant 14 px dans `web/ui/phone-composition.css`. `hero-movement` contrôle 320, 360 et 374 px de large.
2. **Construire ouvrait aussi la liste des catégories.** Paysage 844 × 340 dans les deux moteurs, 667 × 375 dans WebKit. Le bouton se trouve sous la future liste « Catégorie ». La garde de `protectTouchClicks` annulait le `mousedown` de compatibilité sans arrêter sa propagation, et la liste MUI y répondait. `web/mobile-press.mjs` l’arrête maintenant. Le test DOM `touch-ghost-focus` et `cave-builder-opening` échouent sans cette correction, le second dans les deux moteurs.

Aucun écart visuel : 26 suites de la matrice comparées avant et après en portrait à 320 et 360 px, en français et en anglais, dans Chromium et WebKit. Le texte ne bouge pas, seule la hauteur de sa case change. Aucune ligne `Visual-change:` n’est donc nécessaire. `web/mobile-press.mjs` reste couvert à 100 %.

## Encore utiles réécrits

Chaque parcours passe trois fois de suite dans Chromium et WebKit, sur le Mac. Chaque contre-épreuve introduit un défaut dans une copie d’un fichier de `web/` et doit faire échouer le parcours.

### `mobile-visual-refinement`

Dix écrans à 844 × 340, 568 × 320, 1024 × 768 et 390 × 740 : carte, menu de la ville, armées, bâtiments, recrutement, forgeron, guilde, recrues de la semaine, placement tactique et choix de cible. Les données sont dans `refinement-states.mjs`. Contre-épreuves : guilde toujours à cinq étages, même image pour taverne et salle de recrutement, actions hautes de 30 px, choix de ville sans effet.

Anciennes vérifications reprises ailleurs, sans doublon : menu, salon, marché, fiche créature et guilde en paysage par `landscape-controls` ; ressources par `hero-movement` ; ordre du marché par `marketplace-layout` ; classement des voleurs par `guild-rankings-layout`. La vue classique du héros n’existe plus. Les onglets 3 + 2 de la guilde sont devenus une liste.

### `creature-overlay-bounds`

Seul parcours à contrôler les zones sûres des iPhone. Les navigateurs d’essai n’ont ni encoche ni indicateur : le parcours sert les vraies feuilles de style en remplaçant `env(safe-area-inset-*)` par les marges d’un téléphone. Quatre tailles, deux langues, rotation aller et retour. Il contrôle la fiche créature, la fermeture, l’évolution et les actions de la carte.

L’ancien parcours attendait la marge basse à l’intérieur du panneau. La règle actuelle, dans `web/ui/reference-layout.css`, réserve 45 % de cette marge autour du jeu entier : le parcours vérifie donc que le panneau s’arrête exactement là. Contre-épreuves : marge basse absente, marge basse trop grande, marge haute absente. Ce n’est pas un essai sur un iPhone.

### `battle-guidance`

Vrai moteur, jeu construit. Le parcours contrôle le placement tactique, la troupe suivante, le premier tour, le combat automatique et l’attente. Il lit le nombre de cases annoncé, le bouton de déplacement inactif, l’anneau cyan de la troupe active et les cases dorées. Les commandes gardent 44 px sans couvrir le champ à 320 × 568, 844 × 390 et 390 × 844. Annuler la retraite garde le tour. Deux départs automatiques ne l’arrêtent pas.

L’ancien parcours attendait un repère doré sous la troupe active. La règle actuelle, dans `tests/battle-guidance.test.mjs`, est un anneau cyan. Contre-épreuves : anneau blanc, cases grises.

Défaut du jeu corrigé le 23 décembre : en anglais, le commandant « Paladin » s’affichait « Crusader ». Voir « Noms du moteur retraduits ». Le parcours vérifie de nouveau le nom du commandant.

### `ui-screen-adapters`

Six écrans à 320 × 568, 360 × 659, 568 × 280 et 716 × 279, en français et en anglais : héros, guilde des mages, taverne, victoire, connexion et campagne. Le parcours garde ce qui n’a pas d’autre contrôle : coins droits, aucun « Retour », taille du titre, onglet Armée et commandant bloqués pendant le déplacement d’un artefact. Il vérifie aussi 48 px et la place des commandes. Contre-épreuves : boutons arrondis, bouton « Retour », onglet Armée libre, commandant libre.

En paysage, l’ancien parcours attendait 16 px pour tous les titres. Les feuilles actuelles donnent 16 px à la guilde et à la taverne, 14 px au héros (`hero-layout.css`), 18 px aux autres (`components.css`). Le parcours fixe ces valeurs. Les écrans cachés et les captures restent couverts par `material-screen-matrix`.

### `new-game-in-session`

Vrai moteur, jeu construit, 390 × 844. Le joueur quitte sa partie par le menu et retrouve le menu principal. La sauvegarde automatique reste proposée. Il choisit ensuite chacun des dix châteaux et « Random », la difficulté, puis cherche une carte. Il lance enfin une carte aléatoire de taille moyenne, à trois joueurs et avec un souterrain, et joue son premier jour. La page ne se recharge jamais. Le moteur confirme chaque choix.

Défaut du jeu corrigé le 23 décembre : en paysage, le choix du château, de la carte ou de la sauvegarde était cassé. Voir « Fenêtres de choix en paysage ». Le parcours joue de nouveau la partie complète en portrait et en paysage. Les choix se font au doigt : un clic de souris juste après un appui a été ignoré une fois par WebKit, sans doute par la protection contre les doubles appuis.

Contre-épreuves : rechargement au retour au menu, châteaux non transmis au moteur, taille de carte ignorée.

### Fenêtres de choix en paysage

Le château, la carte et la sauvegarde partagent la fenêtre `lobby-picker`. En paysage, `web/lobby-choices.css` place maintenant le titre, la croix et « Retour » à droite, et les choix à gauche. La fenêtre part du bord de l’écran au lieu de 8 px plus loin. Les châteaux tiennent sur trois colonnes de 560 à 799 px et sur quatre au-delà. Sous 680 px, leur nom prend la taille `--ui-type-body2` pour que « Necropolis » et « Stronghold » restent entiers. Les cartes et les sauvegardes sont alignées à gauche.

Le parcours `lobby-picker-layout` contrôle les trois fenêtres à 320, 360, 390, 568, 716, 844 et 1180 px, en français et en anglais, dans Chromium et WebKit, avec un titre de 71 caractères.

Défaut voisin, non corrigé : en portrait, « Retour » est posé au-dessus de « Commencer l’aventure ». Le choix se ferme au relâchement du doigt, puis le navigateur envoie son clic au bouton du dessous. La partie ne démarre pas, mais la page passe en plein écran (`enableFullscreenOnPlay`, `web/mobile-viewport.mjs`).

### Noms du moteur retraduits

Le moteur parle la langue choisie à son démarrage. L’interface repassait ses noms dans la table français → anglais. Un nom anglais identique à un mot français changeait donc de sens. `web/i18n.mjs` garde maintenant ces noms tels quels quand l’interface et le moteur utilisent la même langue. Après un changement de langue en cours de partie, la traduction continue comme avant jusqu’au prochain démarrage : un commandant « Paladin » d’un moteur français s’affiche encore « Crusader » en anglais.

Recherche sur 2 422 noms anglais et 1 592 noms français (troupes, héros, classes, sorts, compétences, bâtiments, artefacts, objets, commandants).

| Langue | Nature | Nom du moteur | Affiché avant |
| --- | --- | --- | --- |
| Anglais | commandant | Paladin, Paladins | Crusader, Crusaders |
| Anglais | commandant | Shaman | Battle Mage |
| Anglais | troupes | Royal, Dark, Light et Fire Paladin (et pluriels) | … Crusader |
| Anglais | artefacts | Helmet of Fallen Paladin, Ironfist et Shield of the Dark Paladin, Shield of the Light Paladin | … Crusader |
| Anglais | artefact | Shaman's Puppet | Battle Mage's Puppet |
| Anglais | objets de carte | Rock, Subterranean Rocks | Roc, Subterranean Rocs |
| Anglais | bâtiment | Rock Covered Position | Roc Covered Position |
| Français | troupes | Archer squelette, Gremlin de Noël (et pluriels) | Arbalétrier squelette, Lutin de Noël |

Aucune collision pour les héros et les sorts en anglais. Restent traduits, car le moteur les fournit dans la mauvaise langue : Château Goonk et Sanctuaire des voies en anglais ; sept banques de créatures (dont Cyclops Stockpile), la spécialité Orcs et Dispel Helpful Spells en français. Ce dernier devient « Dissipation Helpful Sorts », un mélange qui existait déjà et se corrige dans la traduction du sort.

## Tri des parcours orphelins en échec

23 décembre 2026. 117 parcours rejoués sur le serveur, chemins et ports adaptés au besoin. Aucun fichier supprimé. Bilan : 81 périmés, 33 encore utiles, 3 qui signalent un défaut réel.

« DOM » désigne un test Vitest de `tests/quality`, « hors CI » un parcours qu’aucun workflow n’appelle. Un remplaçant couvre le comportement principal d’après son intitulé et ses assertions ; il ne reprend pas forcément chaque mesure du parcours périmé. « Cause supposée » signale un commit non confirmé par un essai avant et après.

| Parcours | Verdict | Preuve |
| --- | --- | --- |
| `all-towns-portrait-webkit` | encore utile, réécrit | la ville Château passe, la deuxième ne prend pas la vue portrait en 30 s dans la page réduite ; cause non établie |
| `army-accessible` | périmé, remplacé par `army-panel-moves` (DOM), `army-panel-refresh` (DOM) | bouton Armée passé dans « Plus » `f1a5753b`, `c473ab24` |
| `army-transfer` | périmé, remplacé par `town-army-transfer-packaged` | 124 s ; transfert rejoué par `pages.yml` |
| `audio-menu-layout` | périmé, remplacé par `game-menu-settings` (DOM) | serveur fixe ; réglage du son couvert par le test DOM |
| `audio-webkit-repair` | encore utile, à réécrire | serveur fixe ; réparation du son après coupure dans le vrai WebKit |
| `autocombat-magic` | périmé, remplacé par `mobile-battle-autocombat-timeout` (DOM), `autocombat-magic-native` (hors CI) | `goonkMobileState` n’est plus défini dans sa page réduite ; le parcours natif existe mais reste orphelin |
| `background-resume` | exception à trancher plus tard | l’ancien fichier reste en place. Les navigateurs d’essai ne mettent jamais une page en arrière-plan : une réécriture demande six accès de script de page, et `check-browser-signals.mjs` n’en autorise aucun. Le seuil n’est pas relevé. Partiel : `mobile-visibility-recovery` (DOM) |
| `badge-game` | périmé, remplacé par la règle du dépôt | même motif que `netlify-badge` |
| `battle-accessibility` | périmé, remplacé par `mobile-and-battle-controls` (DOM) | caméra de départ passée en vue entière ; un toucher automatique ne la change plus |
| `battle-commander-layout` | périmé, remplacé par `mobile-commander-dialog` (DOM), `compact-battle-controls` (hors CI) | panneau de combat refait `d1fca984`, `e8034fb5` |
| `battle-guidance` | réécrit | voir « Encore utiles réécrits » |
| `battle-last-spell` | périmé, remplacé par `spellbook-reuse` (DOM), `ui-widgets` (DOM) | rappel débranché de `mobile.mjs` par `1b7413be`, remplacé par le bouton « ↻ sort » ; `createBattleLastSpell` n’a plus d’appelant dans le jeu |
| `battle-loss-settings` | périmé, remplacé par `game-menu-settings` (DOM), `battle-losses` (hors CI) | libellé devenu « Estimation des pertes et des soins » `bb60ad61` |
| `boot-screen` | périmé, remplacé par `boot-screen` (DOM), `boot-screen-native` (hors CI) | couleur de fond attendue `rgb(18, 14, 28)`, aujourd’hui `rgb(36, 26, 16)` ; commit non isolé |
| `build-direct` | périmé, remplacé par `construction-flow`, `construction-scroll` (hors CI) | bâtiment 5 dans une autre rubrique depuis `b6b4da80` (cause supposée) |
| `bundled-game` | périmé, remplacé par `session-recovery`, `menu-launch` | page `/heroes-goonk/` et port 8766 fixes ; le paquet est rejoué par `pages.yml` |
| `campaign-setup` | périmé, remplacé par `campaign-views` (DOM), `material-screen-matrix` | marque de sélection propre retirée ; choix porté par le composant commun `888ec90b` (cause supposée) |
| `combat-controls-hosted-cheats` | périmé, remplacé par `compact-battle-controls` (hors CI), `game-menu-session` (DOM) | même refonte `d1fca984`, `e8034fb5` |
| `combat-ui-scroll` | périmé, remplacé par `compact-battle-controls` (hors CI), `spellbook-render` (DOM) | pages du livre supprimées `71e91b21` |
| `compact-mobile-review` | périmé, remplacé par `hero-equipment` (hors CI), `material-screen-matrix` | onglets du héros `f195a366`, `71e91b21` |
| `construction-purchase-header` | périmé, remplacé par `construction-flow`, `ui-dialog-and-purchase` (DOM) | bandeau d’achat refait `475abd4e` |
| `creature-detail-actions` | encore utile, réécrit | la zone d’animation change quand les actions apparaissent ; aucun contrôle exécuté ne mesure cette zone |
| `creature-family` | périmé, remplacé par `recruitment-families` (DOM), `material-screen-matrix` | formes à recruter recomposées `80f0105b`, `a272cab2` |
| `creature-inspection-landscape` | périmé, remplacé par `creature-presentation-details` (DOM), `material-screen-matrix` | un repère de la fiche n’existe plus (`null.getBoundingClientRect`) ; commit non isolé |
| `creature-overlay-bounds` | réécrit | voir « Encore utiles réécrits » |
| `creature-purchase-composition` | périmé, remplacé par `creature-presentation-recruit` (DOM), `material-screen-matrix` | formes à recruter recomposées `80f0105b`, `1f10c799` |
| `creature-upgrade-layout` | périmé, remplacé par `army-upgrades-ui` (hors CI), `army-upgrades` (DOM) | même refonte `80f0105b`, `a272cab2` |
| `eighth-town-widget` | périmé, remplacé par `town-portrait-paint` (DOM), `town-portrait-layout` (DOM) | serveur fixe ; huitième demeure couverte en DOM |
| `game-components` | périmé, remplacé par `ui-widgets` (DOM) | page de catalogue servie sur port fixe ; composants couverts en DOM et Storybook |
| `game-components-boundaries` | périmé, remplacé par `ui-widgets` (DOM) | même page de catalogue |
| `goonk-audio-motion` | encore utile, à réécrire | 124 s puis fermeture ; son et animation Goonk avec moteur réel |
| `goonk-hd-portraits` | périmé, remplacé par `goonk-hero-portraits`, `progression-and-portraits` (DOM) | données sans `name` : la page réduite ne suit plus le contrat du moteur |
| `goonk-sound` | encore utile, à réécrire | lit `maps/000-Goonk.vmap`, absent ; sons Goonk sans autre contrôle exécuté |
| `goonks-xl` | encore utile, à réécrire | carte Goonks XL attendue sur un serveur fixe ; aucun contrôle exécuté ne charge cette carte |
| `guild-chrome-fit` | périmé, remplacé par `mage-guild` (DOM), `material-screen-matrix` | services de ville recomposés `64f13454`, `4e4cab1b`, `52daaaf2` |
| `hall-map-layout` | périmé, remplacé par `recruitment-families` (DOM), `material-screen-matrix` | données sans `name` |
| `hero-movement` | périmé, remplacé par `ui-kingdom-chrome` (DOM), `map-rail-fit` | attend le calendrier sous le menu ; le test DOM fixe la règle actuelle (« moves the calendar to the map rail in short landscape views ») |
| `hero-paths-withdrawal-compatibility` | encore utile, à réécrire | même blocage que `hero-paths-withdrawal-new-game`, partie sauvegardée |
| `hero-paths-withdrawal-new-game` | encore utile, à réécrire | sans fin au bout de 124 s, moteur réel ; à refaire en parcours natif (retrait par chemin de héros) |
| `heroes-design-system` | périmé, remplacé par `material-screen-matrix` | page du catalogue retirée des ressources servies ; prototype gardé dans `docs/design-prototypes/material3` |
| `hosting` | périmé, remplacé par `ui-hosting-fallback` (hors CI) | serveur local et sortie `../../outputs` ; le repli d’hébergement est rejoué par `ui-hosting-fallback` |
| `landscape-controls` | encore utile, réécrit | commande du hall à x = 457 pour un seuil de 472 ; seuil ou écran à trancher |
| `language-matrix` | encore utile, réécrit | onglets du héros `f195a366`, `a82fccb8` ; débordement des textes FR/EN sur tous les écrans à garder |
| `loading` | périmé, remplacé par `boot-screen` (DOM), `storage-progress` | libellé « fichiers restants » absent (ajouté `c172b9de`, touché `1f815687`) |
| `mage-guild-rail` | périmé, remplacé par `mage-guild` (DOM), `material-screen-matrix` | titre et outils démontés `4e4cab1b` : le haut utile a changé (cause supposée) |
| `map-actions-layout` | périmé, remplacé par `map-rail-fit`, `ui-navigation-dock` (DOM) | serveur fixe ; actions de carte rassemblées dans la barre (`f1a5753b`) |
| `map-castle-hd` | encore utile, à réécrire | serveur fixe ; château HD de la carte sans contrôle exécuté trouvé |
| `map-empty-hero` | défaut réel du jeu | voir défaut 2 |
| `map-rotation-layout` | périmé, remplacé par `mobile-navigation-rotation` (hors CI), `mobile-map-preview` (DOM) | attend l’ancien code de clic ; rejoué avec 0, 1 et 50 redimensionnements pendant l’appui, l’ordre part à chaque fois dans les deux navigateurs |
| `marketplace-layout` | encore utile, réécrit | nom et quantité ne partagent plus le même axe ; grille refaite `769259eb`, alignement sans autre contrôle |
| `material-real-prototypes` | périmé, remplacé par `material-screen-matrix` | outil de capture manuel (`REAL_UI_REF`), pas un contrôle ; à garder comme outil |
| `menu` | périmé, remplacé par `menu-launch`, `game-menu` (DOM) | chemin `/heroes-goonk/` disparu (HTTP 404 au rejeu) |
| `mithril-spacing` | périmé, remplacé par `mithril-minimap-overflow` (hors CI), `ui-navigation-dock` (DOM) | Mithril passé dans « Plus » `5e45c222`, `0aaaa78a` |
| `mobile` | périmé, remplacé par `session-recovery`, `menu-launch` | port fixe, 25 s sans état |
| `mobile-battle` | périmé, remplacé par `mobile-town-and-battle` (DOM) | bouton « ↩ Carte » disparu ; navigateur piloté à la main |
| `mobile-content-review` | périmé, remplacé par `construction-flow`, `material-screen-matrix` | bâtiment présent mais non appuyable tel quel ; liste refaite `b6b4da80` |
| `mobile-memory` | encore utile, à réécrire | Chrome du Mac exigé ; plafonds mémoire (cache 16 Mo) sans autre contrôle exécuté |
| `mobile-render` | encore utile, à réécrire | demande WebGL, indisponible sur ce serveur (« WebGL unavailable ») ; verdict à rendre sur une machine avec WebGL |
| `mobile-resources-width` | défaut réel du jeu | voir défaut 1 |
| `mobile-resume` | périmé, remplacé par `session-recovery` | suite d’un navigateur piloté à la main (port 9223) |
| `mobile-review-regression` | périmé, remplacé par `hero-equipment` (hors CI), `material-screen-matrix` | onglets du héros `f195a366`, `71e91b21` |
| `mobile-rotation` | périmé, remplacé par `mobile-navigation-rotation` (hors CI), `mobile-viewport` (DOM) | serveur fixe |
| `mobile-settings-icons` | périmé, remplacé par `game-menu-settings` (DOM), `material-screen-matrix` | réglage de déplacement remplacé `9e79c4ba` |
| `mobile-visual-refinement` | réécrit | voir « Encore utiles réécrits » |
| `mobile-wake-review` | encore utile, réécrit | encoche simulée par une règle `!important` ; le recouvrement signalé ne se reproduit pas dans la vraie page |
| `modal-inventory` | périmé, remplacé par `modal-boundary` (hors CI), `ui-modal-boundary-paths` (DOM) | fermeture propre à l’inventaire remplacée par la fenêtre commune `70b6f8bf` |
| `modal-landscape` | périmé, remplacé par `modal-boundary` (hors CI), `material-screen-matrix` | menu plus long et défilant depuis `bb60ad61` |
| `modal-rail-chrome` | périmé, remplacé par `ui-rail-chrome` (DOM), `header-close-control` (hors CI) | bandeau refait `475abd4e`, `51663d7c`, `b3e5af32` |
| `mouse-hover` | encore utile, à réécrire | serveur 8768 fixe ; survol à la souris sans autre contrôle exécuté trouvé |
| `netlify-badge` | périmé, remplacé par la règle du dépôt | Netlify suspendu par le propriétaire ; lit `../../dist/game.html`, absent |
| `new-game-in-session` | réécrit | voir « Encore utiles réécrits » |
| `one-on-one` | encore utile, à réécrire | partie à deux joueurs sur serveur 8767 ; aucun contrôle exécuté ne joue ce duel |
| `online-cheats-layout` | périmé, remplacé par `game-menu-session` (DOM), `online-lobby-match` (DOM) | cherche un texte absent dans la page (`null[1]`) ; codes de triche couverts en DOM |
| `phone-shared-chrome` | périmé, remplacé par `material-screen-matrix`, `mage-guild` (DOM) | cherche un sélecteur de niveau, absent |
| `portrait-cameras` | périmé, remplacé par `mobile-map-accessibility` (DOM), `battle-dual-view-pointer` (DOM) | bouton de recentrage retiré `4e4cab1b` |
| `portrait-performance` | encore utile, à réécrire | 20 lectures de mise en page au lieu de 0, constantes si la boucle double : coût unique, seuil à revoir |
| `portrait-purchase-header` | périmé, remplacé par `ui-dialog-and-purchase` (DOM), `weekly-context-rail` | bandeau d’achat refait `475abd4e`, `51663d7c`, `b3e5af32` |
| `progression-layout` | encore utile, réécrit | famille 5 absente de la liste ; onglets couverts en DOM, tenue de la fenêtre sur sept tailles sans autre contrôle |
| `public-install` | périmé, remplacé par `session-recovery`, `storage-progress` | installation publique sur serveur fixe, 124 s sans réponse |
| `public-warm` | périmé, remplacé par `session-recovery` | navigateur piloté à la main (port 9223) |
| `purchase-context-stack` | périmé, remplacé par `ui-dialog-and-purchase` (DOM), `ui-rail-chrome` (DOM) | bandeau d’achat refait `475abd4e`, `51663d7c`, `b3e5af32` |
| `purchase-resources` | défaut réel du jeu | voir défaut 1 |
| `recruit-variants-stretch` | périmé, remplacé par `creature-presentation-recruit` (DOM), `recruitment-view` (hors CI) | formes partagent la hauteur `1f10c799` |
| `recruitment-cadence` | encore utile, à réécrire | 124 s ; cadence d’achat avec moteur réel |
| `recruitment-families` | périmé, remplacé par `recruitment-families` (DOM), `recruitment-view` (hors CI) | données sans `name` |
| `recruitment-screens-regression` | périmé, remplacé par `recruitment-view` (hors CI), `material-screen-matrix` | écrans refaits `5cda5fab` |
| `recruitment-selection-scroll` | périmé, remplacé par `recruitment-families-paths` (DOM) | données sans `name` ; position de liste couverte en DOM (« keeps the roster position… ») |
| `resources` | périmé, remplacé par `weekly-context-rail`, `ui-dialog-and-purchase` (DOM) | attend « 19,3k » alors que la barre affiche les quantités entières |
| `resume-choice` | périmé, remplacé par `session-recovery-state` (DOM), `session-recovery` | page `/resume-check` d’un serveur fixe |
| `rotation-targets` | périmé, remplacé par `mobile-navigation-rotation` (hors CI), `rotation-targets-native` (hors CI) | bouton Armée passé dans « Plus » `f1a5753b`, `c473ab24` |
| `save-persistence` | périmé, remplacé par `session-recovery` | `goonkMobileState` non défini dans la page ; la reprise après fermeture est rejouée par `pages.yml` |
| `spellbook-menu` | périmé, remplacé par `hero-spellbook` (hors CI), `spellbook-render` (DOM) | écoles en liste, pages supprimées `71e91b21` |
| `spellbook-scroll-layout` | périmé, remplacé par `hero-spellbook` (hors CI), `spellbook-reuse` (DOM) | même commit `71e91b21` |
| `storage` | périmé, remplacé par `game-storage` (DOM), `storage-progress` | Chrome du Mac exigé |
| `tactics-magic` | encore utile, à réécrire | lit `maps/000-Goonk.vmap`, absent ; phase tactique puis magie avec moteur réel |
| `tavern-equipment-default` | périmé, remplacé par `tavern-army-details-native`, `hero-equipment-tabs` (DOM) | onglets du héros `f195a366`, `c57218cc` |
| `tavern-touch-layout` | périmé, remplacé par `mobile-tavern` (DOM), `material-screen-matrix` | noms de héros en `h3` absents ; taverne refaite `b90ff400` |
| `town` | périmé, remplacé par `town-construction-native` | 124 s ; ville native rejouée par `town-construction-native` |
| `town-actions-menu` | périmé, remplacé par `mobile-town-and-battle` (DOM), `material-screen-matrix` | services de ville `64f13454`, `4e4cab1b`, `52daaaf2` |
| `town-buildings-readable` | encore utile, à réécrire | icônes de 20 px au lieu de 24 ; lisibilité des noms dans dix villes sans autre contrôle |
| `town-entry-transition` | périmé, remplacé par `town-entry-flash` (hors CI), `map-town-transition` (hors CI) | ancien chemin d’image |
| `town-layout` | périmé, remplacé par `material-screen-matrix`, `town-portrait-layout` (DOM) | serveur fixe |
| `town-portrait-layout` | périmé, remplacé par `town-portrait-layout` (DOM) | serveur fixe |
| `troop-actions-layout` | périmé, remplacé par `troop-actions-panel` (DOM) | première tabulation sur Fermer au lieu de Confirmer ; ordre du focus dans le DOM actuel, choix à confirmer |
| `troops-entry` | périmé, remplacé par `mobile-army-and-exchange` (DOM), `troop-deployment-native` | onglets du héros `f195a366`, `71e91b21` |
| `tum-earned-xp-upgrade` | encore utile, à réécrire | fixtures et serveur absents ; expérience gagnée puis évolution, sans équivalent exécuté trouvé |
| `tum-nine-town-stabilization` | encore utile, à réécrire | fixtures et serveur absents ; stabilité des neuf villes |
| `tum-objects` | encore utile, à réécrire | fixtures et serveur absents ; objets de carte |
| `tum-sorrow` | encore utile, à réécrire | fixtures et serveur absents ; sort Chagrin |
| `ui-components` | périmé, remplacé par `header-close-control` (hors CI), `ui-screen-composition` (DOM) | exige un retour masqué ; les éléments inutiles sont maintenant démontés (`c57218cc`) |
| `ui-screen-adapters` | réécrit | voir « Encore utiles réécrits » |
| `vertical-grid-cache` | périmé, remplacé par `battle-vertical-paint` (DOM) | compare à un module `baseline.mjs` non fourni ; cache couvert (« caches the grid layer… ») |
| `wog-artifact-rebalance-layout` | périmé, remplacé par `hero-equipment-variants` (DOM) | commande hors de l’onglet ouvert depuis `f195a366` (cause supposée) ; rééquilibrage couvert en DOM |
| `wog-campaign-army-layout` | périmé, remplacé par `hero-exchange-joining` (DOM) | fermeture envoie la commande 1 au lieu de 93, voulu par `23e0482b` |
| `wog-campaign-media-layout` | périmé, remplacé par `campaign-views` (DOM) | `media.json` absent ; médias de campagne couverts par le test DOM (« renders thumbnails for image or movie media ») |
| `wog-campaign-save-compatibility` | encore utile, à réécrire | exige `LEGACY_REPORTS`, contrôle manuel ; vieilles sauvegardes sans autre contrôle trouvé |
| `wog-specialist-layout` | périmé, remplacé par `hero-equipment-variants` (DOM) | onglets du héros devenus une liste `f195a366`, `71e91b21` |

### Défauts réels du jeu

Reproduits avec les vrais modules de l’interface et un état de moteur simulé, dans Chromium et WebKit pour les trois premiers. Aucun n’est corrigé ici et aucun test ne s’y adapte.

1. **Quantités de ressources qui se chevauchent à 320 px.** Carte ouverte, écran 320 × 844, six ressources à 9 999 et or à 9 999 999. Les nombres voisins se recouvrent de 1,6 px en français et de 2,1 px en anglais, avec ou sans mithril. Aucun recouvrement à 360 px ni avec des stocks de 999. Vu par `purchase-resources` et `mobile-resources-width`.
2. **Barre d’actions coupée sur une carte sans héros.** Liste `heroes` vide, portrait 320 × 568, 320 × 640, 360 × 640 et 390 × 844. Les boutons Marcher, Troupes, Villes et Fin tour dépassent de 4 px sous l’écran (barre de 56 px, contenu de 60 px). Correct avec un héros et en paysage. Vu par `map-empty-hero`.
3. **Libellés des réglages serrés (présentation).** Réglages ouverts à 320 et 390 px : les cinq cases à cocher ont un texte de 60 à 87 px de large, sur deux à quatre lignes, dans une ligne de 282 ou 352 px. Vu pendant le tri, aucun parcours ne le signale.
4. **Prix d’évolution coupé (présentation).** Fiche créature à 716 × 279 avec une évolution à 3 000 or : « 3 » et « 000 » passent sur deux lignes. Vu sur une capture Chromium.

Écarté après vérification : le bouton Rumeur de la taverne à 716 × 279 commence sous le bord mais la colonne défile et le rend accessible.

`private-freeze-profile` est un outil de mesure manuel et n’entre pas dans ce tri. Le module `web/ui/battle-last-spell.mjs` n’a plus d’appelant dans le jeu depuis `1b7413be`, alors que ses tests le maintiennent : son retrait reste à décider.

## Reste à faire

- Contrats techniques à laisser : `opfs-bridge*` et `libopfs-bridge*` (workers et fichiers du navigateur), `session-recovery` (système de fichiers du moteur et fermeture brutale), `battle-losses` et `battle-spell-estimates` (fonctions de dessin appelées sans interface), `hero-transition`, `town-entry-flash`, `goonk-hero-portraits` et `adibou-hall` (pixels de canvas).
- Bloqués par un auxiliaire partagé : les `*-screen-cases.mjs` lisent `window.calls` et publient les états depuis `material-matrix-routes.mjs` et `material-audit.mjs`. Ces deux fichiers doivent d’abord exposer un canal d’état et de commandes.
- `commander-tree-layout` appartient au lot voisin `parcours-a`.
- Réécrire les parcours « encore utiles » du tri, puis décider du retrait des périmés.

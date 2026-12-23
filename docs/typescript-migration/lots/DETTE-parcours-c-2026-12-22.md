# Dette de tests, parcours natifs (lot C), 22 décembre 2026

Branche `quality/agent-parcours-c-20261222`, partie de `1ca38085` et de G2. But : remplacer les attentes fixes et les contournements des parcours avec le vrai moteur par l’état que le moteur publie. Aucun changement du jeu, du moteur ni des preuves archivées.

## Méthode

- `native-journey.mjs` ouvre le jeu, choisit un scénario et passe par les libellés de l’interface en français et en anglais.
- `native-published-state.mjs` suit l’événement `goonk-state` émis par le moteur. Le test attend un mode, un solde ou une armée. Il ne lit plus la page par `evaluate`.
- `native-map-overlay.mjs` sert la carte d’essai par un proxy local. Il remplace l’écriture dans le système de fichiers du moteur. L’empreinte du catalogue est recalculée pour ce seul proxy ; le site testé n’est pas modifié.
- `native-hero-sheet.mjs` regroupe la fiche du héros. Les cartes d’essai sont dans `adibou-native-fixture.mjs` et `native-showcase-fixture.mjs`.

Le site d’essai doit être construit avec `GOONK_TEST_ORIGIN`, sinon la règle CSP bloque les scripts sur l’adresse locale.

## Avancement

| Parcours | Attentes avant → après | Contournements avant → après | État |
| --- | --- | --- | --- |
| `army-upgrades` | 0 → 0 | 10 → 1 | Réécrit |
| `adibou` | 5 → 0 | 18 → 0 | Réécrit |
| `hero-army-details` | 0 → 0 | 4 → 0 | Réécrit |
| `hero-spellbook` | 0 → 0 | 11 → 0 | Réécrit |
| `tavern-army-details` | 0 → 0 | 8 → 0 | Réécrit |
| `troop-equipment` et `troop-rank-native-check` | 0 → 0 | 7 + 1 → 0 | Réécrit |
| `troop-deployment` | 0 → 0 | 9 → 0 | Réécrit |
| `battle-target-picker` et `battle-tactics-native-interaction` | 0 → 0 | 12 + 3 → 0 | Réécrit |
| `battle-performance` | 0 → 0 | 9 → 4 | Préparation réécrite, mesure inchangée |
| `town-navigation` (orphelin) | 1 → 0 | 7 → 0 | Réécrit |
| `guild-intelligence` (orphelin) | 2 → 0 | 6 → 0 | Réécrit |
| `lobby-design` (orphelin) | 1 → 0 | 2 → 0 | Réécrit |
| `map-overview` (orphelin) | 2 → 0 | 4 → 0 | Réécrit |
| `town-war-machine-residency` (orphelin) | 1 → 0 | 7 → 0 | Réécrit |
| `wog-four-lots-classic` | 0 | 5 | Non réécrit |

Le contournement gardé dans `army-upgrades` envoie une confirmation périmée au moteur. Aucun bouton ne permet ce cas. Ceux de `battle-performance` lisent les compteurs du moteur et chronomètrent les images dans la page.

`wog-four-lots-classic` partage sa page et ses commandes avec une douzaine de modules `wog-four-lots-*.mjs` hors de la liste. Il faut les réécrire ensemble.

## Passages

Les essais ont tourné sur un serveur Linux partagé de 28 cœurs, souvent chargé au-delà de 40.

| Parcours | WebKit | Chromium |
| --- | --- | --- |
| `army-upgrades`, `hero-army-details`, `tavern-army-details`, `troop-equipment`, `troop-deployment`, `battle-target-picker`, `town-navigation` | 3 sur 3 | 3 sur 3 |
| `hero-spellbook`, `adibou`, `guild-intelligence`, `lobby-design`, `map-overview`, `town-war-machine-residency` | 3 sur 3 | 3 sur 3 |
| `battle-performance` | Sans objet | 2 réussites, puis 4 échecs des budgets de temps |

`battle-performance` dépend de la charge de la machine. L’ancien et le nouveau parcours, lancés ensemble deux fois, dépassent tous les deux les budgets sur ce serveur. Les trois passages de suite restent à obtenir sur GitHub Actions.

Après les trois passages, l’import `fs` a été renommé `filesystem` dans `adibou`, `town-navigation` et `town-war-machine-residency`. Chacun est repassé une fois sur WebKit.

## Contre-épreuves

Un défaut volontaire est injecté dans la page, hors du dépôt. Chaque parcours doit échouer.

| Parcours | Défaut injecté | Résultat |
| --- | --- | --- |
| `army-upgrades` | Commande 122 (évolution) ignorée | Échec attendu |
| `troop-equipment` | Commande 101 (équiper) ignorée | Échec attendu |
| `battle-target-picker` | Commande 14 (sort) ignorée | Échec attendu |
| `hero-army-details`, `adibou` | Animation de la créature figée | Échec attendu |
| `tavern-army-details` | Contact sur le portrait bloqué | Échec attendu |
| `hero-spellbook` | Copie du livre natif pendant l’ouverture | Échec attendu |
| `troop-deployment` | Retour du focus empêché | Échec attendu |
| `battle-performance` | 130 ms de calcul ajoutés à chaque état | Échec attendu |
| `town-navigation` | Bouton « Retour » réduit à 30 px | Échec attendu |
| `guild-intelligence` | Icônes et portraits non dessinés | Échec attendu |
| `map-overview` | Pointeur du moteur bloqué | Échec attendu |
| `lobby-design` | Commande 25 (difficulté) ignorée | Échec attendu |
| `town-war-machine-residency` | Commande 2 (marcher) ignorée | Échec attendu |

Une première image vide suivie d’une image figée suffisait à valider l’animation. Les tests exigent maintenant trois images différentes.

## Assertions modifiées

- `adibou` : le mode `ADIBOU_BASELINE`, sans appelant, est retiré. Les images du combat passent par le bouton « Cibles » au lieu d’une commande interne.
- `army-upgrades` : le panneau final « aucune évolution disponible » est maintenant vérifié.
- `tavern-army-details` : l’ancien parcours échouait déjà sur WebKit avant ce lot (menu `.hero-army-dock-tools .ui-overflow-trigger` absent). La réécriture passe par le bouton visible « Fiche ». `main` corrige l’ancien parcours dans `45b1ef05`. À l’intégration, garder la version réécrite, qui n’a plus de contournement.
- `troop-equipment` : le détour par l’onglet Équipement entre deux fiches est remplacé par la désélection de la troupe. Le graphique des rangs est vérifié sous le portrait et centré avec lui, à un pixel près.
- `battle-target-picker` : les variables internes de la vue verticale sont remplacées par trois effets visibles. La vue stratégique disparaît, le bouton change de texte et le combat s’anime.
- `hero-spellbook` : l’ouverture du livre est constatée par le clic sur l’emplacement 17, plus par l’appel interne de la commande. Le clic de compatibilité, que le jeu ignore, n’est pas compté : il faussait la mesure sur Chromium.
- `map-overview` : la carte par défaut a changé de nom, donc l’ancien test ne pouvait plus démarrer. Le nouveau choisit « Goonks — Trésors de WoG ». Les couleurs de la mini-carte sont lues sur une capture d’écran.
- `town-navigation` : la sortie unique est vérifiée par la suite des modes publiés (ville, puis carte), plus par un compteur posé sur la commande du moteur. La ville est ouverte en portrait, puis l’écran change de taille, à cause du défaut de la liste des villes décrit plus bas.
- `adibou` : le tour royal est terminé quand le moteur a suspendu puis rendu la main. Le test attendait une autre troupe, mais un bonus de moral fait rejouer la créature royale. Ce cas a fait échouer un passage sur WebKit.
- `guild-intelligence` : en paysage (716 × 279), le tableau des neuf classements défile et sa dernière ligne n’est visible qu’à moitié. La feuille `thieves-guild.css` prévoit ce défilement. Le test amène chaque ligne à l’écran en paysage et exige encore tout le tableau sans défilement en portrait.
- `lobby-design` : la carte d’essai porte son propre titre au lieu d’une carte « 000 » du catalogue.
- `battle-performance` : le combat commence par le bouton « Activer l’autocombat ». Les compteurs, le chronométrage et les budgets sont inchangés.

## Parcours liés à une preuve par leur empreinte, non touchés

`wog-henchmen`, `wog-mithril-enhancements`, `wog-options169`, `era-learning-stone`, `wog-henchmen-campaign`, `wog-mithril-university-native-cases`, `wog-source-artifact-native-assembly-cases`, `native-ui-actions`, `town-construction`.

Ils gardent leur dette tant que la preuve n’est pas rejouée avec le moteur.

## Orphelins

Sur 267 fichiers de la liste, 12 sont appelés par un workflow. Les 255 autres ne le sont pas, dont 116 sans aucune référence dans le dépôt. Ils portent 1 313 attentes fixes et 2 015 contournements. Deux d’entre eux servent d’auxiliaires à un parcours appelé : `battle-tactics-native-interaction.mjs` et `troop-rank-native-check.mjs`. Aucun n’est supprimé. Cinq sont réécrits dans ce lot. Il reste 250 orphelins.

## Défauts du jeu observés, non corrigés

- Le catalogue français traduit des mots dans les titres de cartes. « 000 - Spellbook verification » devient « 000 - Livre de sorts verification », et la recherche du vrai titre ne trouve rien. Pour le reproduire : jeu en français, carte dont le titre contient « Spellbook », bouton « Parcourir les cartes ».
- En combat vertical découpé, la mention « FOLLOW CAMERA » reste en anglais dans le jeu en français. Pour le reproduire : téléphone en portrait, combat, vue classique.
- En anglais, l’état du moteur nomme la garnison « Garnison » alors que l’écran affiche « Garrison ». Pour le reproduire : ouvrir une ville en anglais et lire `armies[0].name`.
- Dans la liste « Tes villes » en paysage (716 × 320), la barre « Retour » recouvre la dixième ville. Celle-ci occupe les pixels 259 à 307 et la barre commence à 276, même en bas de la liste. Un appui au centre de la ligne touche « Retour ». Pour le reproduire : carte `creature-town-fixture.mjs`, téléphone en paysage, « Plus », « Villes », défiler jusqu’en bas.

Suite : [trois défauts d’affichage](DEFAUTS-listes-titres-2026-12-23.md), 23 décembre.

## Prochaine commande

Vérifier `battle-performance` dans la qualification de la branche d’intégration. Réécrire ensuite `wog-four-lots-classic` avec ses modules, puis décider du sort des orphelins avant de les réécrire un par un.

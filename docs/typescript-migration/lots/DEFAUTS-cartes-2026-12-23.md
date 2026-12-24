# Cartes de statistiques et liste de campagnes vide, 23 décembre 2026

Branche `quality/agent-cartes-20261223`, partie de `9f54ec27`.

## Mesure

Toutes les cartes de statistiques de la matrice ont été mesurées sans le moteur, avec des nombres de cinq chiffres (12345, 23456, 34567, 45678 et 10000–99999) puis avec les nombres habituels : 320 × 568, 360 × 640, 390 × 844, 568 × 280, 716 × 279 et 844 × 390 px, en français et en anglais, dans Chromium et WebKit. La mesure compare la boîte de l’encre de chaque nombre et de chaque libellé à celles des voisins, à sa case, à sa carte et à l’élément visible au centre du mot.

## Défauts trouvés avant correction

Les défauts sont les mêmes dans les deux langues et les deux navigateurs, à moins d’un pixel près.

| Carte | Nombres | Tailles | Défaut |
| --- | --- | --- | --- |
| Troupes, échange entre héros | habituels | 568 | ATQ et DÉF se chevauchent de 5 px, PV et VIT se touchent |
| Troupes, échange entre héros | cinq chiffres | toutes | les nombres se chevauchent (jusqu’à 14 px) ou sortent de la carte (jusqu’à 17 px) |
| Troupes, armée du héros | cinq chiffres | toutes | défense et dégâts se chevauchent de 7 à 20 px, les dégâts sortent de la carte |
| Salle de recrutement (ville) | cinq chiffres | toutes | les dégâts couvrent les points de vie : 1 à 15 px en portrait, 28 px en paysage |
| Recrutement, plusieurs rangs | cinq chiffres | portraits | les dégâts sont coupés en deux au tiret |
| Recrutement, une seule créature | cinq chiffres | portraits | même coupure ; à 320 et 360 px, la seconde ligne couvre « Vitesse » |
| Recrutement, une seule créature | cinq chiffres | 568, 716, 844 | les dégâts couvrent leur libellé ; ils sont coupés à 568 et 716 px |
| Recrutement, stock et prix | cinq chiffres | toutes | le stock sort de sa zone de 6 à 16 px et touche le prix à 568 et 716 px |
| Recrutement, stock | habituels | 568, anglais | « Available » dépasse de 1 px |
| Commandant | cinq chiffres | toutes | les dégâts sortent de leur case de 11 à 53 px et couvrent les points de vie en paysage |
| Fiche de créature | cinq chiffres | 320 | les dégâts couvrent leur libellé de 19 px |
| Fiche de créature | cinq chiffres | 844 | les dégâts sortent de leur case de 20 px, sous le titre |
| Combat, unité active | cinq chiffres | 568 | les dégâts sortent de leur case de 8 px et touchent l’icône de vitesse |

Sans défaut : compétences principales du héros, profils de la guilde des voleurs, écrans du porte-étendard, inspection de combat.

Autre défaut : « No compatible campaigns are installed. » restait en anglais dans la liste vide.

## Corrections

Les colonnes avaient toutes la même largeur, quel que soit le nombre. Elles gardent cette largeur quand le nombre tient ; sinon la case s’élargit et la suivante passe à la ligne. Aucune taille de police ni image de personnage ne change.

| Carte | Fichier |
| --- | --- |
| Troupes de l’armée et de l’échange | `web/hero-equipment.css`, `web/hero-exchange.css` |
| Emplacements de l’échange : une colonne quand deux ne tiennent pas (568 px) | `web/ui/reference-layout.css` |
| Salle de recrutement | `web/recruitment-families.css` |
| Recrutement, stock et prix | `web/recruitment-view.css` |
| Commandant | `web/commander-tree.css` |
| Fiche de créature | `web/ui/reference-layout.css` |
| Combat | `web/ui/battle-layout.css` |
| Liste de campagnes vide | `web/i18n-dictionary.json` |

`web/ui/creature-overview.css` est lié à une preuve native et n’a pas été modifié.

Avec les nombres habituels, les images des personnages gardent leurs dimensions et les cases leur place. Trois écrans changent volontairement :

- échange entre héros à 568 px : une troupe par ligne ;
- recrutement jusqu’à 640 px de haut en portrait : « Total » passe à côté du curseur, comme sur les téléphones en paysage. Sans cela, deux lignes de nombres le repoussaient hors de l’écran ;
- recrutement à 568 et 716 px en anglais : « Available » tient dans sa zone.

## Essai

`work/browser-tests/stat-cards-e2e.mjs` affiche neuf cartes avec des nombres de cinq chiffres, aux six tailles, dans les deux langues et les deux navigateurs. Il vérifie que chaque nombre reçoit bien un appui, qu’il ne couvre ni son libellé ni son voisin, et qu’aucune encre ne sort de sa case sur la capture. L’étape `empty` de `header-titles-e2e.mjs` vérifie la phrase de la liste vide dans les deux langues.

## Contrôles

Sur Mac, un test lourd à la fois :

- `stat-cards-e2e.mjs` : 36 échecs sur 36 avec les sources de `9f54ec27`, 36 réussites sur 36 après correction ;
- étape `empty` de `header-titles-e2e.mjs` : échec en français dans les deux navigateurs avant, quatre réussites après ;
- `hero-army-card-alignment-e2e.mjs` : vert. Il a refusé une première version qui agrandissait la carte pour des dégâts de « 45–90 » ;
- contrats de source, mise en page mobile et traduction : 121 réussites, 4 tests ignorés, aucun échec ;
- 45 écrans comparés avant et après à neuf tailles, en français et en anglais, dans Chromium et WebKit, avec la tolérance du dépôt.

Suites visuelles qui changent : `gameplay`, `campaigns`, `hero-exchange-split` et `commander-level`. Pour cette dernière, un chiffre bouge d’une fraction de pixel dans WebKit à 820 px.

Dix-huit parcours voisins ont été lancés sur les deux versions quand ils échouaient. Neuf passent. Neuf échouent à la même ligne avant et après ce lot, et restent à reprendre : `creature-upgrade-layout`, `recruitment-screens-regression`, `recruitment-selection-scroll`, `creature-purchase-composition`, `hero-exchange-lifecycle`, `battle-commander-layout`, `battle-accessibility`, `wog-specialist-layout` et `creature-inspection-landscape`.

## Limites

- L’essai et les captures utilisent l’interface sans le moteur, sur Mac. La comparaison sous Linux revient à la CI.
- Avec cinq chiffres, une carte de troupe prend trois lignes et devient plus haute que ses voisines.

## Reprise des neuf parcours, 24 décembre 2026

| Parcours | Verdict | Ce qui avait changé |
| --- | --- | --- |
| `creature-upgrade-layout` | essai périmé | le second bouton « Retour » a été retiré ; en paysage, les améliorations sont dans la colonne de droite, une par ligne |
| `creature-inspection-landscape` | essai périmé | animation sur toute la hauteur à gauche, valeurs et capacités au milieu, nom et commandes à droite |
| `creature-purchase-composition` | essai périmé, et un défaut du jeu | même disposition ; défaut décrit ci-dessous |
| `recruitment-screens-regression` | essai périmé | l’effectif n’est plus écrit sur la fiche seule ; il reste sur la carte d’amélioration (« × 2 ») |
| `recruitment-selection-scroll` | essai périmé | les créatures sont lues par leur clé, car la faction en compte davantage ; bordure dorée fine au lieu de l’ancien cadre |
| `battle-commander-layout` | essai périmé | le panneau de combat a une autre structure ; les quatre valeurs restent deux par deux |
| `battle-accessibility` | essai périmé | « Retraite », « Cibles » et « Attendre » sont dans les menus ; les boutons font 48 px |
| `wog-specialist-layout` | essai périmé | les onglets du héros sont devenus une liste |
| `hero-exchange-lifecycle` | aucun défaut | il demande trois arguments, et `test:lifecycle` le lance déjà avec eux dans la CI ; il passe ainsi |

Défaut corrigé : à 320 px de large, avec plusieurs évolutions, la vitesse passait sur une seconde ligne, sous la description, qui ne gardait que 26 px de haut. Il venait des cartes élargies de ce lot. Les cinq valeurs habituelles tiennent de nouveau sur une ligne et la description a 59 px (38 px avant ce lot).

Les huit essais sont réécrits avec les actions du joueur. Chaque vérification est gardée, ou remplacée par son équivalent dans la disposition actuelle. Deux contrôles techniques restent dans la page : le clic tardif de Safari, que seul un script peut produire, et le compte des pixels du sol de combat (`battle-press-probe.mjs`). Ils passent dans la CI en trois groupes : `creature-sheets`, `recruitment-sheets` et `battle-panels`.

Remarques sans correction :

- la fiche d’une troupe n’affiche plus son effectif quand aucune amélioration n’est proposée ; ce retrait date du 24 novembre. Le propriétaire a demandé son retour : il est de nouveau affiché après le nom (24 décembre) ;
- en paysage large, la fiche sans amélioration laisse environ 60 px vides au-dessus des valeurs ; la feuille de style est liée à une preuve native ;
- en combat, en portrait, il faut faire défiler la liste pour lire les dernières valeurs.

Prochaine commande : `node work/browser-tests/stat-cards-e2e.mjs`.

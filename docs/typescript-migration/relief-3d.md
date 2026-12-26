# Architecture du rendu 3D facultatif

Décidé avec Franky les 25 et 26 décembre 2026. Rien ne commence avant la fin de P06. Le travail se fait ensuite sur une branche séparée. Les détails sont dans le [plan de la 3D](https://claude.ai/artifact/Qm5DoUdkpgAp9wkgm6fgJ5), privé, avec la fiche de chaque module et la liste des fonctions à garder.

## Principe

La 3D est un affichage de plus. Elle se place entre la porte du moteur et l’écran. Elle ne connaît ni les règles ni les sauvegardes.

```text
moteur C++  →  src/browser/engine/  →  scènes et calculs purs  →  couche WebGL 2  →  écran
                       ↑                                                              |
                       └──────────── ordres nommés, les mêmes qu’en 2D ───────────────┘
```

- **Réglage** : dans la configuration du jeu, éteint par défaut. Désactivé, léger ou élevé, avec un choix par écran : carte, combat, ville. Il change en pleine partie, sans relancer.
- **Interface** : les boutons, panneaux et fiches restent les composants React et MUI de P06. Aucune fonction du jeu n’est retirée.
- **Secours** : si la 3D échoue ou ralentit trop, le jeu revient à l’affichage actuel.
- **Poids** : les fichiers de la 3D se téléchargent seulement quand le réglage est actif.

## Dossiers prévus

```text
src/browser/relief/
  contracts/   types communs, écrits avant tout le reste
  maths/       calculs purs : caméra, projection, lumière, objet touché
  graphics/    WebGL 2, images, perte du contexte graphique
  shaders/     programmes de la carte graphique
  town/        ville
  battle/      combat, décor, lumière des sorts
  siege/       murs, tours et styles de ville
  map/         terrain, brouillard, mer, météo
```

## Lots

| Lot | Objet | Dépend de |
| --- | --- | --- |
| R00 | Décision d’architecture (ADR), contrats, module d’essai | P06 |
| R01 | Calculs communs | R00 |
| R02 | Couche graphique | R00 |
| R03 | Réglage dans le jeu | R00 |
| R04 | Ville Château | R01, R02, R03 |
| R05 | Autres villes | R04 |
| R06 | Combat et lumière des sorts | R04 |
| R07 | Données de la carte, ajout C++ en lecture seule | R00 |
| R08 | Carte | R04, R07 |
| R09 | Mise en ligne, répétée après chaque écran | R04, puis chaque écran |
| R10 | Sièges | R06 |
| R11 | Mer et météo | R08 |

DeepSeek écrit les modules purs et courts, une soixantaine au total, et leurs corrections. Le pilote garde les contrats, WebGL, les shaders, le moteur C++, le branchement et le contrôle.

## Ce qui bloque une publication

Les portes de la migration restent valables. La 3D ajoute celles-ci.

- Réglage éteint : aucun pixel changé et aucun fichier 3D téléchargé.
- Mêmes ordres envoyés au moteur avec et sans 3D, sur le même parcours.
- Fluidité mesurée sur les téléphones de Franky, pendant 20 secondes. Huawei P30 Pro en léger : 55 images par seconde en moyenne, 45 au pire. iPhone 14 Pro Max en élevé : 58 en moyenne, 45 au pire.
- En multijoueur, le moteur n’envoie jamais une case cachée par le brouillard.

## Règles demandées par Franky

- Le héros et les troupes qui se battent restent toujours visibles. Ce qui passe devant devient transparent.
- Aucun ralenti en combat. Les dessins ne se déforment pas.
- La carte se regarde de bas par défaut. La vue monte quand un bâtiment cache le héros.
- Aucune créature décorative ne vole au-dessus de la carte.
- La ville tient en portrait sur un seul écran, sans défilement.
- La barre des ressources garde le fond de pierre marron du jeu.
- En paysage, les commandes prennent un tiers de l’écran au plus et vont jusqu’aux bords. Le relief y est deux fois plus faible qu’en portrait.
- Pincer pour zoomer fonctionne sur la carte et en combat.
- Chaque sort a sa lumière, qui éclaire le décor et les troupes. Les ombres des sorts partagent l’image de l’ombre du soleil : une image séparée doublait le coût du météore sur le Mac.

# Architecture du rendu 3D facultatif

Décidé avec Franky les 25 et 26 décembre 2026, adapté le 29 décembre 2026 d’après les avancées de [flamacore/heroes3-hd2d](https://github.com/flamacore/heroes3-hd2d) et [flamacore/heroes3-hd2d-era](https://github.com/flamacore/heroes3-hd2d-era) (23+ versions après la sortie initiale). Le 30 décembre 2026, Franky a demandé de commencer sur une branche séparée pendant que la migration continue. Les ajouts du 29 décembre (préréglages, raccourcis, modes de brouillard, volcans, filtres d’agrandissement) sont une proposition à montrer à Franky : en cas de conflit, ses décisions des 25 et 26 décembre l’emportent. Les détails initiaux sont dans le [plan de la 3D](https://claude.ai/artifact/Qm5DoUdkpgAp9wkgm6fgJ5), privé, avec la fiche de chaque module et la liste des fonctions à garder.

## Principe

La 3D est un affichage de plus. Elle se place entre la porte du moteur et l’écran. Elle ne connaît ni les règles ni les sauvegardes.

```text
moteur C++  →  src/browser/engine/  →  scènes et calculs purs  →  couche WebGL 2  →  écran
                       ↑                                                              |
                       └──────────── ordres nommés, les mêmes qu’en 2D ───────────────┘
```

- **Réglage** : dans la configuration du jeu, éteint par défaut. Cinq préréglages rapides (dont `désactivé`, `léger` et `élevé`), avec choix par écran : carte, combat, ville. Tous les curseurs s’appliquent en pleine partie, sans relancer, avec un bouton de réinitialisation.
- **Raccourcis clavier (bureau)** : bascule instantanée 2D ↔ 3D (`Ctrl+Shift+O`), ouverture du panneau de réglages (`Ctrl+O`), cycle du brouillard de guerre (`Ctrl+Shift+F` : fumée, ciel étoilé ou noir). Sur mobile, les mêmes actions passent par le menu de jeu React et MUI.
- **Interface** : les boutons, panneaux et fiches restent les composants React et MUI de P06. Aucune fonction du jeu n’est retirée.
- **Art d’origine** : créatures, héros, villes, objets de carte et interface restent les dessins originaux, jamais redessinés ni agrandis par IA. Un filtrage d’agrandissement configurable (défaut, Hermite, linéaire accentué, cubique, Lanczos, ScaleFX ou super-xBR léger) lisse les sprites si le GPU le permet.
- **Netteté haute densité** : le canvas 3D suit le `devicePixelRatio` réel (écrans 4K, Retina et mise à l’échelle système), borné par le profil de qualité.
- **Secours** : si la 3D échoue ou ralentit trop, la résolution 3D baisse dynamiquement jusqu’à la moitié avant de revenir à l’affichage actuel. En arrière-plan (`document.hidden`), la cadence est réduite ou suspendue.
- **Poids** : les fichiers de la 3D se téléchargent seulement quand le réglage est actif.

## Dossiers prévus

```text
src/browser/relief/
  contracts/   types communs, réglages et bornes, écrits avant tout le reste
  maths/       calculs purs : caméra sans saut, projection, rayon de clic, soleil, objet touché
  graphics/    WebGL 2, images, devicePixelRatio, échelle dynamique, perte du contexte graphique
  shaders/     programmes de la carte graphique (ombres douces, brouillard, fumée, eau, bloom)
  town/        ville, cycle jour/soir hebdomadaire, lumières des fenêtres
  battle/      combat, décor, lumière des sorts, ciblage par hexagone ou créature
  siege/       murs, tours et styles de ville
  map/         terrain, volcans fumants, brouillard (fumée/étoiles/noir), mer, marche des héros, météo
```

## Réglages et fonctionnalités repris de `heroes3-hd2d`

Les bornes et valeurs par défaut seront déclarées comme constantes nommées dans `src/browser/relief/contracts/` (jamais en dur dans les fonctions).

| Domaine | Paramètres prévus | Comportement retenu |
| --- | --- | --- |
| **Ombres et soleil** | `sun`, `sky`, `sunElevation`, `sunAzimuth`, `shadows`, `shadowStrength`, `shadowSoftness`, `contact`, `week` | Ombres plus douces et plus légères par défaut, toutes orientées dans le même sens. Force, douceur, hauteur et direction du soleil réglables par curseurs. `sun = 0` passe en nuit éclairée par les feux et la magie. Option cycle hebdomadaire (matin jour 1 → soir jour 7). |
| **Caméra** | `pitch`, `fov`, `zoom`, `tall` | Inclinaison plus plongeante optionnelle pour éviter qu’un objet en cache un autre, angle réglable et transition lisse sans saut lors de l’inclinaison ou du zoom. |
| **Lumière et bloom** | `lights`, `bloom`, `exposure`, `contrast`, `saturation`, `mapMist` | Intensité des feux, de la magie et du bloom réglable de `0` jusqu’au maximum. Brume au sol optionnelle. |
| **Brouillard de guerre** | `fogMode` (`black`, `clouds`, `starfield`), `cloudHeight`, `cloudLight`, `cloudSpeed`, `starDensity`, `starBrightness`, `starTwinkle`, `starMotion` | Trois modes commutables (`Ctrl+Shift+F` ou menu) : noir uni, nuages/fumée plus épais et plus rapides (optimisés GPU), ou ciel étoilé scintillant. |
| **Volcans fumants** | `volcano`, `volcanoHeight`, `volcanoWidth`, `volcanoPuffs`, `volcanoSpeed`, `volcanoWind`, `volcanoGlow` | Découpe de la fumée peinte au-dessus du cratère (table des cratères inspirée de `VENTS`) et remplacement par un panache procédural éclairé par le soleil et la lueur du cratère, avec ombre au sol. `volcano = 0` garde le dessin d’origine. |
| **Mer et rivières** | `waveHeight`, `waterScale`, `foam`, `waterClarity`, `mirror` | Taille des vagues réglable, écume, clarté des bas-fonds et reflets légers (en WebGL 2, sans ray tracing). Rivières raccordées à la mer sans rupture. |
| **Animation et marche** | `smooth`, `animationInterp` (désactivé, 2×, adaptatif) | Les héros marchent avec un déplacement continu et rythmé au lieu de glisser entre deux cases. Interpolation facultative des poses sans modifier l’horloge du moteur. |
| **Sélection et combat** | `battleAim` (`hexes` par défaut, `creatures`) | Un rayon depuis le pointeur renvoie au moteur le même pixel/case/hexagone que la vue 2D (déplacement, sorts et porte dimensionnelle restent exacts). |
| **Performance** | `renderScale`, `dynamicFps`, `fpsLimit`, `backgroundFps` | Échelle 3D relative à la fenêtre, adaptation automatique à la cadence cible, limite d’images et pause en onglet masqué. |
| **Compatibilité ERA / mods** | Résolution dynamique par le moteur | Support des terrains, obstacles, champs de bataille non-`CmBk*`, héros et objets ajoutés par des mods ERA/WoG (lecture des tables du moteur, pas de boîtes noires quand un sprite manque). |

## Hors périmètre navigateur (Windows natif uniquement)

Ces fonctions de `flamacore/heroes3-hd2d` ne s’appliquent pas directement au moteur WebGL 2 de Heroes Goonk :

- **Ray tracing DirectX (`h3rt.exe`, `rt_*`)** : remplacé par shadow map partagée, ombres de contact, lumière ambiante légère et reflets d’eau analytiques.
- **NVIDIA DLSS, DLSS 5 (`nvngx_dlssnr.dll`) et AMD FSR DX12** : pilotes natifs Windows 64 bits. Dans le navigateur, la netteté repose sur `devicePixelRatio`, `renderScale` dynamique et les filtres de sprites non-IA.
- **Hooks DirectDraw (`ddraw.dll`), HD Mod 32 bits et installeur ERA Mod Browser** : Heroes Goonk s’exécute directement via le moteur VCMI compilé en WebAssembly.
- **Branche VCMI `flamacore/Heroes3D` (`3d-graphics`)** : référence technique utile en lecture seule (carte, combat et sièges en 3D sans RT/DLSS/villes), sous réserve de vérification de licence et d’absence de copie directe.

## Décor en volume

`relief/nature/` fabrique les arbres, rochers et plantes par calcul, sans fichier
d’image. Le principe est adapté de `heroes3-hd2d` (flamacore, licence MIT). Le
combat et les villes partagent ces modules.

## Lots

| Lot | Objet | Dépend de |
| --- | --- | --- |
| R00 | Décision d’architecture (ADR), contrats et réglages typés (curseurs, bornes, préréglages), module d’essai | Aucune depuis le 30 décembre |
| R01 | Calculs communs (caméra sans saut, rayon de clic carte/combat, soleil unifié) | R00 |
| R02 | Couche graphique WebGL 2, `devicePixelRatio`, échelle dynamique, gestion `document.hidden` | R00 |
| R03 | Panneau de réglages dans le jeu (`Ctrl+O` / menu mobile), bascule 2D/3D (`Ctrl+Shift+O`), sélecteur de brouillard (`Ctrl+Shift+F`), préréglages | R00 |
| R04 | Ville Château, cycle jour/soir hebdomadaire | R01, R02, R03 |
| R05 | Autres villes et filtrage d’agrandissement des sprites sans IA | R04 |
| R06 | Combat, lumière et bloom des sorts (réglables), ciblage hexagone/créature | R04 |
| R07 | Données de la carte en lecture seule (ajout C++, tables des cratères, compatibilité ERA/mods) | R00 |
| R08 | Carte, ombres douces unifiées, marche des héros, brouillard (fumée rapide, ciel étoilé, noir) | R04, R07 |
| R09 | Mise en ligne, répétée après chaque écran | R04, puis chaque écran |
| R10 | Sièges | R06 |
| R11 | Mer (taille des vagues, rivières), volcans fumants et météo | R08 |

DeepSeek écrit les modules purs et courts, une soixantaine au total, et leurs corrections. Le pilote garde les contrats, WebGL, les shaders, le moteur C++, le branchement et le contrôle.

## Ce qui bloque une publication

Les portes de la migration restent valables. La 3D ajoute celles-ci.

- Réglage éteint : aucun pixel changé et aucun fichier 3D téléchargé.
- Mêmes ordres envoyés au moteur avec et sans 3D, sur le même parcours (y compris clic carte et sélection d’hexagone en combat).
- Fluidité mesurée sur les téléphones de Franky, pendant 20 secondes. Huawei P30 Pro en léger : 55 images par seconde en moyenne, 45 au pire. iPhone 14 Pro Max en élevé : 58 en moyenne, 45 au pire.
- En multijoueur, le moteur n’envoie jamais une case cachée par le brouillard (quel que soit le mode `black`, `clouds` ou `starfield`).
- Les modes de brouillard (`clouds`, `starfield`, `black`), la fumée des volcans et les curseurs d’ombres/lumière/bloom s’activent à chaud sans perte de contexte ni fuite mémoire.
- Aucun saut de caméra lors du changement d’inclinaison ou de zoom.

## Règles demandées par Franky

- Le héros et les troupes qui se battent restent toujours visibles. Ce qui passe devant devient transparent.
- Aucun ralenti en combat. Les dessins ne se déforment pas.
- La carte se regarde de bas par défaut, avec une inclinaison réglable pour éviter qu’un objet n’en cache un autre. La vue monte en douceur, sans saut, quand un bâtiment cache le héros.
- Aucune créature décorative ne vole au-dessus de la carte.
- La ville tient en portrait sur un seul écran, sans défilement.
- La barre des ressources garde le fond de pierre marron du jeu.
- En paysage, les commandes prennent un tiers de l’écran au plus et vont jusqu’aux bords. Le relief y est deux fois plus faible qu’en portrait.
- Pincer pour zoomer fonctionne sur la carte et en combat.
- En combat, un doigt tourne la caméra autour du champ. Un premier toucher sur un
  ennemi montre l’unité transparente à sa place d’attaque, un second frappe.
- En combat, la caméra a les cadrages du prototype : choix, visée, marche, coup,
  tir, sort et placement. Ses mesures sont dans `battle-shots.mts`. Elle suit
  l’action et passe d’un cadrage à l’autre en douceur.
- Chaque sort a sa lumière, qui éclaire le décor et les troupes, avec intensité et bloom réglables. Les ombres des sorts partagent l’image de l’ombre du soleil : une image séparée doublait le coût du météore sur le Mac.
- Les sorts connus sont dessinés en volume, dans `src/browser/relief/spells/`. `spell-looks.mts` donne à chaque sort sa forme et sa couleur, `spell-names.mts` retrouve un sort par son nom français. Pour ajouter un sort, compléter ces deux tables.
- Le dessin d'origine d'un sort est lu à l'exécution dans les archives du jeu du joueur, puis gonflé en volume, dans `src/browser/relief/spells/art/`. `spell-arts.mts` relie un sort à son fichier. Aucune image du jeu n'est ajoutée au dépôt. Une image est préparée juste avant de servir, six animations au plus restent en mémoire. Sans archive lisible, le sort garde sa forme en volume.
- La carte, le combat puis la ville en 3D se préparent l'un après l'autre dès le menu, avec `relief-early.mts`. Une partie lancée aussitôt les prépare comme avant, sur la carte.
- Un sort est préparé une seule fois à son lancement, puis la carte graphique l'anime. Limites : deux sorts à la fois, 640 grains en qualité haute, 240 en qualité légère, cinq lumières.
- Un tir ou un sort inconnu garde l'image du moteur, posée debout face à la caméra.
- La vue 3D du combat s'ouvre pendant que le joueur est sur la carte, après 1,5 seconde, pour ne pas montrer un champ vide à l'entrée du combat.
- En 3D, un déplacement, une attaque ou la cible d’un sort demande deux touchers, sauf si le réglage « en un clic » correspondant est activé.

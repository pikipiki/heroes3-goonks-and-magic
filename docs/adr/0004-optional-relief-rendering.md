# ADR 0004 : rendu 3D facultatif

Statut : accepté pour R00, 30 décembre 2026. Le [plan complet](../typescript-migration/relief-3d.md) porte les lots et les règles visuelles.

## Décision

- Le rendu 3D est un réglage, éteint par défaut. Éteint, l’écran ne change pas et aucun fichier 3D n’est téléchargé.
- Il lit l’état du jeu par la porte unique du moteur et envoie les mêmes ordres nommés que la 2D. Il ne touche ni aux règles, ni aux sauvegardes. L’interface reste en React et MUI.
- L’affichage actuel est conservé. Le jeu y revient si la 3D échoue ou ralentit trop.
- Le rendu utilise WebGL 2 sans bibliothèque. Les démos ont montré que cela suffit, et aucun poids tiers n’est ajouté.
- Les sources sont dans `src/browser/relief/`. Un écran 3D est chargé par `import()` au moment où le réglage est actif.
- `scripts/build-site.mjs` retire `web/relief/` de la liste installée hors ligne. Sans cela, chaque joueur téléchargerait la 3D à l’installation du jeu. La garder disponible hors ligne après activation est l’objet de R09.

## Contrats

- `relief.types.mts` décrit une scène : caméra, lumière, lampes, objets, maillages. Un écran transforme l’état en scène et retrouve l’objet touché. Il ne connaît pas WebGL.
- `maths.types.mts` décrit les calculs purs de R01. Chaque calcul reçoit ses données et renvoie un nouvel état.
- La position d’un objet est le milieu de son bord bas. `scale` donne sa taille dans le monde.
- `mesh.types.mts` décrit un maillage. Un point compte 15 nombres, dans cet ordre : position (3), normale (3), image (2), couleur (3), balancement, matière, lueur et neige.

## Références de calcul

`tests/quality/relief/demo-maths.json` contient les résultats des fonctions des démos validées par Franky : 18 vues de caméra, 10 heures de lumière et des mesures d’inclinaison. Les modules de R01 doivent les reproduire. Le fichier ne contient que des nombres, aucune image du jeu.

## Licence

L’agrandissement des dessins des démos est adapté de `flamacore/heroes3-hd2d`, sous licence MIT. Sa mention doit accompagner le code quand R05 l’intègre.

# ADR 0002 : pilote TypeScript des modules du navigateur

Statut : proposé, 22 décembre 2026. À confirmer lors de P02.

## Décision

La source typée vit dans `src/browser/*.mts`. `tests/quality/browser-modules.mjs` l’émet vers le fichier `.mjs` déjà importé par le jeu, à la même adresse, puis Prettier le met en forme. Le `.mjs` émis reste suivi par Git. `check:types` lance `tsc` avec `tsconfig.browser.json`, puis refuse un `.mjs` qui ne correspond pas à sa source.

Le navigateur ne reçoit aucun fichier TypeScript. Le serveur local, la construction du site et les tests lisent le module émis sans changement.

## Module du pilote

`web/native-dialog.mjs` calcule la zone tactile du bouton de fermeture natif. Deux décisions portées par ses anciens commentaires sont conservées ici :

- la position de l’icône native est respectée, avec une zone tactile d’au moins 44 px ;
- les coordonnées restent des points logiques du jeu, sans dépendre de la résolution de l’image.

## À trancher en P02

- Contrôle des types dans les workflows de publication.
- Suivi des sources `.mts` par l’inventaire et par la mesure de couverture, qui portent aujourd’hui sur le `.mjs` émis.
- Configurations séparées pour les workers, Node et React.

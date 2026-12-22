# Qualification plus courte, sans contrôle en moins

Branche `quality/agent-ci-20261222`, partie de `05d13a1f`.

## Où passe le temps

Le run 51125601738 attribuait 72 minutes à `gameplay`. Près de 34 minutes sont l’installation des navigateurs, pas la comparaison : le miroir Ubuntu par défaut de GitHub sert parfois les paquets à environ 50 ko/s. Le même blocage a pris 20 minutes à `troop-management` dans ce run, 50 minutes à `hero-exchange-split` (51105759812), 50 minutes à `adventure-loading` (51100470494) et 26 minutes à « Verify quality » dans la publication 51115441800.

`max-parallel` valait 5, puis 8 pour laisser des machines à la publication. La fiche G4 donne cette raison ; aucun autre motif n’apparaît dans l’historique.

## Ce qui change

- **Paquets partagés** : un seul job télécharge les paquets Ubuntu des navigateurs, une fois par semaine et par version de Playwright. Au bout d’une minute, il passe au miroir principal et garde ce qui est déjà reçu. Les autres jobs copient ces fichiers, puis lancent l’installation habituelle, qui complète ce qui manque. Sans l’artefact, ils font comme avant.
- **Parts** : `GOONK_VISUAL_SHARD=2/4` limite `compare-screen-matrix.mjs` à une partie de ses captures. L’unité partagée est un format, une largeur et une langue, soit un lancement complet du navigateur : les écrans d’une même série restent ensemble. Sans la variable, rien ne change pour `pages.yml`.
- **Regroupement** : 20 jobs au lieu de 27, les plus longs d’abord. Les suites courtes partagent une préparation.
- **Preuve d’union** : le job « Every screen was compared once » réunit les listes d’images réellement comparées et refuse un écran manquant, répété ou inconnu. Un test Vitest fait le même contrôle sur la liste du workflow.
- **Référence réutilisée** : `qualify-comparisons.sh` prend les captures du dernier déploiement vert, comme Pages. Il recapture la référence si Playwright, un paquet ou un outil de capture de la suite a changé, si le commit des captures est introuvable, si une image manque, ou si un fichier demandé en vain par un écran existe maintenant. Cette règle est plus stricte que celle de Pages.
- **Plafond** : 10 comparaisons à la fois. Avec les quatre autres jobs de la qualification et les six de Pages, le total atteint 20. Le déploiement part après ces six jobs.

Les écarts d’une suite déclarée sont maintenant publiés même quand le job réussit.

## Mesure native du comparateur

`compare-screen-matrix.mjs` est mesuré hors Vitest : son contrat est de retour dans `tests/quality/native-fixtures/`, avec les parts en plus. [Run 51146264072](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51146264072) sur `3434521d` : 86 lignes, 97 instructions, 29 fonctions, 49 branches, tout à 100 %. La mesure est inscrite dans `native-measures.json`.

## Essai des paquets partagés

[Run 51150200641](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51150200641) : le miroir lent est apparu de lui-même. Après trois minutes, délai du premier réglage, 43 Mo sur 222 manquaient encore ; le miroir principal les a livrés en 12 secondes. L’installation partagée n’a rien retéléchargé (0 octet sur 222 Mo) et donne la même liste de paquets et les mêmes polices que l’installation directe, empreintes à l’appui.

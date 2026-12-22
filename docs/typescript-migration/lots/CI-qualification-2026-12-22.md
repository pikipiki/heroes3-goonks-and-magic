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
- **Référence réutilisée** : `qualify-comparisons.sh` prend les captures du dernier déploiement vert, comme Pages. Il recapture la référence si Playwright, un paquet ou un outil de capture de la suite a changé, si le commit des captures est introuvable, si une image manque, ou si un fichier demandé en vain par un écran existe maintenant. Pages applique désormais la même règle. La qualification capture toujours tous les écrans du candidat : `GOONK_VISUAL_IMPACT=0` est fixé dans le script, et le contrôle final refuse tout écran absent des rapports de capture, donc copié.
- **Plafond** : 10 comparaisons à la fois. Avec les quatre autres jobs de la qualification et les six de Pages, le total atteint 20. Le déploiement part après ces six jobs.

Les écarts d’une suite déclarée sont maintenant publiés même quand le job réussit.

## Mesure native du comparateur

`compare-screen-matrix.mjs` est mesuré hors Vitest : son contrat est de retour dans `tests/quality/native-fixtures/`, avec les parts en plus. [Run 51146264072](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51146264072) sur `3434521d` : 86 lignes, 97 instructions, 29 fonctions, 49 branches, tout à 100 %. La mesure est inscrite dans `native-measures.json`.

## Essai des paquets partagés

[Run 51150200641](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51150200641) : le miroir lent est apparu de lui-même. Après trois minutes, délai du premier réglage, 43 Mo sur 222 manquaient encore ; le miroir principal les a livrés en 12 secondes. L’installation partagée n’a rien retéléchargé (0 octet sur 222 Mo) et donne la même liste de paquets et les mêmes polices que l’installation directe, empreintes à l’appui.

Le délai est depuis d’une minute, et le miroir de secours est écrit dans la liste de miroirs du runner, quelle que soit la région. [Run 51151448328](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51151448328), vert : 222 Mo reçus du miroir principal en 27 secondes, artefact du run précédent retrouvé et réutilisé.

## Essai des parts et de la référence réutilisée

[Run 51146266558](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51146266558), workflow temporaire retiré ensuite. Durées de l’étape de comparaison :

| Comparaison | Référence recapturée | Référence réutilisée, tout recapturé |
| --- | --- | --- |
| `gameplay` entière, avant (run 51105759812) | 49,4 min | |
| `gameplay:1/4` | 13,6 min | 5,6 min |
| `gameplay:2/4`, `3/4`, `4/4` | 11,4, 11,2 et 12,0 min | |
| `tavern` | 5,6 min | 2,2 min |

- Les durées de 2,1 et 1,9 min annoncées d’abord venaient d’écrans copiés, sans nouvelle capture. Elles ne valent pas pour une qualification et sont retirées.
- Union : les quatre parts comparent 466 images chacune, 1 864 au total, sans trou ni doublon. Le job de contrôle est vert.
- Outil modifié : un changement de `pnpm-lock.yaml` fait recapturer la référence.
- Contre-épreuve : un fond de `.tavern-hero` changé dans le CSS fait échouer les deux comparaisons (sortie 1), avec la référence réutilisée et la sélection des écrans active : 6 images sur 466 et 32 sur 96, toutes de la taverne. Au premier passage, `commander-tree` différait aussi dans Chromium sur deux téléphones, avec « Capture instable » ; l’écart a disparu à la relance et dans l’essai CSS qui recapture les mêmes écrans. Cause et correction plus bas.
- Le miroir lent a touché deux jobs de cet essai, lancé avant la correction des paquets : plus de 24 minutes pour une part, arrêtée puis relancée, et 12 minutes pour un autre job.

## Gain estimé de chaque mesure

Simulation de la file à partir des durées du run 51105759812, avec 2,2 minutes de préparation par job et sans miroir lent. Le nouveau workflow complet n’a pas encore tourné.

| Réglage | Durée des comparaisons |
| --- | --- |
| Avant : 27 jobs, 8 à la fois | 51,6 min |
| Plafond à 10 seul | 51,6 min (`gameplay` fixe la durée) |
| Ordre du plus long au plus court seul | 51,6 min |
| Découpage seul, 8 à la fois | 37,0 min |
| Découpage et plafond à 10 | 31,2 min |
| Avec le regroupement en 20 jobs | 25,8 min |
| Avec en plus la référence réutilisée, tout recapturé | environ 13 à 15 min |

Le plafond à 9 donnerait 35,1 minutes : 20 jobs tiennent en deux tours de 10. Les paquets partagés évitent les blocages de 12 à 50 minutes relevés plus haut.

## Limites

- La référence n’est pas réutilisable tant que le lot en cours change Playwright. Le gain correspondant commence après sa publication.
- Plusieurs lots qualifiés en même temps dépassent toujours les 20 machines, quel que soit ce plafond.

## Pages : paquets, référence et durées

- **Paquets** : chaque job de `pages.yml` prend les paquets partagés avant sa première installation. Le job `quality` les publie s’ils manquent. Un paquet n’est gardé que si son nom et son SHA256 figurent dans l’index signé d’Ubuntu ; sinon il est supprimé et l’installation le retélécharge. La liste des paquets vient du Playwright du lockfile, jamais de `npx`. L’étape est facultative : si elle échoue, l’installation habituelle fait tout. Le graphe de déploiement est inchangé, `deploy` attend toujours les six suites.
- **Référence** : `drop-outdated-references.sh` applique la règle de `ci-impact.mjs`, suite par suite, et retire seulement les captures périmées. Il remplace la comparaison des versions de `playwright-core`. Essayé sur l’artefact `hosted` du run 51145489742 : cinq suites périmées, cinq retirées, dont `pnpm-lock.yaml` parmi les motifs. Une modification des outils de capture fait donc aussi recapturer la référence dans Pages.
- **Écrans copiés** : la variable `GOONK_VISUAL_IMPACT` n’est pas définie dans le dépôt. Pages garde donc sa règle documentée dans `docs/visual-comparisons.md` : les écrans prouvés non touchés reprennent la capture précédente. La fixer à 0 capturerait tout.
- **Durées** : l’artefact `step-durations` et le résumé du run donnent la durée de chaque étape. `packaged-check-durations` détaille les contrôles du jeu livré.
- **« Verify gameplay » n’est pas découpé** : `packaged-game` fixe la durée de Pages (38,8 et 39,6 min sur les runs 51115441800 et 51009272635, contre 33,8 et 31,4 pour `gameplay`). Découper `gameplay` seul ne raccourcirait pas la publication.

## Capture instable de `commander-tree`

Cause : environ 150 ms après un toucher, Chromium remet `:hover` sur le bouton touché pendant une image, même si le pointeur est déjà parti. En portrait, « Retour » occupe la place du bouton touché et prend sa couleur de survol. Une sonde l’a vu dans 12 essais sur 12 à 320 et 430.

Correction : `captureWithoutHover` surveille le survol des contrôles (boutons, champs, liens, rôles interactifs) pendant la capture et la reprend s’il change, quatre fois au plus. Un survol qui reste, comme dans WebKit après un toucher, est accepté au dernier essai : l’image est alors reproductible. Ni attente fixe, ni tolérance. Une première version surveillait toute la page : elle a bloqué `market` dans le run 51174822069, annulé ensuite.

| Essai, Chromium, 320 et 430 | Ancienne capture | Nouvelle capture |
| --- | --- | --- |
| Page occupée 250 ms dès le survol tardif, 120 puis 600 captures par taille | 3 différentes sur 1 440 | 0 sur 1 440 |
| Capture lancée entre 40 et 150 ms après le toucher, 480 par taille | 1 différente sur 960 | 0 sur 960 |
| Survol envoyé pendant la capture, 30 par taille, version finale | 3 différentes sur 60 | 0 sur 60, 40 reprises |

Les deux premières lignes datent de la première version de la correction. Le défaut est rare : ces chiffres appuient la correction sans garantir son absence. La liaison avec l’échec vu sur GitHub repose sur la même apparence du bouton et les mêmes tailles. Les styles de survol pourraient aussi être limités aux appareils avec souris, au prix d’un changement dans `web/`.

Avec la version finale et le vrai lanceur de la matrice : 60 captures identiques sur 60 à 320, et 60 sur 60 à 430.

## Contre-épreuve du paquet altéré

[Run 51177184493](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51177184493), job `altered-packages` : 231 paquets reçus, sept octets de `fonts-freefont-ttf` changés sans toucher à sa taille. La restauration garde 230 paquets et supprime celui-là, l’installation le retélécharge (5,6 Mo sur 222) et le paquet installé est conforme.

## Essai complet de Pages sans déploiement

[Run 51177184493](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51177184493), sur `d7fe38cc`, comparé à la publication [51169647291](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51169647291) de `main` (`1ca38085`). Les deux recapturent la référence, car Playwright a changé.

| Suite | Résultat | Essai | `main` |
| --- | --- | --- | --- |
| `quality` | vert, 1 923 tests Vitest | 9,0 min | 9,5 min |
| `troop-management` | vert | 35,2 min | 45,9 min |
| `hosted` | vert | 40,0 min | 43,7 min |
| `gameplay` | vert, mêmes 149 écarts déclarés que `main` | 62,2 min | 60,0 min |
| `town-campaign` | vert | 62,6 min | 55,0 min |
| `packaged-game` | rouge, mêmes trois échecs que `main` | 49,1 min | 73,2 min |

- Les trois échecs de `packaged-game` existent sur `main` sans ce lot : « tavern army details » dans les deux moteurs (le bouton « Plus » de l’armée est introuvable) et « town army transfer » dans WebKit. `45b1ef05` les corrige sur `main` ; ce commit est réuni ici, mais l’essai complet date d’avant.
- Paquets : les cinq suites visuelles ont restauré 231 paquets conformes, avec 0 octet à retélécharger.
- Captures : 41 reprises pour survol, toutes réussies au deuxième essai.
- Écrans copiés, job `reused-reference` sur `tavern` : sans `GOONK_VISUAL_IMPACT=0`, 96 écrans copiés sur 96 sont signalés. Avec le script livré, la référence est réutilisée, 96 écrans sont capturés et aucun n’est signalé.
- Durées : dans `packaged-game`, le jeu livré prend 21,1 min, et aucun de ses contrôles ne dépasse 2,2 min. C’est l’étape à découper d’abord une fois la référence réutilisée.

## Reprise

- Fait : les deux missions et les trois points de la relecture. Workflow d’essai retiré, lisible au commit `d7fe38cc`.
- Reste : relire et intégrer la branche, suivre `packaged-game` à la prochaine publication, refaire les preuves de couverture épinglées sur la révision intégrée.
- Prochaine commande : `git log origin/main..quality/agent-ci-20261222`.

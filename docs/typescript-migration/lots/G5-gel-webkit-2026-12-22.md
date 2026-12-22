# G5, gel occasionnel de WebKit pendant les captures, 22 décembre 2026

## Constat

Le relevé porte sur les journaux de 60 exécutions récentes de `pages.yml` et de `qualify-lot.yml`. Les pannes ont toutes lieu dans WebKit sous Linux, à un endroit variable du scénario. Elles touchent `battle-inspection`, `construction` et la matrice générale, au téléphone comme sur tablette. Le combat sur tablette n’est donc pas la seule situation concernée.

Deux formes sont visibles : la page se ferme ou plante (`Target page, context or browser has been closed`, `Target crashed`), ou elle ne répond plus pendant 15 secondes (`#game-menu-toggle`). Huit répétitions locales de `battle-inspection` dans WebKit sur macOS n’ont montré aucun gel.

## Diagnostic en cours

`webkit-freeze.yml` répète les captures sur douze machines GitHub, seules ou par quatre. Au premier blocage ou plantage, il conserve les piles d’exécution, la mémoire et le journal du navigateur. Ce workflow reste sur la branche de diagnostic. Le jeu n’est pas modifié.

La première série trouve un vidage mémoire de `WPEWebProcess` alors que toutes les captures de la machine ont réussi. La sonde lit maintenant ces vidages et continue jusqu’à trois incidents.

## Version récente de WebKit

La [série 51066052007](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51066052007) passe 2 160 captures dans WebKit 2388 sur neuf machines. Aucune capture n’est perdue et l’arrêt sur une vérification interne n’est pas réapparu. Un vidage mémoire reste : une violation d’accès dans le pilote graphique logiciel Mesa (`libgallium`), appelé par le fil d’affichage de WebKit. La version récente réduit donc le risque sans l’éliminer.

## Changement de version préparé, 22 décembre, 18 h

La branche `quality/webkit-version-20261222` passe `playwright-core` de 1.56.1 à 1.65.2, à la racine et dans `work/browser-tests`. Cette version est déjà celle de `tests/quality`. La preuve du gestionnaire de paquets accepte ce seul changement d’outil et refuse toute autre version. Trente captures WebKit passent sur ce Mac. Les parcours natifs et les comparaisons complètes restent à qualifier sur GitHub.

## Reste à faire

Qualifier la version récente de `playwright-core` avant de changer les tests. Garder la collecte des vidages mémoire pour suivre l’arrêt du pilote graphique. P02 reste bloquée.

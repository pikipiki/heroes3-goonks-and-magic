# G5, gel occasionnel de WebKit pendant les captures, 22 décembre 2026

## Constat

Le relevé porte sur les journaux de 60 exécutions récentes de `pages.yml` et de `qualify-lot.yml`. Les pannes ont toutes lieu dans WebKit sous Linux, à un endroit variable du scénario. Elles touchent `battle-inspection`, `construction` et la matrice générale, au téléphone comme sur tablette. Le combat sur tablette n’est donc pas la seule situation concernée.

Deux formes sont visibles : la page se ferme ou plante (`Target page, context or browser has been closed`, `Target crashed`), ou elle ne répond plus pendant 15 secondes (`#game-menu-toggle`). Huit répétitions locales de `battle-inspection` dans WebKit sur macOS n’ont montré aucun gel.

## Diagnostic en cours

`webkit-freeze.yml` répète les captures sur douze machines GitHub, seules ou par quatre. Au premier blocage ou plantage, il conserve les piles d’exécution, la mémoire et le journal du navigateur. Ce workflow reste sur la branche de diagnostic. Le jeu n’est pas modifié.

La première série trouve un vidage mémoire de `WPEWebProcess` alors que toutes les captures de la machine ont réussi. La sonde lit maintenant ces vidages et continue jusqu’à trois incidents.

## Reste à faire

Lire les piles, isoler la cause, la corriger puis vérifier par répétition. Reprendre ensuite la qualification des lots G4. P02 reste bloquée.

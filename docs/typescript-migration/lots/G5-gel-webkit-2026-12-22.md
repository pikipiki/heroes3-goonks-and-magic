# G5, gel occasionnel de WebKit pendant les captures, 22 décembre 2026

## Constat

Le relevé porte sur les journaux de 60 exécutions récentes de `pages.yml` et de `qualify-lot.yml`. Les pannes ont toutes lieu dans WebKit sous Linux, à un endroit variable du scénario. Elles touchent `battle-inspection`, `construction` et la matrice générale, au téléphone comme sur tablette. Le combat sur tablette n’est donc pas la seule situation concernée.

Deux formes sont visibles : la page se ferme ou plante (`Target page, context or browser has been closed`, `Target crashed`), ou elle ne répond plus pendant 15 secondes (`#game-menu-toggle`). Huit répétitions locales de `battle-inspection` dans WebKit sur macOS n’ont montré aucun gel.

## Diagnostic en cours

`webkit-freeze.yml` répète les captures sur douze machines GitHub, seules ou par quatre. Au premier blocage ou plantage, il conserve les piles d’exécution, la mémoire et le journal du navigateur. Ce workflow reste sur la branche de diagnostic. Le jeu n’est pas modifié.

La première série trouve un vidage mémoire de `WPEWebProcess` alors que toutes les captures de la machine ont réussi. La sonde lit maintenant ces vidages et continue jusqu’à trois incidents.

La deuxième série donne trois vidages mémoire et une capture perdue sur 60 processus, à quatre captures simultanées. Les fils d’exécution en cause sont `SkiaGPUWorker`, `llvmpipe-1` et le fil principal de `WPEWebProcess`. Il s’agit du dessin graphique de WebKit, simulé par le processeur sur les machines GitHub sans carte graphique.

La troisième série compare quatre réglages sur le même nombre de captures : référence, dessin par le processeur sans OpenGL, un seul fil `llvmpipe`, et version récente de WebKit.

## Reste à faire

Lire les piles, isoler la cause, la corriger puis vérifier par répétition. Reprendre ensuite la qualification des lots G4. P02 reste bloquée.

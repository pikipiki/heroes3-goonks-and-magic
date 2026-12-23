# Multijoueur, 23 décembre 2026

Branche `quality/agent-multijoueur-20261223`, à partir de `77a7f632`. Travail hors migration, demandé par le propriétaire. La branche se fusionne après la fin de la migration. Rien n’est publié. Aucune phase ne change d’état.

## Vitesse des combats

### Delta

- Les réglages proposent « Vitesse des combats » : Lente, Normale ou Rapide. Normale reste la valeur par défaut. Le choix est gardé sur l’appareil et repris à chaque partie (`web/battle-speed.mjs`).
- Le pont natif publie `battleSpeed` et reçoit la commande 125, limitée aux valeurs 1 à 3. Le format des sauvegardes ne change pas.

### Mesures

Moteur recompilé, même armée et même premier tour de monstres. Ce premier tour ne dépend pas encore des tirages précédents.

| Vitesse | Premier tour de monstres | Mesures |
| --- | --- | --- |
| Normale | 7,2 s en moyenne | 7 245, 7 270 et 7 107 ms |
| Rapide | 5,1 s en moyenne | 5 471, 5 051, 5 251 et 4 823 ms |

Le gain est de 29 %. Les pertes varient d’un combat à l’autre, à la même vitesse aussi : ces essais ne comparent pas les résultats à tirage égal.

## Reprise

Compiler le moteur avec `bash scripts/wasm-native/build-engine.sh`. Les archives d’`outputs/` ne contiennent pas ces changements C++. Avec l’ancien moteur, le réglage reste désactivé.

# Multijoueur, 23 décembre 2026

Branche `quality/agent-multijoueur-20261223`, à partir de `77a7f632`. Travail hors migration, demandé par le propriétaire. La branche se fusionne après la fin de la migration. Rien n’est publié. Aucune phase ne change d’état.

## Vitesse des combats

### Delta

- Les réglages proposent « Vitesse des combats » : Lente, Normale ou Rapide. Normale reste la valeur par défaut. Le choix est gardé sur l’appareil et repris à chaque partie (`web/battle-speed.mjs`).
- Le pont natif publie `battleSpeed` et reçoit la commande 125, limitée aux valeurs 1 à 3. Le format des sauvegardes ne change pas.

### Mesures

Moteur recompilé, Chromium puis WebKit, durée du premier tour de monstres. Les deux premières lignes partent de la même sauvegarde. La troisième vient d’un autre combat du même scénario.

| Départ                    | Normale  | Rapide   |
| ------------------------- | -------- | -------- |
| Même sauvegarde, Chromium | 7 270 ms | 5 251 ms |
| Même sauvegarde, WebKit   | 7 107 ms | 4 823 ms |
| Autre combat, Chromium    | 7 245 ms | 5 471 ms |

Le gain est d’environ 30 % depuis la même sauvegarde, avec une mesure par case. Les pertes varient d’un combat à l’autre, à la même vitesse aussi : ces essais ne comparent pas les résultats à tirage égal.

## Retour automatique dans une partie hébergée

### Delta

- `web/hosted-link.mjs` surveille la connexion : fermeture, 30 s sans message du serveur, contrôle 4 s après le retour sur la page. Le temps passé page cachée ou moteur occupé ne compte pas.
- `web/hosted-reconnect.mjs` relance la reprise après 1, 2, 4, 8 puis 15 s, pendant dix minutes au plus. Le retour du réseau ou de la page relance un essai tout de suite.
- Un message français ou anglais dit ce qui se passe et propose le retour au menu. Si le dernier ordre n’a pas été confirmé, le joueur est invité à le vérifier. Aucun ordre n’est renvoyé.
- Une place reprise par un autre appareil arrête les essais. Si le serveur ne donne pas la raison de la fermeture, le jeu demande au joueur avant de revenir.
- `web/hosted-match-connection.mjs` reprend la connexion extraite de `web/hosted-turn-notifications.mjs`. Le client natif n’ouvre plus sa fenêtre de déconnexion dans une partie hébergée.

### Essais

`hosted-reconnect-native-e2e.mjs` utilise le moteur du navigateur, le serveur natif et un relais de remplacement, avec Chromium et WebKit.

| Situation          | Retour sur la carte |
| ------------------ | ------------------- |
| Coupure franche    | 0,6 à 1,1 s         |
| Réseau absent 1 s  | 1,6 à 1,9 s         |
| Réseau absent 10 s | 15,1 à 15,4 s       |
| Réseau absent 60 s | 60,8 à 61,1 s       |
| Connexion muette   | 29,9 à 31,1 s       |

Avant ce changement, le joueur devait reprendre la partie lui-même et une connexion muette n’était pas signalée.

### Limites

- Pendant un combat, le serveur refuse le retour. Le message l’explique et les essais continuent.
- La mise en veille d’un vrai téléphone n’a pas été essayée, ni la fin de partie. Les dix minutes sont vérifiées par un test unitaire.

## Reprise

Compiler le moteur avec `bash scripts/wasm-native/build-engine.sh`. Les archives d’`outputs/` ne contiennent pas ces changements C++. Avec l’ancien moteur, le réglage reste désactivé et sa fenêtre de déconnexion s’ouvre encore. Prochaine étape, sur accord du propriétaire : revenir pendant un combat contre des monstres.

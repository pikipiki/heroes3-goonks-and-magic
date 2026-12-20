# Calibration distante et pilotes TypeScript

## État et périmètre

20 décembre 2026. Base distante vérifiée `306805638d4ee0fcfe2ab24f0b46d51b16747c75` (plan publié, dernier code `69f5ec1c`). Le checkout local conserve les différences documentaires de la veille. P01-09 reste la prochaine action de production ; P02 bloqué par G0–G5. Aucun port Rust, aucune modification C++ ni conversion applicative. Le propriétaire demande une modulation des efforts Codex et DeepSeek, des travaux distants et un minimum de tokens.

## Calibration mesurée

GitHub Actions, runner Ubuntu 24.04, branche isolée `benchmark/api-20261220`. Ne pas confondre les requêtes API directes avec des sessions d'agent complètes. Huit exercices synthétiques indépendants, deux passes, 80 appels. Le premier validateur réutilisait un identifiant lexical ; la qualité est mesurée sur la deuxième passe corrigée.

| Effort | Requêtes simultanées | Moyenne du temps de génération (s) | Qualité deuxième passe |
| --- | ---: | ---: | ---: |
| High | 1 | 41,36 | 8/8 |
| High | 2 | 20,57 | 7/8 |
| High | 4 | 12,55 | 8/8 |
| High | 8 | 11,28 | 8/8 |
| Low | 4 | 8,98 | 8/8 |

[API première passe](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50631409756), [seconde passe](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50631775629).

OpenCode 1.18.34 + DeepSeek V4.1 Flash 1214, proxy local au runner et quatre sessions simultanées (deux High, deux Low). Chemins absolus explicites, quatre appels par session, deux appels d'outils de lecture/édition par session. Le [premier essai](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50632032422) a validé 1/4 ; les autres ont épuisé la limite d'appels en explorant le répertoire parent. Le [résultat corrigé](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50632738804) valide 4/4.

| Effort | Temps (s, session la plus longue) | Accepté | Entrée hors cache | Entrée cache | Sortie |
| --- | ---: | ---: | ---: | ---: | ---: |
| High | 12,432 | 2/2 | 5 886 | 21 376 | 1 910 |
| Low | 12,488 | 2/2 | 5 806 | 21 376 | 1 442 |

Cache d'entrée cumulé 78,5 %. Le petit échantillon ne prouve pas une équivalence Low/High, ni 100 % de couverture, ni un gain de calendrier pour la migration complète. La deuxième passe API a rencontré une sortie incomplète. Les coûts d'essai et le solde de compte sont suivis séparément ; aucune donnée de compte dans Git.

## Trois missions pilotes sur des fonctions techniques génériques

Préparation de copies techniques et de validations indépendantes, sans intégration, sans assets et sans écriture sur les sources applicatives. Les gates restent obligatoires pour une conversion de production.

| ID | Source de référence | Cas et vérifications | Codex | DeepSeek départ |
| --- | --- | --- | --- | --- |
| PILOT-A | `web/touch-geometry.mjs`, fonction `localPointer` et module associé | Coordonnées mises à l'échelle, décalage, dimensions nulles, notifications viewport ; `tests/touch-geometry.test.mjs`, `tests/quality/touch-geometry.test.mjs` | Low pour cadrage mécanique, Medium pour revue de la structure | Low, High si typage DOM/fixtures incomplet |
| PILOT-B | `src/ui/fitted-text.jsx` | Composant de texte générique, ajustement, nettoyage ResizeObserver, repli resize, propagation des props ; premier test de `tests/quality/src-ui-kit-and-fitted.dom.test.mjs`. En espace isolé, adapter seulement la frontière Typography à MUI, déclarer l'écart de validation | Medium, High pour cycle de vie/ref ou contrat JSX | High, Low en essai comparatif |
| PILOT-C | `scripts/verify-asset-transports.mjs` | Validation de tranches de fichiers, hachage, alias, rejet d'entrée hors racine et fermeture des descripteurs sur erreur ; `tests/verify-asset-transports.test.mjs`. Uniquement fixtures de quelques octets, constante CHUNK_SIZE issue de `scripts/assets.mjs` | Medium, High pour erreurs I/O et garanties de chemins | High, Low en essai comparatif |

Avant de lancer : vérifier SHA et empreintes des fichiers, types et dépendances ; baseline des fixtures avant modification ; chemins précis, un dossier par session, aucun shell du modèle, clé facturation dans le secret et inaccessible aux outils. Compilateur strict, interdictions du projet sur assertions, any, suppressions et nouveaux effets/timers. Aucune modification de seuils et aucun appel au vrai moteur. Validation sur un runner distant sans secret, sans publication et sans tests lourds locaux. Comparer les résultats au référentiel pré-existant ; toute substitution ou omission de test reste indiquée. Comparer Low/High sur le même lot et n'augmenter vers Max que si un échec est reproductible après correction des outils.

## Premier résultat sur modules réels

[Workflow OpenCode 50633905424](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50633905424), quatre sessions simultanées maximum, trois fichiers génériques copiés au SHA publié et vérifiés par SHA-256. Les trois baselines sont vertes avant les appels. A et C exécutent les tests Node originaux avec chemin d'import adapté ; B utilise un test DOM isolé avec MUI standard, cache Emotion et JSDOM, inspiré du premier test existant. La suite Vitest complète et le vrai thème n'ont pas été exécutés.

| Lot | Effort | Temps (s) | Appels | Résultat |
| --- | --- | ---: | ---: | --- |
| A | Low | 24,97 | 3 | Sortie fichier absente |
| A | High | 23,96 | 3 | Sortie fichier absente |
| B | Low | 100,28 | 3 | Timeout, sortie fichier absente |
| B | High | 25,39 | 4 | Sortie fichier absente |
| C | Low | 100,25 | 3 | Timeout, sortie fichier absente |
| C | High | 100,09 | 4 | Timeout de session, fichier compilé et 4/4 tests Node réussis |

Le [premier workflow de référence 50633782423](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50633782423) s'est arrêté sur l'environnement React sans consommer d'API ; le second a corrigé l'initialisation. La réussite du job n'est pas le taux de réussite des candidats. L'absence de fichier et les timeouts ne démontrent pas un défaut de raisonnement du modèle. La [passe API directe 50634304703](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50634304703) compare les mêmes sources sans le client OpenCode pour séparer ces effets. Aucun code candidat intégré. Ne pas augmenter les efforts à cause d'une sortie fichier manquante.

| Lot | Effort | Temps (s) | Tokens de sortie | Résultat API directe |
| --- | --- | ---: | ---: | --- |
| A | Low | 33,89 | 8 192 | Sortie tronquée |
| A | High | 34,59 | 8 192 | Sortie tronquée |
| B | Low | 28,76 | 8 192 | Sortie tronquée |
| B | High | 31,88 | 8 192 | Sortie tronquée |
| C | Low | 17,64 | 4 754 | Compilation stricte et 4/4 tests Node |
| C | High | 34,65 | 8 192 | Sortie tronquée |

Le plafond est atteint par cinq réponses sur six ; le compteur de sortie inclut le raisonnement. Éviter de conclure que High est meilleur que Low sur ce résultat. Tester le mode sans raisonnement pour les conversions mécaniques avant de relever le plafond ou l'effort.

[Passe sans raisonnement 50634520966](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50634520966), même baseline, un appel par lot.

| Lot | Temps (s) | Tokens de sortie | Résultat |
| --- | ---: | ---: | --- |
| A | 2,81 | 913 | Construction TypeScript interdite |
| B | 1,86 | 487 | Compilation TS2769, prop sx potentiellement undefined ou tableau |
| C | 3,01 | 1 179 | Compilation stricte et 4/4 tests Node |

Les trois réponses sont complètes. C valide en mode sans raisonnement avec environ quatre fois moins de tokens de sortie que Low. Pour A/B, transmettre le diagnostic et resserrer le contrat avant une escalade. Les tests isolés ne démontrent pas les portes du projet.

[Correction ciblée sans raisonnement 50634700454](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50634700454) : A (2,32 s, 783 tokens de sortie) échoue encore au compilateur TS18048, état potentiellement indéfini dans les callbacks ; B (3,29 s, 491 tokens) échoue aux contrôles TS18047/TS18048 de la référence DOM potentiellement nulle. Ce sont des diagnostics précis et distincts du défaut initial. Ne pas valider ces deux lots. La prochaine correction doit isoler le contrat de nullabilité et les callbacks avec Codex High sur le sous-problème, puis DeepSeek Low/High selon le besoin, avec compilation obligatoire. C est le seul lot accepté par les contrôles isolés ; la CI complète n'est pas couverte.

## Décision de coordination après mesure

- C : démarrer sans raisonnement sur un contrat mécanique explicite et conserver les tests Node. Le mode High d'OpenCode a fourni un fichier valide mais sa session n'a pas terminé dans le délai ; l'efficacité agent n'est pas qualifiée.
- A et B : demander un cadrage précis des types et de la nullabilité au superviseur Codex, puis un essai borné Low, High si nécessaire. Max n'est pas justifié tant que le diagnostic de compilation est concret.
- Garder quatre sessions simultanées comme point de départ uniquement pour les lots indépendants. L'échantillon réel ne permet pas de confirmer le gain de calendrier ni de recalculer une estimation globale fiable (un lot accepté sur trois).
- Rust non évalué ; C++ intact. Aucun code candidat intégré. Ne pas confondre l'expérience distante avec une autorisation de passer G0–G5.

## Modèle de modulation et mesure

Codex Low pour tâches mécaniques, Medium pour planification, revue standard et décision de lot, High pour contrat ou régression, xHigh uniquement pour blocage ciblé ; Astra exceptionnel. DeepSeek Low pour transformation déterministe, High pour module à dépendances/états/erreurs, Max seulement après analyse d'un échec non mécanique, jamais par défaut. Redescendre après résolution. Consigner effort proposé et effort effectivement disponible. Claude réservé à un autre projet.

Pour chaque essai, relever temps agent, requêtes API, erreurs, cache hit/miss, sortie (incluant raisonnement), validations, reprises et revue. Extrapoler coût par lot accepté avec intervalle et réserve ; ne pas extrapoler depuis les petites tâches synthétiques. Le plafond de dépense est privé et fourni au runner par le coordinateur. Aucune répétition payante automatique si l'outil échoue ; diagnostiquer d'abord.

## Relais

Graphify consulté pour les choix de modules, puis lecture ciblée des trois sources et tests. La fiche de la veille reste référence historique de couverture : [préparation précédente](SESSION-2026-12-19-coordination.md). P01-09 ne change pas. Les pilotes constituent des expériences en environnement isolé, pas un passage de la porte P02. Prochaine étape : exécuter les validations distantes des copies techniques, enregistrer les résultats et recalculer le coût de migration ; actualiser les gates séparément. Ne pas modifier les documents locaux sans comparer leurs empreintes au distant.

## Relance adaptative préparée

Workflow isolé `isolated-adaptive-pilots.yml`, deux requêtes simultanées maximum, trois tentatives au plus par lot, plafonds 4096/12288/16384 tokens. Arrêt sur réponse incomplète ou panne API ; augmentation seulement sur diagnostic du compilateur ou construction interdite. Compilation statique sans exécution pendant les appels, tests isolés après retrait du secret. A reprend les quatre tests Node et les tests Vitest de géométrie originaux ; B garde la fixture MUI/JSDOM isolée. C non répété. Aucun travail lourd local, aucune intégration main/P02.

Le [run 50638924404](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638924404) échoue à npm (edgesOut), zéro appel API. Réutiliser les dépendances déjà qualifiées et adapter les assertions du test Vitest de géométrie à Node test sans toucher aux cas ni au code produit.

[Run adaptatif réussi](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50639139276) : A Low (4+11 tests), B High (1 fixture), cinq appels, coût estimé 0,0216885 USD. B escaladé sur import hors liste et non sur diagnostic de types ; requalifier B seul, autoriser imports type-only MUI publics, garder les imports runtime initiaux, signaler le module exact en cas de rejet. Deux appels maximum sans raisonnement puis Low uniquement sur défaut statique de la sortie, jamais High pour ce contrôle. Conserver les candidats techniques B en artefacts afin de permettre la revue.

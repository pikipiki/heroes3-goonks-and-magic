# Correctifs de sécurité — 15 décembre 2026

Base `317f5bf9`, branche `codex/security-hardening`, Codex. Compteur non exposé. Travail hors migration, positions des lots conservées. Les changements locaux du checkout principal sont préservés.

Premier checkpoint. Lot prévu pour borner les imports ERA, contrôler les ressources de mods et le moteur avant publication, durcir la CSP Pages et mettre à jour l’outillage. Crossover sur un checkout séparé. Le domaine dédié reste à choisir. L’URL HTTPS Blizzard échoue sur le certificat du nom d’hôte.

Prochaine action. Vérifier les lecteurs, les tests de build et les dépendances avant publication.

Checkpoint suivant. Le filtre de types retire les sauvegardes techniques de type `.bak` de la publication et refuse les autres extensions inattendues et les liens. L’import ancien TUM réutilise le lecteur PAC borné et le décodeur DEF commun après comparaison au SHA-256 déclaré. Le workflow Pages fixe les actions à leurs SHA et vérifie le moteur avant la commande de préparation. L’outillage npm de lint, couverture et Storybook est corrigé et son audit indique zéro avis.

Les premières tentatives de brancher le contrôle de l’archive dans le préparateur, puis dans le manifeste npm, ont été refusées par les tests de liaison des preuves natives existantes. Ces deux fichiers ont retrouvé exactement leurs octets de référence. Le contrôle est désormais invoqué directement dans le workflow Pages, avant la préparation. En local, exécuter `node scripts/verify-web-inputs.mjs` avant `npm run prepare:web`.

Le menu natif Chromium démarre avec la CSP resserrée sans violation. Le contrôle du paquet a réussi avant le déplacement du contrôle préalable. La suite intégrale et le paquet sont relancés sur le chemin final.

Checkpoint de validation avant commit. Tests ciblés des quatre modules mesurés à 100 % sur lignes, instructions, fonctions et branches (15 tests). Le lecteur DEF borne les dimensions et conserve le cadrage signé et le traitement historique de la palette pour l’ancien importeur. Le test d’empreinte erronée exerce le refus réel de la source. Le build Storybook réussit. La suite Node a réussi (977 tests réussis, 55 ignorés), puis a été relancée après les derniers ajustements du lecteur DEF. Les données natives versionnées et les preuves n’ont pas été modifiées.

Prochaine action. Vérifier le résultat final du workflow GitHub Pages après publication de ce commit. Le crossover utilise un autre checkout et attend une autorisation explicite pour sa publication.

Checkpoint de publication. `a8ef53f7` est sur `origin/main`. Les 1 480 tests Vitest et les 250 fichiers couverts à 100 % passent en local. Pour le run Pages 49531085239, la qualité, la gestion des troupes et le jeu hébergé ont réussi. La suite ville/campagne bloque sur deux images Chromium de `mithril-prices` (800 et 772 pixels); sorts et progression n’ont aucun écart. Dans l’artefact, les reprises candidates sont identiques octet pour octet et les différences se limitent à l’état du bouton. Les captures locales des mêmes deux scénarios, sur le dernier déploiement réussi `317f5bf9` puis sur le commit candidat, concordent octet pour octet.

Suite de publication. La matrice recapture le code exact de la référence publiée lorsqu’un écart stable provient d’une image mise en cache. Les écarts confirmés et captures instables restent bloquants. Trois tests de stabilité passent et les artefacts initiaux restent intacts. Prochaine action, vérifier la nouvelle publication Pages après le commit de suivi.

Crossover : l’autorisation explicite des deux dépôts a été reçue. Le code est publié à `88d96259`, Pages à `7c58d52e` (run 49532315110 réussi). CSP et empreinte OpenBW vérifiées en ligne, puis démarrage du lanceur Chromium réussi. Le propriétaire choisit de conserver les adresses actuelles pour le moment. La provenance des MPQ historiques et l’origine commune restent ouvertes. Aucun changement de sauvegardes.

Checkpoint suivant. La seconde tentative du run 49536475831 a passé la construction après un délai WebKit intermittent. La reprise de sauvegarde WebKit du paquet a été rejouée avec succès en local. La suite Mithril a ensuite confirmé un état de survol tactile résiduel. Trois images ont bloqué, dont deux captures instables pour un même commit. Le bouton est seul concerné et les constats sont visibles dans l’artefact publié. Le scénario de capture quitte maintenant le bouton en touchant le titre du panneau. Il vérifie la disparition du survol et la visibilité du barème. Le jeu et les seuils de comparaison sont inchangés.

Le crossover est déployé. L’utilisateur choisit de conserver les adresses et accepte la publication sur les deux dépôts. Les archives historiques restent à authentifier indépendamment. Prochain contrôle de sortie. Comparer les quatre variantes Mithril recapturées sous Chromium et WebKit, puis vérifier le workflow complet et la CSP effectivement servie par Heroes Goonk.

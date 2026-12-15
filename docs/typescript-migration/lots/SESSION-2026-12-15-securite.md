# Correctifs de sécurité — 15 décembre 2026

Base `317f5bf9`, branche `codex/security-hardening`, Codex. Compteur non exposé. Travail hors migration, positions des lots conservées. Les changements locaux du checkout principal sont préservés.

Premier checkpoint. Lot prévu pour borner les imports ERA, contrôler les ressources de mods et le moteur avant publication, durcir la CSP Pages et mettre à jour l’outillage. Crossover sur un checkout séparé. Le domaine dédié reste à choisir. L’URL HTTPS Blizzard échoue sur le certificat du nom d’hôte.

Prochaine action. Vérifier les lecteurs, les tests de build et les dépendances avant publication.

Checkpoint suivant. Le filtre de types retire les sauvegardes techniques de type `.bak` de la publication et refuse les autres extensions inattendues et les liens. L’import ancien TUM réutilise le lecteur PAC borné et le décodeur DEF commun après comparaison au SHA-256 déclaré. Le workflow Pages fixe les actions à leurs SHA et vérifie le moteur avant la commande de préparation. L’outillage npm de lint, couverture et Storybook est corrigé et son audit indique zéro avis.

Les premières tentatives de brancher le contrôle de l’archive dans le préparateur, puis dans le manifeste npm, ont été refusées par les tests de liaison des preuves natives existantes. Ces deux fichiers ont retrouvé exactement leurs octets de référence. Le contrôle est désormais invoqué directement dans le workflow Pages, avant la préparation. En local, exécuter `node scripts/verify-web-inputs.mjs` avant `npm run prepare:web`.

Le menu natif Chromium démarre avec la CSP resserrée sans violation. Le contrôle du paquet a réussi avant le déplacement du contrôle préalable. La suite intégrale et le paquet sont relancés sur le chemin final.

Checkpoint de validation avant commit. Tests ciblés des quatre modules mesurés à 100 % sur lignes, instructions, fonctions et branches (15 tests). Le lecteur DEF borne les dimensions et conserve le cadrage signé et le traitement historique de la palette pour l’ancien importeur. Le test d’empreinte erronée exerce le refus réel de la source. Le build Storybook réussit. La suite Node a réussi (977 tests réussis, 55 ignorés), puis a été relancée après les derniers ajustements du lecteur DEF. Les données natives versionnées et les preuves n’ont pas été modifiées.

Prochaine action. Vérifier le résultat final du workflow GitHub Pages après publication de ce commit. Le crossover utilise un autre checkout et attend une autorisation explicite pour sa publication.

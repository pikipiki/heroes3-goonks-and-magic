# Correctifs de sécurité — 15 décembre 2026

Codex, compteur non exposé. Base `4d250c86`, branche `codex/security-crossover`. La dernière publication Pages du dépôt séparé utilise `8c0a0565`. Aucun lot de migration repris.

Checkpoint. Le serveur local valide la destination effective des fichiers servis et construit les requêtes vers un serveur fixe. Le paquet autonome ajoute une CSP à ses pages d’entrée. L’outil de nouvelle importation de MPQ exige une source HTTPS Blizzard et le SHA-256 du fichier vérifié. Les MPQ historiques et les sauvegardes sont préservés. La vérification TLS du domaine Blizzard échoue actuellement. La séparation d’origine attend un domaine ou compte Pages distinct.

Prochaine action. Vérifier les tests existants et l’aperçu local, puis confirmer le paquet généré avant de changer la référence publiée.

Checkpoint de vérification. La préparation vérifie les empreintes des deux archives moteur admises, et le build ne copie que les types de données de mods autorisés. Le paquet final a été construit et contrôlé avec `verify:web`, puis assemblé pour GitHub Pages sous la limite d’un gigaoctet (924 873 721 octets). La suite racine passe avec 765 tests et 48 ignorés. La suite crossover passe avec 53 tests. L’aperçu répond en local et le lanceur Pages dans Chromium atteint le moteur après vérification des MPQ, sans violation CSP observée. Le contrôle Chromium a été effectué avant le retrait de la copie de secours `.bak`, qui est la seule différence dans les données du paquet final.

Reste à déployer le commit dans le dépôt Pages, puis vérifier les réponses publiques. Recevoir une origine dédiée et une source authentifiée des MPQ avant clôture des deux constats correspondants.

Checkpoint de livraison. Le propriétaire a explicitement autorisé la publication sur les deux dépôts StarCraft. Le commit de référence Pages avant cette livraison est `8c0a0565`.

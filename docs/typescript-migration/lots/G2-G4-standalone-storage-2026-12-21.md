# États du stockage autonome

La page et le code de maintenance réels sont comparés à la dernière référence Pages. Seul le transport OPFS fournit des fichiers fictifs et une réponse commandée par le test. Les actions vérifient le démontage de l’aide et de la confirmation, le retour du focus, la progression et le refus lorsque le stockage est indisponible. Le test ne crée ni ne supprime de fichiers du navigateur de l’utilisateur.

La première exécution a été arrêtée avant les tests. La branche est basée sur main et utilise les deux fichiers de verrouillage npm de cette base. La relance installe les dépendances avec npm ci.

Le scénario du stockage utilisait à tort un élément HTML encore absent au chargement. Le script initialise uniquement la langue de session.

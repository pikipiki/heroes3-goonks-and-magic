# Contrat indépendant du runner de capture

Le module exact exécute des sous-processus de fixture et compare de vrais PNG déterministes. Le scénario vérifie la reprise, les délais de sécurité, les reprises après erreur transitoire, les captures manquantes et l’écriture des écarts. Le second passage couvre les deux branches manquantes du premier relevé, une file vide et un job sans numéro de tentative stocké. La preuve Chromium existante de la file visuelle reste la référence d’intégration navigateur.

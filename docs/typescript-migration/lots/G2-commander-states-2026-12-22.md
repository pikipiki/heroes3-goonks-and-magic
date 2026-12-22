# Filtres et choix de compétence du commandant

La CI compare le vrai arbre avec toutes les capacités, puis une spécialisation. Elle vérifie que le filtre survit à la fermeture et la réouverture et ne sollicite pas le moteur. Un choix dans la section des compétences envoie une commande 96 puis attend le reçu défini par l’état moteur simulé. Le reçu indique la compétence à confirmer. Les prises déjà qualifiées du sélecteur et de la présentation du commandant ne sont pas rejouées.

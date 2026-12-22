# Filtres et choix de compétence du commandant

La CI compare le vrai arbre avec toutes les capacités, puis une spécialisation. Elle vérifie que le filtre survit à la fermeture et la réouverture et ne sollicite pas le moteur. Un choix dans la section des compétences envoie une commande 96 puis attend le reçu défini par l’état moteur simulé. Le reçu indique la compétence à confirmer. Les prises déjà qualifiées du sélecteur et de la présentation du commandant ne sont pas rejouées.

La première exécution a reconnu le bouton français Volante dans le rapport mais le cherchait avec son libellé anglais. Le scénario sélectionne désormais le libellé accessible de chaque langue. [Premier rapport](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50950448684)

Dans le sélecteur de niveau, la composition transforme le retour de l’arbre en croix accessible Fermer/Close. Le témoin utilise ce contrôle avant de vérifier la conservation du filtre. [Rapport](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50951039556)

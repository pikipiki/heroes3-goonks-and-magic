# Démontage des options WoG

La fabrique retire son accordéon MUI après réception d’un état effectivement rendu sans options. Les transitions intermédiaires retenues par le shell ne le démontent pas. Le nouveau formulaire garde sa place dans le même lobby et l’état ouvert, puis repart replié après une sortie. La commande en attente reste verrouillée jusqu’au reçu, son délai de sécurité reste celui du code existant. L’écouteur de commande du formulaire retiré est annulé. L’ancre de défilement garde sa vérification de connexion actuelle. Les contrats natifs liés aux empreintes sont à revoir avant intégration.

La première exécution a vérifié la commande et l’ordre du remontage. Elle s’est arrêtée sur une extension d’assertion que Vitest ne charge pas dans ce dépôt. Le contrat utilise les assertions installées et conserve les états et la vérification d’ordre. [Premier contrôle](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50946610829)

Les tests de comportement sont tous verts. La couverture stricte a identifié deux branches sans mesure. Les nouvelles assertions vérifient l’ordre lorsque seul le panneau précédent a survécu et la déconnexion provoquée par la reconstruction du shell. Les seuils restent à 100 %. [Mesure](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50947024064)

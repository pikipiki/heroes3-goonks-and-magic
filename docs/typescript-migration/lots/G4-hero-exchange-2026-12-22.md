# Démontage du panneau d’échange

Les quatre écritures de masquage appartiennent au constructeur de l’échange. Le panneau se monte dans la scène mobile lorsque l’échange est actif. Il se détache et libère ses commandes, menus, conseils et portraits lors de la sortie ou du passage à la vue native. La position des inventaires peut être reprise au retour de la vue native. Le canevas du moteur et le shell restent indépendants du panneau.

Pendant un reçu de campagne avec répartition de troupes, le panneau reste monté et verrouillé jusqu’au retour de la scène. La confirmation native de garnison répond avec la commande 1. L’échange ordinaire se ferme avec la commande 93. La réouverture depuis la carte utilise la commande 91. Les deux témoins natifs de récompense de créatures établissent que le scénario original ne sauvegarde qu’après la réponse. Le parcours historique de don d’artefact et de scission est conservé.

La qualification est sur une branche dédiée. Les tests DOM couvrent le démontage, la réapparition et les commandes différées. Les comparaisons Chromium et WebKit utilisent l’interface de jeu réelle, des acquittements déterministes et la dernière publication Pages réussie. La branche vérifie séparément les quatre mesures de couverture pour le module, le lint et le hook.

Le premier workflow 50957644213 a réussi les 112 tests et les quatre mesures à 100 % du module d’échange. Les empreintes des trois témoins natifs sont confirmées. La relance limite les contrôles au hook, au nouveau témoin du pont et à la fermeture puis réouverture. Elle garde le même code source du jeu. Le menu « Plus » a le nom accessible « Autres actions » dans l’interface française.

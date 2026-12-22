# Démontage des commandes de défilement des héros

La liste de héros monte ses commandes de défilement dans deux emplacements dédiés lorsqu’elle déborde. La bibliothèque MUI les libère quand toute la liste tient ou que le producteur démonte la liste. Elle conserve les commandes existantes dans les états où elles sont utiles et rend le focus au héros sélectionné si une flèche disparaît pendant qu’elle le détient. L’observateur du navigateur suit toujours la navigation persistante. Le contrôle DOM caractérise le débordement, ses deux extrémités, le mouvement réduit, la disparition et le remontage. Les comparaisons visuelles et le cumul restent nécessaires avant intégration.

Les six tests initiaux passent. Deux branches de démontage restent sans observation à 100 % : la flèche focalisée quand la liste tient de nouveau, et la sortie complète de la carte. Cette relance observe ces deux transitions et conserve la source candidate à l’identique. [Diagnostic](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50954454328)

Les six tests et les quatre mesures à 100 % passent, ainsi que le lint. Le hook demande uniquement le formatage du test DOM. Le contrôle suivant compare le test formaté au résultat de Prettier appliqué à la version mesurée et ne rejoue pas les tests. [Mesures](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50955365039)

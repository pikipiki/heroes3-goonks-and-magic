# Compétences secondaires WoG — 18 décembre 2026

Le port vise le script `30 wog - enhanced secondary skills.erm` dans les parties classiques. Artillerie 201 et Premiers secours 204 étaient déjà disponibles. Balistique relève des variantes de machines. Les options 202, 203, 205 à 214 s’activent individuellement dans **Nouvelle partie → Options WoG**. Les barèmes figurent dans les descriptions des compétences du héros. Les positions des lots TypeScript restent celles du tableau.

Le lot des services d’aventure est en ligne depuis `185591dc` et le run Pages `50233615873`. Le moteur public de ce lot était `3f9f912cfcbb265adcc18889d44c00f35fec9a4d8c66ed7b7534b374e0ee535b`. Son relais conserve la preuve de publication et les parcours du commandant, du compagnon et des machines.

## Sorcellerie, Armurerie et Apprentissage

Le commit `bfcac294` a été publié par le run Pages `50242679448`. Les six contrôles et la publication ont réussi. L’empreinte publique du manifeste et celle du fichier Wasm correspondent toutes deux à `bedcc862e946e54e0a5da99e812d643130d9ef4a7fcac030282d0f8b6aa05920`.

Apprentissage avancé donne 0 XP au premier jour, puis 200 XP au deuxième avec l’option active. Le scénario plafonné reste à 1 000 XP et au niveau 2. Sorcellerie experte donne 117 dégâts avec l’option, 103 avec la règle standard et 90 sans la compétence. Armurerie experte réduit le même coup de 286 à 270 dégâts. Le test fixe la graine et les positions de départ.

## Navigation, Orientation, Revenus, Érudition, Chance et Mysticisme

Le commit `ae20936f` a déclenché le run Pages `50246341639`. L’archive vérifiée a pour empreinte `70b624f128e2dafc066d19b7a8f3fb120c2f859a410c4307717a0ef17d0b8204`, le moteur `e17db188d3d41d967b3cf02eb0e06a55c7bbe48f444d141933ad8f337ed2d3f6`. La CI Pages est en cours.

Orientation Expert fait passer la réserve terrestre au deuxième jour de 1 500 à 1 830 pour une armée lente. Revenus Expert sur un héros de niveau 5 ajoute 75 pièces d’or par jour. Le jour 8 rapporte des ressources et le jour 15 retrouve les mêmes types après fermeture et chargement d’une sauvegarde 959, avec de nouvelles quantités. Le premier essai avait détecté le rejet de l’état hebdomadaire par le moteur. Le paquet `enhancedEstates` a été enregistré et le parcours de reprise passe. Érudition Expert apprend Flèche magique le jour 8 avec la graine 15, et son témoin ne l’apprend pas. Le joueur sans Sagesse ne peut apprendre Bouclier d’air dans cette carte.

Face à Mysticisme Expert, le mana passe de 100 à 60 en combat. Un sort à 5 points laisse 55 pendant le combat et 95 après la restitution. Chance Expert accorde Fortune et +2 en attaque et défense au piquier tiré. Navigation Expert fait passer les paysans de 1 à 4 en attaque et défense en mer. Le témoin à terre reste à 1.

Les neuf options des deux lots ont été éprouvées sur le même moteur. Les contrôles Node, lint et C++ autonomes passent. La version 959 contient les douze choix secondaires.

## Résistance, Œil d’aigle et Reconnaissance

Résistance applique le barème 10/20/30. Les trois artefacts équipés apportent ensemble 20 points supplémentaires. Un nain du scénario passe de 70 à 100 points de résistance et devient inéligible à Flèche magique. Le Globe porté par le héros adverse ramène la résistance observée à 0 et rend de nouveau le nain éligible. Œil d’aigle Expert avec les trois artefacts contre Bénédiction, débite le même mana et consomme le sort du tour. Un ogre mage dépense aussi une charge de Furie sanguinaire lorsque son sort est contré.

Reconnaissance applique les douze résultats du script pendant les déplacements ordinaires à terre. Le parcours avec la graine 15 produit au 27e pas une source qui donne 20 points de mana avec l’option active. Le parcours témoin reste sans découverte pendant le même trajet. Les autres tirages ont chacun leur branche native à exercer en jeu.

Les neuf compétences des lots précédents passent de nouveau sur le moteur final. Les douze choix sont vérifiés dans le menu en français et en anglais, avec un test d’accusé de réception de Reconnaissance. Huit tests DOM passent pour ce menu. La suite Node compte 993 réussites et 40 sauts, les trois tests C++ autonomes passent sous ASan et UBSan, ainsi que le lint et le contrôle des commentaires. Le moteur a compilé en natif et le site local a vérifié 11 281 fichiers. Archive `3c1f46138613488e06e1bf1a2bc3e4e7cae37695873df901f693d12497728b0e`, Wasm `e65e5129fff8b74dfa7c61a38318a834b081fbc7b3c7d1b8500cd3ebfd3e4e08`.

Prochaine action. Consulter `/tmp/goonk-wog-secondary-final-verify.log` pour la trace des derniers contrôles, committer le lot final et suivre le workflow Pages jusqu’à la vérification publique du manifeste et du binaire. Les compilations et les tests locaux suivent les limites du Mac, en natif et sous garde mémoire.

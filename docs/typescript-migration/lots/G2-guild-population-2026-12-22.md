# Guilde des voleurs avec deux et huit royaumes

La CI utilise le rendu réel de la Guilde, alimenté avec les états du moteur à deux et huit royaumes. Elle compte les colonnes, sélectionne le dernier royaume et vérifie le changement visible du profil. Les comparaisons couvrent uniquement les trois variantes concernées en français et anglais sur Chromium et WebKit. Les anciens parcours radar sont conservés sans relance.

La première exécution a sélectionné le bon royaume et retrouvé son héros dans le DOM, mais la boîte du profil direct n’était pas visible. Le test utilise maintenant le vrai shell mobile, comme la matrice officielle, et transmet le paquet de la Guilde au seul point de simulation des données. Le test conserve les assertions de visibilité et le décompte. [Diagnostic](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50944522982)

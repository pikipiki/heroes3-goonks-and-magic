# G2, écrans à association faible

La relecture des archives publiées à `436bcf6d` a trouvé huit variantes sans preuve suffisante. La matrice Pages affirme désormais cinq d’entre elles après la capture : combat classique, évolutions, créature disponible, grimoire d’aventure et victoire. Les images ne changent pas.

La scène de ville, le choix de carte et les châteaux hébergés gardent leur témoin dédié, à rejouer sur la version en ligne.

Quatre profils Chromium sont verts en local. Le workflow vérifie les 160 combinaisons sous Chromium et WebKit. G2 reste ouverte.

## Rejeu des témoins dédiés

Une matrice de 31 témoins rejoue les 70 variantes à rattacher, les châteaux hébergés et les choix de carte sur la révision publiée. Elle refuse tout écart de sources entre la branche et cette révision. Les anciens réglages qui limitaient certains témoins à un sous-ensemble ne sont pas repris.

Le rejeu 50995515133 a été remplacé avant ses résultats, pour corriger un nombre attendu resté lié à un ancien réglage.

## Premier rejeu complet

Les cinq assertions d’identité sont vertes sur les 160 combinaisons (run 50995124670). Dans le run 50995578355, 28 témoins sur 31 sont verts sans pixel d’écart. Le témoin de téléchargement initial ne couvre que WebKit.

- Le menu et les filtres de scénario diffèrent alors que les sources des deux côtés sont identiques. Ce sont des écarts de capture. Le menu est capturé en fin de défilement et les filtres après deux images égales. Les seuils ne changent pas.
- Le témoin du salon avait été réduit à une combinaison. Il retrouve ses 128 comparaisons. Le vert obtenu sur une seule combinaison ne compte pas.

Un second lancement ne rejoue que ces quatre témoins.

Le run 51000097988 valide les 48 comparaisons des options du salon et les 64 des filtres. Le menu attend maintenant la fin réelle du défilement. Le choix de carte se ferme de nouveau avec Échap, comme dans son témoin vert d’origine. Seuls ces deux témoins sont relancés.

## 31 témoins verts, sept autres à rejouer

Le run 51001129021 valide le menu et le choix de carte. Les 31 témoins sont donc verts sur la révision publiée.

En rattachant les 185 variantes du catalogue, neuf restent prouvées seulement sur une révision antérieure. Leurs sept témoins (bonus de campagne, équipement du héros à recruter, recrutement de ville, contour des sprites, perte unique, alertes hébergées, bannière du compagnon) sont rejoués sur la révision publiée. La bannière utilise le paquet Pages du run 50986813710.

Le premier essai de la bannière (run 51002649086) s’est arrêté avant le jeu : la révision publiée manquait au clone. Elle est maintenant récupérée avant la comparaison.

Les six autres témoins sont verts (runs 51002649302 et 51002649243). La bannière est rejouée seule sur `quality/g2-banner-20261222`.

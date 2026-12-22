# G4, quatre scripts natifs remis à jour

Ces scripts échouaient à l’identique sur la version publiée et sur les candidats. Les captures et les états du moteur montrent que le jeu répond correctement. Aucun fichier du jeu ne change.

- `options` déduisait le réglage du mithril de la présence d’un bouton. Ce bouton sert aussi à l’affichage du mithril. Le script lit maintenant le réglage natif et refuse toute offre d’achat quand il est coupé.
- `options169` touchait directement le bouton du héros, désormais rangé dans un menu. Il ouvre ce menu.
- `double-artifacts` cherchait le bouton de refus avant son affichage et acceptait donc le combat. Il attend le bouton.
- `extra-dwellings` jugeait la visite finie entre deux messages et touchait le curseur à une position calculée. Il lit tous les messages et règle la quantité dans le champ.

Chaque script est rejoué deux fois sur GitHub avec le moteur publié. G4 reste ouverte jusqu’à ces résultats.

## Premier passage du run 51001579908

`options` et `extra-dwellings` sont verts deux fois. `double-artifacts` et `options169` visaient encore la croix de l’en-tête, alors qu’en paysage la croix visible est celle de la colonne commune. Les deux scripts acceptent maintenant la croix visible, comme les autres parcours natifs. Seuls ces deux scénarios sont rejoués.

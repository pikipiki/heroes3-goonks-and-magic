# ADR 0005 Contrats des parcours et du viewport

## Contexte et décision

Le moteur reste propriétaire du canvas, du mode courant et des accusés de ses commandes. Les vues adaptent le geste et la mise en page à partir du viewport disponible. Les parcours utilisent la même interface et gardent les dialogues natifs dans les deux orientations.

## Validation

Comparer les mêmes états en portrait et paysage. Séparer les mesures qui dépendent de la géométrie des preuves qui portent sur les commandes reçues par le moteur.

Les correspondances entre les fichiers, les symboles et les décisions sont
consignées dans [l’index des commentaires actifs](../typescript-migration/lots/comment-decision-index.md).

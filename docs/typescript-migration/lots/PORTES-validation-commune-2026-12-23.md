# Validation commune de G0 à G5, 23 décembre 2026

Révision publiée : `aabf423688e7f4e3e1d54589e28c4bbf569b8e28`, moteur 0.4.330.

| Porte | Preuve sur cette révision | Résultat |
| --- | --- | --- |
| G0 | [Verify quality](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51444512493) : registre du périmètre, inventaire et lint | Vert |
| G1 | [Verify quality](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51444512493) : quatre mesures à 100 % sur les modules du registre. Relais `ea25acde` qualifié à part, 100 % et CI verte | Vert |
| G2 | [Témoins d’écran](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51444573837) et `g2-coverage.mjs --revision` : 185 variantes prouvées, aucune à revoir, périmée ou sans preuve | Vert à la troisième tentative |
| G3 | [Cycle de vie et accessibilité](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51444577833) et lint bloquant | Vert au premier passage |
| G4 | [Scripts natifs réparés](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51444581773) et contrôle des masquages | Vert au premier passage |
| G5 | [Publication Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51444512493) : contrôles bloquants, déploiement et site vérifiés à 23 h 58 | Vert à la deuxième tentative |

## Relances

- **G2, `code-copy` :** la sélection du texte manquait dans une capture de référence WebKit sur 32 images. Le code comparé est identique. Le témoin reprend maintenant la paire, trois fois au plus.
- **G2, `initial-download` :** l’installation des navigateurs n’a pas abouti chez GitHub. À la deuxième tentative, le contrôle n’a pas démarré.
- **G5, déploiement des troupes dans Chromium :** le héros tiré au sort avait deux troupes de même libellé et le test ne savait pas laquelle choisir. Le test prend maintenant la première.

## Limites

- G2 compte 82 variantes dont le contenu comparé est identique ou inconnu. Elles prouvent une capture stable, pas l’absence de changement après une modification.
- Les parties en ligne sont prouvées avec un relais de test, pas avec le service en ligne.
- Neuf parcours voisins hors CI échouent encore, voir [les défauts de cartes](DEFAUTS-cartes-2026-12-23.md). Ils sont à réparer avant de convertir les modules qu’ils touchent.
- Un appui sur « Villes » s’est perdu une fois dans WebKit sur GitHub, cause non prouvée.
- 32 `setTimeout` hérités et la dette des tests historiques restent suivis par leurs références décroissantes.
- Le 100 % porte sur le JavaScript, pas sur le moteur C++.

## Suite

P02 peut commencer. Chaque conversion garde ces contrôles bloquants. Une régression sur une porte rouvre cette porte.

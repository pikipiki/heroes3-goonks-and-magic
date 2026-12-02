# Estimation de puissance des troupes

Le conseiller utilise les effectifs, les statistiques disponibles et les capacités structurées du jeu. Il n’utilise plus `aiValue` ou `fightValue`, ni le nombre de descriptions de capacités, ni des mots reconnus dans leur traduction. Le rang d’expérience n’accorde pas un second bonus forfaitaire aux statistiques.

Les profils sont générés par `scripts/build-creature-combat-profiles.mjs` depuis les définitions enregistrées de VCMI, WoG, Third Upgrades, TUM et Goonk. Les correctifs sont fusionnés dans l’ordre des dépendances. Les coefficients des sorts viennent de `SPTRAITS.TXT` fourni avec le jeu ; les facteurs d’attaque/défense et les probabilités de moral viennent de `config/gameConfig.json`. Le site régénère ce fichier lors de sa construction. Aucun changement de statistiques ou de règles de combat n’est appliqué au moteur.

## Calcul

- Les frappes supplémentaires comptent réellement : `ADDITIONAL_ATTACK: 2` donne trois frappes. Les doubles tirs ne deviennent pas des doubles attaques au corps à corps.
- Les dégâts sont moyennés sur trois tours. Les tirs sont limités par les munitions, puis remplacés par des attaques de mêlée avec leur éventuelle pénalité.
- Les sorts après attaque utilisent leurs chances de déclenchement, leur maîtrise et leur puissance native par créature. Un sort manuel remplace une action d’attaque et reste limité au nombre de lancers disponibles.
- Les dégâts physiques sont corrigés face à trois défenses de référence (5, 15 et 25). La résistance utilise les mêmes attaques de référence. Les différences d’attaque/défense suivent les facteurs et plafonds du moteur : +5 % par point d’attaque, −2,5 % par point de défense, avec leurs plafonds configurés.
- La puissance est proportionnelle à la racine du produit entre les dégâts corrigés et les PV effectifs, puis multipliée par dix pour l’affichage. La vitesse n’apporte qu’un ajustement borné entre −10 % et +12 %.
- Les PV de la première créature blessée sont comptés séparément. Le moral connu utilise les probabilités du moteur ; l’arrivée d’un mort-vivant tient compte de l’armée vivante restante. Si son moral n’est pas publié, le conseiller prend un moral neutre avant la pénalité.

Les effets conditionnels, bonus propagés, effets d’expérience non exposés, cibles multiples, déplacements et ripostes ne sont pas simulés. Ils restent signalés. Leur présence élargit la zone de verdict « mitigé » de ±8 % à ±25 %. Les notes de vitesse sur la carte et de premier tireur ne fabriquent plus de points de combat supplémentaires. Il s’agit d’une estimation de comparaison, pas d’une prédiction de vainqueur en duel.

## Cas d’Adibou et de Paingpaing

Pour les caractéristiques de la capture :

| Troupe | Frappes / tour | Dégâts physiques moyens / tour | Magie moyenne / tour | PV | Puissance estimée |
| --- | ---: | ---: | ---: | ---: | ---: |
| Adibou royal × 4 | 1 | 100 | 50 | 1 000 | 4 885 |
| Paingpaing, Empereur des nez × 79 | 3 | 1 303,5 | 0 | 1 738 | 12 925 |

Le conseiller ne recommande donc plus de remplacer ces Paingpaing par ces Adibou royaux. Les dégâts par frappe restent visibles à côté des nouvelles lignes par tour.

## Vérification

`tests/creature-power.test.mjs` couvre ce cas, l’indépendance aux anciennes valeurs IA et aux traductions, les munitions, les sorts limités, les chances de déclenchement, les blessures, les limites d’attaque/défense, le moral de groupe, les emplacements vides et la fusion de piles magiques.

`work/browser-tests/creature-power-e2e.mjs` contrôle le tableau et son défilement en français/anglais, en portrait et dans deux paysages. `NATIVE_REVIEW=1` charge les créatures depuis le vrai moteur ; les effectifs de revue 4/79 sont ceux de la demande, sans recrutement ni modification d’une sauvegarde. `REVIEW_BASELINE=1` capture l’ancienne version sur les mêmes données. Les captures restent sous `/tmp/goonk-power-*`, hors du dépôt et du jeu publié.

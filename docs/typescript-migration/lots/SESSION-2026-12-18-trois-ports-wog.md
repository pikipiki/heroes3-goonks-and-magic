# Semaines WoG, spécialisations et Advanced Classes

Port classique hors campagne, à partir de `a46b70ba`. Le lot précédent des compétences secondaires est publié par le run Pages `50247969287`. Les positions de la migration TypeScript sont conservées.

## État de la session

- Semaines des monstres, option WoG 20 du script 58. Rotation, sélection des créatures, effets de production des mines, statistiques des troupes et croissance intégrés dans le brouillon. Ajout du réglage par partie et d'un scénario navigateur avec mines et sauvegarde. Compilation native incrémentale en cours sous garde mémoire. Les contrôles de jeu et Pages restent à faire.
- Spécialisations renforcées, option WoG 39. Le script d'origine et les points d'intégration des effets de bataille ont été repérés. Implémentation à faire.
- Advanced Classes. Les scripts de calcul des points et de classe sont déjà couverts par des preuves ciblées antérieures. L'intégration des promotions et des maîtrises au-delà d'Expert pendant les parties classiques reste à faire.

Prochaine action. Vérifier la compilation des Semaines WoG, confronter le calendrier et les effets aux hooks du script, puis exécuter le scénario navigateur avec le moteur généré. Conserver les changements locaux des autres sessions hors de l'index.

## Validation du moteur des Semaines WoG

La compilation WebAssembly incrémentale en natif est passée. Archive `eb7a424db2064613ecd0b71f7716f8746e1709d8162e824484a08c58a09f6cc6`, Wasm `da02c37da5fe303a04052863bfb070fcd173b9aeb552d37be5cff804977313c4`. Le site de test a vérifié 11 281 fichiers.

Playwright vérifie les sept types de mines dans une partie classique. Dans le tirage testé, l’or quotidien passe de 1 500 à 2 500 la troisième semaine, conserve son effet après chargement et revient à 1 500 la semaine suivante. La quatrième semaine augmente les PV de l’Archange de 250 à 333 et ses dégâts de 50 à 66. Le recrutement de la semaine ajoute deux Archanges, contre un dans le témoin. Les autres ressources et les statistiques du témoin gardent leur valeur. Rapports `/tmp/goonk-monster-weeks-compile-3.log` et `/tmp/goonk-monster-weeks-browser-3.log`.

L’annonce hebdomadaire est intégrée. Le rappel sur le bouton de fin de tour, la prévision par Mysticisme et les placements d’objets des options séparées restent à porter. À poursuivre ensuite avec les spécialisations puis les promotions et maîtrises d’Advanced Classes. Le calcul des familles de points et les premiers adaptateurs de spécialisation sont en brouillon dans des fichiers séparés.

Les vérifications locales du lot Semaines WoG passent. Graphify a actualisé son index. Le lint, le contrôle des commentaires C++, les trois tests autonomes ASan/UBSan et la vérification des entrées Web passent. La suite Node finale compte 993 réussites et 40 sauts. La mise à jour des empreintes conserve les preuves historiques et rétablit les tests après l’ajout de la documentation. Prochaine action après le commit et le push, suivre GitHub Pages et poursuivre les spécialisations.

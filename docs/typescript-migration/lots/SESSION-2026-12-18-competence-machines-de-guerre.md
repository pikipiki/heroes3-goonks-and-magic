# Compétence WoG Machines de guerre

## Point du 18 décembre 2026

L’option 193 fusionne Artillerie, Balistique et Premiers secours. Les trois occupent un emplacement de compétence et partagent le plus haut rang appris. Le moteur applique les bonus des trois compétences. Au passage de niveau, la compétence fusionnée peut être proposée une fois si le héros peut apprendre au moins une des trois compétences. Le héros conserve les autres compétences et leurs emplacements.

La compilation incrémentale native et la vérification des 11 281 fichiers du paquet passent. Dans Chromium, la fiche du héros affiche les trois compétences distinctes quand l’option est désactivée. Quand elle est activée, la fiche affiche une seule compétence de rang Expert, conservée après rechargement. La catapulte passe de quatre à huit tirs et le multiplicateur de la baliste de 120 % à 160 %. Le menu des options atteint 100 % de couverture et les versions de sauvegarde jusqu’à 951 passent sous ASan et UBSan.

Archive `outputs/vcmi-wasm-goonk-0.4.318-wog-warfare-engine.tar.gz`, SHA-256 `10cdb0fc8eb8cbbc13b1092ea87030153d07a1a31f7a7771b0dc50c40c8d5869`. Moteur `baaef8da7c27be85b498f310c5cfb53666302b740464fd647221005804544c58`.

Le scénario Chromium du compagnon mesure les dégâts réels d’un sort lancé par une créature. Avec huit points de puissance du héros et un coefficient de sept, le projectile passe de 70 à 119 dégâts. Le lint, le contrôle C++ et les trois tests C++ isolés passent. La suite Node termine avec 993 réussites, 40 tests ignorés et aucun échec.

Le lot [Premiers secours II](SESSION-2026-12-18-premiers-secours-ii.md) a passé les contrôles locaux et se trouve dans le [run 50213827837](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50213827837). La banque est publiée. Le workflow précédent des machines en réserve et des investissements de ville est [50212014325](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50212014325).

Prochaine action. Vérifier la publication du lot, puis reprendre les exemplaires multiples de machines, les extensions du commandant, les interactions magiques encore non couvertes du compagnon et les services de ville de la liste. Les compétences secondaires générales viennent ensuite.

# Machines de guerre en réserve

## Point du 18 décembre 2026

Sous l’option WoG 54, la fiche du héros permet de garder chaque machine en réserve ou de la remettre en service. Le réglage est enregistré par héros et par type de machine. Le serveur vérifie le tour, la propriété du héros et la présence de la machine équipée. La catapulte peut être gardée en réserve pour les combats en rase campagne. Elle reste déployée en siège, conformément au script 54 de référence.

La compilation native sans Docker et la vérification des 11 281 fichiers du paquet passent. Dans Chromium, la baliste et la catapulte restent en réserve après rechargement. La tente remise en service et le chariot entrent dans le combat suivant. Les 79 tests DOM ciblés passent avec 100 % de couverture des deux modules modifiés. Le lint, les trois tests C++ isolés avec ASan/UBSan et la garde sur les commentaires passent. La suite Node termine avec 993 réussites, 40 tests ignorés et aucun échec.

Archive `outputs/vcmi-wasm-goonk-0.4.318-wog-machine-reserve-engine.tar.gz`, SHA-256 `e82bed8c8dac3ccdb674a09da084a6ac8d75848525079581a6e153d8a4b1e425`. Moteur `1060cfe92a390d01c1ad6f94180051711265481bc542b2b2b120be3eda0774f7`.

La version [be9f38fe](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50210658840) des [investissements de ville](SESSION-2026-12-18-investissements-ville.md) est poussée. Son workflow Pages attend derrière [le run de la banque](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50208545253).

Prochaine action. Vérifier la publication sur Pages, puis poursuivre avec Premiers secours II, les exemplaires multiples et les autres ports demandés en partie classique. Traiter le reste des compétences secondaires améliorées à la fin de la liste.

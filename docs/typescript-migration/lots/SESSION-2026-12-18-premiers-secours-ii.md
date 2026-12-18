# Premiers secours II et expérience du compagnon

## Point du 18 décembre 2026

L’option 190 ajoute des tentes selon le niveau du héros et réduit leur nombre quand l’option 55 est active. Les spécialistes de Premiers secours reçoivent davantage de tentes, les sorts temporaires prévus par leur maîtrise et la protection de leur tente équipée. Les tentes lancent Guérison lors du soin. Au niveau expert, le sort cible l’armée selon les règles de Guérison de masse.

La compilation incrémentale native passe sous garde mémoire avec deux tâches. Le menu des options atteint 100 % de couverture et les versions de sauvegarde jusqu’à 950 passent sous ASan et UBSan. Chromium confirme que Gem déploie une tente quand l’option est éteinte, sept quand elle est active seule et trois avec l’option 55. Le test observe les trois sorts temporaires dans son grimoire et une Guérison lancée par les tentes qui touche deux troupes alliées. Le paquet passe la vérification des 11 281 fichiers natifs.

Archive `outputs/vcmi-wasm-goonk-0.4.318-wog-first-aid-magic-engine.tar.gz`, SHA-256 `2f1bea25df566b1b7678db23cea50bf7dca33ed2a71e5e5385b631844bf988e0`. Moteur `ea87d88e55e746513479cd36fe349b664f7e81bec545e612ecc5736e7c6d0271`.

Le lint, le contrôle C++ et les trois tests C++ isolés passent. La suite Node termine avec 993 réussites, 40 tests ignorés et aucun échec. Les trois scénarios Chromium passent de nouveau après le découpage du test.

Avec le [moteur des machines en réserve](SESSION-2026-12-18-machines-reserve.md), le chevauchement contrôlé des défenses du compagnon passe dans Chromium. Le second scénario confirme qu’après la mort du compagnon dans un combat victorieux, le héros gagne de l’expérience, le compagnon conserve son expérience personnelle et perd son expérience de troupe.

Le lot des machines en réserve est poussé via [le run 50212014325](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50212014325). La banque est en ligne après réussite du [run 50208545253](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50208545253), avec l’empreinte publique `a69d3bfc5009a2e2f969ac1de35b54e3c5031879bca854f10de321fe1bb46689`. Le run intermédiaire des investissements a été remplacé par le lot des machines qui les inclut.

Prochaine action. Vérifier la publication de l’option 190, puis enchaîner sur la fusion des trois compétences de machines et les exemplaires multiples. Restent aussi les extensions de commandant, les interactions magiques du compagnon et les services de ville de la liste. Les compétences secondaires générales viennent ensuite.

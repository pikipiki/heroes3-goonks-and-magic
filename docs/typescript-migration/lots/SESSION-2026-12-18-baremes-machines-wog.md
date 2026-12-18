# Tarifs et statistiques des machines WoG

## Point du 18 décembre 2026

Les nouvelles parties où l’option WoG 55 est activée appliquent un prix de base de 1 000 pièces d’or à la baliste, à la tente de premiers secours et au chariot de munitions. La forge affiche ce montant et le prélèvement utilise la même règle. Le recrutement des mêmes machines utilise aussi le tarif de la carte. La baliste inflige 4 à 6 dégâts de base et la tente et le chariot ont 150 PV en combat. Les niveaux achetés avec l’option 54 ont la priorité sur les statistiques de base. Le nouveau réglage conserve le barème des anciennes parties grâce à la règle figée au lancement.

Le moteur WebAssembly natif a compilé sous garde-fou, sans Docker. Chromium vérifie le prix affiché et le débit réel à la forge pour les trois machines, puis les dégâts de la baliste et les PV de la tente et du chariot. Le contrôle complémentaire avec les niveaux achetés retrouve 400 PV pour la baliste, 225 pour la tente et 130 pour le chariot au niveau 4. Le paquet isolé a vérifié 11 281 fichiers natifs avec l’origine locale déclarée dans sa politique de scripts. Les nouveaux barèmes ajustent les nombres de base avant l’application des bonus de spécialité.

Archive `outputs/vcmi-wasm-goonk-0.4.318-wog-machine-balance-engine.tar.gz`, SHA-256 `9c737d8b464594854a30ce33e8591ba5135cd76eddebb68c04067504096866db`. Moteur `f6dd1e1147b22a2d361da1d9472dc681eb41cfd8ebe3e39455190d1d4e8749a7`.

La suite Node compte 993 réussites, 40 tests ignorés et aucun échec. Les sept tests DOM bilingues passent. Après l’ajustement des nombres de base, les treize tests ciblés sur les prix et les sources du moteur passent également. Pages `50201279359` suit encore le paquet du sanctuaire `7233b95e`. Publier les barèmes après la dernière passe Chromium, puis vérifier le déploiement jusqu’à l’empreinte publique du moteur.

Les résurrections de l’option 55 pendant le combat restent à porter. Les autres compléments des machines, du compagnon et des commandants, ainsi que l’économie des villes, sont détaillés dans le [relais du sanctuaire](SESSION-2026-12-18-sanctuaire-commandant.md). Prochaine action après les barèmes. Étendre la résurrection en combat avec le barème propre à l’option 55 et vérifier les soins des autres variantes.

## Publication et reprise des soins

Le commit `a33e8eb0` est sur `origin/main`, run Pages `50203299983`. Le run du sanctuaire `50201279359` a passé la matrice qualité, y compris le recrutement dans Chromium et WebKit. Ses suites en cours peuvent encore faire échouer la publication.

Le lot suivant raccorde localement le soin de combat de l’option 55. La tente peut relever des créatures dans un groupe allié survivant, avec un budget calculé pour chaque tente à partir d’un tirage de 1 à 25, du rang de Premiers secours et de la Défense du héros. Le soin utilise les mêmes cibles dans l’interface et dans les tours automatiques. Si le héros utilise une tente de l’option 54, son niveau acheté détermine le soin. Le scénario privé compare les pertes et les retours à la vie avec l’option 55 activée et désactivée. Compilation incrémentale en reprise dans le log `/tmp/goonk-wog-55-tent-build-final.log`, sans vérification de jeu ni publication pour ce nouveau soin à ce stade.

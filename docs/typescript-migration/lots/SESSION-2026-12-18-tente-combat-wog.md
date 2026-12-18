# Résurrection en combat avec la tente WoG

## Point du 18 décembre 2026

L’option 55 permet à la tente de relever des créatures dans un groupe allié survivant pendant le combat. Chaque tente ajoute au budget de soin un tirage de 1 à 25 multiplié par le rang de Premiers secours augmenté de un, puis la Défense du héros. Le moteur applique le soin dans la limite de l’effectif initial. Le curseur, le tour automatique et le combat automatique ciblent les groupes admissibles. L’estimation utilise 13 comme moyenne de chaque tirage. Les niveaux de tente de l’option 54 gardent leur propre barème quand le héros utilise une tente améliorée. Le moteur applique l’extension aux parties dont le barème 55 est figé au lancement.

Le moteur WebAssembly natif a compilé sous garde-fou, sans Docker. Chromium a observé des pertes dans les deux réglages, puis un retour de créatures pendant le combat uniquement avec l’option 55 activée. Le premier essai a trouvé un défaut du combat automatique, qui ne ciblait que les créatures partiellement blessées. Son choix de cible prend maintenant en compte les pertes. Le parcours des autres effets passe aux trois rangs et avec les options désactivées. Le groupe d’archers est passé de 40 à 65 pour que le soin après la victoire soit encore sollicité après les résurrections en combat.

Archive `outputs/vcmi-wasm-goonk-0.4.318-wog-tent-combat-engine.tar.gz`, SHA-256 `5a7060b0815415cbfe7607cc06b2a68e3dd047c32e27ec5fdcfda207dfde22fc`. Moteur `a8c25af34e8e8a633dd1e698990f8f731adc8500aca4e0acdeb32bc997178321`. Le paquet isolé valide les 11 281 fichiers natifs.

La suite Node compte 993 réussites, 40 tests ignorés et aucun échec. Sur Pages `50201279359`, la qualité et la gestion des troupes passent. Le run `50203299983` des [barèmes des machines](SESSION-2026-12-18-baremes-machines-wog.md) est en attente. L’ancien moteur reste servi sur le site au dernier contrôle. Prochaine action. Publier le dernier moteur sur `main` et vérifier son empreinte lorsqu’il est servi par Pages.

Les autres règles de machines à porter comprennent leur retrait individuel, plusieurs machines, la variante Guérison et la compétence fusionnée. Les [extensions des commandants, les vérifications du compagnon et l’économie des villes](SESSION-2026-12-18-sanctuaire-commandant.md) restent à compléter.

Le propriétaire demande de reprendre le reste du module « Compétences secondaires améliorées » après avoir terminé cette liste de ports WoG en partie classique et leurs vérifications.

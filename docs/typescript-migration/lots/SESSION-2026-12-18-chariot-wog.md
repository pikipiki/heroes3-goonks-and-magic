# Déplacement du chariot WoG

## Point du 18 décembre 2026

Codex, compteur non exposé. Base locale `main` à `f5138427`, commit poussé sur `origin/main`. Le run Pages correspondant est `50196785557`. Le run précédent `50194647209` a été annulé après l’échec du lot qualité et la mise en file du nouveau run.

Le parcours compagnon a confirmé quatre lancers pour un archange compagnon et un pour la troupe ordinaire à 10 points de Connaissance, lorsque le réglage est d’un lancer supplémentaire par tranche de trois. Avec le réglage désactivé, chaque acteur a un lancer. Le test de retraite sur une carte classique confirme le gain fixe de 100 XP du compagnon, aucun gain pour le héros et la conservation de l’état après rechargement. Le contrôle complémentaire de l’autre réglage d’XP donne zéro, conformément à la source. Le témoin explicitement destiné à l’ancien moteur attendait zéro sur les deux scénarios et a détecté le gain de 100 du moteur actuel, avant la reprise avec le scénario de référence.

Le lot local ajoute le remboursement de 10 points par déplacement terrestre effectif avec un chariot équipé dans les nouvelles parties où l’option WoG 55 est activée. La règle est figée dans la partie. Les visites bloquantes, l’eau et les téléportations n’appliquent pas ce remboursement. Le test navigateur compare le coût du même pas avec et sans l’option. Résultat encore en attente. Le build WebAssembly incrémental tourne sous garde-fou, session `96868`.

La suite Node complète de `f5138427` a détecté une dernière dépendance transitive historique de `era-campaign-locals.test.mjs`. Le registre conserve l’empreinte historique et relie la nouvelle empreinte du test, dont la seule modification est l’usage du vérificateur de transitions commun. Les tests concernés et les contrôles d’inventaire réussissent après ce raccordement. Les archives de preuves historiques sont conservées.

Les autres changements locaux du propriétaire dans le suivi TypeScript, la CI, les matrices et les prototypes restent à isoler dans Git. Prochaine action. Vérifier la compilation du remboursement du chariot, les deux parcours avec et sans, puis la suite Node complète sur le paquet associé avant de publier le lot. Suivre GitHub Pages et vérifier son moteur servi. La liste des autres modules à porter est consignée dans [le relais de la catapulte](SESSION-2026-12-18-catapulte-wog.md).

## Résultat natif du chariot

Le build WebAssembly aboutit sous le garde-fou, sans Docker. Dans Chromium, le même pas coûte 100 points avec la règle désactivée et 90 points avec le chariot équipé et la règle activée. La vérification publique du paquet contrôle 11 281 fichiers natifs. Moteur `3f3091b38673f05b96de7a71d2b47806980b47be262dc15683f158ee35852dbd`. Archive `outputs/vcmi-wasm-goonk-0.4.318-wog-ammo-cart-engine.tar.gz`, SHA-256 `c576633f4bea73900da79dd29086d726acd1f9c1c7bd352d699a4940a4e11386`.

Dernière vérification avant le push. Attendre la suite Node complète exécutée sur cette archive. Les contrôles ciblés des transitions historiques et de l’inventaire sont verts. Les options restantes de commandant, de compagnon, de machines et d’économie sont énumérées dans les relais précédents.

Suite Node complète du paquet final. 993 tests réussis, 40 ignorés et aucun échec. La comparaison de déplacement et le manifeste public ont également passé.

## Contrôle du recrutement hebdomadaire

Sur Pages `50197580098`, la couverture et le parcours de recrutement Chromium passent. Le parcours WebKit dépasse les cinq minutes réservées au contrôle. Sur Mac, la matrice originale passe dans les deux navigateurs. La matrice réutilise maintenant un navigateur par moteur et ouvre un contexte neuf par combinaison de langue et de taille. Chaque combinaison est annoncée avant son exécution pour identifier le point d’arrêt sur Linux. Les cinq tailles, les deux langues, les assertions et les captures restent couvertes.

La matrice modifiée passe en local dans Chromium et WebKit, sur les vingt combinaisons. Prochaine action. Vérifier ce même parcours Linux sur Pages et contrôler l’empreinte publique du moteur après le déploiement.

## Publication et début du lot commandant

Le commit `cd0aa708` contenant le chariot est poussé sur `origin/main`. Run Pages `50197580098`, contrôles en cours. Les deux runs précédents étaient remplacés et ont été annulés.

Le sanctuaire option 76 est en préparation locale. Le port réutilise la visite et le dialogue natifs, demande deux cristaux ou deux gemmes au joueur humain, contrôle le paiement avant de remettre le commandant en vie et ressuscite gratuitement le commandant de l’IA. Option indépendante au lancement. Le catalogue et le test de sérialisation préservent les 44 choix des sauvegardes 946. Le scénario privé doit faire tomber un commandant dans un vrai combat, le ressusciter contre un don et vérifier sa présence dans le combat suivant. Compilation sous garde-fou, session `19927`. Ce lot n’a encore été ni vérifié en jeu, ni commité, ni publié.

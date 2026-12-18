# Progression complète du commandant WoG

## Point du 18 décembre 2026

Le moteur actuel permet d’apprendre les six compétences de base au rang maximal et les quinze capacités combinées. Le parcours Chromium mène un commandant à haut niveau, confirme ses choix et ouvre sa fiche pour vérifier les quinze capacités acquises, y compris les derniers choix attribués automatiquement. Ce comportement couvre l’effet demandé de l’option WoG 253 avec les prérequis natifs des capacités.

Le commit `fa9405d6` du soin de la tente est sur `origin/main`, run Pages `50205251618`. Le run précédent `50201279359` a passé la qualité, les troupes, le jeu packagé, les villes et les écrans hébergés. Sa dernière suite de comparaisons de jeu est en cours. Les [barèmes des machines](SESSION-2026-12-18-baremes-machines-wog.md) sont inclus dans le moteur le plus récent.

La banque de prêts est en cours d’intégration locale, avec le tarif de la source, une dette à la fois et le remboursement automatique chaque jour. La compilation native utilise le garde-fou et deux tâches. Le moteur, le paquet et le parcours de prêt restent à vérifier. Les autres compléments classiques restent suivis dans le [relais du sanctuaire](SESSION-2026-12-18-sanctuaire-commandant.md). Le reste du module « Compétences secondaires améliorées » suit après ces ports et leurs vérifications.

## Point de reprise

Le commit `0ac83c3f` du scénario de progression est poussé. Run Pages `50206934767` en attente. Le paquet du sanctuaire `7233b95e` est publié, run `50201279359` réussi. Le manifeste public a confirmé le moteur `fb6a2e35669bf80eb029af744e69041dc037fae46ffdcae87f928ab70423f1ce`. Le run du moteur de soin `50205251618` a démarré.

Pour la banque, le choix 45 ouvre le service dans les marchés des villes détenues par le joueur. Le test DOM valide la saisie, le coût de remboursement, le montant de la dette et le retour au marché. Le scénario natif prépare une ville avec le marché. Il vérifie l’option désactivée, le versement d’un prêt de cinq bois, le blocage d’un deuxième prêt, la déduction de six bois au deuxième jour et la possibilité d’emprunter de nouveau. La compilation locale en cours écrit dans `/tmp/goonk-wog-loan-bank-build.log`.

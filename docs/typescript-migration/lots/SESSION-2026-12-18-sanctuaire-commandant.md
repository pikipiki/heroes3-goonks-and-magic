# Résurrection du commandant au sanctuaire

## Point du 18 décembre 2026

Le port de l’option WoG 76 ajoute une règle activable dans les options de nouvelle partie. Un sanctuaire peut ressusciter le commandant d’un héros en échange de deux cristaux ou de deux gemmes. Le jeu vérifie que le héros appartient toujours au joueur, que la visite concerne toujours un sanctuaire et que le commandant est encore mort au moment du paiement. Un héros contrôlé par l’IA reçoit la résurrection gratuitement. La version 947 garde les choix des sauvegardes 945 et 946, où la nouvelle option vaut zéro.

Le scénario Chromium dans le moteur WebAssembly natif a fait mourir le commandant, vérifié le don de deux ressources et retrouvé le commandant dans le combat suivant. Le test de sérialisation natif sous AddressSanitizer, les sept tests DOM du menu et la vérification de l’archive passent. La suite Node compte 993 réussites, 40 tests ignorés et aucun échec. Les branches du refus, des ressources insuffisantes et de l’IA restent à vérifier en jeu.

Archive `outputs/vcmi-wasm-goonk-0.4.318-wog-commander-sanctuary-engine.tar.gz`, SHA-256 `02aa88dfadb7c6ec881bfc8a0d3524a19f86f566038cab4f39359d492d1fed1a`. Moteur `fb6a2e35669bf80eb029af744e69041dc037fae46ffdcae87f928ab70423f1ce`.

Le correctif WebKit de `6b24a3c2` vérifie le recrutement sur vingt combinaisons navigateur, taille et langue. Run Pages `50200605566`. Le run précédent `50197580098` a été remplacé après avoir dépassé le temps réservé à ce scénario sous WebKit.

Prochaine action. Publier l’archive du sanctuaire sur `main`, vérifier la CI Pages et l’empreinte publique du moteur. Porter ensuite les autres règles classiques demandées. Côté commandant, il reste les statistiques et pouvoirs, le choix du type à l’embauche, les huttes, les pierres, les artefacts et la vérification des capacités. Côté compagnon, il reste les interactions entre effets et les scénarios de perte. Côté machines, il reste le retrait, les autres barèmes de l’option 55, les exemplaires multiples, les tentes qui lancent Guérison et la compétence fusionnée. L’économie reste à compléter avec la banque, l’hôtel de ville et les logements, l’autel, l’habitation mystérieuse et la guilde.

## Point de reprise

Le commit `7233b95e` du sanctuaire est poussé sur `origin/main`. Le run `50201279359` poursuit la qualification Pages. Le run `50200605566` a été remplacé. L’empreinte `fb6a2e35669bf80eb029af744e69041dc037fae46ffdcae87f928ab70423f1ce` reste à vérifier sur le site en ligne.

Les barèmes de base de l’option 55 sont en cours de test local. L’option fixe à 1 000 pièces d’or le prix des trois machines, à 4–6 les dégâts de base de la baliste et à 150 PV la tente et le chariot en combat. Le niveau acheté par l’option 54 garde la priorité pour leurs statistiques de combat. Les sauvegardes antérieures conservent leurs barèmes grâce à la règle figée au lancement. Le build WebAssembly incrémental passe. Le paquet isolé et les scénarios de forge et de combat sont en cours. Les résurrections en combat de l’option 55 restent à traiter.

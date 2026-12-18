# Résurrection du commandant au sanctuaire

## Point du 18 décembre 2026

Le port de l’option WoG 76 ajoute une règle activable dans les options de nouvelle partie. Un sanctuaire peut ressusciter le commandant d’un héros en échange de deux cristaux ou de deux gemmes. Le jeu vérifie que le héros appartient toujours au joueur, que la visite concerne toujours un sanctuaire et que le commandant est encore mort au moment du paiement. Un héros contrôlé par l’IA reçoit la résurrection gratuitement. La version 947 garde les choix des sauvegardes 945 et 946, où la nouvelle option vaut zéro.

Le scénario Chromium dans le moteur WebAssembly natif a fait mourir le commandant, vérifié le don de deux ressources et retrouvé le commandant dans le combat suivant. Le test de sérialisation natif sous AddressSanitizer, les sept tests DOM du menu et la vérification de l’archive passent. La suite Node compte 993 réussites, 40 tests ignorés et aucun échec. Les branches du refus, des ressources insuffisantes et de l’IA restent à vérifier en jeu.

Archive `outputs/vcmi-wasm-goonk-0.4.318-wog-commander-sanctuary-engine.tar.gz`, SHA-256 `02aa88dfadb7c6ec881bfc8a0d3524a19f86f566038cab4f39359d492d1fed1a`. Moteur `fb6a2e35669bf80eb029af744e69041dc037fae46ffdcae87f928ab70423f1ce`.

Le correctif WebKit de `6b24a3c2` vérifie le recrutement sur vingt combinaisons navigateur, taille et langue. Run Pages `50200605566`. Le run précédent `50197580098` a été remplacé après avoir dépassé le temps réservé à ce scénario sous WebKit.

Prochaine action. Publier l’archive du sanctuaire sur `main`, vérifier la CI Pages et l’empreinte publique du moteur. Porter ensuite les autres règles classiques demandées. Côté commandant, il reste les statistiques et pouvoirs, le choix du type à l’embauche, les huttes, les pierres, les artefacts et la vérification des capacités. Côté compagnon, il reste les interactions entre effets et les scénarios de perte. Côté machines, il reste le retrait, les autres barèmes de l’option 55, les exemplaires multiples, les tentes qui lancent Guérison et la compétence fusionnée. L’économie reste à compléter avec la banque, l’hôtel de ville et les logements, l’autel, l’habitation mystérieuse et la guilde.

# Banque de prêts WoG

## Point du 18 décembre 2026

L’option 105 ajoute une banque dans le marché des villes du joueur. Elle prête de l’or ou des ressources et affiche le total à rembourser, majoré de 30 % avec arrondi inférieur de l’intérêt. Le plafond de départ est de 5 000 pièces d’or ou cinq unités d’une autre ressource. Il augmente avec la date selon le barème de la source. Une seule dette par joueur peut être ouverte. Chaque jour, la banque prélève jusqu’à la moitié de la ressource disponible, avec un plafond égal au restant dû. Le serveur vérifie le tour, la ville, le marché, la dette et le montant avant d’accorder un prêt.

La compilation WebAssembly incrémentale passe sans Docker sous garde-fou. Les 14 tests DOM passent et les trois modules d’interface atteignent 100 % de couverture en lignes, branches, fonctions et instructions. Dans Chromium, la banque est absente avec l’option désactivée. Avec l’option activée, le marché verse cinq bois, affiche une dette de six bois, bloque un deuxième prêt et rend de nouveau l’emprunt disponible après la déduction du deuxième jour. La sérialisation des options et les anciennes versions passent sous AddressSanitizer et UndefinedBehaviorSanitizer. La suite Node compte 993 réussites, 40 tests ignorés et aucun échec. Le lint complet et la vérification des 11 281 fichiers natifs du paquet passent.

Archive `outputs/vcmi-wasm-goonk-0.4.318-wog-loan-bank-engine.tar.gz`, SHA-256 `2e4432e32f0c33dc1c5b65399f0d1c01d522cca4a67c1e3a7437869d1289ca57`. Moteur `a69d3bfc5009a2e2f969ac1de35b54e3c5031879bca854f10de321fe1bb46689`.

Pages a publié le sanctuaire et son manifeste confirme le moteur `fb6a2e35669bf80eb029af744e69041dc037fae46ffdcae87f928ab70423f1ce`. Le run du moteur de soin `50205251618` a échoué au lint à cause d’une suppression d’alerte devenue inutile. L’entrée correspondant aux 29 anciens identifiants courts du scénario est retirée. Le dernier run connu avant la banque est `50206934767`.

Prochaine action. Publier le paquet et vérifier son empreinte sur Pages. Les [autres ports WoG classiques](SESSION-2026-12-18-sanctuaire-commandant.md) précèdent le reste des compétences secondaires.

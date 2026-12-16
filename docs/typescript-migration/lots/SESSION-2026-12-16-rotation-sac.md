# Session du 16 décembre 2026 · Rotation iPhone et sac du héros

Checkout isolé `codex/troop-detail-tabs` à partir de `67a5adcb`, dernier déploiement GitHub Pages réussi. Les positions des lots TypeScript sont conservées.

Le curseur de rang focalisé ne déclenche plus le mode de redimensionnement réservé aux champs de saisie. Les dimensions précédentes ne sont conservées pendant la saisie que si elles ont la même orientation. Lorsqu’une mesure CSS transitoire contredit le viewport et la disposition déjà alignés, elle ne remplace plus leurs dimensions.

Les actions de déplacement quittent la fiche dès que le transfert est confirmé. Annuler est réservé à un artefact porté. Une fois la réponse native reçue, seuls les contrôles valides de la nouvelle situation peuvent être rendus. Les cartes du sac dimensionnent leurs rangées d’après le nom complet et gardent l’illustration dans sa propre rangée.

Le contrôle natif du sac vers l’équipement passe sur WebKit en français et Chromium en anglais avec le moteur déjà compilé. Il vérifie la disparition du groupe d’actions après validation et l’application du bonus. Une simulation iPhone vérifie le passage portrait vers paysage puis le retour avec le curseur de rang focalisé. Les captures du sac, dont trois artefacts à noms longs, passent à 320, 360, 568 et 844 px sur les deux navigateurs.

La qualification a reproduit sur la version publiée un saut de hauteur du portrait lors de l’ouverture du volet d’améliorations à 320 px sur WebKit. En portrait, le volet plafonne maintenant sa hauteur d’après la zone visible et ne fait plus sauter la rangée du portrait. Le lint complet et la suite Node passent (977 réussites, 55 cas ignorés, zéro échec). Les 1 487 tests Vitest passent avec 100 % de couverture sur les 250 modules suivis. La rotation a aussi été rejouée au rang 10 dans les deux orientations.

Prochaine action : pousser les correctifs sur `origin/main` et suivre GitHub Pages. Le changement visuel prévu relève de `gameplay`.

## Reprise du recrutement et du Fortin

La salle reprend le titre et la fermeture dans le même en-tête, ainsi que l’apparence précédente de ses commandes. Les modales de recrutement groupé, de bilan et d’amélioration groupée sont conservées. Les contrôles historiques utilisent leurs preuves existantes. Les sources liées sont revenues strictement aux octets de `67a5adcb`. Le plafonnement du volet d’améliorations en portrait est défini dans la composition mobile.

Le Fortin retire les anciens raccourcis natifs pendant que sa propre modale est ouverte et les rétablit à sa fermeture. La colonne de droite partage la largeur du bandeau de ressources. En paysage, les troupes s’étendent du haut au bas de l’écran dans leur colonne. En portrait, la zone d’actions descend jusqu’au bord de la surface utile, qui tient déjà compte des marges iPhone.

Le scénario natif Fortin passe sur WebKit et Chromium aux largeurs 390, 568 et 844 px. Il couvre la rotation, les limites du volet, l’alignement du titre avec la colonne de ressources, l’absence des anciennes commandes, la sélection multiple et le débit des ressources. Le test natif d’amélioration groupée de l’armée passe également. La salle de recrutement et la fiche créature passent dans la matrice aux largeurs 320, 568 et 844 px. Les 21 tests ciblés Vitest et les 977 tests Node passent, avec 55 cas ignorés et aucun échec côté Node.

La vérification de la salle déclenche désormais le clic de fermeture après le contrôle du stock et vérifie la commande native. Les 15 tests ciblés passent et la couverture de `web/recruitment-families.mjs` est à 100 %.

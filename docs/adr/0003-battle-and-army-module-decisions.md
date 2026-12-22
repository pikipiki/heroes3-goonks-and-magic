# ADR 0003 : décisions reprises des commentaires, combat, sorts et armées

Statut : accepté, 22 décembre 2026. Texte repris des commentaires retirés lors du passage en TypeScript, sans changement de comportement. Les sources sont dans `src/browser/`.

## Combat

- `battle-action` : le moteur fournit les libellés et la légalité des actions, y compris les sorts de créature, les soins, les piles larges et les corps. Ne pas déduire une capacité du nom d’une créature et ne pas consommer le hasard du jeu pour prévisualiser les sorts des génies.
- `battle-autocombat` : la commande 44 fixe un état explicite ; la répéter ne peut pas couper le combat automatique. L’intention du joueur survit à une indisponibilité passagère du moteur et à un état périmé.
- `battle-scene` : l’image native n’est jamais tournée, aplatie ni reconstruite à partir des icônes d’unités.
- `mobile-layout` : `BATTLE_REGION` garde visibles la file d’initiative intégrée et toutes les lignes du champ de bataille.
- `battle-siege` : les fortifications restent droites sur le plateau reprojeté. Les états natifs des murs déterminent les brèches et les tours natives gardent l’identité de chaque ville. Un pont détruit ou abaissé repose au sol vers les assaillants (`y` croissant).
- `battle-guidance` : les cases atteignables viennent du moteur, qui tient compte du placement tactique, de la vitesse, des obstacles, des piles larges et des portes défendues. Le repère de la créature active reste à ses pieds, même quand la caméra cadre une autre cible.
- `battle-floor` : les marques au sol servent à choisir un ordre. Elles ne sont pas dessinées pendant l’animation ni en combat automatique.

## Sorts

- `spell-targeting` : annuler dans le combat natif, puis attendre l’état qui fait autorité. Ne jamais envoyer d’ordre de créature ou d’équipe tant que le moteur vise encore un sort.
- `spell-schools` : ordre des onglets mobiles : Tous, Air, Terre, Feu, Eau. Identifiants natifs : ANY = −1, AIR = 0, FIRE = 1, EARTH = 2, WATER = 3.
- `spell-scroll` : hors combat, le livre natif est paginé. Les pages sont réunies dans une seule liste ; la page native n’est rejointe qu’au lancement du sort.

## Armées et créatures

- `army-transfer` : un transfert groupé préserve la destination, fusionne les créatures identiques et laisse une créature au héros source quand tout le reste tient.
- `creature-combat-traits` et `creature-power` : les statistiques reçues contiennent déjà les bonus publiés par le moteur. Ne jamais appliquer deux fois `PRIMARY_SKILL`, `STACK_HEALTH`, `CREATURE_DAMAGE` ou un rang d’expérience.
- `creature-power` : mêmes facteurs et plafonds d’attaque et de défense que `DamageCalculator` de VCMI. Trois références évitent de traiter une attaque absolue comme un bonus universel. Lancer un sort consomme l’action : le meilleur lancer limité remplace des attaques. La vitesse ne sert qu’à départager.
- `creature-exchange-advisor` : trois cas dans l’ordre, fusion avec la même créature, emplacement libre, puis meilleur gain net parmi les sept piles. Dans un emplacement libre, la pile la plus faible reste montrée pour situer la nouvelle venue. `creature-team-compatibility` pèse le moral, la vitesse de la pile la plus lente et la présence de tireurs.
- `creature-preview-source` : la forteresse publie une seule image vivante pour la forme choisie. `previewKey` fait autorité ; les dimensions n’identifient pas une image vivante.
- `hero-transition` : une fenêtre native peut s’afficher avant que son état n’arrive. La vue mobile reste figée de la commande jusqu’à l’état et son canvas ; une commande refusée ou sans effet ne la bloque pas. Le recrutement ne publie que l’aperçu choisi ; les autres sont listés sans être envoyés dans l’atlas.

Les autres commentaires retirés décrivaient seulement le dessin ou l’étape qui suivait.

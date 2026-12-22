# Cumul des panneaux G4

Cette branche assemble quatre lots qualifiés séparément sur main après le rail, avec la vue stratégique `f45adbe3` incluse. Chaque lot est repris par son delta exact, sans conflit.

| Lot | Révision | Preuves |
| --- | --- | --- |
| Échange de héros | `0d77e48b` | [50962862590](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50962862590), couverture exacte et 152 comparaisons à zéro pixel |
| Calendrier du rail | `0d172072` | [50964988098](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50964988098), couverture exacte, 16 comparaisons à zéro pixel et reçu natif source127 |
| Menu du jeu | `492a4c44` | [50965441928](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50965441928) pour la couverture, [50964003283](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50964003283) pour 112 comparaisons à zéro pixel. Témoin natif attendu au run [50966260230](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50966260230) |
| Défilement de la liste de héros | `53f0b923` | [50955365039](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50955365039) pour la couverture, [50956726342](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50956726342) pour 32 comparaisons à zéro pixel |

**Lien historique du défilement.** `web/mobile-upgrade.css` figure dans `recruitCloseDuplicateRevalidation.servedStyles` des rapports town-banners et rogue-ambush. Ce champ consigne les styles servis lors d’un contrôle passé et aucun test ne le compare aux sources courantes. Les liaisons vérifiées par `assertNativeSourceBindings` ne contiennent pas cette feuille. Le lot change une seule règle, propre à l’emplacement des flèches de défilement, sans sélecteur du recrutement. Les rapports historiques restent intacts et aucun témoin natif n’est rejoué pour ce lien. Les tests town-banners et rogue-ambush passent sur l’assemblage.

`tools/migration-harness/reconcile-common-coverage.py` reprend le contrôle du cumul précédent et reçoit sa politique en argument. Il remplace cinq cartes sur 330 et conserve les 325 autres. Le second job rejoue les suites Node et Vitest complètes ainsi que le lint sur l’assemblage.

Reste à faire. Lire ces deux jobs et le témoin natif du menu. Après la publication de la vue stratégique, reporter ce contenu sur main avec le reçu commun et vérifier Pages.

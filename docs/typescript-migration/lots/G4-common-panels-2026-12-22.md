# Cumul des panneaux G4

Cette branche assemble quatre lots qualifiés séparément sur main après le rail, avec la vue stratégique `f45adbe3` incluse. Chaque lot est repris par son delta exact, sans conflit.

| Lot | Révision | Preuves |
| --- | --- | --- |
| Échange de héros | `0d77e48b` | [50962862590](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50962862590), couverture exacte et 152 comparaisons à zéro pixel |
| Calendrier du rail | `0d172072` | [50964988098](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50964988098), couverture exacte, 16 comparaisons à zéro pixel et reçu natif source127 |
| Menu du jeu | `492a4c44` | [50965441928](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50965441928) pour la couverture, [50964003283](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50964003283) pour 112 comparaisons à zéro pixel. Témoin natif attendu au run [50966898150](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50966898150) |
| Défilement de la liste de héros | `53f0b923` | [50955365039](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50955365039) pour la couverture, [50956726342](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50956726342) pour 32 comparaisons à zéro pixel |

**Lien historique du défilement.** `web/mobile-upgrade.css` figure dans `recruitCloseDuplicateRevalidation.servedStyles` des rapports town-banners et rogue-ambush. Ce champ consigne les styles servis lors d’un contrôle passé et aucun test ne le compare aux sources courantes. Les liaisons vérifiées par `assertNativeSourceBindings` ne contiennent pas cette feuille. Le lot change une seule règle, propre à l’emplacement des flèches de défilement, sans sélecteur du recrutement. Les rapports historiques restent intacts et aucun témoin natif n’est rejoué pour ce lien. Les tests town-banners et rogue-ambush passent sur l’assemblage.

`tools/migration-harness/reconcile-common-coverage.py` reprend le contrôle du cumul précédent et reçoit sa politique en argument. Il remplace cinq cartes sur 330 et conserve les 325 autres. Le second job rejoue les suites Node et Vitest complètes ainsi que le lint sur l’assemblage.

Reste à faire. Lire ces deux jobs et le témoin natif du menu. Après la publication de la vue stratégique, reporter ce contenu sur main avec le reçu commun et vérifier Pages.

## Fixtures de combat

Le [premier passage](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50966655147) a validé la couverture recomposée des 330 modules, puis 37 tests Vitest et un fichier ont échoué. La cause vient du lot de la vue stratégique seul, reproduite sur `f45adbe3`. Son canvas n’est plus monté hors combat et les fixtures le cherchaient avant l’entrée en combat.

La fixture prépare maintenant la surface après le montage. Les deux parcours directs vérifient sa présence en combat et son retrait à la sortie, à la place de l’attribut `hidden`. Aucun fichier applicatif n’a changé. Les 26 fichiers de combat passent localement avec 88 tests. La vue stratégique ne doit pas être promue sans ces fixtures.

Le [deuxième passage](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50968465869) a réussi toutes les suites avec ces fixtures. Sa réconciliation a refusé les quatre fichiers de tests, absents de la liste exacte des changements admis. La liste les nomme maintenant, avec le CSS du rail corrigé repris de main `04b25c08`.

Le CSS du rail et le module d’achat ont chacun leur attestation du source 127, obtenue séparément. Le workflow rejoue ce témoin sur les sources assemblées et produit l’attestation unique à enregistrer avant publication.

La [qualification finale](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50972065635) porte sur `decdd592`. La couverture des 330 modules, les suites complètes et le rejeu natif du source 127 sont verts. Le reçu de couverture et l’attestation unique sont enregistrés. La porte de `pages.yml` vise cette révision. Les workflows de qualification restent sur leur branche.

Après le push de `aa9aa703`, la famille `battle-inspection` a échoué deux fois sous WebKit en tablette 820. Une [répétition croisée](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50979053701) montre que le gel ne vient pas du lot. Il survient dans 4 captures sur 300 avec les panneaux et dans 8 sur 260 avec la version déjà en ligne, `37728bb3`. La cause du gel reste à chercher.

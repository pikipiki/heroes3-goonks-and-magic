# Qualification G2/G4 — rapprochement des preuves (20 décembre 2026)

SHA main `e04a46e8b5d590566922052f26256538948a45c0` · [run 50638115226](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226) : six suites, paquet, déploiement et checksums publics réussis. 40 sources/documentations/imports des matrices vérifiés par empreinte de blob Git contre l’arbre de ce SHA. Métadonnées et lignes pertinentes de logs seulement ; aucune image téléchargée ni test lourd local.

## G2 — preuves renforcées mais porte ouverte

Les logs CI associent à chaque commande de matrice sa sortie et son artefact : **26/26 suites** ont comparé **4,680 captures candidates nouvelles, 0 différences**. Les lignes `Every screen is captured` excluent une simple recopie des captures candidates ; les références attendues sont réutilisées. Chaque nombre mesuré correspond au produit des identifiants extraits, 2 moteurs, 2 langues et 8 formats téléphone/tablette (plus 2 formats bureau pour la page dédiée). Les autres comparateurs et tests empaquetés ont des étapes vertes et des artefacts non expirés, sans mesure de nombre par capture dans notre relevé. Ne pas additionner les trois comparaisons synthétiques des tests unitaires qualité aux captures de production.

| Suite | Captures nouvelles | Différences | Artefact |
|---|---:|---:|---|
| `construction` | 224 | 0 | [town-construction-visual-comparison](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226/artifacts/17371561419) |
| `campaigns` | 224 | 0 | [campaign-visual-comparison](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226/artifacts/17371561996) |
| `campaign-dialogs` | 96 | 0 | [campaign-dialog-forms-visual-comparison](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226/artifacts/17371319003) |
| `campaign-media` | 128 | 0 | [campaign-media-visual-comparison](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226/artifacts/17371812129) |
| `mage-guild` | 96 | 0 | [spell-library-and-progression-visual-comparisons](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226/artifacts/17371099723) |
| `progression` | 96 | 0 | [spell-library-and-progression-visual-comparisons](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226/artifacts/17371099723) |
| `mithril-prices` | 64 | 0 | [spell-library-and-progression-visual-comparisons](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226/artifacts/17371099723) |
| `tavern` | 96 | 0 | [tavern-visual-comparison](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226/artifacts/17371738558) |
| `market` | 128 | 0 | [trade-and-battle-result-comparisons](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226/artifacts/17371380741) |
| `battle-results` | 64 | 0 | [trade-and-battle-result-comparisons](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226/artifacts/17371380741) |
| `spellbook-states` | 96 | 0 | [spellbook-states-visual-comparison](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226/artifacts/17371386905) |
| `troop-management` | 160 | 0 | [troop-management-visual-comparison](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226/artifacts/17371312771) |
| `troop-equipment` | 96 | 0 | [troop-equipment-visual-comparison](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226/artifacts/17371318239) |
| `commander-level` | 64 | 0 | [commander-level-visual-comparison](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226/artifacts/17372130126) |
| `hosted-flow` | 288 | 0 | [hosted-flow-visual-comparison](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226/artifacts/17371651106) |
| `hosted-delete` | 64 | 0 | [hosted-delete-visual-comparison](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226/artifacts/17372016448) |
| `hosted-alerts` | 64 | 0 | [hosted-alerts-visual-comparison](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226/artifacts/17371638044) |
| `gameplay` | 1864 | 0 | [game-menu-visual-comparison](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226/artifacts/17371228698) |
| `battle-camera` | 32 | 0 | [battle-camera-visual-comparison](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226/artifacts/17372137638) |
| `battle-inspection` | 128 | 0 | [battle-inspection-visual-comparison](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226/artifacts/17372241574) |
| `henchman` | 160 | 0 | [henchman-visual-comparison](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226/artifacts/17371461136) |
| `adventure-loading` | 64 | 0 | [adventure-loading-visual-comparison](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226/artifacts/17371765884) |
| `menu-launch` | 64 | 0 | [adventure-loading-visual-comparison](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226/artifacts/17371765884) |
| `hero-exchange-split` | 128 | 0 | [hero-exchange-split-visual-comparison](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226/artifacts/17370564949) |
| `online-login` | 96 | 0 | [online-login-visual-comparison](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226/artifacts/17372177368) |
| `online-notices` | 96 | 0 | [online-notices-visual-comparison](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50638115226/artifacts/17372121844) |

**37 entrées** sur 58 ont au moins un identifiant d’état exact ; 53/58 ont un lien exact, soit vers un état, soit vers un nom de suite, soit vers une commande de test CI. Ces trois catégories ne sont pas équivalentes. Cinq entrées n’ont aucun lien exact dans le tableau P01-03 et les commandes directes de ce workflow : `town-portrait`, `loading`, `wog-options`, `material-select`, `resources`. Cela ne prouve pas l’absence de tests indirects. Le catalogue a 185 variantes : aucune fermeture automatique d’une variante à partir d’un nom de suite ni d’un audit source ; les **58 vérifications distinctes** documentées restent à examiner. Détail complet avec 185 variantes, identifiants, fichiers, étapes et artefacts dans `g2-reconciliation.json`.

### Rapprochement par entrée

| ID catalogue | ID exacts de matrice | Suites seules et/ou commandes directes | Vérification encore distincte (P01-03) |
|---|---|---|---|
| `mobile` | `home`, `connecting`, `setup`, `load`, `campaigns`, `map`, `battle`, `hall` | `battle-camera`, `battle-inspection`, `construction` | Sélecteurs de héros et de villes sur la carte, choix de cible de combat, états vides et reprise |
| `game-menu` | `hosted-home`, `settings`, `cheats`, `storage`, `storage-blocked` | `menu-launch` | Relier la confirmation de départ et les états audio à des captures bloquantes |
| `hosted-match-create` | — | `hosted-flow`, `hosted-delete` | Confirmer les états de reprise et les erreurs du catalogue en CI |
| `online-lobby` | `online-browser`, `online-create`, `online-preview`, `online-match`, `online-invite`, `online-scenario` | `online-notices` | Rejeu Linux des notices et parcours natif d'invitation |
| `online-login` | `login` | `online-login` | Confirmer la comparaison Linux du complément |
| `lobby-choices` | `setup`, `online-scenario` | `hosted-flow` | Menus ouverts de carte, faction et difficulté au-delà des captures du réglage fermé |
| `campaign-setup` | `campaign`, `campaigns` | `campaign-media` | Rejeu Linux de la fermeture et du canvas après le démontage |
| `hero-equipment` | `hero-army`, `hero-worn`, `hero-backpack`, `hero-skills`, `tavern` | `henchman` | Relier la consultation intégrale du héros à recruter à ses preuves natives |
| `hero-exchange` | `exchange` | `hero-exchange-split` | Confirmer la couverture automatique de l'échange d'artefacts et du refus |
| `creature-presentation` | `creature`, `creature-upgrades`, `recruit`, `recruit-single` | `adibou-native-e2e.mjs` | Lier les aperçus animés et les sources entre le Hall, la carte et la fenêtre native |
| `town-services` | `blacksmith`, `thieves-rankings`, `thieves-profiles`, `thieves-radar` | — | Vérifier les états indisponibles des services avec le moteur |
| `thieves-guild-view` | `thieves-rankings`, `thieves-profiles`, `thieves-radar`, `thieves-radar-limited` | — | Confirmer en CI le démontage du radar limité et relier les profils inconnus au rapport bloquant |
| `town-building-menu` | — | `construction` | Maintenir le rejeu de paiement empaqueté |
| `army-upgrades` | — | `compare-army-upgrade-quotes.mjs`, `army-upgrades-native-e2e.mjs` | Confirmer les motifs d'indisponibilité et le retour du focus sur Linux |
| `army-panel` | `town-army-garrison`, `town-army-visitor`, `town-army-split` | `town-army-transfer-packaged-e2e.mjs` | Confirmer le rejeu Linux de la scission à 1180 × 820 |
| `troop-actions` | — | `troop-management` | Confirmer le passage Linux des actions de retrait et dépôt |
| `troop-deployment` | — | `troop-management`, `troop-deployment-native-e2e.mjs` | Confirmer le passage Linux du cas sans case libre et du focus au retour |
| `troop-equipment` | — | `troop-equipment`, `troop-equipment-native-e2e.mjs` | Confirmer le parcours Linux dans les deux navigateurs |
| `mithril-enhancements` | `mithril` | — | Rattacher la liste de prix à une comparaison bloquante |
| `dialog-presentation` | `message`, `reward`, `commander`, `campaigns` | `commander-level`, `campaign-media` | Rattacher les formulaires ERM texte, nombre et choix à des captures bloquantes |
| `progression-choices` | `progression-tower`, `progression-family`, `progression-banners` | — | Rejeu Linux et parcours natif complet de l’atelier des bannières |
| `commander-tree` | `commander-tree` | `commander-level` | Lier l'aperçu de spécialisation et la sélection de compétence |
| `spellbook` | `spellbook-combat`, `spellbook-adventure`, `spellbook-readonly`, `spellbook-unavailable`, `spellbook-missing-icon`, `spellbook-reuse-confirmed` | `hero-spellbook-native-e2e.mjs` | Confirmer en CI la comparaison des trois états, dont le nom du sort entier à 568 × 280 |
| `mage-guild` | `mage-guild`, `mage-guild-sealed-level`, `mage-guild-research`, `mage-guild-missing-icon` | — | Rejeu Linux du complément et comparaison d’un résultat de recherche vide |
| `marketplace` | `market`, `market-shortage`, `market-pending`, `market-confirmed`, `market-unconfirmed` | — | Rejeu Linux du complément |
| `mobile-tavern` | `tavern` | — | Confirmer le passage Linux des trois variantes |
| `town-portrait` | — | — | Lier les preuves par faction, les cadrages des deux orientations et le sous-titre au rapport bloquant |
| `town-recruitment` | `hall` | — | Comparer en CI le fort classique adapté, distinct du Hall |
| `recruitment-families` | `hall`, `recruit` | `adibou-native-e2e.mjs` | Rattacher à la matrice le verrouillage, le stock nul et les rangs animés |
| `weekly-recruits` | `weekly-roster-map`, `weekly-roster-town` | — | Confirmer le passage CI de l'attente de géométrie WebKit |
| `storage-page` | `storage`, `storage-blocked` | — | Captures autonomes d'aide, de progression et d'erreur |
| `session-recovery` | — | `compare-session-recovery.mjs`, `session-recovery-e2e.mjs` | Passage Linux du paquet froid et vérification de reprise sur les deux moteurs de navigateur |
| `boot-screen` | — | `compare-temporary-boot.mjs` | Confirmer les quatre états du paquet sur la révision publiée |
| `loading` | — | — | Lier interruption, relance et fin du chargement à des captures comparées |
| `campaign-media` | — | `campaign-media` | Confirmer le même résultat après démontage du panneau de campagne |
| `game-calendar` | `weekly-roster-map`, `weekly-roster-town` | — | Rattacher date et ressources à leurs assertions dans les cas de grands soldes |
| `hosted-turn-notifications` | — | `hosted-alerts` | Confirmer le dernier rejeu Linux des alertes et de la partie enregistrée |
| `wog-options` | — | — | Figer des captures de la page, des choix et de la confirmation du moteur |
| `lobby-options` | `setup` | — | Capturer le détail des options et la validation de la nouvelle carte |
| `scenario-filters` | — | `online-notices`, `hosted-flow` | Qualifier par cas les filtres solo et les critères multi-joueurs |
| `hosted-castles` | `online-scenario` | `hosted-flow` | Confirmer le changement de faction, la liste vide et le retour sur la même partie |
| `hosted-code-copy` | — | `hosted-flow` | Associer les captures des deux résultats de la copie du code |
| `material-select` | — | — | Comparer menu ouvert, champ en lecture seule et focus clavier |
| `campaign-dialog-form` | — | `campaign-media` | Saisies texte, nombre et choix dans la comparaison bloquante |
| `battle-dual-view` | `battle` | `battle-camera` | Confirmer le passage natif de la bascule après retour d'un dialogue |
| `battle-controls` | `battle` | `battle-inspection` | Rattacher le refus ou l'annulation d'une cible à un état comparé |
| `battle-vertical` | — | `battle-camera` | Confirmer les résultats moteur sur Linux |
| `image-outline` | `creature`, `recruit` | — | Borner une comparaison du contour seul avec une pose déterministe |
| `resources` | — | — | Vérifier les grands montants sur un scénario dédié indépendant du panneau des recrues |
| `henchman-sheet` | — | `henchman` | Confirmer progression et équipement en CI |
| `battle-inspection` | — | `battle-inspection` | Confirmer le passage des mêmes scénarios sur Linux |
| `high-score-presentation` | `campaigns` | — | Confirmer le parcours natif de saisie et de validation du nom |
| `scenario-details` | `setup`, `online-scenario` | — | Comparer détail de carte, données indisponibles et retour au choix |
| `recruitment-summary` | `recruit`, `recruit-single`, `hall` | — | Relier la capture hors stock et le coût avec ressource rare |
| `hosting-index` | `hosted-home` | `hosted-flow` | Confirmer les petites dimensions portrait et paysage sur le paquet public |
| `storage` | `storage`, `storage-blocked` | — | Comparaison autonome aux deux orientations sur un téléphone |
| `battle-result` | `battle-result`, `battle-result-defeat`, `battle-result-no-losses` | — | Rejeu Linux du complément |
| `cave-builder` | `builder` | `construction` | Captures des six actions distinctes et du retour après un refus |

## G4 — registre de dette et cliquet

Le fichier de suppressions a le même blob Git `c89dde2d2c4b46e78bd9b550f81a71b9e4a1b3a1` sur main, pnpm `4d6057942eeb981a5ef4557522b008aea5e9792f` et contrôle `4f9905bb6b13eb0373513a4b8813dd3b221ff004` ; aucune augmentation ou réduction des suppressions à ces SHA. Main `check:dom` est vert. Reste **93 diagnostics** (91 natifs, 2 balisages), 22 fichiers, 24 couples règle/fichier. Le JSON `g4-register.json` lie chaque chemin, blob, règle, nombre et zone du registre P01-05.

| Zone documentaire | Fichiers | Diagnostics |
|---|---:|---:|
| Combat | 3 | 34 |
| Fiches et dialogues | 4 | 17 |
| Serveur dédié | 2 | 12 |
| Formulaires et menus | 4 | 11 |
| Carte et ville | 5 | 10 |
| Composition partagée | 4 | 9 |

Le plus gros fichier représente 27 diagnostics ; pour limiter la contention et les jetons, choisir un propriétaire unique pour ce fichier, puis lots disjoints. Les autres propriétaires peuvent traiter des fichiers isolés. Avant traitement : rattacher diagnostics exacts à des hypothèses et des tests de caractérisation, identifier le propriétaire React/impératif/natif, exclure toute mutation manuelle d’un nœud React. Les deux frontières natives déjà caractérisées sont conservées et revues séparément ; aucune exemption globale. Ne pas réduire un compteur sans réexécution du lint et preuve d’absence de régression.

### Modèles génériques de caractérisation du cycle de vie

1. Ouvrir un panneau via son contrôle public, conserver sa référence DOM, fermer via action accessible ; attendre une assertion réessayée de retrait de la référence et absence des nœuds inactifs, pas uniquement leur invisibilité. Vérifier retour du focus au déclencheur et réouverture depuis les mêmes données publiques. Utiliser `userEvent`, requêtes par rôle, `await waitFor(() => expect(panel).not.toBeInTheDocument())` ; pour un test Playwright `await expect(dialog).toHaveCount(0)`. Si fermeture animée, attendre l’événement observé ou l’assertion, pas une durée arbitraire.
2. Déclencher une requête contrôlable par fixture (promesse différée), fermer, puis résoudre ou rejeter la requête ; les notifications tardives ne remontent pas le panneau, aucun écouteur supplémentaire, aucun brouillon perdu lorsque le contrat demande sa conservation. Vérifier le nombre de commandes observables après plusieurs cycles.
3. Frontière native : conserver l’identité du nœud uniquement s’il existe un contrat d’ownership explicite (canvas/adaptateur par exemple), tester focus/accessibilité pendant le montage puis l’absence du propriétaire adaptateur après démontage. Pas de suppression du DOM React hors React, pas de test `evaluate` ni abstraction d’attente fixe. Le test doit démontrer l’invariant avant puis après modification.

### Priorité des prochaines étapes

A. Compléter uniquement les liens catalogue/scénario/variant qui peuvent être prouvés par les assertions existantes. Ajouter un nouveau scénario générique seulement pour une variante actuellement non prouvée, avec capture déterministe et contrôle interactif. Les preuves existantes ne demandent pas de relance. B. Verrouiller le registre G4 par les couples chemin/règle réellement mesurés et traiter un propriétaire à la fois. C. Relancer sur la CI distante du SHA retenu, aucune montée de dette, vérifier les nouvelles captures et le cycle de vie. D. Ne pas marquer G2/G4 fermées avant l’inventaire d’états/besoins et les preuves de démontage ; P02 reste bloquée même si les étapes CI courantes sont vertes.

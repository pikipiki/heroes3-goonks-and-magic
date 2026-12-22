# Anciens parcours navigateur remis en état, 22 décembre 2026

Branche `quality/agent-journeys-20261222`. Chaque parcours est relancé tel quel, comparé à l’historique de l’écran, puis réécrit avec des rôles et des noms accessibles. Aucun de ces parcours ne tourne dans la CI : ils se lancent à la main.

`work/browser-tests/simulated-engine.mjs` remplace le moteur dans les parcours qui n’en ont pas besoin. Il sert la page réelle, envoie les états par un canal WebSocket simulé et reçoit les appels du moteur dans l’ordre. Chaque état attend deux images dessinées. Un appel en trop, un appel faux ou une erreur de page fait échouer le parcours. Le module signale aussi les éléments surveillés que l’écran a remplacés.

## État

| Parcours | État | Défaut d’écran trouvé |
| --- | --- | --- |
| `recruitment-view-e2e.mjs` | Réécrit, trois passages verts de suite en Chromium et WebKit | Oui, corrigé |
| `setup-choice-fields-e2e.mjs` | Réécrit, trois passages verts de suite en Chromium et WebKit | Oui, corrigé |
| `mobile-upgrade-e2e.mjs` | Réécrit, trois passages verts de suite en Chromium et WebKit | Non |
| `contextual-battle-e2e.mjs` | Réécrit sur le vrai moteur, trois passages verts de suite en Chromium et WebKit | Oui, corrigé |
| `mobile-services-native-e2e.mjs` | Réécrit sur le vrai moteur, trois passages verts de suite en Chromium et WebKit | Oui, corrigé |
| `general-review-native-e2e.mjs` | Réécrit sur le vrai moteur, trois passages verts de suite en Chromium et WebKit | Non |

## Recrutement

**Échec d’origine** : `Animation and description columns have equal width`, premier format paysage.

**Attente périmée** : l’animation prend 30 % de la largeur, 350 px au plus (`web/recruitment-view.css`). La fiche [P01-03](P01-03.md) et `docs/ui-audit/dialog-adoption.md` décrivent cet agrandissement voulu.

**Défaut corrigé** : à 716 × 279 et 568 × 280, le motif d’un achat impossible passait sous les boutons. Le curseur désactivé mesure maintenant 28 px de haut sur ces écrans. L’achat possible ne change pas. C’est un changement visuel voulu.

| Ancienne assertion | Remplaçante |
| --- | --- |
| Ni croix ni bouton d’information, quatre évolutions | Aucun bouton de fermeture, trois actions, quatre évolutions par rôle |
| Évolution touchable, nom entier dans sa carte | Même mesure sur le bouton et sur le texte affiché |
| Colonnes de même largeur | Animation à 30 % de l’écran, 350 px au plus, à 2 px près |
| Ordre évolutions, animation, description | Conservé, avec les statistiques au-dessus de la description |
| Images des ressources du total | Images nommées « Gems » et « Gold » |
| Colonne d’achat sans défilement | Titre, quantité et total entiers entre les ressources et les actions |
| Repère des recrues visible, semaine suivante masquée | « Recruits » et « 7d » visibles sur les six formats, aucune mention de la semaine suivante |
| Le nom le plus long ne déplace rien | Conservé, à 1 px près |
| Police d’au moins 16 px, sans points de suspension | Hauteur des lettres mesurée sur l’image, dernier mot du nom comparé au dessin |
| Animation, titre, évolutions et quantité conservés | Observateur d’éléments remplacés |
| La longue description défile sans rien déplacer | Conservé, avec la molette |
| « Tout » envoie 31 et 12, « Retour » envoie 33 | Appels complets vérifiés dans l’ordre |
| Une et trois formes, dégâts « 35–40 » sur une ligne | Conservé |
| Achat impossible, total et motif entiers | Conservé, avec les deux motifs et les boutons désactivés |

**Contre-épreuves**, chacune fait échouer le parcours : correction du motif retirée, titre tronqué, titre réduit à 12 px, titre remplacé à chaque état, animation à 24 %, commande envoyée deux fois.

## Options de partie

**Échec d’origine** : `All radio icons use the same loaded frame`, icône de difficulté de 50 × 24 px à 320 px de large au lieu de 60 × 24.

**Attente périmée** : la difficulté est passée de deux colonnes à des colonnes étroites le 4 décembre (`2ac29f6b`, `6bb4a46b`). L’icône se réduit pour rester dans sa tuile. Elle garde 60 px dès que la place suffit.

**Défaut corrigé** : à 320 px, le mot « Moyenne » dépassait sa tuile de 3 px de chaque côté dans « Taille de la carte ». Les tuiles de ce groupe mesurent maintenant au moins 68 px. À 320 px, la quatrième passe donc à la ligne. C’est un changement visuel voulu.

| Ancienne assertion | Remplaçante |
| --- | --- |
| Vrai groupe de boutons radio MUI, aucun bouton de tuile | Groupe et boutons radio trouvés par rôle et nom, aucun bouton dans le groupe |
| Sélection visible avant la réponse du moteur | Conservé |
| Choix gardé quand le moteur renvoie un ancien état | Conservé |
| Un seul appel par choix, bon numéro | Appel complet vérifié dans l’ordre, puis silence |
| Même champ après la réponse du moteur | Observateur d’éléments remplacés |
| Position, taille et défilement stables | Boîtes du groupe, des boutons, des icônes et des textes, à 1 px près |
| Icônes chargées, 60 × 24 px | Icônes dessinées, 24 px de haut, même largeur dans le groupe, 60 px au plus et 60 px exactement dès 700 px de large |
| Aucune | Chaque texte reste dans sa tuile et dans le groupe |
| Règles WoG en vrais groupes radio | « Commandants » trouvé par rôle, choix envoyé avec 109 |
| Flèche du clavier, un appel 25 avec la valeur 2 | Conservé |

**Contre-épreuves**, chacune fait échouer le parcours : correction des tuiles retirée, icônes invisibles, tuile choisie plus haute, revenu envoyé deux fois, choix perdu en attendant le moteur.

## Carte, ville et combat sur téléphone

**Échec d’origine** : `locator.tap: Timeout 30000ms exceeded`, en attente de `[data-ui=army]`, avec un serveur du dépôt sur le port attendu.

**Attentes périmées**, avec le commit qui change l’écran :

- « Troupes » ouvre la fiche du héros dans le jeu au lieu d’une feuille locale (`f586b50a`, 12 novembre).
- La bande de recrutement de la ville a disparu au profit de « Plus » (`f1a5753b`, 11 novembre).
- La double vue du combat ne sert plus qu’en portrait (`81b1957e`, 8 novembre).
- « Magie » est passée dans « Plus » avec les actions contextuelles (`c473ab24`, 12 novembre).
- Les écoles de magie sont une liste déroulante (`71e91b21`, 19 novembre).
- Un sort demande une confirmation par défaut (`2efab0b5`, 17 novembre).

| Ancienne assertion | Remplaçante |
| --- | --- |
| Page en anglais, « New adventure » | Conservé |
| Calendrier visible sur la carte | Conservé, par son nom accessible |
| Portrait de troupe peint dans la feuille d’armée | Portrait « Gnoll » de la fiche du héros, plus de 200 couleurs dessinées |
| « Fin du tour » envoie 3, « Villes » envoie 5 | Appels complets vérifiés dans l’ordre, avec 55 pour « Troupes » et 63 pour sa fermeture |
| Trois boutons de recrutement, aucun par niveau | Trois actions, salle de recrutement dans « Plus », aucune entrée par niveau |
| Ville sur toute la largeur en paysage | Ville sur toute la hauteur, colonne d’actions accolée, bord droit atteint |
| Double vue en paysage, vue d’ensemble à gauche | Double vue en portrait, vue d’ensemble au-dessus ; vue unique en paysage |
| Pas de bouton de déplacement en combat | « Move » désactivé sans cible |
| Bouton de vue d’au moins 110 px | Conservé, avec les appels 95 de la vue verticale |
| Texte du calendrier dans son cadre | Conservé, sur la ville en paysage |
| Magie envoie 14, aucune feuille ouverte | Conservé, depuis « Plus » |
| Cinq écoles visibles à l’écran | Conservé, dans la liste ouverte |
| Un appui sur le sort envoie 49 | Premier appui sans appel, puis « Choose target » envoie 49 |
| Tout recruter demande une confirmation, puis envoie 53 | Conservé, sans appel avant la confirmation |
| Douze allers-retours, une seule quantité, aucune image restante | Vérifié à chaque aller-retour |
| Langue changée puis rétablie, confirmation de nouvelle partie conservée | Conservé |
| Passage direct de la confirmation aux réglages | Remplacé par la fermeture : ce bouton n’existe plus dans la confirmation |

**Contre-épreuves**, chacune fait échouer le parcours : portrait absent, bouton de vue étroit, calendrier hors de la colonne, magie envoyée deux fois, achat envoyé deux fois.

## Vrai moteur

`work/browser-tests/native-game.mjs` ouvre le jeu construit, y dépose une carte d’essai et suit les états et les appels du moteur par le même canal simulé. `native-battle-steps.mjs` contient les gestes communs : partie lancée depuis les menus, rencontre de la garde, fin de tour. La rencontre du combat reste préparée par des commandes techniques du moteur. `GOONK_TEST_ORIGIN` donne l’adresse du jeu servi.

## Combat contextuel

**Échec d’origine** : `3 !== 5`, nombre de boutons d’action.

**Attentes périmées** : le combat garde trois actions, et « Magie », « Cibles », « Attendre » et « Inspecter » passent dans « Plus » (`c473ab24`, 12 novembre). Le choix d’une cible se fait dans une liste numérotée. « Annuler le sort » remplace l’action principale pendant une visée (`a204d61f`, 4 novembre).

**Défaut corrigé** : l’interface anglaise affichait « Tir · » et « Attaque · » en français au-dessus du combat. Les deux libellés sont ajoutés au dictionnaire.

**Constats non corrigés** :

- L’étiquette « Tir » sert aussi pour un allié ou une créature sans tir, dès que la cible est à plus de 65 px (`web/battle-director.mjs`). Des tests attendent ce libellé.
- Dans la liste des alliés, la carte « Target » lance le sort dès que l’allié peut le recevoir. Seule la liste annonce « + Heal / Buff », la carte ne nomme pas le sort.

| Ancienne assertion | Remplaçante |
| --- | --- |
| Cinq boutons sur deux rangs, en portrait et en paysage | Trois boutons de 44 px au moins, sur un rang, entiers et séparés, puis quatre entrées dans « Plus » |
| Libellé et état de l’action pour chaque unité | Chaque ennemi choisi donne « Attack » actif, chaque allié indemne donne « Cast Resurrection » désactivé, comparé aux cases du moteur |
| « Magic » quitte la visée sans dépenser de mana | Conservé, avec le même tour |
| Aucun bouton « Cancel spell » | « Cancel spell » quitte aussi la visée sans mana, puis disparaît |
| L’attaque passe à une autre troupe | Attaque depuis la liste, cible blessée ou détruite, tour suivant attendu même si le moral redonne la main |
| Sort allié exécuté si une cible existe | Toujours exécuté : l’Archange blessé est soigné et le commandant dépense un lancer |

**Contre-épreuves**, chacune fait échouer le parcours : action alliée toujours active, nom du sort perdu, boutons de 30 px, « Magie » qui n’annule plus, ordre de combat jamais envoyé.

## Services de la ville

**Échec d’origine** : délai dépassé en attente de `[data-ui=town-fort]`, bouton invisible.

**Attentes périmées** : la salle de recrutement, la taverne et la forge sont dans « Plus » (`f1a5753b`, 11 novembre). « Retour » a disparu de la forge et de la guilde, la croix les ferme (fiche G4, « Un seul bouton de fermeture », et `AGENTS.md`). Le soin sans blessé n’a plus de bouton actif : l’action reste désactivée.

**Défaut corrigé** : en paysage jusqu’à 924 px de large, la barre des ressources de la salle de recrutement couvrait le nombre de créatures disponibles, « 14 available » par exemple. La barre avait été élargie à 268 px (`33f52a40`, 22 décembre) sans sa colonne. La colonne suit maintenant la même largeur. C’est un changement visuel voulu.

| Ancienne assertion | Remplaçante |
| --- | --- |
| Prévision des recrues sans quitter la carte | Conservé, « +14 » lu sur la ligne des piquiers |
| Portrait jamais vide pendant 24 lectures | Conservé sur l’image affichée, prairie et uniforme bleu présents à chaque lecture, animation visible |
| Aucune | Nombre de créatures disponibles lisible dans la salle |
| Forge à 2 500, retour en ville | Conservé, avec une seule croix et aucun « Back » |
| Achat de 2 500 pièces d’or exactement | Conservé, avec un seul appel au moteur |
| Neuf classements à la guilde des voleurs | Conservé, dans le tableau nommé et dans l’état du moteur |
| Bâtiment construit, contour rouge | Hôtel de ville construit par un seul appel, aucun rouge avant, contour après |
| Soin sans blessé : message, tour et lancers intacts | Conservé avec la commande technique ; à l’écran, « Cast Cure » désactivé pour chaque allié |
| Liste des cibles en 390 × 740 | Chaque allié choisi, liste refermée, tour intact |

**Contre-épreuves**, chacune fait échouer le parcours : colonne de la salle non élargie, contour rouge absent, achat envoyé deux fois, classement incomplet, portrait vide par moments, soin toujours proposé.

## Revue générale

**Échec d’origine** : délai dépassé en attente de `[data-ui=town-blacksmith]`, bouton invisible.

**Attentes périmées** : la forge est dans « Plus » (`f1a5753b`, 11 novembre) et la croix remplace « Retour » (fiche G4 et `AGENTS.md`).

| Ancienne assertion | Remplaçante |
| --- | --- |
| Boutons « Retour » entiers, 70 px de large | Tous les boutons d’action de la ville et tous ceux de la forge et du résultat : entiers, 44 px au moins, sans chevauchement |
| Trois formats : 390 × 740, 740 × 320, 1024 × 768 | Conservé pour la ville, la forge, la baliste possédée et le résultat |
| Achat possible, puis « already owns » | Conservé, avec un seul appel et l’achat désactivé ensuite |
| Résultat du combat : un bouton, deux camps | Conservé, avec le nom et l’issue de chaque camp, puis retour à la carte |

**Contre-épreuves**, chacune fait échouer le parcours : bouton d’achat hors de l’écran, actions de la ville étroites, possession non signalée, second bouton au résultat.

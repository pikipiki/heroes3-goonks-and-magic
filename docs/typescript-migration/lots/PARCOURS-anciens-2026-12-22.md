# Anciens parcours navigateur remis en état, 22 décembre 2026

Branche `quality/agent-journeys-20261222`. Chaque parcours est relancé tel quel, comparé à l’historique de l’écran, puis réécrit avec des rôles et des noms accessibles. Aucun de ces parcours ne tourne dans la CI : ils se lancent à la main.

`work/browser-tests/simulated-engine.mjs` remplace le moteur dans les parcours qui n’en ont pas besoin. Il sert la page réelle, envoie les états par un canal WebSocket simulé et reçoit les appels du moteur dans l’ordre. Chaque état attend deux images dessinées. Un appel en trop, un appel faux ou une erreur de page fait échouer le parcours. Le module signale aussi les éléments surveillés que l’écran a remplacés.

## État

| Parcours | État | Défaut d’écran trouvé |
| --- | --- | --- |
| `recruitment-view-e2e.mjs` | Réécrit, trois passages verts de suite en Chromium et WebKit | Oui, corrigé |
| `setup-choice-fields-e2e.mjs` | Réécrit, trois passages verts de suite en Chromium et WebKit | Oui, corrigé |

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

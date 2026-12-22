# G4, carte et écran principal, 22 décembre 2026

## Delta

- Les 31 derniers masquages natifs sont retirés de `mobile.mjs`, `ui/screen.mjs`, `creature-presentation.mjs` et `resources.mjs`. Les ressources, la vue d’ensemble, le panneau de combat, le panneau latéral, les messages et le menu quittent la page quand ils ne servent pas, puis reviennent à la même place avec leurs contrôles.
- Le bouton « Retour » d’un écran devient lui-même la croix de l’en-tête. Il n’y a plus de bouton caché derrière une croix de remplacement.
- Le menu Multijoueur n’est rendu que si un mode est disponible. L’annonce de mise à jour passe par l’événement `goonk-notice` et reste affichée.
- La loupe, les flèches et la liste de cibles du panneau de combat n’étaient visibles dans aucune disposition. Elles sont supprimées avec leurs styles. Le choix de cible par le menu reste inchangé.
- L’observation des ressources reprend quand leur bandeau revient dans la page.
- La matrice d’écrans cherche la sortie du commandant dans le pied de page. La croix porte maintenant la commande native.
- `qualify-lot.yml` compare toutes les suites d’écrans.

Les avis temporaires disparaissent selon une échéance lue par l’horloge déjà active : un `setTimeout` hérité de moins.

## Validations locales

Vitest DOM : 985 réussis, modules modifiés à 100 %. La matrice d’écrans est comparée image par image à `1dd214a7` : téléphone, tablette et ordinateur dans Chromium, téléphone et tablette dans WebKit, en français. Aucune différence, sauf une teinte du bouton « Retour » de l’arbre du commandant qui varie aussi d’une capture à l’autre sur la version en ligne.

`weekly-context-rail`, `map-rail-fit`, `hero-commander-access`, `modal-boundary`, `wog-options-stability` et `scenario-previews` passent dans Chromium et WebKit. `contextual-battle`, `combat-view-regression`, `battle-director`, `spell-eligibility`, `army-upgrades-ui`, `recruitment-view` et `mobile-upgrade` échouent aussi sur la version en ligne. `compact-battle-controls`, `quick-gestures` et `mobile-navigation-rotation` s’arrêtent au même endroit sur `1dd214a7` et sur ce lot : ils cherchent une ancienne liste de cibles ou des contrôles rangés dans « Plus ». Ils sont à réécrire. `session-recovery` et `menu-launch` exigent le jeu complet et sont vérifiés par la publication.

Le témoin natif `source127` est à rejouer sur GitHub pour les nouvelles empreintes de `creature-presentation.mjs`, `ui/screen.mjs` et `ui/purchase-context.mjs`.

## Reste à faire

Qualifier ce lot avec le salon et les listes, puis le publier. Traiter les déclarations CSS `display:none` recensées par G4, dont `.battle-tools`, puis le gel intermittent de WebKit sur tablette. Valider G0 à G5 sur une révision commune. P02 reste bloquée.

Le lot précédent, `d77f862b`, est intégré à cette branche. La qualification porte sur l’ensemble.

La première qualification, [51044767993](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/51044767993), a trouvé un écart dans `commander-level` : le bouton ✕ du pied de l’arbre de niveau perdait son fond rouge. L’exclusion de style est maintenant limitée à l’en-tête. Les captures locales de cet écran sont de nouveau identiques sous WebKit. Sous Chromium, deux captures sur 42 gardent un léger écart de teinte sur ce bouton. `battle-inspection` s’est arrêtée pendant la capture de la version en ligne, avec le gel WebKit déjà connu.

# Trois défauts d’affichage trouvés par les parcours natifs, 23 décembre 2026

Branche `quality/agent-defauts-20261223`, partie de `4b32c950`. Constats relevés dans la [fiche des parcours C](DETTE-parcours-c-2026-12-22.md#défauts-du-jeu-observés-non-corrigés).

## Listes en paysage

La barre « Retour » de « Tes villes » se posait en bas de la liste et recouvrait la dixième ville en 716 × 320. En paysage, elle occupe maintenant le bas de la colonne de droite, sous le titre, la croix et les ressources. La liste prend toute la hauteur. En portrait, rien ne change.

La même grille servait à trois autres panneaux, corrigés par la même règle : « Choisis un château », « Inspecter les créatures » en combat et le choix du héros pour l’échange. Les deux premiers ont été ouverts avec le vrai moteur. Le troisième n’a pas été ouvert.

La règle est dans `web/ui/screen-layouts.css`. `web/mobile.mjs` n’est pas modifié. L’ancienne empreinte de la feuille reste dans `wog-source-transitions.json`. Les scénarios natifs archivés n’ont pas été rejoués.

`town-navigation` ouvre la ville directement dans l’orientation demandée. Il vérifie que la ligne et « Retour » tiennent à l’écran sans se toucher. Il échoue sur l’ancienne feuille et passe sur la nouvelle, dans Chromium et WebKit.

## Titres de cartes

Le défaut était déjà corrigé dans `4b32c950` par `34af2684`. Le constat venait d’un site d’essai construit avant ce commit. Sur le site reconstruit, le titre reste intact et la recherche le trouve.

`scenario-literal-titles.dom.test.mjs` garde ce comportement en français et en anglais, avec un titre anglais et un titre français que le catalogue sait traduire. Il échoue si l’on retire la protection. Les parcours natifs cherchent maintenant le titre complet au lieu du préfixe « 000 - ».

Reste : l’écran de campagne laisse encore le catalogue traduire le nom de la campagne et celui de ses scénarios (`web/campaign-setup.mjs`).

## Caméra et garnison

- « CAMÉRA DE SUIVI » et « ÉCRAN D’ACTION » s’affichent en français avec le vrai moteur (WebKit, 390 × 844). `battle-view-labels-e2e` passe dans les deux langues et les deux navigateurs.
- Le moteur nomme toujours l’armée « Garnison ». En anglais, le panneau des armées affiche « Garrison » partout, y compris dans les noms lus par un lecteur d’écran. Aucun changement du site n’est nécessaire. `i18n-ui.test.mjs` garde ces libellés.

## Contrôles

- `town-navigation` : vert en français et en anglais, Chromium et WebKit, cinq dispositions. Un passage par combinaison, deux en français.
- Recherche par titre complet : `hero-spellbook` (deux navigateurs), `guild-intelligence` et `troop-equipment` (Chromium), `lobby-design` et `troop-deployment` (WebKit) verts. `hero-spellbook` a d’abord dépassé 500 s sur Chromium, serveur chargé ; relancé seul, il passe en 219 s. Les autres parcours natifs n’ont pas été rejoués.
- Suite visuelle `battle-inspection` : les 32 captures en paysage changent, les captures en portrait sont identiques. Les autres suites n’ont pas été comparées.
- 42 fichiers de tests de liaison et `i18n-ui` : aucun échec. 50 fichiers Vitest liés aux listes et à la bibliothèque : verts. Aucun module JavaScript du jeu n’a changé.
- `ui-component-hook` échoue aussi sur `4b32c950` : pnpm refuse le script d’installation d’esbuild.

## Prochaine commande

Réunir la branche, puis qualifier l’ensemble sur GitHub Actions.

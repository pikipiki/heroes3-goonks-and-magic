# Audit français et anglais

Au terme de cet audit, le catalogue commun comptait 2 583 entrées, dont 1 035 ajoutées lors de cette révision. `web/i18n-aliases.json` conservait 608 formulations anglaises alternatives : elles retrouvent leur phrase française complète sans remplacer les traductions canoniques ni retraduire un texte déjà dans la bonne langue.

Les ajouts couvrent les confirmations, les conseils de combat, les échanges de troupes, les options WoG, le bâtisseur, les améliorations au mithril, les bâtiments et les messages de connexion. Les noms et descriptions Goonk sont également appariés entièrement. « Résurrection » devient bien « Resurrection » en anglais, et la forme royale d’Adibou porte son nom anglais « Royal Adibou ».

`scripts/import-ui-native-texts.mjs` reprend les noms anglais des tables originales fournies dans `H3bitmap.lod`, les indices des définitions VCMI et les traductions françaises déjà livrées avec le jeu. Les identifiants, les statistiques et l’archive du moteur ne sont pas modifiés. Le complément `translation/ui-french.json`, chargé après le catalogue historique, traduit sept lieux de créatures et les titres des deux extensions encore en anglais.

La guilde inclut maintenant la langue dans sa clé de rafraîchissement. Son sélecteur affiche ainsi la bonne langue après une fermeture suivie d’un changement de langue. Le libellé accessible des statistiques principales du héros est également localisé à sa source.

## Contrôles

```sh
node scripts/audit/ui-languages.mjs
node --test tests/i18n-ui.test.mjs
node work/browser-tests/language-matrix-e2e.mjs
```

L’audit examine 164 modules et plus de 5 300 fragments de texte. Il signale les phrases contenant encore des marqueurs de l’autre langue après traduction, en écartant les identifiants et styles. Ce contrôle heuristique est complété par les tests des formulations alternatives, des textes natifs et du rendu : il ne traduit pas automatiquement les noms propres ni le contenu libre des cartes personnalisées.

La matrice textuelle parcourt les écrans de test en français puis en anglais, à 390 × 844 et 844 × 390. Elle utilise le vrai sélecteur MUI de la fiche du héros et contrôle que les traductions sont terminées et que les images continuent à se rafraîchir. Elle fonctionne sous Chromium et WebKit. Les captures restent sous `/tmp/goonk-language-*`, hors du dépôt et du jeu publié. Les scénarios natifs du château et du recrutement complètent ce contrôle d’interface sous Chromium.

`scripts/localize-goonk.mjs` réutilise désormais le traducteur commun au lieu de cascader des remplacements de mots. Il conserve tous les catalogues natifs français du manifeste lors d’une régénération.

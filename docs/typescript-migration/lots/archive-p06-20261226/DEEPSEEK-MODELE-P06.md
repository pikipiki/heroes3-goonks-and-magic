# Modèle de demande DeepSeek pour P06

## Règles à joindre aux prochaines demandes

1. Retourne un seul objet JSON complet avec `files`. Fournis exactement les quatre fichiers déclarés et garde fixtures, tests et stories courts. Ne répète ni le contexte ni une explication après le JSON. Pour une vue simple, vise une centaine de lignes au total pour le composant, les types, la story et le test. Réserve la sortie au code des quatre fichiers.
2. Dans chaque test et dans chaque `play`, groupe les constantes, laisse une ligne vide, groupe les actions dont `render` et les interactions, laisse une ligne vide, puis groupe les `expect`. Si une autre action suit les assertions, place une ligne vide avant cette action et une autre avant les assertions qui la suivent. Applique la règle au niveau du fichier aussi. Laisse une ligne vide entre le groupe des imports et la première constante ou le premier `it`, puis entre une constante globale et un `it`. Contrôle les tests très courts et les actions `rerender`.
3. Écris une ligne vide après chaque bloc `if` ou `for`, et avant chaque `return` qui suit une instruction. Garde explicite chaque état de présentation requis au contrat.
4. Écris les tests pour chaque branche réelle du composant. Pour un contrôle React conditionnel, couvre les deux issues de chaque condition indépendante, les états absents ou vides et les bornes, au moyen d’assertions observables. Le contrôle doit atteindre 100 % aux quatre mesures. Préfère une assertion par comportement et réunis les fixtures seulement si elles restent lisibles.
5. Pour une branche dont les données sont internes et dont le deuxième cas serait impossible en pratique, clarifie le contrat et simplifie l’expression. N’ajoute ni valeur hors contrat ni branche uniquement pour satisfaire le compteur.

6. Pour un paragraphe MUI, écris `<Typography component="p" variant="body2">`. La prop `paragraph` n’existe plus dans les types MUI du dépôt.

7. Dans la présentation React et ses stories, utilise `Button` de la bibliothèque UI pour tout contrôle ajouté. Pour la racine structurelle d’une ligne ou d’une carte de présentation, utilise `Box` si le contrôle UI exige un composant commun. Les exemples de stories sont aussi contrôlés au commit.

8. Dans un test de rendu, traite aussi `const status = screen.getByRole('status')` comme une déclaration. Pour `render(…)`, puis ce `const`, puis `expect(status)…`, laisse une ligne vide à chacune des deux jonctions. Dans un test de plusieurs rendus, même règle autour de chaque `rerender(…)`. Préfère une assertion directe avec `screen.getByRole` quand tu ne réutilises pas le résultat.

9. Dans les tests Testing Library, ne déstructure pas `container` de `render` et n’utilise ni `querySelector`, ni `firstElementChild`. Pour un repère décoratif visible, trouve son texte avec `screen.getByText` puis vérifie `aria-hidden` avec `toHaveAttribute`. Quand le repère est absent, utilise `screen.queryByText` et `not.toBeInTheDocument`.

10. Clique avec `userEvent.click` uniquement sur les contrôles activés. Pour un bouton MUI désactivé, vérifie `toBeDisabled()` et l’absence d’appel au gestionnaire après le rendu. Le bouton applique `pointer-events: none`. Ne contourne pas cette protection et ne simule pas de clic sur le bouton bloqué.

11. Quand le contrat fournit déjà le balisage, les classes et l’ordre, applique-les directement. Limite la story aux états demandés et garde un test observable pour chaque branche réelle. Réserve assez de sortie au JSON complet avant d’ajouter des variantes de démonstration ou de comparer des implémentations. Après un arrêt `length`, reprends des quatre fichiers complets et utilise la limite de sortie de correction prévue.

12. Dans les tests, évite tout parcours manuel du DOM, y compris `parentElement`, `parentNode`, `closest`, `children` et les sélections par descendant. Trouve la région ou le contrôle par son rôle et son nom. Si le contrat de présentation impose un conteneur sans rôle ou nom, teste les textes et les états observables, puis garde les attributs ARIA fixes tels qu’ils sont demandés. Ne change pas les rôles pour faciliter le test.

13. Avec `exactOptionalPropertyTypes`, respecte la distinction entre propriété absente et valeur explicitement `undefined`. Si le contrat donne une propriété `string | undefined`, garde-la dans le type avec cette union. Si le contrat autorise une propriété optionnelle `?: string`, omets-la dans la story et le test qui couvrent son absence.

14. Avant de terminer, vérifier que le champ de réponse finale contient un objet JSON avec les quatre fichiers déclarés. Une réflexion sans réponse finale ou un champ vide est un refus, même si le fournisseur indique stop.

15. Dans une story isolée, rends le contexte HTML requis par le composant. Une ligne qui produit des éléments dt et dd doit être rendue dans un dl, avec le composant de liste partagé quand il existe. La construction Storybook seule ne vérifie pas ce contrat. Les essais de stories Chromium et WebKit contrôlent aussi les règles Axe.

16. Pour une présentation qui reste montée en l’absence de texte, rends la propriété de texte optionnelle si le contrat le permet. Omettre la propriété dans la story et le test de l’état vide. Le JSX avec une propriété texte vide est bloqué par goonk/filledProps. Les exceptions documentées pour alt et value s’appliquent toujours.

## Refus et règle ajoutée

| Module | Résultat du contrôle | Règle reprise |
| --- | --- | --- |
| Curseur de rang des créatures | Couverture de branches incomplète après les corrections | 4 et 5 |
| Texte d’aperçu du rang | Espacement dans les tests | 2 et 3 |
| Illustration du bâtiment | Espacement dans les tests | 2 et 3 |
| Bouton de construction, premier essai | `goonk/blankLines` dans le test | 2 |
| Icône du commandant, premier essai | `goonk/blankLines` dans le test | 2 |
| Statistiques de l’équipement, premier essai | `goonk/blankLines` et prop `paragraph` refusée par TypeScript | 2 et 6 |
| Ligne de maîtrise du commandant, contrôle d’intégration | Le contrôle UI a rejeté le bouton HTML de la story et la racine sans composant commun | 7 |
| Écran de démarrage temporaire, premier essai | DeepSeek a atteint sa limite avant de rendre un JSON complet | 1 |
| Dernier sort et défilement des héros, premier essai | `goonk/blankLines` entre les étapes des tests | 2 et 8 |
| Légende de carte hébergée, premier essai | Sélection DOM directe du repère décoratif dans le test | 9 |
| Actions de suppression, premier essai | Clic sur un bouton MUI désactivé dans le test | 10 |
| Réponses tronquées des premières vagues | Sortie JSON incomplète | 1 |
| Trajet d’échange, premier essai | DeepSeek a atteint la limite de sortie avant un JSON exploitable | 11 |
| Résumé d’échange, premier essai | Accès DOM direct signalé par Testing Library | 12 |
| Trajet d’échange, première correction | `placeLabel: undefined` est incompatible avec le type optionnel déclaré dans les stories et les tests | 13 |
| Actions secondaires du dialogue, premier essai | Fin stop avec contenu vide. Le traitement signale ce refus et continue de livrer les autres modules du même lot. | 14 |
| Ligne de caractéristique du commandant, contrôle d’intégration | Axe signale dt et dd sans dl dans la story isolée. Le composant reste dans une vraie liste en production. | 15 |
| Statut des actions de troupe, premier essai | goonk/filledProps refuse la propriété message vide dans le test. Le statut doit pouvoir garder son rôle avec la propriété absente. | 16 |

Le pilote ajoute le diagnostic exact à une correction. Le modèle garde uniquement la règle que les demandes suivantes peuvent appliquer. Les parcours communiqués à DeepSeek viennent des écrans dont aucune PR ne prépare déjà la même migration. Vérifier la liste de PR avant de constituer chaque vague. Vérifier aussi les chemins des adaptateurs, les appels de montage et les composants concernés dans les fichiers de chaque PR ouverte, même si leurs titres décrivent un autre écran. Le script contrôle le format, le lint, les types, les tests et la couverture. Intégrer seulement les réussites relues.

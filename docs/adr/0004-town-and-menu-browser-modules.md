# ADR 0004 : décisions des modules de ville et de menu

Statut : proposé, 22 décembre 2026. À confirmer lors de P02, avec l’[ADR 0002](0002-browser-typescript-pilot.md).

Ces décisions vivaient dans les commentaires des anciens `.mjs`. Les modules émis depuis `src/browser/` n’ont plus de commentaires ; la politique vient de l’[ADR 0001](0001-comment-policy.md).

| Module | Décision |
| --- | --- |
| `game-text` | Heroes III entoure d’accolades le texte mis en valeur dans ses fenêtres natives. Le libellé simple les retire. |
| `runtime-manifest` | Le nom du moteur contient son empreinte. Les données doivent viser ce même moteur. |
| `cheat-codes` | Les identifiants suivent la liste acceptée par `client/MobileBridge.cpp`. |
| `scenario-title` | D’anciennes cartes stockent un titre russe en Windows-1251 sans le signaler, et le moteur le transmet en Latin-1. Le module décode ces titres et garde ceux déjà en cyrillique. |
| `setup-choice-icons` | Les gemmes de difficulté sont intégrées et décodées une fois à l’ouverture du salon. Le contrôle reste le bouton radio MUI. |
| `town-action-icons` | Une seule famille d’icônes dorées, livrée avec l’interface. L’ouverture d’une ville ou un changement de machine de guerre ne demande aucune image. |
| `town-building-layout` | Chaque bâtiment et sa légende occupent une cellule tactile séparée des autres par un espace neutre. La hauteur de légende réserve la place de toutes les langues : traduire ne déplace ni l’image ni la zone tactile. |
| `town-building-summary` | Les cartes de construction montrent un libellé de fonction court, jamais un extrait de description. |
| `town/eighth/building-art` | La table fournit les images du huitième niveau. Les règles de construction et de recrutement restent au moteur. |
| `ui/contracts` | Les actions globales vont dans le dock. Onglets, choix, quantités et actions de ligne restent près de leur contenu. Chaque adaptateur déclare ses frontières DOM et les gestionnaires natifs gardent leurs commandes. |

Le commentaire de `town-building-sizes` répétait le nom du module et disparaît sans décision à garder.

## Données sans conversion

`town-building-names`, `town-building-crops`, `temporary-startup`, `town/building-art` et `ui/radar-runtime` gardent leur `.mjs`. Un `.d.mts` placé dans `src/browser/`, au même chemin, leur donne un type. Mis en forme par l’émetteur, les quatre premiers dépasseraient la limite de 300 lignes ; le dernier est produit par `esbuild`.

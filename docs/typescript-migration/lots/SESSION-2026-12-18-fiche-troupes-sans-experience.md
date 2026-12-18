# Fiche des troupes sans expérience

## État et responsabilité

- 18 décembre 2026, Codex sur Mac. Base de prise en charge `61e5655b` sur `main`. D’autres changements locaux concernent les machines de guerre et la matrice visuelle. Conserver leurs fichiers hors du commit de cette fiche.
- Compteur non exposé. Point de relais préventif après la validation de la fiche et du premier combat.
- La photo du joueur montre le Nosferatu, rang 0 et 191 sur 4 000 XP, avec le curseur d’aperçu au rang 5. La sauvegarde elle-même est absente. La version iPhone conserve les données localement et ne fournit pas de commande d’export.

## Modification et vérification

- Le moteur lie la progression réelle au réglage WoG « Expérience des troupes » de la partie. Le curseur prévisualise les statistiques d’un rang et ne modifie pas l’expérience. Le seuil du premier rang du Nosferatu est 4 000 XP.
- `web/creature-presentation.mjs` construit directement la description et les caractéristiques quand l’option est désactivée ou quand aucune progression de troupe n’est fournie. `web/creature-detail-tabs.mjs` expose la vue sélectionnée pour les styles de `web/ui/creature-overview.css`. Les tests DOM couvrent le retrait de l’interface d’expérience et le retour à l’onglet Description à la réactivation.
- Tests DOM ciblés, 7 réussites. Jeu empaqueté avec le moteur du commit `61e5655b`. Sur Chromium, le Nosferatu gagne 200 XP après la victoire contre des Piquiers, conserve le rang 0 et indique 3 800 XP restants. Sur WebKit, l’option désactivée conserve 0 XP après victoire et la fiche s’affiche sans onglets, en portrait et paysage. Preuves locales `/private/tmp/goonk-nosferatu-on-retry/result.json` et `/private/tmp/goonk-nosferatu-off/result.json`.
- Un second combat Chromium fait passer la troupe de 0 à 6 650 XP, au rang 1, avec 1 350 XP restants. Vérification du compteur affiché dans `/private/tmp/goonk-nosferatu-rank-up-retry/result.json`.
- Matrice ciblée `creature,creature-upgrades`, 48 paires dans Chromium et WebKit, les deux langues et les deux orientations, zéro anomalie. La référence vient du dernier déploiement Pages réussi. L’auto-vérification a écarté la commande initiale à SHA fixe. La commande de référence résout désormais ce SHA au moment du test.
- Les 1 520 tests Vitest sont passés. La couverture globale et le lint complet du checkout ont signalé des changements locaux du lot de machines de guerre, hors index de ce correctif. Exécuter les contrôles du diff indexé et suivre ceux de Pages sur le commit publié.

## Publication et reprise

- Le [relais des renforts WoG](SESSION-2026-12-18-renforts-invisibles.md) documente le correctif précédent. Sa présence est vérifiée dans l’archive de `61e5655b` avec trois renforts visibles. Le workflow Pages `50270921386` a signalé un délai d’interaction Mithril en 568 × 280. L’artefact de la suite rapporte que le fond du menu compact interceptait l’appui. La reproduction ciblée locale a passé dans Chromium et WebKit, zéro anomalie.
- Prochaine action, terminer le contrôle visuel et les tests de qualité, déclarer la modification voulue des fiches dans `gameplay`, puis pousser et vérifier Pages. Aucun fichier de sauvegarde ni capture n’entre dans le commit.

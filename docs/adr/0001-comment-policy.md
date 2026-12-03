# ADR 0001 Réduire les commentaires narratifs et préserver les décisions

## Statut et contexte

Adopté pour le chantier de migration le 3 décembre 2026 à la demande du propriétaire : auditer les commentaires du code, supprimer tautologies et informations périmées, suivre les contournements par issues et déplacer les décisions importantes vers des ADR. L’audit est progressif et ne doit pas casser les preuves de compatibilité ou les outils.

Les commentaires ne prouvent ni une bonne conception ni un défaut. L’objectif est que les noms, contrats et tests expriment le comportement, et que les décisions importantes soient retrouvables sans dépendre de commentaires dispersés.

## Décision

Employer les quatre catégories Tautology, Excuse, Stale et Decision Record dans les lots d’audit. Vérifier les faits avant suppression et conserver la correspondance fichier/symbole/ADR ou issue. Les décisions importantes sont consolidées dans `docs/adr/` ; les contournements ont une issue réelle ou un brouillon explicitement non publié.

Interdire l’ajout de commentaires sur le périmètre JS/TS contrôlé au moyen d’une référence par chemin, contenu et multiplicité. La référence ne peut que diminuer après initialisation ; la CI vérifie aussi qu’elle n’a pas grossi par rapport à la base du push. Un total global constant ne permet pas de remplacer un ancien commentaire par un nouveau.

Les avis légaux, licences, obligations de provenance, directives d’outils et annotations réellement utilisées ne sont pas supprimés mécaniquement. Les commentaires existants correspondants restent soumis à une revue de nécessité. Le contrôleur initial n’accepte aucun nouveau commentaire automatiquement, même technique : une exception nécessaire doit faire l’objet d’une évolution bornée, documentée et vérifiée de la politique, jamais d’une désactivation globale ou d’un changement discrétionnaire du compteur.

Les sources natives C++, tiers, artefacts et XML Qt restent hors de ce contrôleur JS. Toute extension du périmètre demande un inventaire fiable de son langage et l’examen des obligations de provenance. Le nettoyage de sources intervient après les portes de caractérisation du chantier ; le ratchet peut être installé avant puisqu’il conserve les commentaires actuels.

## Alternatives examinées

- Supprimer tous les commentaires automatiquement : risque de perte de décision, d’obligation légale ou de comportement d’outillage ; rejeté.
- Conserver tous les commentaires sans revue : entretient les répétitions et informations périmées ; rejeté.
- Interdire seulement une hausse du nombre total : permet remplacement et duplication si d’autres commentaires sont retirés ; insuffisant.
- Renforcer uniquement les consignes aux LLM : utile mais ne bloque pas mécaniquement les ajouts ; complété par le contrôle CI.

## Conséquences et validation

Un audit sémantique demeure nécessaire ; le parseur ne classe pas la qualité d’une explication. Les renvois ADR sont maintenus hors des commentaires du code. Un renommage de fichier portant un commentaire est un changement à traiter explicitement, pas une exception automatique.

Le gain estimé porte sur les lignes des sources, pas sur tout le dépôt : ADR, rapports et issues peuvent augmenter la documentation. Les directives JS utilisées par les contrôles ne sont pas du simple texte décoratif ; leur retrait nécessite sa propre validation.

Le contrôle `scripts/check-comments.mjs` et ses tests vérifient le parsing, les lignes mixtes, la multiplicité, la réduction obligatoire de la référence et le refus d’une hausse. Le guide opérationnel est [comment-policy.md](../typescript-migration/comment-policy.md) ; l’état et le relais sont dans [MIGRATION_TYPESCRIPT.md](../../MIGRATION_TYPESCRIPT.md).

# Relais de nuit du circuit A, 28 décembre 2026

## État de la migration

Aucun nouveau module P04, P05 ou P07 publié pendant cette session. La version
publique reste `13fa7dc5f2962f76146c60096809ff50e579ce38`, confirmée par
[Pages](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52200705823)
et par [Safari iPhone](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/52203797988).
Aucune PR de cette session et aucune qualification complète ouverte.
La [fiche précédente](P06-2026-12-26-ARMEE-TROUPES-CODE.md) conserve les preuves P06 et P07.
Les 86 changements du checkout de départ restent sur sa branche.

## Relecture et arrêt

Les quatre versions Flash du [lot précédent](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52212327846)
ont été relues sans réécriture. La virgule finale d’evolution-display-tier
n’est pas un écart de comportement. Le filtre de sorts évalue maintenant le
nom avant d’écarter un sort d’une autre école. Vérifier cette différence
avec les entrées réellement admises avant une intégration.

Les deux rapports authentifiés
[52222699309](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52222699309)
et [52223264738](https://github.com/pikipiki/heroes-goonk-budget-ledger/actions/runs/52223264738)
attestent trois échanges Pro sans reçu. La limite d’arrêt est atteinte.
Aucun refus comportemental reçu et aucun échec de contrôle automatique
pour les candidats repris. Aucun envoi Flash supplémentaire.

| Statut | Modules |
| --- | --- |
| À relire, échange sans reçu | market-trade-options, spell-picker-filter, skill-tree-children |
| À relire, arrêt avant envoi Pro | evolution-display-tier |
| Génération suspendue avant envoi | building-prerequisite-key, recruitment-roster-columns, upgrade-confirmation-disabled, battle-initiative-chip, kingdom-ranking-player |
| Accepté dans le lot précédent, mis à part | battle-touch-admission, dont l’intégration modifie le contrôleur mobile transversal |

À part également, le moteur et son chargeur, les sauvegardes et le stockage,
le réseau et le multijoueur, les façades MUI partagées et les adaptations
mobiles communes à plusieurs écrans.

## Registre et reprise

Le registre privé au commit b890e1e45a5bcbf2d7c7e9f804f2306a44aef4a8 compte trois réservations de
1,400340480 USD chacune pour la nuit, soit 4,201021440 USD au maximum, et
aucun reçu réglé à la clôture du relais. La règle de classement à une heure
s’applique au prochain passage du rapprochement. Le plafond de 5 USD par
lancement et celui de 10 USD pour la nuit restent appliqués avant chaque envoi.

Le [circuit A](https://github.com/pikipiki/heroes-goonk-budget-ledger/tree/automation/circuit-a/direct)
impose maintenant une ligne et un exemple de comportement. Une réponse
exploitable qui arrive tronquée ou dont le verdict est illisible bénéficie
d’une nouvelle lecture à 16 384 jetons. Un échange sans reçu conserve la
réservation. Le dernier correctif enregistre le statut HTTP ou la phase de
transport en cause sans conserver le corps de la réponse.
Les quatorze tests locaux de relecture, transport et classement passent.
Aucun test ou seuil du jeu modifié.

Les artefacts GitHub portent le nom circuit-a, avec report.json et les
candidats sauvegardés dans l’artefact du lot précédent. L’empreinte des
archives a été vérifiée. Le dossier local
/private/tmp/goonk-direct-a.3XWeda/ledger/.git/circuit-a contient les copies des
trois rapports. Les preuves locales des coûts sont dans
/private/tmp/goonk-circuit-night.jMoZiqTe/ledger-final.json. Le compteur de l’objectif indiquait 170 217 jetons
au dernier relevé avant l’écriture de cette fiche.

À la reprise autorisée, vérifier d’abord la clôture des trois réservations
et le diagnostic Pro avant d’envoyer un nouveau lot. Reprendre les
candidats enregistrés avant les cinq premières générations restantes.

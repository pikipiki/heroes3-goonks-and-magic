# Cycle de vie du rail après correction du dégagement

Ce lot compare la finition G4 au correctif visuel de dégagement déjà qualifié. Les huit paysages doivent conserver leurs images et leur géométrie active. La croix visible transmet une seule commande au source natif de fermeture. Lorsque le moteur confirme le retour à la carte, le proxy doit être physiquement retiré, alors que le contrôle historique installait encore le proxy en le masquant.

Le correctif visuel `phone-composition.css` reste identique à son état qualifié. Les deux seules sources du lot G4 reprennent les octets du candidat attesté. Le témoin natif complet source127 et les mesures de couverture/lint existantes restent attachés à ces octets. [Dégagement isolé](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50946098038) · [Témoin natif](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50933157800) · [Cycle et hook](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50926931329)

## Résultat de qualification

Les huit paysages produisent des PNG identiques octet pour octet après le correctif visuel de référence. Les mesures du rail actif sont strictement égales. La croix envoie une commande 43 unique et le retour carte retire le proxy. La référence garde un exemplaire masqué. Deux suppressions historiques de rail-chrome peuvent être retirées du registre après mesure et le test natif reste lié aux mêmes sources purchase-context et rail-chrome. [Contrôle et archive](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50946940689)

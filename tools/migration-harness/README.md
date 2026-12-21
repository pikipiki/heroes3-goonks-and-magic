# Candidat H00–H03 — politique locale sans API

Module Python 3.9+ (stdlib uniquement), expérimental, indépendant du transport
DeepSeek/OpenCode. Ni clé, ni requête réseau, ni exécution de candidat, ni
workflow déployé. Les tests simulent des cas génériques. Aucune conversion
de production et aucune validation G0–G5.

## Vérification légère

    PYTHONDONTWRITEBYTECODE=1 python3 -m unittest -v test_policy

## H00 – extrait réutilisable

policy.py accepte le manifeste d'un lot (identifiant, SHA Git complet,
empreintes SHA-256 des entrées, chemins exacts modifiables, identifiants de
tests approuvés et dépendances). Toutes les entrées sont des chemins relatifs
POSIX; les lots d'un batch partagent le même SHA; les write sets ne se
recouvrent pas, même en casse ou par préfixe. Les identifiants des tests ne
sont jamais des commandes shell. Exemple de manifeste en Python :

    lot = Lot(
        "A01", "a" * 40,
        (("utils/one.js", "b" * 64),),
        ("utils/one.ts",), ("one-fixture",),
    )

L'adaptateur à venir doit vérifier les empreintes **effectives**, réconcilier
les sorties exactes avec le write set, refuser les symlinks, liens et
traversées réelles, les chemins hors checkout et les changements de dépendances.
Le validateur d'imports préexistant doit conserver les imports runtime autorisés
et une allowlist explicite distincte des imports de types. Un refus journalise
le spécificateur et son caractère type-only et ne déclenche pas une escalade.

## H01 – coordination

- Un contrôleur de confiance possède le Ledger, choisit la prochaine intensité
  et réserve avant d'autoriser chaque appel. Maximum quatre appels en vol,
  et un seul par lot.
- Les dépendances doivent avoir un résultat PASS indépendant avant ouverture;
  le DAG ne constitue **pas** une preuve de compatibilité inter-lots.
  Le broker ne fusionne ni n'applique le code. Si un lot dépend du contenu
  produit par un autre, terminer le premier et créer un nouveau batch au SHA
  validé; ne pas lancer ces lots comme indépendants.
- La politique est NONE -> LOW uniquement en cas d'erreur modèle confirmée,
  puis HIGH seulement en présence d'un échec sémantique confirmé; pas de
  HIGH pour une erreur de typage persistante. Maximum trois appels. Pas
  d'escalade automatique en cas de timeout, troncature, quota, rejet politique,
  outil, parseur ou baseline.
- classify(Evidence) privilégie l'infrastructure: les champs booléens ne
  doivent provenir que de contrôles fiables. Par exemple, typecheck_passed=False
  signifie une erreur précise du candidat, reproduite avec baseline verte et
  toolchain configurée; un crash/absence de compilation doit rester inconnu
  ou TOOL_FAILURE, et non être étiqueté erreur modèle.

## H02 – budgets et métriques

Les montants entiers sont des nanodollars (1 USD = 1 000 000 000 unités).
Le plafond prévu peut être configuré à 250 000 000 pour un batch pilote
et 20 000 000 / 40 000 000 par lot: choix conservateurs à confirmer,
pas une facture ni une estimation mesurée. Les tarifs et limites sont fournis
par un adaptateur validé; les tarifs sont des majorants entiers par token,
en arrondissant vers le haut et en figeant le tarif du modèle testé.
Ne pas utiliser les tarifs fictifs des tests en production.

Réserver le coût maximal de tous les tokens d'entrée au tarif cache miss
et de la sortie complète (raisonnement inclus), avant appel. Ne pas lancer
si la réservation dépasserait le budget restant. Un appel tronqué clôt le lot;
le quota stoppe le batch entier. Usage absent/incohérent: arrêt du batch et
conservation de la réservation pour réconciliation; ne pas réinitialiser
le budget ni réessayer automatiquement. Le contrôleur ne peut pas annuler
les appels déjà en vol: leur coût est déjà réservé. Le contrôle est fiable
uniquement si le transport impose réellement les bornes tokens, connaît tous
les coûts facturables et ne réalise pas de retries cachés.

Journalisation à intégrer: SHA, hashes, id lot/attempt, modèle et effort
effectif validés par configuration, limites + tarifs et leur version, cache
hit/miss, sortie incluant raisonnement, durées, coût calculé, type d'échec,
empreinte du diff et liens de preuve. Ne jamais journaliser clé ou contenu
confidentiel. snapshot donne la partie budget/politique.

## H03 – branchement GitHub Actions (à réaliser après validation)

1. Workflow dispatch distant, checkout au SHA immuable; aucune permission
   d'écriture du dépôt. Tests politiques stdlib avant accès aux secrets.
   Phase contrôleur trusted: recevoir uniquement manifests validés et prompts
   minimaux, avec secrets injectés au seul transport API. Aucun code candidat
   exécuté dans un processus ayant clé ou jeton d'écriture.
2. Le Ledger est **en mémoire** et thread-safe dans un processus. Ne pas lancer
   quatre jobs indépendants possédant chacun leur propre plafond global.
   Soit un seul contrôleur/répartiteur avec état durable et réservation atomique
   persistée avant dispatch, soit des enveloppes disjointes préallouées dont
   la somme ne dépasse pas le plafond. Un crash ou redémarrage sans état
   réconcilié doit bloquer tout nouvel appel. La persistance n'est pas implémentée.
3. Production de patches en artefacts, sans push automatique, secrets exclus.
   Phase de validation isolée avec runner propre, sans clé DeepSeek, sans
   jeton d'écriture, checkout/patch contrôlés et actions épinglées. Vérifier
   import, typecheck strict, lint et tests exacts et les preuves G0–G5
   appropriées. Ne pas convertir de code de production lorsque les portes
   de migration sont closes. Exécution de code candidat uniquement dans
   cet environnement isolé, jamais par ce module.
4. Retour des preuves structurées au contrôleur. Vérifier identité du lot,
   SHA, hashes et provenance; un texte généré n'est pas une preuve. La boucle
   éventuelle doit être bornée, pas de relance implicite sur échec de job.
5. Pour OpenCode, proxy contrôlé par le broker, budget/token cap global et
   maximum d'appels/outils; aucun transport direct contournant ces contrôles.
   Ce candidat ne contient pas encore d'adaptateur OpenCode/API, de
   persistance durable, de validateur de patch/import ni de workflow réel.

Le README décrit une architecture future, pas une exécution réelle.

## H04 — candidat de contrôleur durable, fixture uniquement

Les trois nouveaux modules `durable.py`, `transport.py` et `controller.py`
préparent la boucle H04 sans ouvrir de transport réseau. Vérification :

    PYTHONDONTWRITEBYTECODE=1 python3 -m unittest -v test_policy test_controller

- Un journal SQLite local (`synchronous=FULL`) enregistre atomiquement chaque
  réservation **avant** l'appel, avec montant pessimiste, effort, lot, limites
  et tarifs. Une connexion indépendante dans un test confirme la visibilité
  de l'événement avant l'entrée dans le transport. Le manifeste, les plafonds
  et la concurrence sont liés à l'empreinte immuable du journal. Un verrou
  POSIX exclusif interdit deux contrôleurs sur ce même fichier. Les threads
  partagent un seul contrôleur/journal. Les montants, états et tentatives sont
  reconstruits du journal, sans y sauvegarder messages, réponses ou secrets.
- `create=True` n'est permis que pour un nouveau journal; `create=False`
  refuse un journal absent ou de configuration différente. Tout état en vol
  non réconcilié après redémarrage fige le batch et conserve les montants
  réservés. Une écriture durable incertaine interdit les appels suivants.
  Aucune remise à zéro automatique, même après timeout; les appels déjà
  réservés/en vol ne sont pas annulables et leur maximum reste provisionné.
- Le contrat **interne synthétique** vérifie que les entrées sont UTF-8 et
  correspondent aux hashes du manifeste. La requête borne les octets et
  transporte le modèle, effort, SHA, lot, écritures et identifiants de tests.
  La réponse possède un schéma strict, une liaison au hash de requête, le
  modèle/effort attendu, un `finish`, des compteurs entiers cohérents et le
  write set exact. Champs inconnus, doublons JSON, paths hors liste, contenu
  tronqué, octets mal formés, usage absent/incohérent ou dépassement des
  limites ne donnent pas un candidat validable. Les réponses tronquées avec
  comptabilité complète sont terminales et payées; les réponses invalides
  ou erreurs de transport conservent leur enveloppe et figent le batch.
- Un seul `send` par `attempt`, aucune relance cachée. Un appelant explicite
  peut demander la tentative suivante seulement après résultat sémantique ou
  typecheck authentiquement attribué au modèle et admis par la politique.
  La réponse `stop` n'est jamais un PASS automatique : le contrôleur attend
  un `Validation` externe lié au lot, SHA, tentative et hash des sorties.
  Il ne crée ni patch Git, ni fichier applicatif, ni commande, ni exécution
  de code candidat. Le type `Validation` n'authentifie pas à lui seul sa
  provenance : le branchement CI devra vérifier le runner indépendant.

### Limites avant un essai H04 réel (aucun appel payant actuellement)

- Le transport réellement accepté est **uniquement `FixtureTransport`**, dont
  le callback de test est du code de confiance. Le schéma interne n'est pas
  celui d'un fournisseur : ne pas le présenter comme adaptateur DeepSeek ou
  OpenCode. Un futur adaptateur HTTP isolé doit mapper ses propres champs,
  désactiver redirections/retries, borner la lecture et les délais, contrôler
  la version du modèle et la comptabilité cache/raisonnement. Il doit prouver
  que le compteur d'entrée est un majorant du payload fournisseur réel et
  qu'un cap inclut *tous* les tokens facturés en sortie; le cap octets de ce
  candidat n'est **pas** un tokenizer. Tarifs et limites du test fictifs.
- Le journal protège un seul contrôleur POSIX et un stockage local privé
  durable. Il suppose des permissions qui excluent toute modification par
  un worker hostile. Ne pas partager le SQLite entre runners Actions ni le
  remplacer par un artefact éphémère : après perte de runner/journal, aucun
  nouveau batch ne doit partir tant que le plafond précédent n'est pas
  réconcilié sur un stockage durable externe. Alternative : enveloppes
  disjointes provisionnées dans un registre de confiance, total plafonné,
  aucune réallocation automatique après une panne. Le choix reste à intégrer.
- Fournir les fichiers source par un extracteur de confiance (checkout SHA,
  chemins réels sûrs, no symlinks, hashes exacts); `prepare` vérifie les
  octets reçus mais n'ouvre aucun chemin et ne prouve pas l'origine du
  checkout. Aucun secret ni dépôt entier ne doit entrer dans ce contexte.
- Exécuter lint/typecheck/tests dans un autre runner sans clé API ni droit
  d'écriture. Valider imports et changements de dépendances, vérifier le
  write set sur fichiers réguliers, lier et attester les preuves au SHA et
  au hash de candidat; ces contrôles réels ne font pas partie de cette
  fixture. Prévoir un stockage d'artefacts réconciliable sans contenu secret.
- Ne pas déclencher des conversions applicatives avant G0–G5. En l'état,
  ces modules ne constituent ni un workflow payant, ni une assurance de
  facturation d'API réelle, ni une validation des migrations de production.

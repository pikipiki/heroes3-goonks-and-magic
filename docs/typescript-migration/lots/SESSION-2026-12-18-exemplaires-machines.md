# Exemplaires multiples de machines WoG

## Point du 18 décembre 2026

L’option 73 ajoute des stocks de machines par type à la forge et à la manufacture. La baliste coûte 1 500 pièces d’or, la tente et le chariot 750. Les acquisitions supplémentaires augmentent le nombre d’exemplaires associés à la machine équipée. La fiche du héros affiche le nombre détenu et le moteur l’utilise pour former le groupe en combat et enregistrer les pertes.

La compilation incrémentale native et la vérification des 11 281 fichiers du paquet passent. Dans Chromium, la forge vend deux balistes pour 3 000 pièces d’or, bloque un troisième achat après épuisement du stock et déploie les deux exemplaires au combat. La manufacture vend également deux balistes d’un seul achat pour 3 000 pièces d’or. Les 20 tests DOM ciblés passent avec 100 % de couverture des trois modules modifiés. Le lint, les trois tests C++ isolés et les versions de sauvegarde jusqu’à 952 passent. La suite Node termine avec 993 réussites, 40 tests ignorés et aucun échec.

Archive `outputs/vcmi-wasm-goonk-0.4.318-wog-machine-fleets-engine.tar.gz`, SHA-256 `612203f76d653ea4eadd6815709383852ac944eb4559d4da6996295d583e385e`. Moteur `c3efe0dc8772d748eb5c42409e4711706da66f2d476d19b62f52c9dca2665197`.

Un échec de Pages dans le [run 50212014325](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50212014325) a révélé que le garde d’archive pointait encore vers la banque. Le contrôle a été mis à jour dans `edd6df0d` avec le paquet vérifié de la [fusion des compétences de machines](SESSION-2026-12-18-competence-machines-de-guerre.md). L’archive de la banque est toujours confirmée sur le site au dernier manifeste lu.

Prochaine action. Vérifier la publication du lot. Poursuivre les extensions du commandant et les services de ville de la liste avant les compétences secondaires générales.

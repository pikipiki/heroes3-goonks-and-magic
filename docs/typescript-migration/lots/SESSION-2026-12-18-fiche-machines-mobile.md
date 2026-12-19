# Fiche mobile des machines de guerre

La demande porte sur l’onglet Machines de guerre de la fiche du héros. La capture montre les textes collés aux boutons et l’absence de visuels sur le Dispensaire et la Catapulte. Les positions des lots TypeScript sont conservées.

Les cartes réutilisent les images des objets équipés via l’atlas du sac du héros. Elles montrent la Baliste, le Dispensaire, le Chariot ou la Catapulte suivant l’équipement natif. Le titre et le niveau accompagnent l’image. Les statistiques occupent une grille et l’état de service est espacé de l’action. La commande conserve ses attributs et son acquittement natif. En portrait les cartes se suivent. En paysage, deux colonnes tiennent lorsque la zone de lecture le permet. Le sélecteur conserve son libellé complet dans la colonne de droite. À 320 px en portrait, l’en-tête du héros grandit si le mana et l’expérience sont répartis sur deux lignes.

Les captures locales avant modification sont dans `/tmp/goonk-machines-before-portrait.png` et `/tmp/goonk-machines-before-landscape.png`. Chromium en français a vérifié la fiche sur 320 × 568, 390 × 844, 667 × 320 et 844 × 390, les quatre images, les commandes de 48 px, l’espacement et les libellés complets. La mise en réserve persiste après rechargement et le combat reçoit les bonnes machines. Le site local passe le contrôle des 11 281 fichiers de données. WebKit en anglais confirme les mêmes tailles, les quatre images et le même scénario de réserve après rechargement. Rapports `/tmp/goonk-machines-portrait-verify-3.log` et `/tmp/goonk-machines-portrait-webkit.log`.

Le run Pages `50270921386` du [lot précédent](SESSION-2026-12-18-trois-ports-wog.md) a échoué sur la capture Mithril, en français et à 568 × 280. Quand le bouton Mithril revient près de la minicarte pendant que le menu Plus est ouvert, le menu se ferme avant le déplacement du bouton. La mesure utilise la largeur du bouton auprès de la minicarte. Le test Chromium et WebKit couvre ce déplacement et le clic suivant. La matrice de la CI a ensuite capturé les deux états Mithril sur les deux moteurs, avec zéro anomalie.

Le commit précédent modifie la fiche de troupe. Le parcours de l’embuscade sur le moteur packagé confirme de nouveau l’avertissement, les 500 pièces d’or, la reprise des deux dialogues et les trois visites pendant le délai de réactivation. Le rapport `/tmp/goonk-machines-rogue-final/result.json` fournit les valeurs utilisées pour actualiser la preuve source127. Le lanceur accepte un scénario sans variante d’aventure et la preuve du parcours standard conserve le journal du navigateur quand le moteur de production ne crée pas de fichier journal natif.

Le lint et le contrôle des commentaires passent. Vitest valide 1 523 tests et maintient les quatre mesures à 100 % sur 254 fichiers. Les tests navigateur Mithril et la matrice en français à 568 × 280 ont été rejoués sur la version finale, avec zéro anomalie. Les preuves sont dans `/tmp/goonk-machines-coverage-final.log`, `/tmp/goonk-machines-ui-regression-3.log` et `/tmp/goonk-machines-matrix-final.log`.

La suite Node termine avec 993 réussites et 40 sauts. Le scénario de réserve et de rechargement est rejoué sur le candidat final. Le journal de validation est `/tmp/goonk-machines-quality-final.log`.

L’archive Wasm conserve l’empreinte `28171f3788979d914713e52ef35026bf2122d3e2329778c960c5da31a29e236a`. Le lot est fondé sur `da419e75`. Prochaine action, committer les fichiers du lot, pousser vers `origin/main` et vérifier la publication de la fiche et du moteur sur GitHub Pages.

## Suivi de la publication

Le commit `8767bb7644a151bf741cd3cf74369194cd844f80` est poussé sur `origin/main`. Il conserve la fiche des troupes sans expérience de `da419e75`, dont l’échec du paquet sur la preuve source127 est corrigé par le rejeu décrit plus haut. Le nouveau candidat Pages est `50281556002`. Le précédent `50277002541` a été remplacé, après confirmation qu’il était déjà en échec sur le paquet public.

Consulter `/tmp/goonk-machines-pages-watch.log`. Le suivi lancé par `/tmp/goonk-machines-pages-verify.sh` vérifie les contrôles Pages, le manifeste et les octets du Wasm, les trois libellés WoG, le module des cartes et la feuille responsive servis par le site. En cas d’échec, lire le journal de l’étape exacte et reprendre le dernier commit confirmé sur `origin/main` en préservant les changements externes présents dans le checkout.

Les quatre captures ciblées Mithril ont aussi été comparées à la référence du dernier déploiement réussi, résolue au lancement du test. Le comparateur du dépôt relève zéro pixel modifié hors tolérance sur Chromium et WebKit. Rapport `/tmp/goonk-machines-compare-mithril.log`.

À 12 h 51 (Paris), le run [50281556002](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50281556002) a réussi les six contrôles et la mise en ligne. Le manifeste public et le Wasm téléchargé correspondent à l’empreinte du candidat. Les trois options WoG, le module qui affiche les images des machines et la feuille responsive sont vérifiés sur le site public. Le suivi local est terminé.

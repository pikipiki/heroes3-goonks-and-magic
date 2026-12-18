# Contrôle de l’archive du moteur sur Pages

## Point du 18 décembre 2026

Le [workflow 50212014325](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50212014325) a arrêté la publication des machines en réserve pendant la vérification des entrées du paquet. Le contrôle attendait encore l’archive de la banque alors que le script de préparation sélectionnait déjà le moteur suivant.

Le contrôle conserve la vérification du nom, du type de fichier et du SHA-256. Il attend désormais l’archive déjà vérifiée du [lot Machines de guerre](SESSION-2026-12-18-competence-machines-de-guerre.md), qui contient aussi les investissements de ville, les machines en réserve et Premiers secours II. Le contrôle local des entrées du paquet passe avec cette archive.

Prochaine action. Vérifier la dernière exécution de GitHub Pages et son manifeste public. Sur chaque promotion d’archive, mettre à jour le contrôle des entrées avec le chemin et l’empreinte du paquet compilé et vérifié. Poursuivre les exemplaires multiples de machines dans le chantier WoG en cours.

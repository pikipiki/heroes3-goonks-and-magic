# Services d’aventure WoG — 18 décembre 2026

Lot de jeu classique, sans changement des positions de la migration TypeScript.

- Base poussée `44f8fa2c`. Portage en cours des options 14 (autel) et 15 (habitation), avec transaction d’armée pour les deux services. Débuts de règles natifs, non compilés ni publiés.
- L’option 21 (guilde) reste à intégrer et à vérifier en partie. Les compétences secondaires suivent la liste de jeu classique à la demande du propriétaire.
- Pages `50226707417` en attente des commandants améliorés `50222788441`. Dernier site vérifié sur Pages `50219459339`, moteur `69414977b9ac2b998354cbdb98722e14a5f41b34e052380967b5e830ebdcd5fa`.
- Prochaine action. Raccorder les objets WoG existants, vérifier la compilation locale avec le garde mémoire et exercer les visites en partie avec les options actives puis inactives.

## Reprise après le premier essai de compilation

- L’autel et l’habitation utilisent les objets `zobj014` et `zobj001`. Le catalogue et les dialogues ont des libellés français et anglais. Une première compilation a signalé l’accès au type de faction abstrait. Correction appliquée, recompilation incrémentale en cours.
- Le test de scénario navigateur est écrit, à exécuter contre le prochain moteur. Il vérifie le changement de faction avec 29 créatures et l’achat de sept groupes. Les variantes d’IA, la deuxième visite et le compteur de mana demandent encore une vérification.
- Le code de recrutement et de déplacement de la guilde est en brouillon. Il reste à le brancher à la visite et à la reprise de tour, puis à vérifier déplacement, combat et débit sur une vraie carte.
- Pages `50222788441` réussie. Empreinte du moteur public constatée `88de8b0328ef404ddc27e3e5d76e00f8e2cc9d75ade27ea62d8d07a88c84b163`. Le run `50226707417` des artefacts a démarré.

## Correctif du contrôle de publication du commandant

Le run Pages `50226707417` a échoué pendant le contrôle de couverture intégrale de `web/mobile.mjs`. Deux branches de l’embauche de commandant n’avaient aucun témoin DOM dans l’intégralité de la suite. Le test ajouté vérifie la présence de l’action uniquement quand le moteur l’autorise, en anglais et en français, et son appel à la commande 123. Les cinq tests ciblés passent et le rapport ciblé confirme des compteurs positifs pour les deux branches de langue ainsi que pour la commande. Le seuil global est vérifié à nouveau par Pages.

Le prochain lot contient encore les services d’aventure. L’habitation et l’autel ont fonctionné dans Chromium sur le jeu packagé. La guilde affiche ses six offres, débite l’achat, puis la troupe a engagé au jour 3 le héros placé sur une case voisine. L’essai se poursuit avec une case de marche supplémentaire et le retour au tour normal après le combat. Les sources du lot restent locales à ce stade.

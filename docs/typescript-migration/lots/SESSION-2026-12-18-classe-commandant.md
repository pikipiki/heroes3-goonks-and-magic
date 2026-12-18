# Choix de la classe du commandant WoG — 18 décembre 2026

Lot de jeu classique, sans changement des positions de la migration TypeScript.

- L’option 186 permet au héros en visite dans une ville alliée dotée d’une taverne d’engager un commandant de son choix pour 1 000 pièces d’or. La sélection conserve l’expérience, les compétences acquises et l’équipement du commandant actuel. La capacité innée est remplacée avec la classe lorsque l’option 51 est active. Une annulation laisse l’or et le commandant en place.
- Compilation WebAssembly native incrémentale vérifiée sous garde mémoire avec deux tâches. Le moteur `345f9e6d0010bb06b87fd171764ff7f9e1d21b7c3d5de9debd498e91b25635eb` est testé dans Chromium dans les deux orientations, en français et en anglais. Le recrutement est absent si l’option est désactivée. L’annulation conserve l’or. L’achat prélève 1 000 pièces d’or et remplace le Paladin par un Gardien du temple avec sa capacité de tir.
- Format de sauvegarde 955 vérifié sous ASan/UBSan, 993 tests Node réussis et 40 ignorés, trois tests C++ autonomes, contrôle des commentaires et sept tests DOM du catalogue avec 100 % de couverture ciblée. Le stock insuffisant et la conservation d’un artefact prééquipé ne sont pas exercés par le scénario courant.
- Précédent lot `d328a591` (commandants améliorés) poussé. Workflow Pages `50222788441` en cours. Le précédent `50219459339` a réussi tous les contrôles et la publication. Le site public sert le moteur des huttes `69414977b9ac2b998354cbdb98722e14a5f41b34e052380967b5e830ebdcd5fa`, vérifié directement dans le manifeste public.
- L’en-tête local `EraCommanderArtifactModel.h` prépare le lot 219 suivant et reste hors du lot d’embauche.
- Reprise après publication. Poursuivre les artefacts du commandant portés par le héros, l’autel, l’habitation et la guilde. Commencer les autres compétences secondaires après les ports de la liste de jeu classique.

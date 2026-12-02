# Animations des Goonks et Adibou

Les 24 formes utilisent des poses de corps entiers : préparation, prise d’élan, attaque, accompagnement du geste et récupération. Les cadences natives et les instants de lancement des projectiles restent définis par `goonk-animation-profiles.mjs`. Les projectiles sont dessinés séparément par le moteur.

DioupDioup conserve deux bras : les deux mains portent le même rocher, le soulèvent puis le lancent. Les nez restent attachés aux personnages. Adibou possède un petit nez en carotte cousu, jamais un bec articulé. La couronne appartient seulement à son évolution.

Adibou attaque au corps à corps avec un coup de nez bondissant. Adibou royal ajoute un Hou-hou magique après l’attaque, porté par le bonus natif `SPELL_AFTER_ATTACK` et Flèche magique. Les anneaux dorés et la couronne lumineuse accompagnent son geste. Les anciens identifiants `planeswalker` et `elementalist` restent enregistrés par `compatibilityIdentifiers`, mais les acteurs utilisent désormais les identifiants canoniques `adibou` et `adibouRoyal`, sans les rappels spéciaux du Conflux.

Les registres d’expérience et de transformation sont étendus par deux ressources Goonk qui recopient intégralement les registres TUM puis ajoutent les nouveaux identifiants. Le mod Goonk dépend de TUM et fournit ces ressources après lui ; les définitions et preuves TUM restent inchangées.

Pour reconstruire les images natives, les variantes 2×, les icônes, les sprites de carte, les portraits et les attaques :

```sh
npm ci --prefix work/browser-tests
node scripts/build-adibou.mjs
```

Les sources sélectionnées et les prompts de génération intégrée sont dans `outputs/goonk-art/`, notamment `attack-v8-prompts.json`. Les photographies personnelles ne sont pas incluses. Le découpage conserve l’échelle et le point d’appui de chaque animation ; les poses ne sont pas redimensionnées individuellement et aucun corps n’est fondu avec un autre.

Le scénario `work/browser-tests/adibou-native-e2e.mjs` charge les anciens identifiants dans une carte privée en mémoire, vérifie les deux formes dans le moteur, leurs aperçus animés, la sélection au recrutement et les orientations portrait/paysage. Les captures restent dans `/tmp/goonk-adibou-review`, hors du jeu publié.

Validation : 967 tests Node réussis, 40 contrôles facultatifs ignorés ; construction et vérification du catalogue public. Le moteur réel est contrôlé sous Chromium en français et anglais. Le combat royal inflige 60 dégâts pour un maximum physique de 53, ce qui vérifie le supplément magique. Le scénario d’interface `adibou-hall-e2e.mjs` contrôle sous WebKit les portraits, la conservation de la source animée après inspection, les deux langues et les deux orientations ; il ne constitue pas un essai du moteur complet sur Safari ou sur un appareil physique.

## Sélection animée et cadrage

La vignette animée du hall est identifiée par la `previewKey` réellement publiée dans l’atlas natif. Une ancienne vignette de grille de 100×120 ne doit jamais évincer la vue sélectionnée de 100×130 : le rang III ou IV peut justement être la créature montrée par cette ancienne grille. Les sources en attente sont conservées jusqu’à l’arrivée de leur paquet d’image. Le stock nul ne suspend pas l’animation ; seul le réglage de réduction des mouvements conserve volontairement une illustration fixe.

`scripts/build-goonk-preview-focus.mjs` mesure les corps et centres des poses existantes, puis génère la ressource Goonk `config/mobile-creature-focus.json`. Les références de zoom des anciennes créatures restent identiques. Les centres et empreintes des poses suivent les images actuelles. Les deux Adibou reçoivent une référence sur leur corps réel plutôt que sur le canevas de combat de 450×400 ; ils utilisent ainsi le cadrage natif commun, limité à 80 % en hauteur et 95 % en largeur, sans déformation.

Le scénario `recruitment-selected-motion-native-e2e.mjs` vérifie dans le vrai moteur les cartes sélectionnées aux rangs III et IV ainsi que les deux Adibou, en portrait et paysage. `adibou-hall-e2e.mjs` vérifie également les paquets d’atlas, le stock épuisé et le mode de réduction des mouvements, en français/anglais sous Chromium et WebKit. Les captures avant/après restent sous `/tmp/goonk-selected-*`.

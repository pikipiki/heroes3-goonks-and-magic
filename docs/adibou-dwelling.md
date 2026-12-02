# Nid d’Adibou

Le Nid d’Adibou remplace le Plan astral du château Goonk. Son amélioration est le Nid royal d’Adibou. Les identifiants natifs 150/151, les coûts, les prérequis, le recrutement et la compatibilité des sauvegardes sont conservés.

Les deux illustrations originales sont dans `outputs/goonk-art/adibou-nest-base-v1.png` et `outputs/goonk-art/adibou-nest-royal-v1.png`. Elles ont été créées avec l’outil intégré Imagegen, avec transparence. Le script `node scripts/build-adibou-dwelling.mjs` produit les sprites 1×/2×, les contours, les masques de clic et les cartes de construction depuis ces originaux. Les chemins déjà employés par le château restent valables dans les deux orientations.

Les portraits fixes sont également tournés à droite : `scripts/pack-goonk-hd-portraits.mjs` effectue le miroir de chaque moitié de la planche d’Adibou indépendamment, sans échanger les formes simple et royale. Les animations restent celles du moteur.

## Prompts Imagegen

Base, génération sur fond transparent :

> Use case: stylized-concept. Asset type: transparent game town building sprite for Heroes III Goonk castle. Create ONE isolated building: Adibou's Nest, a cozy magical brown-and-cream owl-shaped round cottage, three-quarter isometric view facing front-right, visible front and right side. Faithfully suggest the supplied Adibou plush character: huge two white circular eye-shaped windows with glossy dark centers, warm shaggy brown roof, cream soft rounded facade, small protruding ORANGE MINI CARROT NOSE between eye windows (never a bird beak), oval wooden door beneath, two small wing-shaped side awnings. Architectural building, NOT a creature or standing animal. Natural timber beams, cream plaster, tufted thatch textured like soft plush, little orange steps; attached small nest rim foundation. Friendly fairy tale miniature, detailed painterly prerendered 3D fantasy strategy game artwork like the pink cottage reference in this conversation. Fully opaque solid building with clean silhouette and crisp edges. High readability at 112x137 pixels. Warm daylight from upper left. Entire building centered and fully visible, base at bottom, modest empty transparent margin all around. NO crown on this base version. No text, labels, frame, background, terrain scene, detached particles, watermark or other buildings.

Royale, édition du visuel simple sur fond transparent :

> Use case: precise-object-edit. Edit the immediately preceding brown cream owl-shaped Adibou cottage image. Create its ROYAL UPGRADE, preserving precisely the same owl cottage architectural identity, same orange mini carrot nose (never beak), round eye windows, cream face facade, brown tufted roof, wooden door, wing awnings, nest base, three-quarter isometric camera, lighting and painterly fantasy game sprite style. Add a large elegant GOLD CROWN that sits firmly on the roof, with tall rounded fleur-like points and small red, blue and green gems, inspired by a child's paper king crown but realized as polished gold. Add restrained gold door trim and small gold architectural finials. Keep a compact self-contained building silhouette; whole crown and entire cottage fully visible. Building isolated on genuinely transparent background. No text, labels, frame, terrain scene, detached sparkles, watermark or other buildings.

## Vérification

`work/browser-tests/adibou-dwelling-native-e2e.mjs` charge une carte privée en mémoire et vérifie le nom du bâtiment, la sélection de l’amélioration et l’ouverture du recrutement natif en portrait/paysage. `TEST_LANGUAGE=en` et `REVIEW_FORM=royal` permettent de couvrir les deux langues et les deux formes. Les captures restent sous `/tmp/adibou-nest-*`, hors du jeu publié.

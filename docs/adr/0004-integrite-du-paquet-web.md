# ADR 0004 Intégrité du paquet web et stockage hors ligne

## Contexte

GitHub Pages sert le moteur, le manifeste et les modules d’interface sous une
révision commune. Le navigateur stocke séparément les données volumineuses
avec OPFS. L’hébergeur peut modifier le balisage HTML servi à la volée.

## Décision

Les chemins des fichiers du moteur sont liés aux empreintes de leur contenu.
Le worker de service conserve une révision du paquet par marqueur du document
HTML et vérifie par empreinte les autres réponses avant d’ouvrir le cache. Un
échec définitif interrompt l’installation. Une fenêtre de jeu encore visible
peut continuer avec la version qu’elle utilise. Le moteur et la page de
stockage chargent le même protocole OPFS, avec des sorties générées depuis des
sources TypeScript.

La construction normalise les identifiants des cartes dans la copie publique.
Elle regroupe les petites cartes afin de réduire le nombre de requêtes du
sélecteur. Elle borne explicitement le chargement du paquet de données du
moteur. En mode temporaire, la vérification rejette les BOM au début des
transports binaires, car elles remplaceraient l’encodage `x-user-defined`.

## Conséquences et validation

Un cache partiellement rempli ne devient pas le cache actif. Le catalogue et
les sauvegardes peuvent être lus après la mise à jour des fichiers statiques.
Les parcours `offline-release-e2e`, `offline-install-retry-e2e` et
`storage-progress-e2e` vérifient les opérations de stockage et la reprise.
`verify-site.mjs` revérifie les transports et le paquet servi.

| Code concerné | Décision auditée |
| --- | --- |
| `scripts/build-site.mjs`, assemblage du paquet | Protocole OPFS, normalisation des cartes, regroupement des petites cartes et chargement borné. |
| `scripts/build-site.mjs`, finalisation après réécriture | Marqueurs HTML et empreintes des fichiers réellement servis. |
| `scripts/verify-site.mjs`, lecture initiale des transports | Refus des BOM pour la lecture temporaire. |

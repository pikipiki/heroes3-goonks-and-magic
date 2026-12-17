# Compagnon WoG en partie classique

Session du 17 décembre 2026, hors migration TypeScript. Le propriétaire demande le Compagnon WoG jouable en partie classique après le lot machines de guerre.

Base `d9c62b73`. Le moteur contient déjà la sélection dans l’armée, l’acteur de bataille, l’expérience, le remplacement, la bannière, la résurrection et la fiche du héros. Le réglage installé est désactivé dans la configuration de base. Le lot ajoute l’accès à ce parcours dans les options d’une nouvelle partie.

Le lot machines de guerre est validé et commité localement. La publication sur GitHub Pages attend l’accord explicite demandé après le refus de la revue automatique. Les deux lots conservent des commits distincts.

## Delta en cours

- L’option **Compagnons des héros** s’applique à une nouvelle partie classique. Le choix sauvegardé et l’activation propre à la campagne suivent leurs règles existantes.
- Le catalogue WoG v944 ajoute une entrée et conserve les tailles des versions précédentes. Le scénario mobile sélectionne l’option depuis le vrai panneau WoG et exerce le compagnon jusqu’à la résurrection.
- La compilation native incrémentale à deux tâches a passé sous le garde-fou, sans Docker. L’archive `outputs/vcmi-wasm-goonk-0.4.316-wog-hero-companions-engine.tar.gz` a pour SHA-256 `95ee304b5b53335c8a8d4c61cd7ddaf4b5a4c94c4fb575b4da8c883022e01e29`. Le parcours Chromium utilise ce moteur extrait dans son propre dossier de validation.
- Chromium a validé trois parcours. Le choix Oui sur un profil désactivé permet de sélectionner un paysan, de lui donner une bannière, de combattre, de gagner de l’expérience, de reprendre la sauvegarde et de le remplacer par un archange. La résurrection en ville débite le prix exact. Le choix Non sur un profil activé ne rend pas l’onglet. Le moteur testé a pour SHA-256 `e9bb5819277383109e1ead333151fc2153663b77c0aaf366f082a78d8deb602d`.
- Le site statique construit dans un dossier de compilation isolé passe le vérificateur de publication. Les 11 281 fichiers natifs correspondent aux 728 799 850 octets transportés.
- La suite Node exécutée en série passe avec 992 tests réussis, 40 ignorés et aucun échec. Les empreintes de l’inventaire lient les sources courantes. Les résultats des scénarios historiques conservent leurs moteurs d’origine.
- Les neuf tests Vitest ciblés, le lint JavaScript, le cliquet de commentaires et les deux tests C++ standalone ASan/UBSan passent.

## Validation prévue

Vérifier le choix Oui et Non depuis l’interface, la sélection d’une créature, le combat et l’expérience, la bannière, puis la résurrection en ville. Rejouer les tests des choix WoG et du format des sauvegardes. Exécuter les commandes longues localement sous le garde-fou, sans Docker, à priorité réduite, et limiter Ninja à deux tâches.

La publication sur GitHub Pages reste en attente d’un accord explicite.

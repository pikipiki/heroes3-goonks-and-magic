# Démontage du rappel du dernier sort

Le registre contient deux masquages pour la fabrique publique du rappel. Aucune instanciation dans le shell mobile actuel n’a été trouvée. La façade expose encore la fabrique. Sa preuve exerce directement le contrat du dernier sort, son absence après ouverture du grimoire et sa restitution après retour. Le renderer MUI démonte les descendants avant le retrait de l’hôte.

La première exécution a été arrêtée avant les tests. La branche est basée sur main et utilise les deux fichiers de verrouillage npm de cette base. La relance installe les dépendances avec npm ci.

Le test DOM simulant l’absence de document remplace aussi le renderer MUI, nouvelle dépendance du démontage. Le navigateur conserve le renderer réel.

Les 32 comparaisons Chromium et WebKit sont à l’identique. Le prochain contrôle exécute le hook exact du lot et mesure les quatre métriques du module modifié, sans rejouer les captures.

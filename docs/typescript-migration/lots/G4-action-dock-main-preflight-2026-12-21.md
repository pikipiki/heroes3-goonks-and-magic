# Démontage du dock sur la base Pages

Les trois ordres de tests DOM de 50896674990 sont verts. L’étape suivante a essayé d’exécuter directement la copie source du hook, qui ne porte pas de bit exécutable. Ce commit appelle la copie installée et vérifie que les entrées applicatives et les fixtures n’ont pas changé. Le contrôle de reprise vérifie l’absence de changement aux sources et fixtures, même quand la ligne du relais est identique. Le scénario Playwright et la comparaison de la dernière référence Pages restent requis avant publication.

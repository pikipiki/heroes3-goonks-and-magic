# Isolation de l’exception DOM du cumul 321

La trace 50893458187 identifie le bouton MUI principal de la navigation retiré manuellement dans le test de focus. La fixture exerce toujours la fermeture avec le bouton détaché et sa restitution se fait dans un bloc finally avant le prochain rendu React. Le contrôle compare les deux versions du dock sous trois ordres de tests.

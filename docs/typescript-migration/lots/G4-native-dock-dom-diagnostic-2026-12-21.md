# Isolation de l’exception DOM du cumul 321

La trace 50893458187 identifie le bouton MUI principal de la navigation retiré manuellement dans le test de focus. La fixture demande au renderer propriétaire de retirer la commande avant la fermeture du panneau et republie un état natif après les assertions. Le contrôle compare les deux versions du dock sous trois ordres de tests.

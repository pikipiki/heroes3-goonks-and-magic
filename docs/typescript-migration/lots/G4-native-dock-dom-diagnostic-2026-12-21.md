# Isolation de l’exception DOM du cumul 321

La suite générale a signalé un NotFoundError après un test de recrutement du commandant. Le diagnostic isole le test concerné et les contrats DOM proches. Le premier diagnostic reproduit la même exception sous les deux docks avec la graine 8. Le nouveau test envoie un état de sortie, restitue les actions et démonte les racines React par leur propriétaire avant de vider le DOM de test. Chaque résultat est enregistré. Toute exception reste bloquante.

# Couverture exhaustive bloquante

La mesure brute du runner Vitest passe ses 379 fichiers de tests, mais signale 37 mesures incomplètes lorsque les traces des processus Node et des navigateurs ne sont pas agrégées. Ce candidat découple l’exécution intégrale des tests du contrôle de couverture. Il authentifie le job et le reçu du rapport cumulatif, vérifie les sources et les verrous, puis applique la sélection exhaustive et les quatre critères à 100 % au rapport assemblé. La préqualification reste sur une branche de travail sans possibilité de déploiement.

Le hook du calendrier et le lint complet ont mesuré quatre suppressions de test devenues inutiles. Le candidat commun reprend cette baisse prouvée. Le contrôle cumulatif passe avant la suite complète, pour exposer le résultat de provenance dès sa fin, avec les mêmes seuils.

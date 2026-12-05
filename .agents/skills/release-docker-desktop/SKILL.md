---
name: release-docker-desktop
description: Ferme Docker Desktop sur le Mac après le dernier travail Docker de la session lorsque le moteur local est inoccupé. Utiliser après les tests et builds Docker pour libérer les ressources des workers Claude.
---

# Libérer Docker Desktop

- Dès la fin du dernier contrôle Docker du lot, lancer `bash .agents/skills/release-docker-desktop/scripts/close-if-idle.sh`. Attendre la fin des conteneurs et récupérer les résultats utiles avant cet appel.
- Pour regrouper la dernière commande Docker et la fermeture, lancer `bash .agents/skills/release-docker-desktop/scripts/close-if-idle.sh -- docker run --rm ...`. Le script conserve le code de sortie de la commande.
- Le script vérifie le contexte Docker Desktop local et la liste des conteneurs actifs avant l’arrêt normal de l’application. Si un autre projet ou une autre session utilise Docker, garder l’application ouverte et signaler les conteneurs actifs. La liste est un instantané. Garder aussi l’application ouverte si un lancement concurrent est en préparation et que cet usage est connu.

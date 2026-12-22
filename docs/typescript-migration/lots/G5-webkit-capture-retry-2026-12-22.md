# Reprise de capture WebKit

Pages 50928782156 a reçu `page.evaluate: Target crashed` pendant la capture en anglais au format téléphone 430. Le lot rattache ce diagnostic précis à l’unique reprise de capture déjà prévue et conserve le nettoyage des images du lot incomplet. Les assertions fonctionnelles et les échecs de deuxième tentative bloquent toujours. Vérifier Vitest, le lint et le hook en CI avant intégration.

La première exécution a passé les tests ciblés et le lint complet. Le hook a isolé le formatage du test paramétré. Ce commit applique le format de référence au seul fichier signalé. [CI initiale](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50933074480)

La CI corrigée passe les contrats du runner, le lint et le hook installé. Le registre de couverture authentifié des 330 sources remplace uniquement la carte du runner. [Cumul](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50941531369) Vérifier la publication du lot groupé. [Qualification](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50937913019)

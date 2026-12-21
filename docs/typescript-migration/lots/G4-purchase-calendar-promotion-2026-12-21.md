# Démontage du calendrier du bandeau d’achat

Quand le jour est absent ou invalide, le bandeau dispose le renderer du rappel et retire son hôte. La disposition compacte conserve son propre état, ce qui laisse le titre et les ressources en place. Le rappel se remonte quand le calendrier redevient valide.

Le [contrat DOM et les 32 comparaisons](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50913944817) passent. Le lot a passé le [hook et le lint complet](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50915041421) avec quatre suppressions de test et un masquage natif en moins. La couverture du fichier atteint les quatre mesures à 100 % et le [cumul 330](https://github.com/pikipiki/heroes3-goonks-and-magic/actions/runs/50915429263) préserve les autres cartes. Le lot du dernier sort est dans le commit précédent. Vérifier la publication commune des deux lots puis poursuivre le rapprochement avant P02.

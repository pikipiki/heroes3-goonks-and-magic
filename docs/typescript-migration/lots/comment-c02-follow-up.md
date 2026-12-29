# Contournements vérifiés dans les sources actives

Les empreintes de l’audit d’origine sont conservées dans `P01-07.md`. La
phrase d’origine a disparu des sources actives pour ces cas. Les comportements
ci-dessous ont encore un point d’entrée actuel. Une recherche GitHub sur le
périmètre et les valeurs existantes n’a relevé aucune issue du dépôt.

## Mesure du viewport après un changement de barre iOS

`bindViewportEvents` dans `src/browser/mobile-viewport-events.mts` échantillonne
le viewport toutes les 250 ms, en plus des événements de redimensionnement et
visibilité. Certaines transitions de barre peuvent se manifester sans événement
utilisable. Le suivi doit reproduire les transitions en portrait et paysage,
puis vérifier qu’un signal de mise en page ou une récupération bornée préserve
les dimensions et les zones tactiles après réveil.

## Attente d’une récompense de campagne

Le montage dans `src/browser/dialog-presentation.mts` déclenche une nouvelle
lecture après 120 ms entre l’événement et sa récompense. Ce délai peut expirer
avant la réception de l’état natif. Le test doit décaler la récompense au-delà
du délai historique et vérifier que la carte ne réapparaît pas entre les deux
états. L’acquittement du moteur doit permettre la transition dans les deux
ordres d’arrivée.

## Retour après un échec de connexion à une partie

Dans `src/browser/hosted-join.mts`, un échec pendant l’ouverture de la socket
attend une seconde lorsque l’état moteur indique encore une connexion. Le
suivi doit reproduire une fermeture lente. Le message et la reprise doivent
suivre la notification de déconnexion du moteur, y compris si l’état tarde.

## Mesure de la fenêtre des hommes de main après rotation

`work/browser-tests/wog-henchmen-prompt-cases.mjs` attend 350 ms avant la mesure
qui suit le changement de viewport. Le même parcours doit détecter le vrai
débordement après un changement de dimension, en repartant d’une condition de
mise en page observable indépendante de la durée du runner.

L’ancien masquage d’un second bouton concernait `web/ui/screen.mjs`, qui a été
retiré pendant P05. La recherche d’un équivalent dans le propriétaire actuel
reste à documenter avant d’ouvrir un suivi. Les archives de parcours et leurs
empreintes restent intactes. Les suivis ci-dessus sont préparés pour C02.

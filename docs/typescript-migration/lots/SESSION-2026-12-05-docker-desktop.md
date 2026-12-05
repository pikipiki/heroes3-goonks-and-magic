# Session du 5 décembre 2026 — Docker Desktop

Codex sur `main`, depuis `c49c3a44`. Compteur non exposé. Le lot de migration reste [P01-09](P01-09.md).

Le [skill partagé](../../../.agents/skills/release-docker-desktop/SKILL.md) et `AGENTS.md` demandent de libérer Docker Desktop après le dernier travail Docker lorsque le moteur local est inoccupé. Le script peut aussi envelopper la dernière commande d’un lot et conserver son code de sortie. Il vérifie le contexte Docker Desktop local et les conteneurs actifs avant l’arrêt normal.

Le validateur du skill et `bash -n` passent. Un Docker simulé vérifie l’arrêt sur moteur vide, le maintien d’un projet actif, le contexte distant, le moteur déjà arrêté et la propagation d’un code de sortie 13. L’appel réel garde Desktop ouvert pour `inventree-proxy` et `inventree-cache`.

La [CI du relais `6e10bc7`](https://github.com/pikipiki/heroes-goonk-relay/actions/runs/47504529005) est verte avec 61 tests. Le comparateur visuel du menu reste local. Les 96 paires passent sur macOS. Dix différences WebKit sous Linux restent à isoler avant de publier le contrôle bloquant. Reprendre cette comparaison avec le [relais P01-09](P01-09.md). Aucun changement de phase.

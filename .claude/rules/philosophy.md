# Philosophie Mockscene

## Principes fondateurs

1. **Gratuit & Open-Source** — MIT License, pas de paywall, pas de tracking
2. **Parité MCP** — Chaque outil Paper a un équivalent fonctionnel dans Mockscene
3. **Offline-First** — Tout tourne en local, aucun service cloud
4. **Standards Web** — HTML/CSS comme format natif, JSON pour la persistance
5. **Performance** — 500+ nodes fluides sur le canvas
6. **TypeScript Strict** — `strict: true`, zéro `any`, zéro `@ts-ignore`

## Cadre de décision

Quand tu hésites entre deux approches :
1. Celle qui est la plus simple gagne
2. Celle qui ne nécessite pas de dépendance externe gagne
3. Celle qui reste dans les standards web gagne
4. Celle qui n'ajoute pas de complexité pour le MCP gagne

## Ce que Mockscene n'est PAS

- Pas un clone pixel-perfect de Figma — c'est un outil MCP-first
- Pas un éditeur de code — le HTML est un format intermédiaire, pas l'UX principale
- Pas une plateforme collaborative — v1 est single-user
- Pas un framework de composants — les nodes design ne sont pas des React components réutilisables

## Anti-patterns

- Sur-ingénierie : pas de micro-services, pas de event sourcing, pas de CQRS
- Abstraction prématurée : 3 lignes dupliquées valent mieux qu'une abstraction fragile
- Feature creep : si ce n'est pas dans le mapping MCP, ça n'existe pas en v1
- Gold plating : un outil MCP qui fonctionne > une UI parfaite qui ne fonctionne pas

# /project:dev-refactor "$ARGUMENTS"

## Skills à charger
- mockscene-architecture

## Workflow

### Phase 1 — Analyze
1. Lire tout le code de la zone à refactorer
2. Identifier les dépendances et impacts
3. Proposer le plan de refactoring avec justification

### Phase 2 — Refactor
1. Modifications progressives — un fichier à la fois
2. Garder les tests verts après chaque étape
3. Pas de changement de comportement observable

### Phase 3 — Verify
1. `pnpm typecheck && pnpm test && pnpm lint`
2. Tous les tests existants doivent passer sans modification
3. Si un test doit changer → expliquer pourquoi

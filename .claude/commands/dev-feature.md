# /project:dev-feature "$ARGUMENTS"

## Skills à charger
- mockscene-architecture
- mockscene-canvas-engine (si feature canvas)
- mockscene-design-system (si feature UI)
- mockscene-mcp-protocol (si feature MCP)

## Workflow

### Phase 1 — Plan
1. Analyser le contexte : lire les fichiers concernés
2. Identifier les impacts sur le canvas engine, l'UI, le MCP
3. Proposer un plan en 3-5 étapes maximum
4. Attendre validation avant de coder

### Phase 2 — Implement
1. Créer/modifier les fichiers un par un
2. Respecter les règles TypeScript strict, design system, canvas engine
3. Écrire les tests unitaires pour les fonctions critiques

### Phase 3 — Stabilize
1. Exécuter `pnpm typecheck && pnpm test && pnpm lint`
2. Corriger les erreurs
3. Vérifier le dark mode si modification UI

### Phase 4 — Land
1. Déléguer au senior-reviewer pour review
2. Si APPROVED → prêt pour commit
3. Si BLOCKED → corriger et re-soumettre

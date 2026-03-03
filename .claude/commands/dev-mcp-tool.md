# /project:dev-mcp-tool "$ARGUMENTS"

## Skills à charger
- mockscene-mcp-protocol
- mockscene-data-model

## Workflow

### Phase 1 — Spec
1. Identifier l'outil Paper correspondant (consulter le mapping dans CLAUDE.md)
2. Lire la spécification dans le skill mockscene-mcp-protocol
3. Confirmer les inputs/outputs attendus

### Phase 2 — Implement
1. Créer le handler dans `packages/mcp-server/src/tools/<nom>.ts`
2. Définir le schema Zod pour la validation des inputs
3. Implémenter le handler côté web app (traitement de la commande WS)
4. Enregistrer l'outil dans le registry (`tools/index.ts`)

### Phase 3 — Test
1. Test unitaire du schema Zod (inputs valides et invalides)
2. Test unitaire du handler (mock du bridge)
3. Test d'intégration si possible (bridge réel)
4. `pnpm typecheck && pnpm test`

### Phase 4 — Verify parity
1. Comparer le comportement avec l'outil Paper correspondant
2. Vérifier que les paramètres et réponses sont compatibles
3. Documenter les différences éventuelles

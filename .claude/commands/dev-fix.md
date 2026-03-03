# /project:dev-fix "$ARGUMENTS"

## Workflow

### Phase 1 — Diagnose
1. Reproduire le bug (comprendre les symptômes)
2. Identifier la cause racine (grep, read, test)
3. Confirmer que le fix ne casse rien d'autre

### Phase 2 — Fix
1. Correction minimale — pas de refactoring opportuniste
2. Ajouter un test qui couvre le bug corrigé
3. Respecter les conventions existantes

### Phase 3 — Verify
1. `pnpm typecheck && pnpm test && pnpm lint`
2. Vérifier que le test du bug passe
3. Vérifier qu'aucun test existant n'est cassé

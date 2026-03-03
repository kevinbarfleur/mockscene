# /project:ops-land

## Workflow

1. Exécuter le Quality Gate :
   ```bash
   pnpm typecheck && pnpm test && pnpm lint
   ```
2. Si échec → corriger et retester
3. Si succès → préparer le commit :
   - `git status` pour voir les changements
   - `git diff --staged` pour vérifier
   - Commit avec le bon type : `feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `chore:`
4. Push sur la branche courante

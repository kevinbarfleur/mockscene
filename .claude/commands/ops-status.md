# /project:ops-status

## Workflow

1. `git status` — état du working tree
2. `git log --oneline -10` — derniers commits
3. `git branch -a` — branches
4. `pnpm typecheck` — état TypeScript
5. `pnpm test` — état des tests
6. Reporter un résumé structuré :
   - Branche courante
   - Fichiers modifiés
   - Tests passants/échouants
   - Erreurs TypeScript
   - Prochaines étapes recommandées

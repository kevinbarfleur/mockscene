# /project:dev-test "$ARGUMENTS"

## Skills à charger
- mockscene-architecture

## Workflow

1. Identifier la zone à tester
2. Vérifier la couverture existante (`pnpm test:coverage`)
3. Écrire les tests manquants (priorité P0 d'abord)
4. `pnpm test` — tout doit passer
5. Reporter la couverture avant/après

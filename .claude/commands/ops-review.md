# /project:ops-review

## Workflow

1. Déléguer au **senior-reviewer** agent
2. Attendre le verdict (APPROVED ou BLOCKED)
3. Déléguer au **design-system-guardian** si des modifications UI sont présentes
4. Si BLOCKED :
   - Lister les bloquants
   - Proposer les corrections
   - Attendre validation avant de corriger
5. Si APPROVED :
   - Confirmer que le code est prêt pour ops-land

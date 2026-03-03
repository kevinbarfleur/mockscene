# Mockscene — Workflow Reference

## Commandes

### dev/ — Développement

| Commande | Usage | Description |
|----------|-------|-------------|
| `/project:dev-feature` | `"nom feature"` | Nouvelle fonctionnalité (plan → implement → test → land) |
| `/project:dev-fix` | `"description bug"` | Correction de bug |
| `/project:dev-refactor` | `"zone à refactor"` | Refactoring architectural |
| `/project:dev-test` | `"zone à tester"` | Ajout/correction de tests |
| `/project:dev-mcp-tool` | `"nom outil"` | Implémenter un outil MCP |

### ops/ — Opérations

| Commande | Usage | Description |
|----------|-------|-------------|
| `/project:ops-land` | — | Finaliser : test → commit → push |
| `/project:ops-review` | — | Code review senior |
| `/project:ops-status` | — | État du repo et avancement |
| `/project:ops-plan` | `"objectif"` | Planifier sans coder |

## Hooks Actifs

| Hook | Trigger | Action |
|------|---------|--------|
| Quality Gate | Stop | `tsc + vitest + eslint` — bloque si échec |
| Scope Guard | PreToolUse (Write/Edit) | Vérifie principes non-négociables |
| Dangerous Cmds | PreToolUse (Bash) | Bloque `git push --force`, `rm -rf src/` |
| Post-Write Lint | PostToolUse (Write/Edit) | Lint async sur fichier modifié |

## Agents

| Agent | Modèle | Rôle |
|-------|--------|------|
| `senior-reviewer` | opus | Review finale, pouvoir de VETO |
| `canvas-architect` | opus | Moteur de rendu, système de nodes, performance |
| `mcp-engineer` | sonnet | Serveur MCP, outils, protocole, bridge WS |
| `ui-builder` | sonnet | Composants UI de l'app (sidebars, toolbar) |
| `test-runner` | sonnet | Vitest + Playwright |

## Scénarios Quotidiens

```bash
# Démarrer une feature
/project:dev-feature "node tree sidebar"

# Implémenter un outil MCP
/project:dev-mcp-tool "write_html"

# Review avant merge
/project:ops-review

# Commit et push
/project:ops-land
```

## Quality Gate

```bash
pnpm typecheck && pnpm test && pnpm lint
```

Les 3 doivent passer avant tout push. Le hook `stop-quality-gate.sh` l'enforce automatiquement.

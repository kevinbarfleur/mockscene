#!/bin/bash
# Hook: PreToolUse (Bash) — Bloque les commandes dangereuses

set -euo pipefail

COMMAND="${TOOL_INPUT:-}"

# git push --force
if echo "$COMMAND" | grep -qE 'git\s+push\s+.*(-f|--force)'; then
  echo "🚫 BLOQUÉ: git push --force est interdit. Utilise git push normal."
  exit 2
fi

# git reset --hard
if echo "$COMMAND" | grep -qE 'git\s+reset\s+--hard'; then
  echo "🚫 BLOQUÉ: git reset --hard est interdit. Risque de perte de travail."
  exit 2
fi

# git clean -f
if echo "$COMMAND" | grep -qE 'git\s+clean\s+-f'; then
  echo "🚫 BLOQUÉ: git clean -f est interdit."
  exit 2
fi

# rm -rf sur des répertoires critiques
if echo "$COMMAND" | grep -qE 'rm\s+-rf\s+(src/|packages/|\.claude/|node_modules/)'; then
  echo "🚫 BLOQUÉ: rm -rf sur un répertoire critique est interdit."
  exit 2
fi

exit 0

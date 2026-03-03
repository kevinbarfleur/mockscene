#!/bin/bash
# Hook: PostToolUse (Write/Edit) — Lint async sur le fichier modifié

set -euo pipefail

FILE="${TOOL_INPUT_FILE:-}"

# Vérifier que c'est un fichier TS/TSX/JS/JSX
if [[ ! "$FILE" =~ \.(ts|tsx|js|jsx)$ ]]; then
  exit 0
fi

# Vérifier que le fichier existe
if [ ! -f "$FILE" ]; then
  exit 0
fi

cd "$(git rev-parse --show-toplevel 2>/dev/null || echo ".")"

# Vérifier que eslint est disponible
if ! command -v pnpm &> /dev/null; then
  exit 0
fi

# Lint le fichier spécifique (async — warnings only)
pnpm eslint "$FILE" --no-error-on-unmatched-pattern 2>&1 || true

exit 0

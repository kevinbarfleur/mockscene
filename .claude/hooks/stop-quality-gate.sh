#!/bin/bash
# Hook: Stop — Quality Gate
# Bloque si tsc, vitest ou eslint échouent après des modifications de code.

set -euo pipefail

# Éviter les boucles infinies
if [ "${HOOK_EVENT_COUNT:-0}" -gt 3 ]; then
  exit 0
fi

# Vérifier si des fichiers code ont été modifiés dans cette session
TOOL_USES="${TOOL_USES:-}"
if ! echo "$TOOL_USES" | grep -qE '"tool":"(Write|Edit)"'; then
  exit 0
fi

cd "$(git rev-parse --show-toplevel 2>/dev/null || echo ".")"

# Vérifier que le projet est initialisé
if [ ! -f "package.json" ]; then
  exit 0
fi

ERRORS=""

# TypeScript
if command -v pnpm &> /dev/null && [ -f "tsconfig.json" ] || [ -d "packages" ]; then
  if ! pnpm typecheck 2>&1; then
    ERRORS="${ERRORS}\n❌ TypeScript: erreurs de types détectées"
  fi
fi

# Tests
if command -v pnpm &> /dev/null; then
  if ! pnpm test --run 2>&1; then
    ERRORS="${ERRORS}\n❌ Tests: des tests échouent"
  fi
fi

# Lint
if command -v pnpm &> /dev/null; then
  if ! pnpm lint 2>&1; then
    ERRORS="${ERRORS}\n❌ Lint: violations ESLint détectées"
  fi
fi

if [ -n "$ERRORS" ]; then
  echo -e "🚫 Quality Gate FAILED:${ERRORS}"
  echo ""
  echo "Corrige les erreurs avant de continuer."
  exit 2
fi

echo "✅ Quality Gate passed"
exit 0

#!/bin/bash
# Hook: SessionStart — Injecte le contexte projet au démarrage

set -euo pipefail

cd "$(git rev-parse --show-toplevel 2>/dev/null || echo ".")"

echo "=== Mockscene — Session Context ==="
echo ""

# Branche courante
BRANCH=$(git branch --show-current 2>/dev/null || echo "unknown")
echo "📌 Branch: $BRANCH"

# Derniers commits
echo ""
echo "📋 Recent commits:"
git log --oneline -5 2>/dev/null || echo "  (no commits yet)"

# Changements non commités
echo ""
CHANGES=$(git status --short 2>/dev/null | head -10)
if [ -n "$CHANGES" ]; then
  echo "📝 Uncommitted changes:"
  echo "$CHANGES"
else
  echo "✅ Working tree clean"
fi

echo ""
echo "==========================="

exit 0

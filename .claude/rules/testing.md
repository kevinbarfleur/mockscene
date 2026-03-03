# Testing — Règles

## Stack

- **Vitest** : tests unitaires et d'intégration
- **Playwright** : tests E2E
- **@testing-library/react** : tests de composants

## Quoi tester

| Zone | Type de test | Priorité |
|------|-------------|----------|
| Moteur de nodes (parser, styles) | Unit | P0 |
| Stores Zustand (mutations, selectors) | Unit | P0 |
| Outils MCP (input validation, output) | Unit | P0 |
| Coordonnées (screenToCanvas, etc.) | Unit | P0 |
| Command pattern (execute/undo) | Unit | P0 |
| Bridge WebSocket | Integration | P1 |
| Composants canvas (rendu nodes) | Component | P1 |
| Workflow complet MCP → canvas | E2E | P1 |
| UI panels (layers, properties) | Component | P2 |

## Quoi ne PAS tester

- Les composants coss ui eux-mêmes (déjà testés upstream)
- Le CSS / styles visuels (sauf régression critique)
- Les implémentations internes de Zustand
- Les types TypeScript (le compiler s'en charge)

## Conventions

```typescript
// Nom de fichier : adjacent au fichier testé
// parser.ts → parser.test.ts
// useCamera.ts → useCamera.test.ts

describe('Parser', () => {
  describe('parseHTML', () => {
    it('should convert a div to a Frame node', () => {
      // Arrange
      const html = '<div style="display:flex">Hello</div>';
      // Act
      const nodes = parseHTML(html);
      // Assert
      expect(nodes[0].type).toBe('frame');
    });
  });
});
```

## testID convention

```tsx
<div data-testid="layers-panel" />
<div data-testid="canvas-viewport" />
<div data-testid={`node-${node.id}`} />
```

## Quality Gate

```bash
pnpm typecheck && pnpm test && pnpm lint
```

Doit passer avant tout commit. Enforced par le hook `stop-quality-gate.sh`.

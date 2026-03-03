# Performance — Règles

## Objectifs chiffrés

| Métrique | Cible |
|----------|-------|
| First paint canvas | < 500ms |
| 500 nodes fluides | 60fps pan/zoom |
| Interaction latence | < 16ms (1 frame) |
| Write HTML → rendu | < 100ms |
| Memory (1000 nodes) | < 200MB |

## Viewport culling (P0)

```typescript
// Spatial index avec rbush
import RBush from 'rbush';

const tree = new RBush();
// Insert: { minX, minY, maxX, maxY, id }
// Query: tree.search(viewportBounds) → nodes visibles uniquement
```

- Rebuilder l'index quand les nodes sont ajoutés/supprimés
- Ne PAS rebuilder pendant le pan/zoom (les bounds ne changent pas)
- `visibility: hidden` via DOM direct sur les nodes hors viewport

## CSS obligatoire sur les design nodes

```css
.mockscene-node {
  position: absolute;
  contain: layout style paint;
  transform: translate3d(var(--x), var(--y), 0);
}
```

## Zustand — granularité des selectors

```typescript
// OUI — selector granulaire, re-render uniquement si CE node change
const node = useDocumentStore(s => s.nodes[id]);

// NON — re-render à chaque changement du store
const { nodes } = useDocumentStore();
```

## React.memo sur les nodes canvas

Chaque composant de node sur le canvas DOIT être wrapped avec `React.memo` :

```typescript
const FrameNode = React.memo(function FrameNode({ node }: Props) {
  // ...
});
```

## Layers panel — virtualisation

Le panel de layers utilise `@tanstack/virtual` ou `react-window` :
- Flatten l'arbre en array pour la virtualisation
- Seules les lignes visibles sont rendues
- Hauteur fixe par ligne (ou estimation dynamique)

## Batching des mises à jour MCP

Les outils MCP batch (update_styles, set_text_content) doivent :
1. Collecter tous les changements
2. Les appliquer en une seule mutation Zustand
3. Un seul re-render React
4. Pas de boucle `forEach` avec `setState` individuel

## Mesure

- React DevTools Profiler pour identifier les re-renders inutiles
- Performance DevTools pour les frames drops pendant pan/zoom
- `performance.mark()` / `performance.measure()` aux points critiques

# React Patterns — Règles

## Structure des composants

```tsx
// 1. Imports
import { useCallback, useRef } from 'react';
import { cn } from '@/lib/utils';

// 2. Types (si petit, sinon fichier séparé)
interface Props { ... }

// 3. Composant (function declaration, pas arrow)
function MonComposant({ prop1, prop2 }: Props) {
  // hooks en premier
  // handlers
  // render
  return (...);
}

// 4. Export nommé (pas de default export)
export { MonComposant };
```

## Règles de base

- **Function declarations** pour les composants, pas arrow functions
- **Named exports** uniquement, pas de `export default`
- **Props destructurées** dans la signature
- **Pas de prop drilling** au-delà de 2 niveaux — utiliser Zustand
- **Pas de `useEffect` pour la logique métier** — seulement pour la synchronisation avec l'extérieur

## State management — Zustand

- Un store par domaine : `useDocumentStore`, `useSelectionStore`, `useViewportStore`, `useHistoryStore`
- Selectors pour éviter les re-renders inutiles : `useDocumentStore(s => s.nodes[id])`
- Immer middleware pour les mutations du flat map de nodes
- Actions dans le store, pas dans les composants

## Performance canvas

- `React.memo()` sur les composants de nodes rendus sur le canvas
- **Bypass React pendant le pan/zoom** : manipuler le DOM via `useRef` + `style.transform`
- Commit camera state dans Zustand uniquement au `pointerup`
- `contain: layout style paint` sur chaque node DOM (sauf flow children)

## Hooks custom

- Préfixe `use`
- Un hook = une responsabilité
- Pas de hooks qui retournent plus de 3 valeurs — utiliser un objet
- Pas de hooks qui font des side effects silencieux

## Événements

- `onPointerDown/Move/Up` au lieu de `onMouse*` (supporte touch + pen)
- `onWheel` sur le viewport pour zoom/pan
- `e.stopPropagation()` avec parcimonie — préférer le bubbling

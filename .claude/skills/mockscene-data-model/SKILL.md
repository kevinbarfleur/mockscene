# Skill : Data Model

## Types principaux

```typescript
// === Document ===

interface MocksceneDocument {
  id: string;
  name: string;
  pages: MockscenePage[];
  fonts: string[];
  createdAt: number;
  updatedAt: number;
}

interface MockscenePage {
  id: string;
  name: string;
  nodes: Record<string, MocksceneNode>;  // Flat map — source de vérité
  rootIds: string[];                // IDs des scenes (ordre d'affichage)
}

// === Nodes ===

type NodeType = 'scene' | 'frame' | 'text' | 'image' | 'svg';

interface MocksceneNode {
  id: string;
  type: NodeType;
  name: string;
  parentId: string | null;
  childrenIds: string[];
  childIndex: number;       // Ordre parmi les siblings

  // Géométrie (canvas space)
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;         // Degrés

  // Apparence
  opacity: number;          // 0-1
  visible: boolean;
  locked: boolean;

  // Styles CSS (camelCase)
  styles: Record<string, string | number>;

  // Type-specific
  textContent?: string;     // Pour type === 'text'
  imageSrc?: string;        // Pour type === 'image'
  svgContent?: string;      // Pour type === 'svg'
}

// === Camera ===

interface Camera {
  x: number;
  y: number;
  z: number;  // zoom level
}

// === Sélection ===

interface SelectionState {
  nodeIds: string[];
  rubberBand: Rect | null;
}

// === Geometry ===

interface Point {
  x: number;
  y: number;
}

interface Size {
  width: number;
  height: number;
}

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}
```

## Stores Zustand

### DocumentStore

```typescript
interface DocumentStore {
  // State
  document: MocksceneDocument;
  currentPageId: string;
  nodes: Record<string, MocksceneNode>;  // Alias vers current page nodes
  rootIds: string[];

  // Actions CRUD
  addNode(node: MocksceneNode): void;
  updateNode(id: string, changes: Partial<MocksceneNode>): void;
  deleteNode(id: string): void;
  duplicateNode(id: string, parentId?: string): string; // returns new ID
  moveNode(id: string, newParentId: string, childIndex: number): void;

  // Actions batch
  updateStyles(updates: Array<{ nodeIds: string[], styles: Record<string, string | number> }>): void;
  setTextContent(updates: Array<{ nodeId: string, textContent: string }>): void;
  deleteNodes(ids: string[]): void;
  renameNodes(updates: Array<{ nodeId: string, name: string }>): void;

  // Scene
  createArtboard(name: string, styles?: Record<string, string | number>): string;
}
```

### SelectionStore

```typescript
interface SelectionStore {
  selectedIds: string[];
  rubberBand: Rect | null;

  select(ids: string[]): void;
  toggle(id: string): void;
  clear(): void;
  selectAll(): void;
  setRubberBand(rect: Rect | null): void;
}
```

### ViewportStore

```typescript
interface ViewportStore {
  camera: Camera;
  viewportSize: Size;

  pan(dx: number, dy: number): void;
  zoom(delta: number, cursor: Point): void;
  zoomTo(level: number, center?: Point): void;
  zoomToFit(bounds: Bounds): void;
  setViewportSize(size: Size): void;
}
```

### HistoryStore

```typescript
interface HistoryStore {
  canUndo: boolean;
  canRedo: boolean;

  execute(command: Command): void;
  undo(): void;
  redo(): void;
  clear(): void;
}
```

## Persistance

Le document est sauvegardé en JSON dans le filesystem local :

```
~/.mockscene/documents/
  ├── <doc-id>.json
  └── <doc-id>.json
```

Format : `JSON.stringify(MocksceneDocument)` — le flat map se sérialise naturellement.

Auto-save toutes les 30s si des modifications ont eu lieu.

## Valeurs par défaut

```typescript
const DEFAULT_ARTBOARD_DESKTOP = { width: 1440, height: 900 };
const DEFAULT_ARTBOARD_TABLET = { width: 768, height: 1024 };
const DEFAULT_ARTBOARD_MOBILE = { width: 390, height: 844 };

const DEFAULT_CAMERA: Camera = { x: 0, y: 0, z: 1 };

const DEFAULT_NODE_STYLES: Record<string, string | number> = {
  display: 'flex',
  flexDirection: 'column',
};
```

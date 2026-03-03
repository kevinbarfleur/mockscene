# Skill : Canvas Engine

## Vue d'ensemble

Le canvas Mockscene est un plan infini DOM-based où les design nodes sont des éléments HTML positionnés via CSS transforms. L'approche est similaire à tldraw.

## Système de coordonnées

### Camera

```typescript
interface Camera {
  x: number;  // pan offset X (canvas space)
  y: number;  // pan offset Y (canvas space)
  z: number;  // zoom level (1 = 100%)
}

const ZOOM_MIN = 0.1;
const ZOOM_MAX = 10;
const ZOOM_STEP = 0.05;
```

### Conversions

```typescript
function screenToCanvas(point: Point, camera: Camera): Point {
  return {
    x: point.x / camera.z - camera.x,
    y: point.y / camera.z - camera.y,
  };
}

function canvasToScreen(point: Point, camera: Camera): Point {
  return {
    x: (point.x + camera.x) * camera.z,
    y: (point.y + camera.y) * camera.z,
  };
}
```

### Pan

```typescript
function handlePan(dx: number, dy: number, camera: Camera): Camera {
  return {
    ...camera,
    x: camera.x - dx / camera.z,
    y: camera.y - dy / camera.z,
  };
}
```

### Zoom (centré sur curseur)

```typescript
function handleZoom(
  delta: number,
  cursorScreen: Point,
  camera: Camera,
): Camera {
  const newZ = clamp(camera.z - delta * ZOOM_STEP, ZOOM_MIN, ZOOM_MAX);
  const cursorCanvas = screenToCanvas(cursorScreen, camera);
  return {
    x: -(cursorCanvas.x - cursorScreen.x / newZ),
    y: -(cursorCanvas.y - cursorScreen.y / newZ),
    z: newZ,
  };
}
```

## Structure DOM du viewport

```html
<div class="viewport" style="position: relative; overflow: hidden; width: 100%; height: 100%;">
  <!-- Canvas layer: transformé par la camera -->
  <div class="canvas-layer" style="
    transform-origin: 0 0;
    transform: scale(var(--camera-z)) translate(var(--camera-x), var(--camera-y));
  ">
    <!-- Design nodes -->
    <div class="mockscene-node" style="
      position: absolute;
      contain: layout style paint;
      transform: translate3d(100px, 200px, 0);
      width: 300px;
      height: 200px;
    ">
      <!-- Contenu du node -->
    </div>
  </div>

  <!-- Overlay layer: PAS transformé, en screen space -->
  <div class="overlay-layer" style="position: absolute; inset: 0; pointer-events: none;">
    <!-- Boîtes de sélection, handles de resize, rubber band -->
  </div>
</div>
```

## Viewport culling avec rbush

```typescript
import RBush from 'rbush';

interface SpatialItem {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  id: string;
}

class SpatialIndex {
  private tree = new RBush<SpatialItem>();

  rebuild(nodes: Record<string, MocksceneNode>) {
    const items = Object.values(nodes).map(n => ({
      minX: n.x,
      minY: n.y,
      maxX: n.x + n.width,
      maxY: n.y + n.height,
      id: n.id,
    }));
    this.tree.clear();
    this.tree.load(items);
  }

  queryViewport(camera: Camera, viewportSize: Size): string[] {
    const topLeft = screenToCanvas({ x: 0, y: 0 }, camera);
    const bottomRight = screenToCanvas(
      { x: viewportSize.width, y: viewportSize.height },
      camera,
    );
    return this.tree
      .search({
        minX: topLeft.x,
        minY: topLeft.y,
        maxX: bottomRight.x,
        maxY: bottomRight.y,
      })
      .map(item => item.id);
  }
}
```

## Sélection

### Click

```typescript
function handleNodeClick(nodeId: string, event: PointerEvent) {
  if (event.shiftKey || event.metaKey) {
    selectionStore.toggle(nodeId);
  } else {
    selectionStore.set([nodeId]);
  }
}
```

### Rubber band

1. `pointerdown` sur le fond du canvas → enregistrer le point de départ
2. `pointermove` → dessiner le rectangle dans l'overlay layer
3. `pointerup` → query le spatial index pour les nodes dans le rectangle
4. Seuil de 5px pour distinguer click vs drag

## Undo/Redo — Command Pattern

```typescript
interface Command {
  execute(): void;
  undo(): void;
  description: string;
}

class HistoryManager {
  private undoStack: Command[] = [];
  private redoStack: Command[] = [];

  execute(cmd: Command) {
    cmd.execute();
    this.undoStack.push(cmd);
    this.redoStack = [];
  }

  undo() {
    const cmd = this.undoStack.pop();
    if (cmd) {
      cmd.undo();
      this.redoStack.push(cmd);
    }
  }

  redo() {
    const cmd = this.redoStack.pop();
    if (cmd) {
      cmd.execute();
      this.undoStack.push(cmd);
    }
  }
}
```

### Batching pendant le drag

```typescript
class MoveCommand implements Command {
  constructor(
    private nodeId: string,
    private from: Point,
    private to: Point,
  ) {}

  execute() { updateNode(this.nodeId, this.to); }
  undo() { updateNode(this.nodeId, this.from); }
  description = 'Move node';
}

// Usage pendant un drag:
// 1. pointerdown: capturer `from`
// 2. pointermove: manipuler DOM directement (pas de Command)
// 3. pointerup: créer UN SEUL MoveCommand(from, finalPosition)
```

## Raccourcis clavier

| Action | Raccourci |
|--------|-----------|
| Undo | Cmd+Z |
| Redo | Cmd+Shift+Z |
| Select all | Cmd+A |
| Deselect | Escape |
| Delete | Backspace / Delete |
| Duplicate | Cmd+D |
| Copy | Cmd+C |
| Paste | Cmd+V |
| Move 1px | Arrows |
| Move 10px | Shift+Arrows |
| Zoom in | Cmd+= |
| Zoom out | Cmd+- |
| Zoom to fit | Cmd+1 |
| Zoom to 100% | Cmd+0 |

# Canvas Engine — Règles

## Architecture

Le canvas est 100% DOM-based (pas de Canvas 2D ni WebGL).
Chaque node design est un élément HTML positionné via CSS transforms.

```
<div class="viewport">           ← overflow: hidden, écoute wheel/pointer
  <div class="canvas-layer">     ← transform: scale(z) translate(x, y)
    <div class="node" />         ← position: absolute, transform: translate
    <div class="node" />
  </div>
  <div class="overlay-layer">   ← sélection overlay (pas transformé)
  </div>
</div>
```

## Système de coordonnées

Deux espaces coexistent toujours :
- **Screen space** : pixels viewport navigateur
- **Canvas space** : coordonnées virtuelles du plan infini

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

**TOUJOURS** convertir les coordonnées avant de les stocker ou comparer.

## Camera (zoom/pan)

- Objet : `{ x: number, y: number, z: number }` (pan x, pan y, zoom)
- Zoom centré sur le curseur (ajuster x/y en même temps que z)
- Pinch-to-zoom : `event.ctrlKey === true` sur les événements wheel
- Limites : zoom min 0.1, zoom max 10
- Appliquer via CSS : `transform: scale(${z}) translate(${x}px, ${y}px)` + `transformOrigin: 0 0`

## Positionnement des nodes

- `position: absolute` + `transform: translate(x, y)` — JAMAIS `top`/`left` pour le positionnement dynamique
- `transform: translate3d(x, y, 0)` pour forcer la composition GPU
- `contain: layout style paint` sur CHAQUE node (sauf flow children)

## Viewport culling (CRITIQUE)

- Spatial index via **rbush** (R-tree)
- À chaque changement de camera, query les nodes visibles
- `visibility: hidden` sur les nodes hors viewport (manipulation DOM directe, pas React state)
- Viser : seulement les nodes visibles sont rendus activement

## Interactions (viewer mode)

Mockscene est un **viewer MCP** — pas d'édition directe des nodes par l'utilisateur.

**Navigation** :
- Wheel : pan horizontal/vertical
- Ctrl/Cmd + Wheel : zoom centré sur le curseur
- Middle-click drag ou Space + drag : pan libre
- DOM manipulé directement pendant le pan, commit Zustand au `pointerup`

**Sélection** (lecture seule, pour inspection) :
- Click : sélectionner le node
- Shift+Click : toggle dans la sélection
- Escape : tout désélectionner
- Overlay de sélection (bordure bleue) dans une couche séparée

**Interdit** (viewer-only) :
- Drag/déplacement de nodes
- Resize avec handles
- Rubber band (sélection rectangle)

## Anti-patterns INTERDITS

- `getBoundingClientRect()` pendant un `pointermove` (layout thrashing)
- Re-render React de tout le canvas à chaque frame
- `useEffect` pour écouter les événements canvas (utiliser des listeners directs)
- `top`/`left` pour le positionnement de nodes
- Nesting profond de composants React pour les nodes (garder plat)
- Code d'édition directe (drag, resize) — toute modification passe par le MCP

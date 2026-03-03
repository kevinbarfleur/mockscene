import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Camera, Point } from '@/types/viewport';
import type { MocksceneNode } from '@/types/document';
import { DEFAULT_CAMERA, MIN_ZOOM, MAX_ZOOM } from '@/types/viewport';
import { computeFitCamera } from '@/stores/viewport';
import { useDocumentStore } from '@/stores/document';
import { useSelectionStore } from '@/stores/selection';
import { useNodeScreenRects } from '@/hooks/useNodeScreenRects';
import { DesignNode } from '@/components/canvas/DesignNode';
import { SelectionOverlay } from '@/components/canvas/SelectionOverlay';

const ZOOM_SPEED = 0.001;
const EMPTY_NODES: Record<string, MocksceneNode> = {};

interface ScenePreviewCanvasProps {
  sceneId: string;
}

/**
 * Autonomous mini-canvas scoped to a single scene.
 *
 * Uses a LOCAL camera (useState + ref) — independent from the global
 * useViewportStore so it doesn't conflict with the main Canvas.
 *
 * Same pattern as Canvas.tsx + useCanvasEvents.ts:
 * - React state `camera` drives the inline style transform on render
 * - During continuous interactions (pan), DOM is updated directly via ref
 * - State committed on pointerUp / discrete wheel events so overlays sync
 */
function ScenePreviewCanvas({ sceneId }: ScenePreviewCanvasProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const canvasLayerRef = useRef<HTMLDivElement>(null);

  const [camera, setCamera] = useState<Camera>(DEFAULT_CAMERA);
  const cameraRef = useRef<Camera>(DEFAULT_CAMERA);
  const pendingCameraRef = useRef<Point | null>(null);
  const panningRef = useRef(false);
  const startScreenRef = useRef<Point>({ x: 0, y: 0 });
  const startCameraRef = useRef<Point>({ x: 0, y: 0 });
  const spaceDownRef = useRef(false);

  const nodes = useDocumentStore(
    (s) => s.document.pages[s.activePageIndex]?.nodes ?? EMPTY_NODES,
  );
  const scene = nodes[sceneId];

  const selectedIds = useSelectionStore((s) => s.selectedIds);
  const select = useSelectionStore((s) => s.select);
  const toggle = useSelectionStore((s) => s.toggle);
  const clearSelection = useSelectionStore((s) => s.clearSelection);

  // Sync ref with committed state
  useLayoutEffect(() => {
    cameraRef.current = camera;
  }, [camera]);

  // Apply camera transform to canvas layer DOM element directly
  // (same pattern as useCanvasEvents.ts applyCameraTransform)
  const applyCameraTransform = useCallback(
    (x: number, y: number, z: number) => {
      const layer = canvasLayerRef.current;
      if (layer) {
        layer.style.transform = `scale(${z}) translate(${x}px, ${y}px)`;
      }
    },
    [],
  );

  // Auto-fit when sceneId changes
  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || !scene) return;

    const rect = viewport.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const bounds = {
      minX: scene.x,
      minY: scene.y,
      maxX: scene.x + scene.width,
      maxY: scene.y + scene.height,
    };

    const fitted = computeFitCamera(rect.width, rect.height, bounds, 24);
    cameraRef.current = fitted;
    setCamera(fitted);
    applyCameraTransform(fitted.x, fitted.y, fitted.z);
  }, [sceneId, scene, applyCameraTransform]);

  // Wheel — non-passive for preventDefault
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    function onWheel(e: WheelEvent) {
      e.preventDefault();
      e.stopPropagation();

      const rect = viewportRef.current?.getBoundingClientRect();
      if (!rect) return;

      const prev = cameraRef.current;
      let cam: Camera;

      if (e.ctrlKey || e.metaKey) {
        const cursorX = e.clientX - rect.left;
        const cursorY = e.clientY - rect.top;
        const delta = -e.deltaY * ZOOM_SPEED;
        const newZ = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, prev.z * (1 + delta)));
        cam = {
          x: cursorX / newZ - cursorX / prev.z + prev.x,
          y: cursorY / newZ - cursorY / prev.z + prev.y,
          z: newZ,
        };
      } else {
        cam = {
          x: prev.x - e.deltaX / prev.z,
          y: prev.y - e.deltaY / prev.z,
          z: prev.z,
        };
      }

      cameraRef.current = cam;
      setCamera(cam);
      applyCameraTransform(cam.x, cam.y, cam.z);
    }

    viewport.addEventListener('wheel', onWheel, { passive: false });
    return () => viewport.removeEventListener('wheel', onWheel);
  }, [applyCameraTransform]);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const viewport = viewportRef.current;
      if (!viewport) return;

      const rect = viewport.getBoundingClientRect();
      startScreenRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      const cam = cameraRef.current;
      startCameraRef.current = { x: cam.x, y: cam.y };
      pendingCameraRef.current = null;

      if (e.button === 1 || (e.button === 0 && spaceDownRef.current)) {
        panningRef.current = true;
        viewport.style.cursor = 'grabbing';
        viewport.setPointerCapture(e.pointerId);
        return;
      }

      if (e.button !== 0) return;

      const target = e.target as HTMLElement;
      const nodeEl = target.closest('[data-node-id]');
      if (nodeEl) {
        const nodeId = nodeEl.getAttribute('data-node-id');
        if (nodeId) {
          if (e.shiftKey) {
            toggle(nodeId);
          } else {
            select(nodeId);
          }
          return;
        }
      }

      if (!e.shiftKey) {
        clearSelection();
      }
    },
    [select, toggle, clearSelection],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!panningRef.current) return;

      const viewport = viewportRef.current;
      if (!viewport) return;

      const rect = viewport.getBoundingClientRect();
      const screenX = e.clientX - rect.left;
      const screenY = e.clientY - rect.top;
      const cam = cameraRef.current;
      const dx = (screenX - startScreenRef.current.x) / cam.z;
      const dy = (screenY - startScreenRef.current.y) / cam.z;
      const newX = startCameraRef.current.x + dx;
      const newY = startCameraRef.current.y + dy;

      applyCameraTransform(newX, newY, cam.z);
      pendingCameraRef.current = { x: newX, y: newY };
    },
    [applyCameraTransform],
  );

  const onPointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const viewport = viewportRef.current;
      if (!viewport) return;

      viewport.releasePointerCapture(e.pointerId);

      if (panningRef.current) {
        const pending = pendingCameraRef.current;
        if (pending) {
          const cam: Camera = { ...cameraRef.current, x: pending.x, y: pending.y };
          cameraRef.current = cam;
          setCamera(cam);
          pendingCameraRef.current = null;
        }
        viewport.style.cursor = spaceDownRef.current ? 'grab' : '';
        panningRef.current = false;
      }
    },
    [],
  );

  const selectedArray = Array.from(selectedIds);
  const nodeRects = useNodeScreenRects(selectedArray, viewportRef, camera);

  if (!scene) return null;

  return (
    <div
      ref={viewportRef}
      className="relative h-full w-full overflow-hidden bg-muted"
      data-testid="scene-preview-viewport"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
    >
      {/* Canvas layer — transform driven by camera state,
          overridden by applyCameraTransform during pan */}
      <div
        ref={canvasLayerRef}
        className="absolute inset-0"
        style={{
          transformOrigin: '0 0',
          transform: `scale(${camera.z}) translate(${camera.x}px, ${camera.y}px)`,
        }}
      >
        <DesignNode node={scene} nodes={nodes} />
      </div>

      <div className="pointer-events-none absolute inset-0">
        <SelectionOverlay selectedIds={selectedArray} nodeRects={nodeRects} />
      </div>
    </div>
  );
}

export { ScenePreviewCanvas };

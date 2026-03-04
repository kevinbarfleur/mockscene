import { useCallback, useEffect, useRef } from 'react';
import type { InteractionMode } from '@/types/canvas';
import type { Point } from '@/types/viewport';
import { useDocumentStore } from '@/stores/document';
import { useViewportStore } from '@/stores/viewport';
import { useSelectionStore } from '@/stores/selection';
import { useHistoryStore } from '@/stores/history';
import { useShortcutsDialogStore } from '@/stores/shortcuts';

const ZOOM_SPEED = 0.001;

function getNodesBoundingBox() {
  const page = useDocumentStore.getState().activePage();
  if (!page) return null;
  const ids = Object.keys(page.nodes);
  if (ids.length === 0) return null;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const id of ids) {
    const node = page.nodes[id];
    if (!node) continue;
    minX = Math.min(minX, node.x);
    minY = Math.min(minY, node.y);
    maxX = Math.max(maxX, node.x + node.width);
    maxY = Math.max(maxY, node.y + node.height);
  }

  return { minX, minY, maxX, maxY };
}

interface CanvasEventsOptions {
  viewportRef: React.RefObject<HTMLDivElement | null>;
  canvasLayerRef: React.RefObject<HTMLDivElement | null>;
}

export function useCanvasEvents({
  viewportRef,
  canvasLayerRef,
}: CanvasEventsOptions) {
  const modeRef = useRef<InteractionMode>('idle');
  const startScreenRef = useRef<Point>({ x: 0, y: 0 });
  const startCameraRef = useRef<Point>({ x: 0, y: 0 });
  const pendingCameraRef = useRef<Point | null>(null);
  const spaceDownRef = useRef(false);

  // Apply camera transform to canvas layer DOM element
  const applyCameraTransform = useCallback(
    (x: number, y: number, z: number) => {
      const layer = canvasLayerRef.current;
      if (layer) {
        layer.style.transform = `scale(${z}) translate(${x}px, ${y}px)`;
      }
    },
    [canvasLayerRef],
  );

  // Wheel zoom — must be non-passive for preventDefault
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    function onWheel(e: WheelEvent) {
      e.preventDefault();

      const rect = viewportRef.current?.getBoundingClientRect();
      if (!rect) return;

      const { camera, zoomTo, pan } = useViewportStore.getState();

      if (e.ctrlKey || e.metaKey) {
        const cursorX = e.clientX - rect.left;
        const cursorY = e.clientY - rect.top;
        const delta = -e.deltaY * ZOOM_SPEED;
        const newZ = camera.z * (1 + delta);
        zoomTo(newZ, { x: cursorX, y: cursorY });
      } else {
        pan(-e.deltaX / camera.z, -e.deltaY / camera.z);
      }

      const updated = useViewportStore.getState().camera;
      applyCameraTransform(updated.x, updated.y, updated.z);
    }

    viewport.addEventListener('wheel', onWheel, { passive: false });
    return () => viewport.removeEventListener('wheel', onWheel);
  }, [viewportRef, applyCameraTransform]);

  // Keystoryboard: space for pan mode, escape for deselect, undo/redo
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.code === 'Space' && !e.repeat) {
        spaceDownRef.current = true;
        if (viewportRef.current) {
          viewportRef.current.style.cursor = 'grab';
        }
      }
      if (e.code === 'Escape') {
        useSelectionStore.getState().clearSelection();
      }
      // Undo: Ctrl/Cmd+Z
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ' && !e.shiftKey) {
        e.preventDefault();
        useHistoryStore.getState().undo();
      }
      // Redo: Ctrl/Cmd+Shift+Z
      if ((e.ctrlKey || e.metaKey) && e.code === 'KeyZ' && e.shiftKey) {
        e.preventDefault();
        useHistoryStore.getState().redo();
      }

      // Zoom to fit: Ctrl/Cmd+0
      if ((e.ctrlKey || e.metaKey) && e.code === 'Digit0') {
        e.preventDefault();
        const rect = viewportRef.current?.getBoundingClientRect();
        const bounds = getNodesBoundingBox();
        if (rect && bounds) {
          const { zoomToFit } = useViewportStore.getState();
          zoomToFit(rect.width, rect.height, bounds);
          const cam = useViewportStore.getState().camera;
          applyCameraTransform(cam.x, cam.y, cam.z);
        }
      }

      // Zoom to 100%: Ctrl/Cmd+1
      if ((e.ctrlKey || e.metaKey) && e.code === 'Digit1') {
        e.preventDefault();
        const rect = viewportRef.current?.getBoundingClientRect();
        const center = rect
          ? { x: rect.width / 2, y: rect.height / 2 }
          : undefined;
        useViewportStore.getState().zoomToActual(center);
        const cam = useViewportStore.getState().camera;
        applyCameraTransform(cam.x, cam.y, cam.z);
      }

      // Zoom in: Ctrl/Cmd+=
      if ((e.ctrlKey || e.metaKey) && e.code === 'Equal') {
        e.preventDefault();
        const rect = viewportRef.current?.getBoundingClientRect();
        const center = rect
          ? { x: rect.width / 2, y: rect.height / 2 }
          : undefined;
        useViewportStore.getState().zoomIn(center);
        const cam = useViewportStore.getState().camera;
        applyCameraTransform(cam.x, cam.y, cam.z);
      }

      // Zoom out: Ctrl/Cmd+-
      if ((e.ctrlKey || e.metaKey) && e.code === 'Minus') {
        e.preventDefault();
        const rect = viewportRef.current?.getBoundingClientRect();
        const center = rect
          ? { x: rect.width / 2, y: rect.height / 2 }
          : undefined;
        useViewportStore.getState().zoomOut(center);
        const cam = useViewportStore.getState().camera;
        applyCameraTransform(cam.x, cam.y, cam.z);
      }

      // Keyboard shortcuts dialog: ?
      if (
        e.key === '?' &&
        !(e.target instanceof HTMLInputElement) &&
        !(e.target instanceof HTMLTextAreaElement) &&
        !(e.target as HTMLElement).isContentEditable
      ) {
        useShortcutsDialogStore.getState().toggle();
      }
    }

    function onKeyUp(e: KeyboardEvent) {
      if (e.code === 'Space') {
        spaceDownRef.current = false;
        if (viewportRef.current && modeRef.current === 'idle') {
          viewportRef.current.style.cursor = '';
        }
      }
    }

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [viewportRef, applyCameraTransform]);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const viewport = viewportRef.current;
      if (!viewport) return;

      const rect = viewport.getBoundingClientRect();
      const screenX = e.clientX - rect.left;
      const screenY = e.clientY - rect.top;

      startScreenRef.current = { x: screenX, y: screenY };
      const camera = useViewportStore.getState().camera;
      startCameraRef.current = { x: camera.x, y: camera.y };
      pendingCameraRef.current = null;

      // 1. Middle click or space+left → panning
      if (e.button === 1 || (e.button === 0 && spaceDownRef.current)) {
        modeRef.current = 'panning';
        viewport.style.cursor = 'grabbing';
        viewport.setPointerCapture(e.pointerId);
        return;
      }

      if (e.button !== 0) return;

      const target = e.target as HTMLElement;

      // 2. Click on node → select it
      const nodeEl = target.closest('[data-node-id]');
      if (nodeEl) {
        const nodeId = nodeEl.getAttribute('data-node-id');
        if (nodeId) {
          const selection = useSelectionStore.getState();
          if (e.altKey) {
            // Alt+Click → select parent frame/scene
            const page = useDocumentStore.getState().activePage();
            const node = page?.nodes[nodeId];
            selection.select(node?.parentId ?? nodeId);
          } else if (e.shiftKey) {
            selection.toggle(nodeId);
          } else if (!selection.selectedIds.has(nodeId)) {
            selection.select(nodeId);
          }
          return;
        }
      }

      // 3. Click on empty canvas → clear selection
      if (!e.shiftKey) {
        useSelectionStore.getState().clearSelection();
      }
    },
    [viewportRef],
  );

  const onPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const viewport = viewportRef.current;
      if (!viewport) return;

      if (modeRef.current === 'panning') {
        const rect = viewport.getBoundingClientRect();
        const screenX = e.clientX - rect.left;
        const screenY = e.clientY - rect.top;
        const camera = useViewportStore.getState().camera;
        const dx = (screenX - startScreenRef.current.x) / camera.z;
        const dy = (screenY - startScreenRef.current.y) / camera.z;
        const newX = startCameraRef.current.x + dx;
        const newY = startCameraRef.current.y + dy;

        applyCameraTransform(newX, newY, camera.z);
        pendingCameraRef.current = { x: newX, y: newY };
      }
    },
    [viewportRef, applyCameraTransform],
  );

  const onPointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      const viewport = viewportRef.current;
      if (!viewport) return;

      viewport.releasePointerCapture(e.pointerId);

      if (modeRef.current === 'panning') {
        const pending = pendingCameraRef.current;
        if (pending) {
          useViewportStore.getState().setCamera({
            ...useViewportStore.getState().camera,
            x: pending.x,
            y: pending.y,
          });
          pendingCameraRef.current = null;
        }
        viewport.style.cursor = spaceDownRef.current ? 'grab' : '';
        modeRef.current = 'idle';
      }
    },
    [viewportRef],
  );

  return { onPointerDown, onPointerMove, onPointerUp };
}

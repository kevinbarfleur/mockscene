import { useEffect, type RefObject } from 'react';
import { useDocumentStore } from '@/stores/document';
import {
  getAncestorScene,
  getDirectNeighborScenes,
  getTransitiveNeighborScenes,
} from '@/engine/flowGraph';

const HIGHLIGHT_CLASS = 'hover-highlight';
const ACTIVE_CLASS = 'hover-active';

/**
 * DOM-only hover highlight for flow arrows.
 * - pointerover a scene → dim everything except connected scenes/arrows
 * - Alt/Option held → transitive (full reachable graph)
 * - No React state, no re-renders — pure DOM class toggling
 */
function useHoverHighlight(viewportRef: RefObject<HTMLDivElement | null>): void {
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    // querySelector returns are guaranteed non-null below (early return otherwise).
    // Cast is required because TS closures don't inherit narrowing from outer scope.
    const canvasLayer = viewport.querySelector<HTMLElement>('[data-testid="canvas-layer"]');
    const overlayLayer = viewport.querySelector<HTMLElement>('[data-testid="overlay-layer"]');
    if (!canvasLayer || !overlayLayer) return;

    // Capture non-null references for use in closures (TS DOM cast per project rules)
    const cl = canvasLayer as HTMLElement;
    const ol = overlayLayer as HTMLElement;
    const vp = viewport as HTMLDivElement;

    let activeSceneId: string | null = null;

    function clearHighlight(): void {
      if (!activeSceneId) return;
      activeSceneId = null;

      cl.classList.remove(ACTIVE_CLASS);
      ol.classList.remove(ACTIVE_CLASS);

      const highlighted = cl.querySelectorAll(`.${HIGHLIGHT_CLASS}`);
      for (const el of highlighted) el.classList.remove(HIGHLIGHT_CLASS);

      const arrowHighlighted = ol.querySelectorAll(`.${HIGHLIGHT_CLASS}`);
      for (const el of arrowHighlighted) el.classList.remove(HIGHLIGHT_CLASS);
    }

    function applyHighlight(sceneId: string, transitive: boolean): void {
      const state = useDocumentStore.getState();
      const page = state.document.pages[state.activePageIndex];
      if (!page) return;

      const arrows = page.arrows ?? [];
      if (arrows.length === 0) return;

      const nodes = page.nodes;
      const result = transitive
        ? getTransitiveNeighborScenes(arrows, sceneId, nodes)
        : getDirectNeighborScenes(arrows, sceneId, nodes);

      cl.classList.add(ACTIVE_CLASS);
      ol.classList.add(ACTIVE_CLASS);

      const sceneEls = cl.querySelectorAll<HTMLElement>(':scope > [data-node-id]');
      for (const el of sceneEls) {
        const nodeId = el.getAttribute('data-node-id');
        if (nodeId && result.sceneIds.has(nodeId)) {
          el.classList.add(HIGHLIGHT_CLASS);
        } else {
          el.classList.remove(HIGHLIGHT_CLASS);
        }
      }

      const arrowEls = ol.querySelectorAll<SVGElement>('[data-arrow-id]');
      for (const el of arrowEls) {
        const arrowId = el.getAttribute('data-arrow-id');
        if (arrowId && result.arrowIds.has(arrowId)) {
          el.classList.add(HIGHLIGHT_CLASS);
        } else {
          el.classList.remove(HIGHLIGHT_CLASS);
        }
      }
    }

    function handlePointerOver(e: PointerEvent): void {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const nodeEl = target.closest<HTMLElement>('[data-node-id]');
      if (!nodeEl) return;

      const nodeId = nodeEl.getAttribute('data-node-id');
      if (!nodeId) return;

      const state = useDocumentStore.getState();
      const page = state.document.pages[state.activePageIndex];
      if (!page) return;

      const sceneId = getAncestorScene(nodeId, page.nodes);
      if (!sceneId) return;

      if (sceneId === activeSceneId && !e.altKey) return;

      clearHighlight();
      activeSceneId = sceneId;
      applyHighlight(sceneId, e.altKey);
    }

    function handlePointerOut(e: PointerEvent): void {
      const related = e.relatedTarget as HTMLElement | null;
      if (related && vp.contains(related)) return;
      clearHighlight();
    }

    function handleKeyDown(e: KeyboardEvent): void {
      if (e.key === 'Alt' && activeSceneId) {
        const sceneId = activeSceneId;
        clearHighlight();
        activeSceneId = sceneId;
        applyHighlight(sceneId, true);
      }
    }

    function handleKeyUp(e: KeyboardEvent): void {
      if (e.key === 'Alt' && activeSceneId) {
        const sceneId = activeSceneId;
        clearHighlight();
        activeSceneId = sceneId;
        applyHighlight(sceneId, false);
      }
    }

    vp.addEventListener('pointerover', handlePointerOver);
    vp.addEventListener('pointerout', handlePointerOut);
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);

    return () => {
      vp.removeEventListener('pointerover', handlePointerOver);
      vp.removeEventListener('pointerout', handlePointerOut);
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('keyup', handleKeyUp);
      clearHighlight();
    };
  }, [viewportRef]);
}

export { useHoverHighlight };

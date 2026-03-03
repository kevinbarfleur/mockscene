import { useEffect } from 'react';
import type { Camera } from '@/types/viewport';
import type { MocksceneNode } from '@/types/document';

interface ViewportCullingOptions {
  camera: Camera;
  nodes: Record<string, MocksceneNode>;
  viewportRef: React.RefObject<HTMLDivElement | null>;
}

/**
 * Only cull when there are more than this many root-level nodes.
 * Below this threshold, the browser handles rendering fine without culling,
 * and it avoids coordinate-mismatch bugs at small scale.
 */
const CULLING_THRESHOLD = 100;

/** Generous pixel buffer so nodes don't pop in/out at edges. */
const BUFFER_PX = 500;

/**
 * Hide root-level nodes outside the visible viewport via direct DOM manipulation.
 *
 * Disabled for documents with fewer than CULLING_THRESHOLD root nodes, where
 * the performance benefit is negligible and culling can cause visual glitches.
 */
export function useViewportCulling({
  camera,
  nodes,
  viewportRef,
}: ViewportCullingOptions): void {
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const canvasLayer = viewport.querySelector('[data-testid="canvas-layer"]');
    if (!canvasLayer) return;

    const rootNodeElements = canvasLayer.querySelectorAll(
      ':scope > [data-node-id]',
    );

    // For small documents, ensure everything is visible and skip culling
    if (rootNodeElements.length < CULLING_THRESHOLD) {
      for (const el of rootNodeElements) {
        const htmlEl = el as HTMLElement;
        htmlEl.style.visibility = '';
        htmlEl.style.pointerEvents = '';
      }
      return;
    }

    const vpRect = viewport.getBoundingClientRect();
    if (vpRect.width === 0 || vpRect.height === 0) return;

    const vpW = vpRect.width;
    const vpH = vpRect.height;

    for (const el of rootNodeElements) {
      const nodeId = el.getAttribute('data-node-id');
      if (!nodeId) continue;

      const node = nodes[nodeId];
      if (!node) continue;

      const screenLeft = (node.x + camera.x) * camera.z;
      const screenTop = (node.y + camera.y) * camera.z;
      const screenRight = (node.x + node.width + camera.x) * camera.z;
      const screenBottom = (node.y + node.height + camera.y) * camera.z;

      const visible =
        screenRight > -BUFFER_PX &&
        screenLeft < vpW + BUFFER_PX &&
        screenBottom > -BUFFER_PX &&
        screenTop < vpH + BUFFER_PX;

      const htmlEl = el as HTMLElement;
      if (visible) {
        htmlEl.style.visibility = '';
        htmlEl.style.pointerEvents = '';
      } else {
        htmlEl.style.visibility = 'hidden';
        htmlEl.style.pointerEvents = 'none';
      }
    }
  }, [camera, nodes, viewportRef]);
}

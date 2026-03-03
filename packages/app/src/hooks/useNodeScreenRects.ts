import { useLayoutEffect, useState, useMemo } from 'react';
import type { Camera } from '@/types/viewport';

interface ScreenRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Measures the screen-space bounding rects of design nodes by querying
 * the actual DOM elements (via data-node-id). This is necessary because
 * flow-layout children have x=0, y=0 in the store — their position is
 * determined by CSS flexbox at render time.
 *
 * Runs in useLayoutEffect to avoid visual flicker (the browser does not
 * paint between the measurement and the re-render with correct rects).
 *
 * @param nodeIds - IDs of nodes to measure
 * @param viewportRef - ref to the viewport container (screen-space anchor)
 * @param camera - camera state, used as a dependency to re-measure on zoom/pan
 */
function useNodeScreenRects(
  nodeIds: string[],
  viewportRef: React.RefObject<HTMLDivElement | null>,
  camera: Camera,
): Map<string, ScreenRect> {
  const [rects, setRects] = useState<Map<string, ScreenRect>>(() => new Map());

  // Stable dependency key so the effect doesn't re-run on array identity changes
  const idsKey = useMemo(() => nodeIds.join(','), [nodeIds]);

  useLayoutEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport || idsKey === '') {
      setRects((prev) => (prev.size > 0 ? new Map() : prev));
      return;
    }

    const ids = idsKey.split(',');
    const viewportRect = viewport.getBoundingClientRect();
    const next = new Map<string, ScreenRect>();

    for (const id of ids) {
      const el = viewport.querySelector(
        `[data-node-id="${id}"]`,
      ) as HTMLElement | null;
      if (!el) continue;

      const r = el.getBoundingClientRect();
      next.set(id, {
        x: r.left - viewportRect.left,
        y: r.top - viewportRect.top,
        width: r.width,
        height: r.height,
      });
    }

    setRects(next);
  }, [idsKey, camera.x, camera.y, camera.z, viewportRef]);

  return rects;
}

export { useNodeScreenRects };
export type { ScreenRect };

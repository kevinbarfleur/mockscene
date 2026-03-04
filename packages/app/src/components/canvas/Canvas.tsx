import { useRef, useMemo } from 'react';
import { LayoutTemplateIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAnnotationsStore } from '@/stores/annotations';
import { useDocumentStore } from '@/stores/document';
import { useViewportStore } from '@/stores/viewport';
import { useSelectionStore } from '@/stores/selection';
import { computeRenderOrder } from '@/engine/renderOrder';
import { useCanvasEvents } from '@/hooks/useCanvasEvents';
import { useHoverHighlight } from '@/hooks/useHoverHighlight';
import { useNodeScreenRects } from '@/hooks/useNodeScreenRects';
import { useViewportCulling } from '@/hooks/useViewportCulling';
import { AnnotationBadges } from './AnnotationBadges';
import { DesignNode } from './DesignNode';
import { FlowArrowsOverlay } from './FlowArrowsOverlay';
import { SelectionOverlay } from './SelectionOverlay';

interface CanvasProps {
  className?: string;
}

// Stable fallback references to avoid useSyncExternalStore infinite loops
// when the page is undefined (new `{}` / `[]` each call → reference changes → re-render loop)
const EMPTY_NODES: Record<string, import('@/types/document').MocksceneNode> = {};
const EMPTY_ROOT_IDS: string[] = [];
const EMPTY_ARROWS: import('@/types/arrows').FlowArrow[] = [];

function Canvas({ className }: CanvasProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const canvasLayerRef = useRef<HTMLDivElement>(null);

  const camera = useViewportStore((s) => s.camera);
  const nodes = useDocumentStore(
    (s) => s.document.pages[s.activePageIndex]?.nodes ?? EMPTY_NODES,
  );
  const rootIds = useDocumentStore(
    (s) => s.document.pages[s.activePageIndex]?.rootIds ?? EMPTY_ROOT_IDS,
  );
  const selectedIds = useSelectionStore((s) => s.selectedIds);

  // renderOrder still needed for spatial index (flat list of all node ids)
  const renderOrder = useMemo(
    () => computeRenderOrder(rootIds, nodes),
    [rootIds, nodes],
  );

  useViewportCulling({
    camera,
    nodes,
    viewportRef,
  });

  const { onPointerDown, onPointerMove, onPointerUp } = useCanvasEvents({
    viewportRef,
    canvasLayerRef,
  });

  useHoverHighlight(viewportRef);

  const threads = useAnnotationsStore((s) => s.threads);
  const arrows = useDocumentStore(
    (s) => s.document.pages[s.activePageIndex]?.arrows ?? EMPTY_ARROWS,
  );

  // Collect IDs of all nodes needing screen-rect measurement (selected + annotated + arrow endpoints)
  const measuredIds = useMemo(() => {
    const ids = new Set<string>(selectedIds);
    // Inline open-count computation so threads is a real dependency
    for (const thread of Object.values(threads)) {
      if (thread.status === 'open' && nodes[thread.nodeId]) {
        ids.add(thread.nodeId);
      }
    }
    // Arrow source and target nodes
    for (const arrow of arrows) {
      if (nodes[arrow.sourceId]) ids.add(arrow.sourceId);
      if (nodes[arrow.targetId]) ids.add(arrow.targetId);
    }
    return Array.from(ids);
  }, [selectedIds, threads, nodes, arrows]);

  // Measure screen-space rects via DOM after render (handles flow children with x=0,y=0)
  const nodeRects = useNodeScreenRects(measuredIds, viewportRef, camera);

  const hasNodes = renderOrder.length > 0;

  return (
    <div
      ref={viewportRef}
      className={cn('relative h-full w-full overflow-hidden bg-muted', className)}
      data-testid="canvas-viewport"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
    >
      {/* Canvas layer — transformed by camera */}
      <div
        ref={canvasLayerRef}
        className="absolute inset-0"
        style={{
          transformOrigin: '0 0',
          transform: `scale(${camera.z}) translate(${camera.x}px, ${camera.y}px)`,
        }}
        data-testid="canvas-layer"
      >
        {rootIds.map((id) => {
          const node = nodes[id];
          if (!node) return null;
          return <DesignNode key={id} node={node} nodes={nodes} />;
        })}
      </div>

      {/* Overlay layer — selection overlay (not transformed by camera) */}
      <div
        className="pointer-events-none absolute inset-0"
        data-testid="overlay-layer"
      >
        <FlowArrowsOverlay arrows={arrows} nodeRects={nodeRects} />
        <SelectionOverlay selectedIds={measuredIds.filter((id) => selectedIds.has(id))} nodeRects={nodeRects} />
        <AnnotationBadges nodes={nodes} nodeRects={nodeRects} />
      </div>

      {/* Empty state */}
      {!hasNodes && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 select-none">
          <LayoutTemplateIcon className="size-8 text-muted-foreground/30" />
          <p className="text-muted-foreground/50 text-sm">
            Use the MCP to create your first scene
          </p>
        </div>
      )}
    </div>
  );
}

export { Canvas };

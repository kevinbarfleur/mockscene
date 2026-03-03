import { memo, useMemo } from 'react';
import { cn } from '@/lib/utils';
import { useAnnotationsStore, getOpenCountByNode } from '@/stores/annotations';
import type { MocksceneNode } from '@/types/document';
import type { ScreenRect } from '@/hooks/useNodeScreenRects';

interface AnnotationBadgesProps {
  nodes: Record<string, MocksceneNode>;
  nodeRects: Map<string, ScreenRect>;
}

const AnnotationBadges = memo(function AnnotationBadges({
  nodes,
  nodeRects,
}: AnnotationBadgesProps) {
  const threads = useAnnotationsStore((s) => s.threads);

  // Memoize counts on threads+nodes only
  const countEntries = useMemo(() => {
    const counts = getOpenCountByNode();
    return Object.entries(counts).filter(
      ([nodeId, count]) => count > 0 && nodes[nodeId] !== undefined,
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- threads needed to recompute counts
  }, [threads, nodes]);

  if (countEntries.length === 0) return null;

  return (
    <>
      {countEntries.map(([nodeId, count]) => {
        const rect = nodeRects.get(nodeId);
        if (!rect) return null;
        // Position badge at top-right corner of the node
        const badgeX = rect.x + rect.width;
        const badgeY = rect.y;
        return (
          <div
            key={nodeId}
            className={cn(
              'pointer-events-none absolute flex h-5 w-5 items-center justify-center rounded-full',
              'bg-warning text-warning-foreground text-[10px] font-bold',
            )}
            style={{
              transform: `translate3d(${badgeX - 10}px, ${badgeY - 10}px, 0)`,
            }}
            data-annotation-badge={nodeId}
          >
            {count}
          </div>
        );
      })}
    </>
  );
});

export { AnnotationBadges };

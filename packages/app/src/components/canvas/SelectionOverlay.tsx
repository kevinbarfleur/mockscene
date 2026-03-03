import { memo } from 'react';
import type { ScreenRect } from '@/hooks/useNodeScreenRects';

interface SelectionOverlayProps {
  selectedIds: string[];
  nodeRects: Map<string, ScreenRect>;
}

const SelectionOverlay = memo(function SelectionOverlay({
  selectedIds,
  nodeRects,
}: SelectionOverlayProps) {
  if (selectedIds.length === 0) return null;

  return (
    <>
      {selectedIds.map((nodeId) => {
        const rect = nodeRects.get(nodeId);
        if (!rect) return null;

        return (
          <div
            key={nodeId}
            className="pointer-events-none absolute left-0 top-0"
            data-selection-overlay={nodeId}
          >
            <div
              className="pointer-events-none absolute border-2 border-blue-500"
              style={{
                transform: `translate3d(${rect.x}px, ${rect.y}px, 0)`,
                width: rect.width,
                height: rect.height,
              }}
            />
          </div>
        );
      })}
    </>
  );
});

export { SelectionOverlay };

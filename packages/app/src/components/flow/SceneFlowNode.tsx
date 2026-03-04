import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import type { NodeProps, Node } from '@xyflow/react';
import { StickyNoteIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useSelectionStore } from '@/stores/selection';

type SceneNodeData = {
  label: string;
  width: number;
  height: number;
  hasNotes: boolean;
  [key: string]: unknown;
};

type SceneFlowNodeType = Node<SceneNodeData, 'scene'>;

const SceneFlowNode = memo(function SceneFlowNode({
  id,
  data,
}: NodeProps<SceneFlowNodeType>) {
  const selected = useSelectionStore((s) => s.selectedIds.has(id));

  return (
    <div
      className={cn(
        'relative flex flex-col items-center gap-1.5 rounded-lg border bg-card px-4 py-3 transition-colors',
        selected
          ? 'border-primary'
          : 'border-border hover:border-muted-foreground',
      )}
      style={{ minWidth: 140 }}
    >
      <Handle type="target" position={Position.Left} className="!bg-muted-foreground !h-1.5 !w-1.5" />
      <span className="text-card-foreground max-w-32 truncate text-xs font-medium">
        {data.label}
      </span>
      <span className="text-muted-foreground text-[10px]">
        {data.width} x {data.height}
      </span>
      {data.hasNotes && (
        <StickyNoteIcon className="absolute -top-1.5 -right-1.5 size-3.5 text-warning" />
      )}
      <Handle type="source" position={Position.Right} className="!bg-muted-foreground !h-1.5 !w-1.5" />
    </div>
  );
});

export { SceneFlowNode };
export type { SceneNodeData, SceneFlowNodeType };

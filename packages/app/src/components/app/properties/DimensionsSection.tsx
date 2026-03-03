import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { commitDimensionEdit } from '@/hooks/usePropertyCommit';

interface DimensionsSectionProps {
  nodeId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  locked: boolean;
}

function round1(n: number): string {
  return Math.round(n * 10) / 10 === Math.round(n)
    ? String(Math.round(n))
    : (Math.round(n * 10) / 10).toFixed(1);
}

interface DimensionCellProps {
  label: string;
  value: number;
  field: 'x' | 'y' | 'width' | 'height';
  nodeId: string;
  locked: boolean;
}

function DimensionCell({ label, value, field, nodeId, locked }: DimensionCellProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const snapshotRef = useRef(value);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync from external changes (undo/redo, MCP)
  useEffect(() => {
    if (!editing) {
      setDraft(round1(value));
    }
  }, [value, editing]);

  const commit = useCallback(() => {
    const parsed = parseFloat(draft);
    if (Number.isNaN(parsed)) {
      setDraft(round1(snapshotRef.current));
      setEditing(false);
      return;
    }
    const clamped = (field === 'width' || field === 'height')
      ? Math.max(0, parsed)
      : parsed;
    commitDimensionEdit(nodeId, field, snapshotRef.current, clamped);
    setEditing(false);
  }, [draft, field, nodeId]);

  const handleFocus = useCallback(() => {
    snapshotRef.current = value;
    setDraft(round1(value));
    setEditing(true);
  }, [value]);

  const handleBlur = useCallback(() => {
    commit();
  }, [commit]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.currentTarget.blur();
      } else if (e.key === 'Escape') {
        setDraft(round1(snapshotRef.current));
        setEditing(false);
        e.currentTarget.blur();
      }
    },
    [],
  );

  if (locked) {
    return (
      <div className="flex items-baseline justify-between">
        <span className="text-[10px] text-muted-foreground">{label}</span>
        <span className="font-mono text-xs text-foreground">{round1(value)}</span>
      </div>
    );
  }

  return (
    <div className="flex items-baseline justify-between">
      <span className="text-[10px] text-muted-foreground">{label}</span>
      <input
        ref={inputRef}
        type="text"
        inputMode="numeric"
        value={editing ? draft : round1(value)}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        className={cn(
          'w-16 rounded px-1 py-0.5 text-right font-mono text-xs outline-none',
          'bg-transparent text-foreground',
          'focus:bg-muted focus:ring-1 focus:ring-ring',
        )}
      />
    </div>
  );
}

function DimensionsSection({ nodeId, x, y, width, height, locked }: DimensionsSectionProps) {
  return (
    <div className="grid grid-cols-2 gap-x-4 gap-y-1 px-3 py-2.5">
      <DimensionCell label="X" value={x} field="x" nodeId={nodeId} locked={locked} />
      <DimensionCell label="Y" value={y} field="y" nodeId={nodeId} locked={locked} />
      <DimensionCell label="W" value={width} field="width" nodeId={nodeId} locked={locked} />
      <DimensionCell label="H" value={height} field="height" nodeId={nodeId} locked={locked} />
    </div>
  );
}

export { DimensionsSection };

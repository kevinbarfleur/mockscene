import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { NODE_TYPE_ICONS, buildBreadcrumb } from '@/components/app/nodeIcons';
import { commitNameEdit } from '@/hooks/usePropertyCommit';
import type { MocksceneNode } from '@/types/document';

interface NodeIdentitySectionProps {
  node: MocksceneNode;
  nodes: Record<string, MocksceneNode>;
  locked: boolean;
}

const MAX_NAME_LENGTH = 50;

function NodeIdentitySection({ node, nodes, locked }: NodeIdentitySectionProps) {
  const Icon = NODE_TYPE_ICONS[node.type];
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState('');
  const snapshotRef = useRef(node.name);
  const inputRef = useRef<HTMLInputElement>(null);

  const breadcrumb = useMemo(() => {
    const crumbs = buildBreadcrumb(node.id, nodes);
    return crumbs.slice(0, -1);
  }, [node.id, nodes]);

  const breadcrumbStr = useMemo(
    () => breadcrumb.join(' \u203A '),
    [breadcrumb],
  );

  // Sync from external changes (undo/redo, MCP)
  useEffect(() => {
    if (!editing) {
      setDraft(node.name);
    }
  }, [node.name, editing]);

  // Auto-focus and select on edit start
  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const commit = useCallback(() => {
    const trimmed = draft.trim().slice(0, MAX_NAME_LENGTH);
    const finalName = trimmed || snapshotRef.current;
    commitNameEdit(node.id, snapshotRef.current, finalName);
    setEditing(false);
  }, [draft, node.id]);

  const handleDoubleClick = useCallback(() => {
    if (locked) return;
    snapshotRef.current = node.name;
    setDraft(node.name);
    setEditing(true);
  }, [node.name, locked]);

  const handleBlur = useCallback(() => {
    commit();
  }, [commit]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Enter') {
        e.currentTarget.blur();
      } else if (e.key === 'Escape') {
        setDraft(snapshotRef.current);
        setEditing(false);
      }
    },
    [],
  );

  return (
    <div className="flex flex-col gap-1 px-3 py-2.5">
      {/* Name + type icon */}
      <div className="flex items-center gap-2">
        <Icon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        {editing ? (
          <input
            ref={inputRef}
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            maxLength={MAX_NAME_LENGTH}
            className={cn(
              'min-w-0 flex-1 rounded px-1 py-0.5 text-xs font-medium outline-none',
              'bg-muted text-foreground ring-1 ring-ring',
            )}
          />
        ) : (
          <span
            className="cursor-default truncate text-xs font-medium text-foreground"
            title={node.name}
            onDoubleClick={handleDoubleClick}
          >
            {node.name}
          </span>
        )}
      </div>

      {/* Type badge */}
      <div className="flex items-center gap-2 pl-[22px]">
        <span
          className={cn(
            'rounded px-1.5 py-0.5 text-[10px] font-medium',
            'bg-muted text-muted-foreground',
          )}
        >
          {node.type}
        </span>
      </div>

      {/* Breadcrumb (ancestors only) */}
      {breadcrumb.length > 0 && (
        <p className="truncate pl-[22px] text-[10px] text-muted-foreground" title={breadcrumbStr}>
          {breadcrumbStr}
        </p>
      )}

      {/* Node ID */}
      <p className="truncate pl-[22px] font-mono text-[10px] text-muted-foreground/60">
        {node.id}
      </p>
    </div>
  );
}

export { NodeIdentitySection };

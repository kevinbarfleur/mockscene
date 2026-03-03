import { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { commitClassNameEdit } from '@/hooks/usePropertyCommit';
import type { MocksceneNode } from '@/types/document';

interface ClassesSectionProps {
  node: MocksceneNode;
  locked: boolean;
}

function ClassesSection({ node, locked }: ClassesSectionProps) {
  const className = node.className ?? '';
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(className);
  const snapshotRef = useRef(className);
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync from store when not editing (MCP, undo/redo)
  useEffect(() => {
    if (!editing) {
      setDraft(node.className ?? '');
    }
  }, [node.className, editing]);

  useEffect(() => {
    if (editing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [editing]);

  const commit = useCallback(() => {
    commitClassNameEdit(node.id, snapshotRef.current || undefined, draft || undefined);
    setEditing(false);
  }, [draft, node.id]);

  const handleClick = useCallback(() => {
    if (locked || editing) return;
    snapshotRef.current = className;
    setDraft(className);
    setEditing(true);
  }, [locked, editing, className]);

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
      // Stop propagation so global shortcuts don't fire
      e.stopPropagation();
    },
    [],
  );

  // Don't render if no className and not editing
  if (!node.className && !editing) return null;

  const classes = className.split(/\s+/).filter(Boolean);

  return (
    <div className="flex flex-col gap-1.5 px-3 py-2.5">
      <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        Classes
      </span>

      {editing ? (
        <input
          ref={inputRef}
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
          placeholder="Add classes..."
          spellCheck={false}
          className={cn(
            'w-full rounded px-1.5 py-1 font-mono text-[10px] outline-none',
            'bg-muted text-foreground ring-1 ring-ring',
          )}
        />
      ) : (
        <div
          className={cn(
            'flex flex-wrap gap-1',
            !locked && 'cursor-text',
          )}
          onClick={handleClick}
        >
          {classes.length > 0 ? (
            classes.map((cls, i) => (
              <span
                key={`${cls}-${i}`}
                className={cn(
                  'inline-flex items-center rounded px-1.5 py-0.5',
                  'text-[10px] font-mono',
                  'bg-muted text-muted-foreground',
                )}
              >
                {cls}
              </span>
            ))
          ) : (
            <span className="text-[10px] text-muted-foreground/50 italic">
              No classes
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export { ClassesSection };

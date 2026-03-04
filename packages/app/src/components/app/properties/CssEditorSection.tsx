import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { isMac } from '@/utils/platform';
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsiblePanel,
} from '@/components/ui/collapsible';
import { stylesToCssText, parseCssText } from '@/utils/cssSerializer';
import { commitBulkStyleEdit } from '@/hooks/usePropertyCommit';

interface CssEditorSectionProps {
  nodeId: string;
  styles: Record<string, string | number>;
  locked: boolean;
}

function CssEditorSection({ nodeId, styles, locked }: CssEditorSectionProps) {
  const serialized = stylesToCssText(styles);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(serialized);
  const [error, setError] = useState<string | null>(null);
  const snapshotRef = useRef(styles);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Sync from store when not editing (MCP, undo/redo, structured edits)
  useEffect(() => {
    if (!editing) {
      setDraft(serialized);
      setError(null);
    }
  }, [serialized, editing]);

  const handleFocus = useCallback(() => {
    if (locked) return;
    snapshotRef.current = styles;
    setEditing(true);
    setError(null);
  }, [locked, styles]);

  const commit = useCallback(() => {
    const result = parseCssText(draft);
    if (result.error) {
      setError(result.error);
      // Keep focus so the user can fix the error
      textareaRef.current?.focus();
      return;
    }
    setError(null);
    commitBulkStyleEdit(nodeId, snapshotRef.current, result.styles ?? {});
    setEditing(false);
  }, [draft, nodeId]);

  const handleBlur = useCallback(() => {
    // If there's an error, revert on blur — user clicked away without fixing
    if (error) {
      setDraft(stylesToCssText(snapshotRef.current));
      setError(null);
      setEditing(false);
      return;
    }
    commit();
  }, [commit, error]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        // Cmd/Ctrl+Enter to commit (plain Enter adds newlines)
        e.preventDefault();
        commit();
      } else if (e.key === 'Escape') {
        setDraft(stylesToCssText(snapshotRef.current));
        setError(null);
        setEditing(false);
      }
      // Stop propagation so global shortcuts (undo/redo) don't fire while editing
      e.stopPropagation();
    },
    [commit],
  );

  return (
    <Collapsible defaultOpen>
      <CollapsibleTrigger
        className={cn(
          'flex w-full items-center justify-between px-3 py-1.5',
          'hover:bg-accent/50',
        )}
      >
        <span className="text-[11px] font-medium text-muted-foreground">
          CSS
        </span>
        <ChevronRight className="h-3 w-3 text-muted-foreground transition-transform duration-200 data-[panel-open]:rotate-90" />
      </CollapsibleTrigger>
      <CollapsiblePanel>
        <div className="px-3 pb-2">
          <textarea
            ref={textareaRef}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (error) setError(null);
            }}
            onFocus={handleFocus}
            onBlur={handleBlur}
            onKeyDown={handleKeyDown}
            readOnly={locked}
            placeholder="No styles"
            spellCheck={false}
            className={cn(
              'w-full resize-y rounded border font-mono text-[10px] leading-relaxed outline-none',
              'min-h-[80px] max-h-[300px] p-2',
              locked
                ? 'cursor-default border-border bg-muted/50 text-muted-foreground'
                : 'border-border bg-muted/50 text-foreground',
              editing && !locked && 'border-ring bg-background ring-1 ring-ring',
              error && 'border-destructive ring-1 ring-destructive',
            )}
          />
          {error && (
            <p className="mt-1 text-[10px] text-destructive">{error}</p>
          )}
          {editing && !error && (
            <p className="mt-1 text-[10px] text-muted-foreground/60">
              {isMac() ? 'Cmd' : 'Ctrl'}+Enter to apply, Escape to cancel
            </p>
          )}
        </div>
      </CollapsiblePanel>
    </Collapsible>
  );
}

export { CssEditorSection };

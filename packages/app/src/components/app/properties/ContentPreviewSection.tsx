import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { isMac } from '@/utils/platform';
import {
  Collapsible,
  CollapsibleTrigger,
  CollapsiblePanel,
} from '@/components/ui/collapsible';
import { commitTextContentEdit } from '@/hooks/usePropertyCommit';
import type { MocksceneNode } from '@/types/document';

interface ContentPreviewSectionProps {
  node: MocksceneNode;
  locked: boolean;
}

function formatImageSrc(src: string): string {
  return src.startsWith('data:') ? 'Data URL (base64)' : src;
}

function TextContentEditor({ node, locked }: { node: MocksceneNode; locked: boolean }) {
  const content = node.textContent ?? '';
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(content);
  const snapshotRef = useRef(content);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Sync from store when not editing (MCP, undo/redo)
  useEffect(() => {
    if (!editing) {
      setDraft(content);
    }
  }, [content, editing]);

  useEffect(() => {
    if (editing && textareaRef.current) {
      textareaRef.current.focus();
      // Place cursor at end
      const len = textareaRef.current.value.length;
      textareaRef.current.setSelectionRange(len, len);
    }
  }, [editing]);

  const commit = useCallback(() => {
    commitTextContentEdit(node.id, snapshotRef.current, draft);
    setEditing(false);
  }, [draft, node.id]);

  const handleFocus = useCallback(() => {
    if (locked) return;
    snapshotRef.current = content;
    setEditing(true);
  }, [locked, content]);

  const handleBlur = useCallback(() => {
    commit();
  }, [commit]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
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

  return (
    <div>
      <textarea
        ref={textareaRef}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onFocus={handleFocus}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        readOnly={locked}
        placeholder="Empty text"
        spellCheck={false}
        className={cn(
          'w-full resize-y rounded border font-mono text-[10px] leading-relaxed outline-none',
          'min-h-[60px] max-h-[200px] p-2 whitespace-pre-wrap',
          locked
            ? 'cursor-default border-border bg-muted/50 text-muted-foreground'
            : 'border-border bg-muted/50 text-foreground',
          editing && !locked && 'border-ring bg-background ring-1 ring-ring',
        )}
      />
      {editing && (
        <p className="mt-1 text-[10px] text-muted-foreground/60">
          {isMac() ? 'Cmd' : 'Ctrl'}+Enter to apply, Escape to cancel
        </p>
      )}
    </div>
  );
}

function ContentPreviewSection({ node, locked }: ContentPreviewSectionProps) {
  // Only show for text, image, svg
  if (node.type !== 'text' && node.type !== 'image' && node.type !== 'svg') {
    return null;
  }

  return (
    <Collapsible defaultOpen>
      <CollapsibleTrigger
        className={cn(
          'flex w-full items-center justify-between px-3 py-1.5',
          'hover:bg-accent/50',
        )}
      >
        <span className="text-[11px] font-medium text-muted-foreground">
          Content
        </span>
        <ChevronRight className="h-3 w-3 text-muted-foreground transition-transform duration-200 data-[panel-open]:rotate-90" />
      </CollapsibleTrigger>
      <CollapsiblePanel>
        <div className="px-3 pb-2">
          {node.type === 'text' && (
            <TextContentEditor node={node} locked={locked} />
          )}

          {node.type === 'image' && node.imageSrc && (
            <div className="flex flex-col gap-1.5">
              <img
                src={node.imageSrc}
                alt={node.name}
                className="max-h-[80px] rounded border border-border object-contain"
              />
              <p
                className="truncate font-mono text-[10px] text-muted-foreground"
                title={node.imageSrc}
              >
                {formatImageSrc(node.imageSrc)}
              </p>
            </div>
          )}

          {node.type === 'svg' && node.textContent && (
            <pre className="max-h-[120px] overflow-y-auto rounded border border-border bg-muted/50 p-2 font-mono text-[10px] leading-relaxed text-foreground whitespace-pre-wrap">
              {node.textContent}
            </pre>
          )}

          {/* Fallback when content is empty */}
          {node.type === 'image' && !node.imageSrc && (
            <p className="text-[10px] text-muted-foreground/50 italic">
              No content
            </p>
          )}
          {node.type === 'svg' && !node.textContent && (
            <p className="text-[10px] text-muted-foreground/50 italic">
              No content
            </p>
          )}
        </div>
      </CollapsiblePanel>
    </Collapsible>
  );
}

export { ContentPreviewSection };

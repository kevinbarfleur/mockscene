import { useState, useCallback, useMemo } from 'react';
import { MessageSquareIcon, MessageSquarePlus } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAnnotationsStore } from '@/stores/annotations';
import { useDocumentStore } from '@/stores/document';
import { useSelectionStore } from '@/stores/selection';
import type { AnnotationThread } from '@/types/annotations';
import { ThreadCard } from './ThreadCard';
import { Suggestions, Suggestion } from '@/components/ai-elements/suggestion';
import { NODE_TYPE_ICONS, buildBreadcrumb } from './nodeIcons';

const EMPTY_NODES: Record<string, import('@/types/document').MocksceneNode> = {};

function AnnotationsPanel() {
  const selectedIds = useSelectionStore((s) => s.selectedIds);
  const threads = useAnnotationsStore((s) => s.threads);
  const createThread = useAnnotationsStore((s) => s.createThread);
  const nodes = useDocumentStore(
    (s) => s.document.pages[s.activePageIndex]?.nodes ?? EMPTY_NODES,
  );

  const select = useSelectionStore((s) => s.select);

  const [newMessage, setNewMessage] = useState('');

  const selectedArray = useMemo(() => [...selectedIds], [selectedIds]);
  const firstSelectedId = selectedArray[0];

  const groupedThreads = useMemo(() => {
    const allThreads = Object.values(threads);
    const selectedSet = new Set(selectedArray);

    const filtered =
      selectedArray.length > 0
        ? allThreads.filter((t) => selectedSet.has(t.nodeId))
        : allThreads;

    filtered.sort((a, b) => {
      if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
      return b.updatedAt - a.updatedAt;
    });

    const groups = new Map<string, AnnotationThread[]>();
    for (const thread of filtered) {
      const existing = groups.get(thread.nodeId);
      if (existing) {
        existing.push(thread);
      } else {
        groups.set(thread.nodeId, [thread]);
      }
    }

    return groups;
  }, [threads, selectedArray]);

  const handleCreate = useCallback(() => {
    const trimmed = newMessage.trim();
    if (!trimmed || !firstSelectedId) return;
    createThread(firstSelectedId, trimmed);
    setNewMessage('');
  }, [newMessage, firstSelectedId, createThread]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        handleCreate();
      }
    },
    [handleCreate],
  );

  const handleNodeClick = useCallback(
    (nodeId: string) => {
      select(nodeId);
      // Scroll the layers panel sidebar to reveal the clicked node
      const layerRow = document.querySelector(`[data-layer-id="${nodeId}"]`);
      if (layerRow) {
        layerRow.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    },
    [select],
  );

  if (selectedArray.length === 0 && groupedThreads.size === 0) {
    return (
      <div className={cn('flex flex-1 flex-col items-center justify-center gap-2 p-3 select-none')}>
        <MessageSquareIcon className={cn('size-6 text-muted-foreground/30')} />
        <p className={cn('text-xs text-muted-foreground')}>
          Select a node to add annotations
        </p>
      </div>
    );
  }

  return (
    <div className={cn('flex flex-1 flex-col overflow-hidden')}>
      {firstSelectedId && (
        <div className={cn('border-b border-border px-3 py-2')}>
          <div className={cn('flex items-end gap-1.5')}>
            <textarea
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="New annotation..."
              rows={2}
              className={cn(
                'flex-1 resize-none rounded-md border border-input bg-transparent px-2 py-1.5',
                'text-xs text-foreground placeholder:text-muted-foreground',
                'focus:outline-none focus:ring-1 focus:ring-ring',
              )}
            />
            <button
              type="button"
              onClick={handleCreate}
              disabled={!newMessage.trim()}
              className={cn(
                'flex h-7 w-7 shrink-0 items-center justify-center rounded-md',
                'text-muted-foreground hover:bg-accent hover:text-accent-foreground disabled:opacity-30',
              )}
              aria-label="Create annotation"
            >
              <MessageSquarePlus className="h-4 w-4" />
            </button>
          </div>
          <Suggestions className={cn('mt-2')}>
            <Suggestion
              suggestion="Increase padding"
              onClick={(s) => {
                createThread(firstSelectedId, s);
              }}
            />
            <Suggestion
              suggestion="Use darker text"
              onClick={(s) => {
                createThread(firstSelectedId, s);
              }}
            />
            <Suggestion
              suggestion="Make responsive"
              onClick={(s) => {
                createThread(firstSelectedId, s);
              }}
            />
          </Suggestions>
        </div>
      )}

      <div className={cn('flex-1 overflow-y-auto p-3')}>
        {groupedThreads.size === 0 ? (
          <p className={cn('text-xs select-none text-muted-foreground')}>
            No annotations yet
          </p>
        ) : (
          <div className={cn('flex flex-col gap-4')}>
            {[...groupedThreads.entries()].map(([nodeId, nodeThreads]) => {
              const node = nodes[nodeId];
              const nodeType = node?.type ?? 'frame';
              const NodeIcon = NODE_TYPE_ICONS[nodeType];
              const breadcrumb = node
                ? buildBreadcrumb(nodeId, nodes)
                : [];

              return (
                <div key={nodeId} className={cn('flex flex-col gap-2')}>
                  <button
                    type="button"
                    onClick={() => handleNodeClick(nodeId)}
                    className={cn(
                      'flex items-center gap-1.5 rounded-md px-2 py-1 text-left',
                      'transition-colors hover:bg-accent/50',
                    )}
                  >
                    <NodeIcon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate text-xs font-medium text-foreground">
                        {node?.name ?? nodeId}
                      </span>
                      {breadcrumb.length > 1 && (
                        <span className="truncate text-[10px] text-muted-foreground">
                          {breadcrumb.slice(0, -1).join(' > ')}
                        </span>
                      )}
                    </div>
                  </button>
                  {nodeThreads.map((thread) => (
                    <ThreadCard key={thread.id} thread={thread} />
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export { AnnotationsPanel };

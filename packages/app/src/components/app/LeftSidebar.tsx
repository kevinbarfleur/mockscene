import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import { LayersIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useDocumentStore } from '@/stores/document';
import { useSelectionStore } from '@/stores/selection';
import { useAnnotationsStore } from '@/stores/annotations';
import { LayerRow } from './LayerRow';

interface FlatItem {
  id: string;
  depth: number;
  hasChildren: boolean;
}

interface LeftSidebarProps {
  className?: string;
}

const EMPTY_NODES: Record<string, import('@/types/document').MocksceneNode> = {};
const EMPTY_ROOT_IDS: string[] = [];

function LeftSidebar({ className }: LeftSidebarProps) {
  const nodes = useDocumentStore(
    (s) => s.document.pages[s.activePageIndex]?.nodes ?? EMPTY_NODES,
  );
  const rootIds = useDocumentStore(
    (s) => s.document.pages[s.activePageIndex]?.rootIds ?? EMPTY_ROOT_IDS,
  );
  const selectedIds = useSelectionStore((s) => s.selectedIds);
  const select = useSelectionStore((s) => s.select);
  const toggle = useSelectionStore((s) => s.toggle);
  const threads = useAnnotationsStore((s) => s.threads);

  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(new Set());

  const toggleCollapse = useCallback((id: string) => {
    setCollapsedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  // Expand ancestors only when selection *changes*, not when collapsedIds changes
  const prevSelectedRef = useRef<Set<string>>(selectedIds);
  useEffect(() => {
    if (selectedIds === prevSelectedRef.current) return;
    prevSelectedRef.current = selectedIds;
    if (selectedIds.size === 0) return;

    setCollapsedIds((prev) => {
      const toOpen: string[] = [];
      for (const id of selectedIds) {
        let parentId = nodes[id]?.parentId ?? null;
        while (parentId) {
          if (prev.has(parentId)) toOpen.push(parentId);
          parentId = nodes[parentId]?.parentId ?? null;
        }
      }
      if (toOpen.length === 0) return prev;
      const next = new Set(prev);
      for (const id of toOpen) next.delete(id);
      return next;
    });
  }, [selectedIds, nodes]);

  // DFS flatten — skip children of collapsed nodes
  const flatItems = useMemo(() => {
    const items: FlatItem[] = [];
    function visit(id: string, depth: number) {
      const node = nodes[id];
      if (!node) return;
      const hasChildren = node.childrenIds.length > 0;
      items.push({ id, depth, hasChildren });
      if (hasChildren && !collapsedIds.has(id)) {
        for (const childId of node.childrenIds) {
          visit(childId, depth + 1);
        }
      }
    }
    for (const rootId of rootIds) {
      visit(rootId, 0);
    }
    return items;
  }, [rootIds, nodes, collapsedIds]);

  // Compute open annotation counts directly from threads
  const annotationCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const thread of Object.values(threads)) {
      if (thread.status === 'open') {
        counts[thread.nodeId] = (counts[thread.nodeId] ?? 0) + 1;
      }
    }
    return counts;
  }, [threads]);

  const handleClick = useCallback(
    (id: string, e: React.MouseEvent) => {
      if (e.shiftKey) toggle(id);
      else select(id);
    },
    [select, toggle],
  );

  const updateNode = useDocumentStore((s) => s.updateNode);

  const handleToggleVisible = useCallback(
    (id: string) => {
      const node = useDocumentStore.getState().activePage()?.nodes[id];
      if (node) updateNode(id, { visible: !node.visible });
    },
    [updateNode],
  );

  const handleToggleLock = useCallback(
    (id: string) => {
      const node = useDocumentStore.getState().activePage()?.nodes[id];
      if (node) updateNode(id, { locked: !node.locked });
    },
    [updateNode],
  );

  const hasNodes = rootIds.length > 0;

  return (
    <aside
      className={cn(
        'flex w-60 flex-col border-r border-border bg-sidebar',
        className,
      )}
      data-testid="layers-panel"
    >
      <div className="flex h-8 items-center border-b border-border px-3">
        <span className="text-xs font-medium text-sidebar-foreground">
          Layers
        </span>
      </div>
      <div className="flex-1 overflow-y-auto py-1">
        {hasNodes ? (
          flatItems.map((item) => {
            const node = nodes[item.id];
            if (!node) return null;
            return (
              <LayerRow
                key={item.id}
                node={node}
                depth={item.depth}
                hasChildren={item.hasChildren}
                isCollapsed={collapsedIds.has(item.id)}
                isSelected={selectedIds.has(item.id)}
                annotationCount={annotationCounts[item.id] ?? 0}
                onClick={handleClick}
                onToggleCollapse={toggleCollapse}
                onToggleVisible={handleToggleVisible}
                onToggleLock={handleToggleLock}
              />
            );
          })
        ) : (
          <div className="flex flex-col items-center gap-1.5 px-3 py-6 select-none">
            <LayersIcon className="size-6 text-muted-foreground/30" />
            <p className="text-xs text-muted-foreground">No layers yet</p>
            <p className="text-[10px] text-muted-foreground/60">
              Scenes will appear here when created
            </p>
          </div>
        )}
      </div>
    </aside>
  );
}

export { LeftSidebar };

import { useMemo } from 'react';
import { BoxSelectIcon, MousePointer2Icon } from 'lucide-react';
import { useSelectionStore } from '@/stores/selection';
import { useDocumentStore } from '@/stores/document';
import { resolveInheritedStyles } from '@/engine/styleInheritance';
import { categorizeStyles } from './styleCategories';
import { NodeIdentitySection } from './NodeIdentitySection';
import { DimensionsSection } from './DimensionsSection';
import { LayoutInfoSection } from './LayoutInfoSection';
import { StyleSection, HoveredVariableProvider } from './StyleSection';
import { ClassesSection } from './ClassesSection';
import { CssEditorSection } from './CssEditorSection';
import { ContentPreviewSection } from './ContentPreviewSection';
import { NotesSection } from './NotesSection';

const EMPTY_NODES: Record<string, import('@/types/document').MocksceneNode> = {};

function PropertiesPanel() {
  const selectedIds = useSelectionStore((s) => s.selectedIds);
  const nodes = useDocumentStore(
    (s) => s.document.pages[s.activePageIndex]?.nodes ?? EMPTY_NODES,
  );

  const selectedArray = useMemo(() => [...selectedIds], [selectedIds]);
  const firstId = selectedArray.length === 1 ? selectedArray[0] : undefined;
  const node = firstId ? nodes[firstId] : undefined;

  const resolvedStyles = useMemo(() => {
    if (!node) return {};
    return resolveInheritedStyles(node, nodes);
  }, [node, nodes]);

  const categories = useMemo(() => {
    if (!node) return [];
    return categorizeStyles(node.styles, resolvedStyles);
  }, [node, resolvedStyles]);

  // Empty state
  if (selectedIds.size === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-3 select-none">
        <MousePointer2Icon className="size-6 text-muted-foreground/30" />
        <p className="text-xs text-muted-foreground">
          Select a node to inspect its properties
        </p>
      </div>
    );
  }

  // Multi-select state
  if (selectedArray.length > 1) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 p-3 select-none">
        <BoxSelectIcon className="size-6 text-muted-foreground/30" />
        <p className="text-xs text-muted-foreground">
          {selectedArray.length} nodes selected
        </p>
      </div>
    );
  }

  // Node not found (edge case)
  if (!node) {
    return (
      <div className="flex flex-1 items-center justify-center p-3">
        <p className="text-xs text-muted-foreground select-none">
          Node not found
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col overflow-y-auto">
      <NodeIdentitySection node={node} nodes={nodes} locked={node.locked} />
      <div className="border-b border-border" />

      <NotesSection nodeId={node.id} note={node.note} locked={node.locked} />
      <div className="border-b border-border" />

      <DimensionsSection
        nodeId={node.id}
        x={node.x}
        y={node.y}
        width={node.width}
        height={node.height}
        locked={node.locked}
      />
      <div className="border-b border-border" />

      <LayoutInfoSection node={node} />
      <div className="border-b border-border" />

      <ClassesSection node={node} locked={node.locked} />
      <div className="border-b border-border" />

      {/* Style categories */}
      <HoveredVariableProvider>
        {categories.length > 0 ? (
          categories.map((cat) => (
            <StyleSection key={cat.title} title={cat.title} entries={cat.entries} nodeId={node.id} locked={node.locked} />
          ))
        ) : (
          <div className="px-3 py-2.5">
            <p className="text-[10px] text-muted-foreground/50 italic">No styles</p>
          </div>
        )}
      </HoveredVariableProvider>

      {/* CSS editor (bulk style editing) */}
      <div className="border-b border-border" />
      <CssEditorSection nodeId={node.id} styles={node.styles} locked={node.locked} />

      {/* Content preview for text/image/svg */}
      {(node.type === 'text' ||
        node.type === 'image' ||
        node.type === 'svg') && (
        <>
          <div className="border-b border-border" />
          <ContentPreviewSection node={node} locked={node.locked} />
        </>
      )}
    </div>
  );
}

export { PropertiesPanel };

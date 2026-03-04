import { computeAutoLayout } from '@/engine/autoLayout';
import { parseHTML } from '@/engine/htmlParser';
import { exportJsx } from '@/engine/jsxExport';
import { getDescendantIds } from '@/engine/nodeTree';
import { resolveInheritedStyles } from '@/engine/styleInheritance';
import { useAnnotationsStore, getThreadsForNode, getOpenThreads } from '@/stores/annotations';
import { useStoryboardStore } from '@/stores/storyboard';
import { useDocumentStore } from '@/stores/document';
import { useHistoryStore } from '@/stores/history';
import type { Command } from '@/stores/history';
import { saveNow } from '@/stores/persistence';
import { useSelectionStore } from '@/stores/selection';
import { useViewportStore } from '@/stores/viewport';
import type { FlowArrow } from '@/types/arrows';
import type { MocksceneNode, NodeType } from '@/types/document';
import type { AnnotationThread } from '@/types/annotations';
import { registerHandler } from './bridgeClient';

let commandCounter = 0;

/**
 * Wraps a write handler so that after execution, the document is saved to disk immediately.
 * The save is fire-and-forget — it doesn't block the handler response.
 */
function withPersist(
  handler: (params: Record<string, unknown>) => Promise<unknown>,
): (params: Record<string, unknown>) => Promise<unknown> {
  return async (params) => {
    const result = await handler(params);
    void saveNow();
    return result;
  };
}

const SCREENSHOT_TIMEOUT_MS = 20_000;

function withTimeout<TResult>(promise: Promise<TResult>, ms: number, label: string): Promise<TResult> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms),
    ),
  ]);
}

// ─── Read Handlers ───────────────────────────────────────

function handleGetBasicInfo(): Promise<unknown> {
  const docState = useDocumentStore.getState();
  const selState = useSelectionStore.getState();
  const vpState = useViewportStore.getState();
  const page = docState.activePage();

  // Scene inventory with dimensions
  const scenes: Array<{ id: string; name: string; x: number; y: number; width: number; height: number }> = [];
  if (page) {
    for (const rootId of page.rootIds) {
      const node = page.nodes[rootId];
      if (node?.type === 'scene') {
        scenes.push({ id: node.id, name: node.name, x: node.x, y: node.y, width: node.width, height: node.height });
      }
    }
  }

  // Annotation summary
  const annThreads = Object.values(useAnnotationsStore.getState().threads);
  const openCount = annThreads.filter((t) => t.status === 'open').length;
  const resolvedCount = annThreads.filter((t) => t.status === 'resolved').length;

  const storyboardState = useStoryboardStore.getState();

  return Promise.resolve({
    documentName: docState.document.name,
    documentId: docState.document.id,
    activeStoryboard: storyboardState.activeSlug,
    storyboardCount: storyboardState.storyboards.length,
    pageCount: docState.document.pages.length,
    activePageIndex: docState.activePageIndex,
    activePageName: page?.name ?? null,
    sceneCount: scenes.length,
    scenes,
    nodeCount: page ? Object.keys(page.nodes).length : 0,
    fonts: docState.document.fonts,
    selectedIds: [...selState.selectedIds],
    camera: vpState.camera,
    arrowCount: page?.arrows?.length ?? 0,
    annotationSummary: { open: openCount, resolved: resolvedCount },
    globalNoteCount: page?.globalNotes?.length ?? 0,
  });
}

function handleGetSelection(): Promise<unknown> {
  const selState = useSelectionStore.getState();
  const page = useDocumentStore.getState().activePage();
  const ids = [...selState.selectedIds];

  if (!page) return Promise.resolve({ selectedIds: ids, nodes: [] });

  const nodes = ids
    .map((id) => page.nodes[id])
    .filter((n): n is MocksceneNode => n !== undefined)
    .map(nodeToSummary);

  return Promise.resolve({ selectedIds: ids, nodes });
}

interface TreeNode {
  id: string;
  name: string;
  type: NodeType;
  width: number;
  height: number;
  visible: boolean;
  layoutMode?: 'flow' | 'absolute';
  hasNote?: boolean;
  children?: TreeNode[];
  childCount?: number;
}

function buildTree(nodeId: string, nodes: Record<string, MocksceneNode>, currentDepth: number, maxDepth: number): TreeNode | null {
  const node = nodes[nodeId];
  if (!node) return null;

  const base: TreeNode = {
    id: node.id,
    name: node.name,
    type: node.type,
    width: node.width,
    height: node.height,
    visible: node.visible,
    layoutMode: node.layoutMode,
    hasNote: node.note ? true : undefined,
  };

  if (currentDepth >= maxDepth) {
    // Truncated — show child count hint
    if (node.childrenIds.length > 0) {
      base.childCount = node.childrenIds.length;
    }
    return base;
  }

  const children: TreeNode[] = [];
  for (const childId of node.childrenIds) {
    const child = buildTree(childId, nodes, currentDepth + 1, maxDepth);
    if (child) children.push(child);
  }
  base.children = children;

  return base;
}

function handleGetTreeSummary(params: Record<string, unknown>): Promise<unknown> {
  const page = useDocumentStore.getState().activePage();
  if (!page) return Promise.resolve({ tree: [] });

  const depth = typeof params['depth'] === 'number'
    ? Math.max(1, Math.min(10, params['depth']))
    : 3;

  const tree: TreeNode[] = [];
  for (const rootId of page.rootIds) {
    const node = buildTree(rootId, page.nodes, 0, depth);
    if (node) tree.push(node);
  }

  return Promise.resolve({ tree });
}

function handleGetChildren(params: Record<string, unknown>): Promise<unknown> {
  const nodeId = params['nodeId'] as string | undefined;
  if (!nodeId) return Promise.reject(new Error('nodeId is required'));

  const page = useDocumentStore.getState().activePage();
  if (!page) return Promise.reject(new Error('No active page'));

  const node = page.nodes[nodeId];
  if (!node) return Promise.reject(new Error(`Node not found: ${nodeId}`));

  const children = node.childrenIds
    .map((id) => page.nodes[id])
    .filter((n): n is MocksceneNode => n !== undefined)
    .map(nodeToSummary);

  return Promise.resolve({ nodeId, children });
}

function handleGetNodeInfo(params: Record<string, unknown>): Promise<unknown> {
  const nodeId = params['nodeId'] as string | undefined;
  if (!nodeId) return Promise.reject(new Error('nodeId is required'));

  const page = useDocumentStore.getState().activePage();
  if (!page) return Promise.reject(new Error('No active page'));

  const node = page.nodes[nodeId];
  if (!node) return Promise.reject(new Error(`Node not found: ${nodeId}`));

  return Promise.resolve({
    id: node.id,
    type: node.type,
    name: node.name,
    parentId: node.parentId,
    childrenIds: node.childrenIds,
    childCount: node.childrenIds.length,
    styles: node.styles,
    className: node.className,
    visible: node.visible,
    locked: node.locked,
    layoutMode: node.layoutMode,
    x: node.x,
    y: node.y,
    width: node.width,
    height: node.height,
    textContent: node.textContent,
    imageSrc: node.imageSrc,
    note: node.note,
  });
}

function handleGetComputedStyles(params: Record<string, unknown>): Promise<unknown> {
  const page = useDocumentStore.getState().activePage();
  if (!page) return Promise.reject(new Error('No active page'));

  // Support batch: nodeIds[] or single nodeId
  const nodeIds = params['nodeIds'] as string[] | undefined;
  const singleId = params['nodeId'] as string | undefined;
  const ids = nodeIds ?? (singleId ? [singleId] : []);

  if (ids.length === 0) return Promise.reject(new Error('nodeIds or nodeId is required'));

  const result: Record<string, { styles: Record<string, string | number>; className?: string; x: number; y: number; width: number; height: number }> = {};

  for (const id of ids) {
    const node = page.nodes[id];
    if (!node) continue;

    const styles = resolveInheritedStyles(node, page.nodes);

    result[id] = {
      styles,
      className: node.className,
      x: node.x,
      y: node.y,
      width: node.width,
      height: node.height,
    };
  }

  return Promise.resolve(result);
}

// ─── Write Handlers ──────────────────────────────────────

function handleCreateScene(params: Record<string, unknown>): Promise<unknown> {
  const name = (params['name'] as string | undefined) ?? 'Untitled Scene';
  const x = (params['x'] as number | undefined) ?? 0;
  const y = (params['y'] as number | undefined) ?? 0;
  const width = (params['width'] as number | undefined) ?? 800;
  const height = (params['height'] as number | undefined) ?? 600;

  const id = `scene-${crypto.randomUUID()}`;
  const node: MocksceneNode = {
    id,
    type: 'scene',
    name,
    parentId: null,
    childrenIds: [],
    styles: {},
    visible: true,
    locked: false,
    x,
    y,
    width,
    height,
  };

  const { addNode, removeNode } = useDocumentStore.getState();

  commandCounter++;
  const command: Command = {
    id: `create-scene-${commandCounter}`,
    description: `Create scene "${name}"`,
    execute: () => addNode(node),
    undo: () => removeNode(id),
  };

  useHistoryStore.getState().execute(command);

  return Promise.resolve({ id, name, x, y, width, height });
}

function handleUpdateStyles(params: Record<string, unknown>): Promise<unknown> {
  const nodeIds = params['nodeIds'] as string[] | undefined;
  const styles = params['styles'] as Record<string, string | number> | undefined;
  const newClassName = params['className'] as string | undefined;
  if (!nodeIds || !styles) return Promise.reject(new Error('nodeIds and styles are required'));

  const page = useDocumentStore.getState().activePage();
  if (!page) return Promise.reject(new Error('No active page'));

  // Snapshot old styles and className for undo
  const oldStyles: Record<string, Record<string, string | number>> = {};
  const oldClassNames: Record<string, string | undefined> = {};
  for (const id of nodeIds) {
    const node = page.nodes[id];
    if (!node) continue;
    oldStyles[id] = { ...node.styles };
    oldClassNames[id] = node.className;
  }

  const { updateNodes } = useDocumentStore.getState();

  commandCounter++;
  const command: Command = {
    id: `update-styles-${commandCounter}`,
    description: `Update styles on ${nodeIds.length} node(s)`,
    execute: () => {
      updateNodes(
        nodeIds.map((id) => ({
          id,
          changes: {
            styles: { ...(useDocumentStore.getState().activePage()?.nodes[id]?.styles ?? {}), ...styles },
            ...(newClassName !== undefined ? { className: newClassName } : {}),
          },
        })),
      );
    },
    undo: () => {
      updateNodes(
        nodeIds.map((id) => ({
          id,
          changes: {
            styles: oldStyles[id] ?? {},
            className: oldClassNames[id],
          },
        })),
      );
    },
  };

  useHistoryStore.getState().execute(command);

  return Promise.resolve({ updated: nodeIds });
}

function handleSetTextContent(params: Record<string, unknown>): Promise<unknown> {
  const nodeId = params['nodeId'] as string | undefined;
  const content = params['content'];
  if (!nodeId || typeof content !== 'string') {
    return Promise.reject(new Error('nodeId and content (string) are required'));
  }

  const page = useDocumentStore.getState().activePage();
  if (!page) return Promise.reject(new Error('No active page'));

  const node = page.nodes[nodeId];
  if (!node) return Promise.reject(new Error(`Node not found: ${nodeId}`));

  const oldContent = node.textContent ?? '';
  const { updateNode } = useDocumentStore.getState();

  commandCounter++;
  const command: Command = {
    id: `set-text-${commandCounter}`,
    description: `Set text on "${node.name}"`,
    execute: () => updateNode(nodeId, { textContent: content }),
    undo: () => updateNode(nodeId, { textContent: oldContent }),
  };

  useHistoryStore.getState().execute(command);

  return Promise.resolve({ nodeId, content });
}

function handleDeleteNodes(params: Record<string, unknown>): Promise<unknown> {
  const nodeIds = params['nodeIds'] as string[] | undefined;
  if (!nodeIds || nodeIds.length === 0) {
    return Promise.reject(new Error('nodeIds is required'));
  }

  const page = useDocumentStore.getState().activePage();
  if (!page) return Promise.reject(new Error('No active page'));

  // Collect all nodes to delete (including descendants), snapshot for undo
  const allIdsToDelete = new Set<string>();
  const snapshotNodes: MocksceneNode[] = [];
  const parentChildUpdates: Array<{ parentId: string; childId: string }> = [];

  for (const id of nodeIds) {
    const node = page.nodes[id];
    if (!node) continue;

    allIdsToDelete.add(id);
    snapshotNodes.push({ ...node, childrenIds: [...node.childrenIds], styles: { ...node.styles } });

    // Snapshot descendants
    const descendants = getDescendantIds(id, page.nodes);
    for (const descId of descendants) {
      if (!allIdsToDelete.has(descId)) {
        allIdsToDelete.add(descId);
        const desc = page.nodes[descId];
        if (desc) {
          snapshotNodes.push({ ...desc, childrenIds: [...desc.childrenIds], styles: { ...desc.styles } });
        }
      }
    }

    // Track parent→child relationships for undo
    if (node.parentId) {
      parentChildUpdates.push({ parentId: node.parentId, childId: id });
    }
  }

  const { removeNode, addNode, updateNode } = useDocumentStore.getState();

  commandCounter++;
  const command: Command = {
    id: `delete-nodes-${commandCounter}`,
    description: `Delete ${nodeIds.length} node(s)`,
    execute: () => {
      // Delete in reverse-dependency order (children first)
      const sorted = [...allIdsToDelete];
      for (const id of sorted.reverse()) {
        removeNode(id);
      }
      // Clear deleted nodes from selection
      const sel = useSelectionStore.getState();
      const remaining = [...sel.selectedIds].filter((id) => !allIdsToDelete.has(id));
      if (remaining.length !== sel.selectedIds.size) {
        sel.selectMany(remaining);
      }
    },
    undo: () => {
      // Re-add in order (parents first)
      for (const node of snapshotNodes) {
        addNode({ ...node, childrenIds: [] });
      }
      // Restore parent→child relationships
      for (const node of snapshotNodes) {
        if (node.childrenIds.length > 0) {
          updateNode(node.id, { childrenIds: [...node.childrenIds] });
        }
      }
    },
  };

  useHistoryStore.getState().execute(command);

  return Promise.resolve({ deleted: [...allIdsToDelete] });
}

// ─── writeHtml Handler ───────────────────────────────────

function handleWriteHtml(params: Record<string, unknown>): Promise<unknown> {
  const nodeId = params['nodeId'] as string | undefined;
  const html = params['html'] as string | undefined;
  const mode = (params['mode'] as 'append' | 'replace' | undefined) ?? 'append';

  if (!nodeId || !html) return Promise.reject(new Error('nodeId and html are required'));

  const page = useDocumentStore.getState().activePage();
  if (!page) return Promise.reject(new Error('No active page'));

  const parentNode = page.nodes[nodeId];
  if (!parentNode) return Promise.reject(new Error(`Node not found: ${nodeId}`));

  // Parse HTML into MocksceneNode[]
  const parsed = parseHTML(html, nodeId, parentNode.x, parentNode.y);
  const topLevelIds = parsed.filter((n) => n.parentId === nodeId).map((n) => n.id);

  // Snapshot parent's layoutMode for undo
  const oldLayoutMode = parentNode.layoutMode;

  // Snapshot existing children for undo in replace mode
  const existingChildrenIds = [...parentNode.childrenIds];
  const existingDescendants: MocksceneNode[] = [];
  if (mode === 'replace') {
    for (const childId of existingChildrenIds) {
      const child = page.nodes[childId];
      if (child) {
        existingDescendants.push({ ...child, childrenIds: [...child.childrenIds], styles: { ...child.styles } });
        const descIds = getDescendantIds(childId, page.nodes);
        for (const descId of descIds) {
          const desc = page.nodes[descId];
          if (desc) {
            existingDescendants.push({ ...desc, childrenIds: [...desc.childrenIds], styles: { ...desc.styles } });
          }
        }
      }
    }
  }

  const { addNode, removeNode, updateNode } = useDocumentStore.getState();

  commandCounter++;
  const command: Command = {
    id: `write-html-${commandCounter}`,
    description: `Write HTML to "${parentNode.name}"`,
    execute: () => {
      if (mode === 'replace') {
        // Remove existing children (in reverse order)
        const allOldIds = new Set<string>();
        for (const childId of existingChildrenIds) {
          allOldIds.add(childId);
          const descs = getDescendantIds(childId, useDocumentStore.getState().activePage()?.nodes ?? {});
          for (const d of descs) allOldIds.add(d);
        }
        for (const id of [...allOldIds].reverse()) {
          removeNode(id);
        }
        // Reset parent's childrenIds
        updateNode(nodeId, { childrenIds: [] });
      }

      // Add new nodes in order
      for (const node of parsed) {
        addNode(node);
      }

      // Update parent's childrenIds and mark as flow container
      const currentChildren = useDocumentStore.getState().activePage()?.nodes[nodeId]?.childrenIds ?? [];
      updateNode(nodeId, {
        childrenIds: [...currentChildren, ...topLevelIds],
        layoutMode: 'flow',
      });
    },
    undo: () => {
      // Remove added nodes
      const addedIds = new Set(parsed.map((n) => n.id));
      for (const id of [...addedIds].reverse()) {
        removeNode(id);
      }

      // Restore parent's original layoutMode
      updateNode(nodeId, { layoutMode: oldLayoutMode });

      if (mode === 'replace') {
        // Restore old children
        for (const node of existingDescendants) {
          addNode({ ...node, childrenIds: [] });
        }
        for (const node of existingDescendants) {
          if (node.childrenIds.length > 0) {
            updateNode(node.id, { childrenIds: [...node.childrenIds] });
          }
        }
        updateNode(nodeId, { childrenIds: [...existingChildrenIds] });
      } else {
        // Remove from parent's childrenIds
        const current = useDocumentStore.getState().activePage()?.nodes[nodeId]?.childrenIds ?? [];
        updateNode(nodeId, { childrenIds: current.filter((id) => !addedIds.has(id)) });
      }
    },
  };

  useHistoryStore.getState().execute(command);

  return Promise.resolve({
    parentId: nodeId,
    addedNodeIds: parsed.map((n) => n.id),
    topLevelIds,
  });
}

// ─── Duplicate & Rename Handlers ──────────────────────────

function handleDuplicateNodes(params: Record<string, unknown>): Promise<unknown> {
  const nodesParam = params['nodes'] as Array<{ id: string; parentId?: string }> | undefined;
  if (!nodesParam || nodesParam.length === 0) return Promise.reject(new Error('nodes array is required'));

  const page = useDocumentStore.getState().activePage();
  if (!page) return Promise.reject(new Error('No active page'));

  const { addNode, updateNode } = useDocumentStore.getState();
  const results: Array<{ source: string; newId: string; descendantIdMap: Record<string, string> }> = [];
  const allClonedIds: string[] = [];

  for (const entry of nodesParam) {
    const sourceNode = page.nodes[entry.id];
    if (!sourceNode) continue;

    // Collect source + all descendants
    const descIds = getDescendantIds(entry.id, page.nodes);
    const allSourceIds = [entry.id, ...descIds];

    // Generate new IDs
    const idMap: Record<string, string> = {};
    for (const oldId of allSourceIds) {
      commandCounter++;
      idMap[oldId] = `${oldId}-dup-${commandCounter}`;
    }

    const newRootId = idMap[entry.id];
    if (!newRootId) continue;

    // Clone nodes with new IDs
    for (const oldId of allSourceIds) {
      const original = page.nodes[oldId];
      if (!original) continue;

      const newId = idMap[oldId];
      if (!newId) continue;

      const clone: MocksceneNode = {
        ...original,
        id: newId,
        parentId: oldId === entry.id
          ? (entry.parentId ?? original.parentId)
          : (idMap[original.parentId ?? ''] ?? original.parentId),
        childrenIds: original.childrenIds.map((cid) => idMap[cid] ?? cid),
        // Offset root clone +20px if same parent
        x: oldId === entry.id ? original.x + 20 : original.x,
        y: oldId === entry.id ? original.y + 20 : original.y,
      };

      addNode(clone);
      allClonedIds.push(newId);
    }

    // Add clone to parent's childrenIds
    const targetParentId = entry.parentId ?? sourceNode.parentId;
    if (targetParentId) {
      const parentNode = useDocumentStore.getState().activePage()?.nodes[targetParentId];
      if (parentNode) {
        updateNode(targetParentId, { childrenIds: [...parentNode.childrenIds, newRootId] });
      }
    } else {
      // Root-level: add to rootIds
      const currentPage = useDocumentStore.getState().activePage();
      if (currentPage) {
        const pageIndex = useDocumentStore.getState().activePageIndex;
        useDocumentStore.setState((state) => {
          const p = state.document.pages[pageIndex];
          if (p) p.rootIds.push(newRootId);
        });
      }
    }

    // Build descendantIdMap (exclude root)
    const descendantIdMap: Record<string, string> = {};
    for (const oldId of descIds) {
      const newId = idMap[oldId];
      if (newId) descendantIdMap[oldId] = newId;
    }

    results.push({ source: entry.id, newId: newRootId, descendantIdMap });
  }

  // Snapshot cloned nodes for undo/redo
  const clonedSnapshot = [...allClonedIds];
  const snapshotNodes: MocksceneNode[] = [];
  const parentInsertions: Array<{ parentId: string; childId: string }> = [];
  const rootInsertions: string[] = [];

  for (const id of clonedSnapshot) {
    const node = useDocumentStore.getState().activePage()?.nodes[id];
    if (node) {
      snapshotNodes.push({ ...node, childrenIds: [...node.childrenIds], styles: { ...node.styles } });
    }
  }
  for (const r of results) {
    // Determine if this clone was added to a parent or rootIds
    const sourcePage = useDocumentStore.getState().activePage();
    const clonedNode = sourcePage?.nodes[r.newId];
    if (clonedNode?.parentId) {
      parentInsertions.push({ parentId: clonedNode.parentId, childId: r.newId });
    } else {
      rootInsertions.push(r.newId);
    }
  }

  const command: Command = {
    id: `duplicate-${++commandCounter}`,
    description: `Duplicate ${nodesParam.length} node(s)`,
    execute: () => {
      const { addNode: add, updateNode: update } = useDocumentStore.getState();
      // Re-add cloned nodes (parents first — snapshot order matches creation order)
      for (const node of snapshotNodes) {
        add({ ...node, childrenIds: [] });
      }
      // Restore childrenIds
      for (const node of snapshotNodes) {
        if (node.childrenIds.length > 0) {
          update(node.id, { childrenIds: [...node.childrenIds] });
        }
      }
      // Restore parent→child links
      for (const { parentId, childId } of parentInsertions) {
        const parent = useDocumentStore.getState().activePage()?.nodes[parentId];
        if (parent && !parent.childrenIds.includes(childId)) {
          update(parentId, { childrenIds: [...parent.childrenIds, childId] });
        }
      }
      // Restore rootIds
      if (rootInsertions.length > 0) {
        const pageIndex = useDocumentStore.getState().activePageIndex;
        useDocumentStore.setState((state) => {
          const p = state.document.pages[pageIndex];
          if (p) {
            for (const id of rootInsertions) {
              if (!p.rootIds.includes(id)) p.rootIds.push(id);
            }
          }
        });
      }
    },
    undo: () => {
      const { removeNode } = useDocumentStore.getState();
      for (const id of [...clonedSnapshot].reverse()) {
        removeNode(id);
      }
    },
  };
  useHistoryStore.getState().execute(command);

  return Promise.resolve(results);
}

function handleRenameNodes(params: Record<string, unknown>): Promise<unknown> {
  const updates = params['updates'] as Array<{ nodeId: string; name: string }> | undefined;
  if (!updates || updates.length === 0) return Promise.reject(new Error('updates array is required'));

  const page = useDocumentStore.getState().activePage();
  if (!page) return Promise.reject(new Error('No active page'));

  // Snapshot old names for undo
  const oldNames: Array<{ nodeId: string; name: string }> = [];
  for (const u of updates) {
    const node = page.nodes[u.nodeId];
    if (node) oldNames.push({ nodeId: u.nodeId, name: node.name });
  }

  const command: Command = {
    id: `rename-${++commandCounter}`,
    description: `Rename ${updates.length} node(s)`,
    execute: () => {
      const { updateNode } = useDocumentStore.getState();
      for (const u of updates) {
        updateNode(u.nodeId, { name: u.name.slice(0, 50) });
      }
    },
    undo: () => {
      const { updateNode } = useDocumentStore.getState();
      for (const u of oldNames) {
        updateNode(u.nodeId, { name: u.name });
      }
    },
  };

  useHistoryStore.getState().execute(command);

  return Promise.resolve({
    updated: updates.map((u) => u.nodeId),
  });
}

function handleFinishWorking(): Promise<unknown> {
  // No-op — reserved for future visual indicator
  return Promise.resolve({ status: 'ok' });
}

function handlePing(): Promise<unknown> {
  return Promise.resolve({ pong: true, timestamp: Date.now() });
}

// ─── JSX Export Handler ─────────────────────────────────

function handleGetJsx(params: Record<string, unknown>): Promise<unknown> {
  const nodeId = params['nodeId'] as string | undefined;
  if (!nodeId) return Promise.reject(new Error('nodeId is required'));

  const page = useDocumentStore.getState().activePage();
  if (!page) return Promise.reject(new Error('No active page'));

  const node = page.nodes[nodeId];
  if (!node) return Promise.reject(new Error(`Node not found: ${nodeId}`));

  const format = (params['format'] as string | undefined) === 'inline-styles' ? 'inline-styles' : 'tailwind';
  const jsx = exportJsx(nodeId, page.nodes, format);

  return Promise.resolve({ jsx });
}

// ─── Screenshot Handler ─────────────────────────────────

async function handleGetScreenshot(params: Record<string, unknown>): Promise<unknown> {
  const nodeId = params['nodeId'] as string | undefined;
  if (!nodeId) return Promise.reject(new Error('nodeId is required'));

  const page = useDocumentStore.getState().activePage();
  if (!page) return Promise.reject(new Error('No active page'));

  const node = page.nodes[nodeId];
  if (!node) return Promise.reject(new Error(`Node not found: ${nodeId}`));

  const rawScale = typeof params['scale'] === 'number' ? params['scale'] : 1;
  const scale = Math.min(4, Math.max(0.5, rawScale));
  const transparent = params['transparent'] === true;

  const element = document.querySelector(`[data-node-id="${nodeId}"]`) as HTMLElement | null;
  if (!element) return Promise.reject(new Error(`Node element not found in DOM: ${nodeId}`));

  const html2canvas = (await import('html2canvas')).default;

  // html2canvas has issues with CSS transforms (translate3d) and containment.
  // Strategy: deep-clone the element into a clean off-screen container, strip
  // all transforms/contain, then capture. This gives html2canvas a flat DOM
  // with no GPU compositing hints to misinterpret.

  const clone = element.cloneNode(true) as HTMLElement;

  // Create off-screen host — positioned off-screen but NOT display:none
  // (html2canvas needs the element to be laid out)
  const host = document.createElement('div');
  host.style.cssText = `position:fixed;left:-9999px;top:0;z-index:-1;pointer-events:none;`;
  host.appendChild(clone);
  document.body.appendChild(host);

  // Clean the clone: strip transforms, contain, visibility culling
  const cleanElement = (el: HTMLElement) => {
    el.style.contain = 'none';
    el.style.visibility = 'visible';
    if (el.style.transform) {
      el.style.transform = 'none';
    }
    // Force position:relative on the root clone so children position correctly
    if (el === clone) {
      el.style.position = 'relative';
      el.style.transform = 'none';
      // Ensure explicit dimensions from the node data
      el.style.width = `${node.width}px`;
      el.style.height = `${node.height}px`;
    }
  };

  cleanElement(clone);
  for (const child of clone.querySelectorAll<HTMLElement>('*')) {
    cleanElement(child);
  }

  // Detach stylesheets — html2canvas cannot parse oklch/oklab colors
  const detached: Array<{ el: Element; parent: Node; next: Node | null }> = [];
  for (const el of document.querySelectorAll('style, link[rel="stylesheet"]')) {
    if (el.parentNode) {
      detached.push({ el, parent: el.parentNode, next: el.nextSibling });
      el.remove();
    }
  }

  let canvas: HTMLCanvasElement;
  try {
    canvas = await withTimeout(
      html2canvas(clone, {
        scale,
        backgroundColor: transparent ? null : undefined,
        logging: false,
        useCORS: true,
      }),
      SCREENSHOT_TIMEOUT_MS,
      'Screenshot capture',
    );
  } finally {
    // Restore stylesheets
    for (const { el, parent, next } of detached) {
      parent.insertBefore(el, next);
    }
    // Remove off-screen host
    host.remove();
  }

  const format = transparent ? 'image/png' : 'image/jpeg';
  const dataUrl = canvas.toDataURL(format, transparent ? undefined : 0.85);
  const base64 = dataUrl.replace(/^data:image\/\w+;base64,/, '');

  return { data: base64, mimeType: format };
}

// ─── Annotation Handlers ─────────────────────────────────

function handleGetAnnotations(params: Record<string, unknown>): Promise<unknown> {
  const nodeIds = params['nodeIds'] as string[] | undefined;
  const includeResolved = (params['includeResolved'] as boolean | undefined) ?? false;

  let threads: AnnotationThread[];

  if (nodeIds && nodeIds.length > 0) {
    threads = [];
    for (const nodeId of nodeIds) {
      threads.push(...getThreadsForNode(nodeId));
    }
  } else {
    if (includeResolved) {
      threads = Object.values(useAnnotationsStore.getState().threads);
    } else {
      threads = getOpenThreads();
    }
  }

  if (!includeResolved) {
    threads = threads.filter((t) => t.status === 'open');
  }

  return Promise.resolve({ threads });
}

function handleReplyAnnotation(params: Record<string, unknown>): Promise<unknown> {
  const threadId = params['threadId'] as string | undefined;
  const content = params['content'] as string | undefined;

  if (!threadId) return Promise.reject(new Error('threadId is required'));
  if (!content) return Promise.reject(new Error('content is required'));

  const thread = useAnnotationsStore.getState().threads[threadId];
  if (!thread) return Promise.reject(new Error(`Thread not found: ${threadId}`));

  useAnnotationsStore.getState().addMessage(threadId, 'assistant', content);

  const updated = useAnnotationsStore.getState().threads[threadId];
  return Promise.resolve({
    threadId,
    messageCount: updated?.messages.length ?? 0,
  });
}

function handleResolveAnnotation(params: Record<string, unknown>): Promise<unknown> {
  const threadId = params['threadId'] as string | undefined;
  if (!threadId) return Promise.reject(new Error('threadId is required'));

  const thread = useAnnotationsStore.getState().threads[threadId];
  if (!thread) return Promise.reject(new Error(`Thread not found: ${threadId}`));

  useAnnotationsStore.getState().resolveThread(threadId);

  return Promise.resolve({ threadId, status: 'resolved' as const });
}

// ─── Storyboard Management Handlers ───────────────────────────

async function handleListStoryboards(): Promise<unknown> {
  const { loadStoryboardList } = await import('@/stores/persistence');
  const storyboards = await loadStoryboardList();
  const activeSlug = useStoryboardStore.getState().activeSlug;
  return { storyboards, activeSlug };
}

async function handleSwitchStoryboard(params: Record<string, unknown>): Promise<unknown> {
  const slug = params['slug'] as string | undefined;
  if (!slug) return Promise.reject(new Error('slug is required'));

  const { switchStoryboard } = await import('@/stores/persistence');
  const success = await switchStoryboard(slug);
  if (!success) return Promise.reject(new Error(`Failed to switch to storyboard: ${slug}`));

  return { slug, switched: true };
}

async function handleCreateStoryboard(params: Record<string, unknown>): Promise<unknown> {
  const name = params['name'] as string | undefined;
  const shouldSwitch = (params['switch'] as boolean | undefined) ?? false;

  const { createStoryboard, switchStoryboard } = await import('@/stores/persistence');
  const slug = await createStoryboard(name);
  if (!slug) return Promise.reject(new Error('Failed to create storyboard'));

  if (shouldSwitch) {
    await switchStoryboard(slug);
  }

  return { slug, name: name ?? 'Untitled', switched: shouldSwitch };
}

async function handleDeleteStoryboard(params: Record<string, unknown>): Promise<unknown> {
  const slug = params['slug'] as string | undefined;
  if (!slug) return Promise.reject(new Error('slug is required'));

  const activeSlug = useStoryboardStore.getState().activeSlug;
  if (slug === activeSlug) {
    return Promise.reject(new Error('Cannot delete the active storyboard'));
  }

  const { deleteStoryboard } = await import('@/stores/persistence');
  const success = await deleteStoryboard(slug);
  if (!success) return Promise.reject(new Error(`Failed to delete storyboard: ${slug}`));

  return { slug, deleted: true };
}

async function handleRenameStoryboard(params: Record<string, unknown>): Promise<unknown> {
  const slug = params['slug'] as string | undefined;
  const name = params['name'] as string | undefined;
  if (!slug || !name) return Promise.reject(new Error('slug and name are required'));

  const { renameStoryboard } = await import('@/stores/persistence');
  const newSlug = await renameStoryboard(slug, name);
  if (!newSlug) return Promise.reject(new Error(`Failed to rename storyboard: ${slug}`));

  return { oldSlug: slug, newSlug, name };
}

// ─── Arrow Handlers ──────────────────────────────────────

function handleCreateArrow(params: Record<string, unknown>): Promise<unknown> {
  const sourceId = params['sourceId'] as string | undefined;
  const targetId = params['targetId'] as string | undefined;
  if (!sourceId || !targetId) return Promise.reject(new Error('sourceId and targetId are required'));
  if (sourceId === targetId) return Promise.reject(new Error('sourceId and targetId must be different'));

  const page = useDocumentStore.getState().activePage();
  if (!page) return Promise.reject(new Error('No active page'));
  if (!page.nodes[sourceId]) return Promise.reject(new Error(`Source node not found: ${sourceId}`));
  if (!page.nodes[targetId]) return Promise.reject(new Error(`Target node not found: ${targetId}`));

  const id = `arrow-${crypto.randomUUID()}`;
  const arrow: FlowArrow = {
    id,
    sourceId,
    targetId,
    label: params['label'] as string | undefined,
    description: params['description'] as string | undefined,
    color: (params['color'] as string | undefined) ?? 'default',
    animated: (params['animated'] as boolean | undefined) ?? true,
    bidirectional: (params['bidirectional'] as boolean | undefined) ?? false,
  };

  const command: Command = {
    id: `create-arrow-${++commandCounter}`,
    description: `Create arrow ${id}`,
    execute: () => {
      useDocumentStore.getState().addArrow(arrow);
    },
    undo: () => {
      useDocumentStore.getState().removeArrow([id]);
    },
  };
  useHistoryStore.getState().execute(command);

  return Promise.resolve({ id, sourceId, targetId });
}

function handleUpdateArrow(params: Record<string, unknown>): Promise<unknown> {
  const arrowId = params['arrowId'] as string | undefined;
  if (!arrowId) return Promise.reject(new Error('arrowId is required'));

  const page = useDocumentStore.getState().activePage();
  if (!page) return Promise.reject(new Error('No active page'));

  const existing = page.arrows?.find((a) => a.id === arrowId);
  if (!existing) return Promise.reject(new Error(`Arrow not found: ${arrowId}`));

  // Validate new sourceId/targetId if provided
  const newSourceId = params['sourceId'] as string | undefined;
  const newTargetId = params['targetId'] as string | undefined;
  if (newSourceId && !page.nodes[newSourceId]) return Promise.reject(new Error(`Source node not found: ${newSourceId}`));
  if (newTargetId && !page.nodes[newTargetId]) return Promise.reject(new Error(`Target node not found: ${newTargetId}`));

  const changes: Partial<FlowArrow> = {};
  if (newSourceId !== undefined) changes.sourceId = newSourceId;
  if (newTargetId !== undefined) changes.targetId = newTargetId;
  if (params['label'] !== undefined) changes.label = params['label'] as string | undefined;
  if (params['description'] !== undefined) changes.description = params['description'] as string | undefined;
  if (params['color'] !== undefined) changes.color = params['color'] as string | undefined;
  if (params['animated'] !== undefined) changes.animated = params['animated'] as boolean | undefined;
  if (params['bidirectional'] !== undefined) changes.bidirectional = params['bidirectional'] as boolean | undefined;

  // Snapshot old values for undo
  const oldValues: Partial<FlowArrow> = {};
  for (const key of Object.keys(changes) as Array<keyof FlowArrow>) {
    oldValues[key] = existing[key] as never;
  }

  const command: Command = {
    id: `update-arrow-${++commandCounter}`,
    description: `Update arrow ${arrowId}`,
    execute: () => {
      useDocumentStore.getState().updateArrow(arrowId, changes);
    },
    undo: () => {
      useDocumentStore.getState().updateArrow(arrowId, oldValues);
    },
  };
  useHistoryStore.getState().execute(command);

  return Promise.resolve({ arrowId, updated: Object.keys(changes) });
}

function handleDeleteArrow(params: Record<string, unknown>): Promise<unknown> {
  const arrowId = params['arrowId'] as string | undefined;
  const arrowIds = params['arrowIds'] as string[] | undefined;
  const idsToDelete = arrowIds ?? (arrowId ? [arrowId] : []);
  if (idsToDelete.length === 0) return Promise.reject(new Error('arrowId or arrowIds is required'));

  const page = useDocumentStore.getState().activePage();
  if (!page) return Promise.reject(new Error('No active page'));

  // Snapshot deleted arrows for undo
  const deletedArrows: FlowArrow[] = [];
  for (const id of idsToDelete) {
    const arrow = page.arrows?.find((a) => a.id === id);
    if (arrow) deletedArrows.push({ ...arrow });
  }

  if (deletedArrows.length === 0) return Promise.reject(new Error('No arrows found to delete'));

  const command: Command = {
    id: `delete-arrow-${++commandCounter}`,
    description: `Delete ${deletedArrows.length} arrow(s)`,
    execute: () => {
      useDocumentStore.getState().removeArrow(idsToDelete);
    },
    undo: () => {
      for (const arrow of deletedArrows) {
        useDocumentStore.getState().addArrow(arrow);
      }
    },
  };
  useHistoryStore.getState().execute(command);

  return Promise.resolve({ deleted: idsToDelete });
}

function handleGetArrows(params: Record<string, unknown>): Promise<unknown> {
  const nodeId = params['nodeId'] as string | undefined;
  const page = useDocumentStore.getState().activePage();
  if (!page) return Promise.resolve({ arrows: [] });

  const allArrows = page.arrows ?? [];
  const filtered = nodeId
    ? allArrows.filter((a) => a.sourceId === nodeId || a.targetId === nodeId)
    : allArrows;

  return Promise.resolve({ arrows: filtered });
}

// ─── Auto Layout Handler ─────────────────────────────────

function handleAutoLayout(params: Record<string, unknown>): Promise<unknown> {
  const page = useDocumentStore.getState().activePage();
  if (!page) return Promise.reject(new Error('No active page'));

  const direction = (params['direction'] as 'horizontal' | 'vertical' | undefined) ?? 'horizontal';
  const gap = (params['gap'] as number | undefined) ?? undefined;

  // Collect scenes (root nodes with type 'scene')
  const scenes = page.rootIds
    .map((id) => page.nodes[id])
    .filter((n): n is import('@/types/document').MocksceneNode => !!n && n.type === 'scene');

  if (scenes.length === 0) return Promise.resolve({ moved: 0 });

  const arrows = page.arrows ?? [];
  const result = computeAutoLayout({ scenes, arrows, nodes: page.nodes, direction, gap });

  if (result.positions.size === 0) return Promise.resolve({ moved: 0 });

  // Snapshot old positions for undo
  const oldPositions = new Map<string, { x: number; y: number }>();
  for (const id of result.positions.keys()) {
    const node = page.nodes[id];
    if (node) oldPositions.set(id, { x: node.x, y: node.y });
  }

  // Compute deltas for child nodes (scene children move with their parent)
  function applyPositions(positions: Map<string, { x: number; y: number }>): void {
    const store = useDocumentStore.getState();
    const currentPage = store.activePage();
    if (!currentPage) return;

    const updates: Array<{ id: string; changes: Partial<import('@/types/document').MocksceneNode> }> = [];

    for (const [sceneId, newPos] of positions) {
      const scene = currentPage.nodes[sceneId];
      if (!scene) continue;

      const dx = newPos.x - scene.x;
      const dy = newPos.y - scene.y;

      // Move the scene itself
      updates.push({ id: sceneId, changes: { x: newPos.x, y: newPos.y } });

      // Move all descendants by the same delta
      const descendants = getDescendantIds(sceneId, currentPage.nodes);
      for (const descId of descendants) {
        const desc = currentPage.nodes[descId];
        if (desc) {
          updates.push({ id: descId, changes: { x: desc.x + dx, y: desc.y + dy } });
        }
      }
    }

    store.updateNodes(updates);
  }

  const command: Command = {
    id: `auto-layout-${++commandCounter}`,
    description: `Auto-layout ${result.positions.size} scene(s)`,
    execute: () => {
      applyPositions(result.positions);
    },
    undo: () => {
      applyPositions(oldPositions);
    },
  };
  useHistoryStore.getState().execute(command);

  // Zoom to fit after layout
  const viewport = document.querySelector<HTMLElement>('[data-testid="canvas-viewport"]');
  if (viewport) {
    const rect = viewport.getBoundingClientRect();
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const [id, pos] of result.positions) {
      const scene = page.nodes[id];
      if (!scene) continue;
      minX = Math.min(minX, pos.x);
      minY = Math.min(minY, pos.y);
      maxX = Math.max(maxX, pos.x + scene.width);
      maxY = Math.max(maxY, pos.y + scene.height);
    }
    if (minX < Infinity) {
      useViewportStore.getState().zoomToFit(rect.width, rect.height, { minX, minY, maxX, maxY });
    }
  }

  return Promise.resolve({ moved: result.positions.size });
}

// ─── Note Handlers ──────────────────────────────────────

function handleSetNodeNote(params: Record<string, unknown>): Promise<unknown> {
  const nodeId = params['nodeId'] as string | undefined;
  if (!nodeId) return Promise.reject(new Error('nodeId is required'));

  const note = params['note'] as string | undefined;
  const page = useDocumentStore.getState().activePage();
  if (!page) return Promise.reject(new Error('No active page'));
  if (!page.nodes[nodeId]) return Promise.reject(new Error(`Node not found: ${nodeId}`));

  useDocumentStore.getState().setNodeNote(nodeId, note || undefined);

  return Promise.resolve({ nodeId, note: note || null });
}

function handleGetNodeNotes(params: Record<string, unknown>): Promise<unknown> {
  const nodeIds = params['nodeIds'] as string[] | undefined;
  if (!nodeIds || nodeIds.length === 0) return Promise.reject(new Error('nodeIds is required'));

  const page = useDocumentStore.getState().activePage();
  if (!page) return Promise.reject(new Error('No active page'));

  const notes: Record<string, string> = {};
  for (const id of nodeIds) {
    const node = page.nodes[id];
    if (node?.note) {
      notes[id] = node.note;
    }
  }

  return Promise.resolve({ notes });
}

function handleCreateGlobalNote(params: Record<string, unknown>): Promise<unknown> {
  const title = (params['title'] as string | undefined) ?? 'Untitled';
  const content = (params['content'] as string | undefined) ?? '';

  const id = `note-${crypto.randomUUID()}`;
  const now = Date.now();

  useDocumentStore.getState().addGlobalNote({
    id,
    title,
    content,
    createdAt: now,
    updatedAt: now,
  });

  return Promise.resolve({ id, title });
}

function handleUpdateGlobalNote(params: Record<string, unknown>): Promise<unknown> {
  const noteId = params['noteId'] as string | undefined;
  if (!noteId) return Promise.reject(new Error('noteId is required'));

  const page = useDocumentStore.getState().activePage();
  if (!page) return Promise.reject(new Error('No active page'));

  const existing = page.globalNotes?.find((n) => n.id === noteId);
  if (!existing) return Promise.reject(new Error(`Global note not found: ${noteId}`));

  const changes: { title?: string; content?: string } = {};
  if (typeof params['title'] === 'string') changes.title = params['title'];
  if (typeof params['content'] === 'string') changes.content = params['content'];

  useDocumentStore.getState().updateGlobalNote(noteId, changes);

  return Promise.resolve({ noteId, ...changes });
}

function handleDeleteGlobalNote(params: Record<string, unknown>): Promise<unknown> {
  const noteId = params['noteId'] as string | undefined;
  if (!noteId) return Promise.reject(new Error('noteId is required'));

  const page = useDocumentStore.getState().activePage();
  if (!page) return Promise.reject(new Error('No active page'));

  const existing = page.globalNotes?.find((n) => n.id === noteId);
  if (!existing) return Promise.reject(new Error(`Global note not found: ${noteId}`));

  useDocumentStore.getState().removeGlobalNote(noteId);

  return Promise.resolve({ noteId, deleted: true });
}

function handleListGlobalNotes(): Promise<unknown> {
  const page = useDocumentStore.getState().activePage();
  if (!page) return Promise.resolve({ notes: [] });

  const notes = (page.globalNotes ?? []).map((n) => ({
    id: n.id,
    title: n.title,
    contentPreview: n.content.slice(0, 100),
    updatedAt: n.updatedAt,
  }));

  return Promise.resolve({ notes });
}

// ─── Utilities ───────────────────────────────────────────

function nodeToSummary(node: MocksceneNode) {
  return {
    id: node.id,
    type: node.type,
    name: node.name,
    parentId: node.parentId,
    childCount: node.childrenIds.length,
    x: node.x,
    y: node.y,
    width: node.width,
    height: node.height,
    visible: node.visible,
    locked: node.locked,
    layoutMode: node.layoutMode,
    textContent: node.textContent ? node.textContent.slice(0, 50) : undefined,
    hasNote: !!node.note,
  };
}

// ─── Registration ────────────────────────────────────────

function registerAllHandlers(): void {
  // Read handlers
  registerHandler('getBasicInfo', handleGetBasicInfo);
  registerHandler('getSelection', handleGetSelection);
  registerHandler('getTreeSummary', handleGetTreeSummary);
  registerHandler('getChildren', handleGetChildren);
  registerHandler('getNodeInfo', handleGetNodeInfo);
  registerHandler('getComputedStyles', handleGetComputedStyles);

  // Write handlers (wrapped with withPersist for immediate disk save)
  registerHandler('createScene', withPersist(handleCreateScene));
  registerHandler('updateStyles', withPersist(handleUpdateStyles));
  registerHandler('setTextContent', withPersist(handleSetTextContent));
  registerHandler('deleteNodes', withPersist(handleDeleteNodes));
  registerHandler('writeHtml', withPersist(handleWriteHtml));

  // JSX export
  registerHandler('getJsx', handleGetJsx);

  // Screenshot
  registerHandler('getScreenshot', handleGetScreenshot);

  // Duplicate, rename, finish, ping
  registerHandler('duplicateNodes', withPersist(handleDuplicateNodes));
  registerHandler('renameNodes', withPersist(handleRenameNodes));
  registerHandler('finishWorking', handleFinishWorking);
  registerHandler('ping', handlePing);

  // Annotation handlers
  registerHandler('getAnnotations', handleGetAnnotations);
  registerHandler('replyAnnotation', handleReplyAnnotation);
  registerHandler('resolveAnnotation', handleResolveAnnotation);

  // Storyboard management handlers
  registerHandler('listStoryboards', handleListStoryboards);
  registerHandler('switchStoryboard', handleSwitchStoryboard);
  registerHandler('createStoryboard', handleCreateStoryboard);
  registerHandler('deleteStoryboard', handleDeleteStoryboard);
  registerHandler('renameStoryboard', handleRenameStoryboard);

  // Arrow handlers
  registerHandler('createArrow', withPersist(handleCreateArrow));
  registerHandler('updateArrow', withPersist(handleUpdateArrow));
  registerHandler('deleteArrow', withPersist(handleDeleteArrow));
  registerHandler('getArrows', handleGetArrows);

  // Auto-layout: the MCP server proxies the request, the web app executes the layout algorithm
  registerHandler('autoLayout', withPersist(handleAutoLayout));

  // Note handlers
  registerHandler('setNodeNote', withPersist(handleSetNodeNote));
  registerHandler('getNodeNotes', handleGetNodeNotes);
  registerHandler('createGlobalNote', withPersist(handleCreateGlobalNote));
  registerHandler('updateGlobalNote', withPersist(handleUpdateGlobalNote));
  registerHandler('deleteGlobalNote', withPersist(handleDeleteGlobalNote));
  registerHandler('listGlobalNotes', handleListGlobalNotes);
}

export {
  registerAllHandlers,
  handleGetBasicInfo,
  handleGetSelection,
  handleGetTreeSummary,
  handleGetChildren,
  handleGetNodeInfo,
  handleGetComputedStyles,
  handleCreateScene,
  handleUpdateStyles,
  handleSetTextContent,
  handleDeleteNodes,
  handleWriteHtml,
  handleGetJsx,
  handleGetScreenshot,
  handleDuplicateNodes,
  handleRenameNodes,
  handleFinishWorking,
  handlePing,
  handleGetAnnotations,
  handleReplyAnnotation,
  handleResolveAnnotation,
  handleCreateArrow,
  handleUpdateArrow,
  handleDeleteArrow,
  handleGetArrows,
  handleAutoLayout,
  handleSetNodeNote,
  handleGetNodeNotes,
  handleCreateGlobalNote,
  handleUpdateGlobalNote,
  handleDeleteGlobalNote,
  handleListGlobalNotes,
};

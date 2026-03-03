import { describe, it, expect, beforeEach } from 'vitest';
import { useAnnotationsStore } from '@/stores/annotations';
import { useDocumentStore } from '@/stores/document';
import { useSelectionStore } from '@/stores/selection';
import { useViewportStore } from '@/stores/viewport';
import { useHistoryStore } from '@/stores/history';
import type { MocksceneNode } from '@/types/document';
import {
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
  handleGetAnnotations,
  handleReplyAnnotation,
  handleResolveAnnotation,
} from './handlers';

function createTestNode(overrides: Partial<MocksceneNode> = {}): MocksceneNode {
  return {
    id: 'test-node',
    type: 'frame',
    name: 'Test Node',
    parentId: null,
    childrenIds: [],
    styles: {},
    visible: true,
    locked: false,
    x: 0,
    y: 0,
    width: 100,
    height: 100,
    ...overrides,
  };
}

function resetStores() {
  useDocumentStore.setState({
    document: {
      id: 'doc-test',
      name: 'Test Doc',
      pages: [{ id: 'page-1', name: 'Page 1', nodes: {}, rootIds: [] }],
      fonts: [],
    },
    activePageIndex: 0,
  });
  useSelectionStore.setState({ selectedIds: new Set() });
  useViewportStore.setState({ camera: { x: 0, y: 0, z: 1 } });
  useHistoryStore.setState({ undoStack: [], redoStack: [] });
  useAnnotationsStore.setState({ threads: {} });
}

describe('Bridge Handlers', () => {
  beforeEach(() => {
    resetStores();
  });

  describe('getBasicInfo', () => {
    it('should return document info', async () => {
      const result = (await handleGetBasicInfo()) as Record<string, unknown>;
      expect(result['documentName']).toBe('Test Doc');
      expect(result['pageCount']).toBe(1);
      expect(result['sceneCount']).toBe(0);
      expect(result['nodeCount']).toBe(0);
      expect(result['selectedIds']).toEqual([]);
    });

    it('should count scenes correctly', async () => {
      const { addNode } = useDocumentStore.getState();
      addNode(createTestNode({ id: 'a1', type: 'scene', name: 'A1' }));
      addNode(createTestNode({ id: 'a2', type: 'scene', name: 'A2' }));
      addNode(createTestNode({ id: 'f1', type: 'frame', name: 'F1' }));

      const result = (await handleGetBasicInfo()) as Record<string, unknown>;
      expect(result['sceneCount']).toBe(2);
      expect(result['nodeCount']).toBe(3);
    });

    it('should include selected IDs', async () => {
      useSelectionStore.getState().select('abc');
      const result = (await handleGetBasicInfo()) as Record<string, unknown>;
      expect(result['selectedIds']).toEqual(['abc']);
    });
  });

  describe('getSelection', () => {
    it('should return empty selection', async () => {
      const result = (await handleGetSelection()) as Record<string, unknown>;
      expect(result['selectedIds']).toEqual([]);
      expect(result['nodes']).toEqual([]);
    });

    it('should return selected node details', async () => {
      const { addNode } = useDocumentStore.getState();
      addNode(createTestNode({ id: 'n1', name: 'Node 1' }));
      useSelectionStore.getState().select('n1');

      const result = (await handleGetSelection()) as Record<string, unknown>;
      expect(result['selectedIds']).toEqual(['n1']);
      const nodes = result['nodes'] as Array<Record<string, unknown>>;
      expect(nodes).toHaveLength(1);
      expect(nodes[0]?.['name']).toBe('Node 1');
    });
  });

  describe('getTreeSummary', () => {
    it('should return empty tree', async () => {
      const result = (await handleGetTreeSummary({})) as Record<string, unknown>;
      expect(result['tree']).toEqual([]);
    });

    it('should return hierarchical tree', async () => {
      const { addNode } = useDocumentStore.getState();
      addNode(
        createTestNode({
          id: 'root',
          type: 'scene',
          name: 'Root',
          childrenIds: ['child1'],
        }),
      );
      addNode(
        createTestNode({
          id: 'child1',
          type: 'frame',
          name: 'Child',
          parentId: 'root',
        }),
      );

      const result = (await handleGetTreeSummary({})) as Record<string, unknown>;
      const tree = result['tree'] as Array<Record<string, unknown>>;
      expect(tree).toHaveLength(1);
      expect(tree[0]?.['name']).toBe('Root');
      const children = tree[0]?.['children'] as Array<Record<string, unknown>>;
      expect(children).toHaveLength(1);
      expect(children[0]?.['name']).toBe('Child');
    });
  });

  describe('getChildren', () => {
    it('should reject without nodeId', async () => {
      await expect(handleGetChildren({})).rejects.toThrow('nodeId is required');
    });

    it('should return children of a node', async () => {
      const { addNode } = useDocumentStore.getState();
      addNode(
        createTestNode({
          id: 'parent',
          childrenIds: ['c1', 'c2'],
        }),
      );
      addNode(createTestNode({ id: 'c1', parentId: 'parent', name: 'C1' }));
      addNode(createTestNode({ id: 'c2', parentId: 'parent', name: 'C2' }));

      const result = (await handleGetChildren({ nodeId: 'parent' })) as Record<string, unknown>;
      const children = result['children'] as Array<Record<string, unknown>>;
      expect(children).toHaveLength(2);
    });
  });

  describe('getNodeInfo', () => {
    it('should reject if node not found', async () => {
      await expect(handleGetNodeInfo({ nodeId: 'nope' })).rejects.toThrow('Node not found');
    });

    it('should return full node info', async () => {
      const { addNode } = useDocumentStore.getState();
      addNode(
        createTestNode({
          id: 'n1',
          name: 'My Node',
          styles: { color: 'red' },
          x: 10,
          y: 20,
          width: 300,
          height: 200,
        }),
      );

      const result = (await handleGetNodeInfo({ nodeId: 'n1' })) as Record<string, unknown>;
      expect(result['name']).toBe('My Node');
      expect(result['x']).toBe(10);
      expect(result['styles']).toEqual({ color: 'red' });
    });
  });

  describe('getComputedStyles', () => {
    it('should return styles and position', async () => {
      const { addNode } = useDocumentStore.getState();
      addNode(
        createTestNode({
          id: 'styled',
          styles: { 'background-color': '#fff', 'font-size': '16px' },
          x: 50,
          y: 60,
        }),
      );

      const result = (await handleGetComputedStyles({ nodeIds: ['styled'] })) as Record<string, Record<string, unknown>>;
      const entry = result['styled'];
      expect(entry).toBeDefined();
      const styles = entry?.['styles'] as Record<string, unknown>;
      expect(styles?.['background-color']).toBe('#fff');
    });
  });

  describe('createScene', () => {
    it('should create scene with defaults', async () => {
      const result = (await handleCreateScene({})) as Record<string, unknown>;
      expect(result['name']).toBe('Untitled Scene');
      expect(result['width']).toBe(800);
      expect(result['height']).toBe(600);

      const page = useDocumentStore.getState().activePage();
      const id = result['id'] as string;
      expect(page?.nodes[id]?.type).toBe('scene');
    });

    it('should create scene with custom params', async () => {
      const result = (await handleCreateScene({
        name: 'My Storyboard',
        x: 100,
        y: 200,
        width: 400,
        height: 300,
      })) as Record<string, unknown>;

      expect(result['name']).toBe('My Storyboard');
      expect(result['x']).toBe(100);
      expect(result['width']).toBe(400);
    });

    it('should be undoable', async () => {
      const result = (await handleCreateScene({ name: 'Temp' })) as Record<string, unknown>;
      const id = result['id'] as string;

      expect(useDocumentStore.getState().activePage()?.nodes[id]).toBeDefined();
      useHistoryStore.getState().undo();
      expect(useDocumentStore.getState().activePage()?.nodes[id]).toBeUndefined();
    });
  });

  describe('updateStyles', () => {
    it('should update styles on nodes', async () => {
      const { addNode } = useDocumentStore.getState();
      addNode(createTestNode({ id: 'n1', styles: { color: 'red' } }));

      await handleUpdateStyles({
        nodeIds: ['n1'],
        styles: { 'background-color': 'blue' },
      });

      const node = useDocumentStore.getState().activePage()?.nodes['n1'];
      expect(node?.styles['background-color']).toBe('blue');
      expect(node?.styles['color']).toBe('red');
    });

    it('should be undoable', async () => {
      const { addNode } = useDocumentStore.getState();
      addNode(createTestNode({ id: 'n1', styles: { color: 'red' } }));

      await handleUpdateStyles({
        nodeIds: ['n1'],
        styles: { color: 'blue' },
      });

      expect(useDocumentStore.getState().activePage()?.nodes['n1']?.styles['color']).toBe('blue');
      useHistoryStore.getState().undo();
      expect(useDocumentStore.getState().activePage()?.nodes['n1']?.styles['color']).toBe('red');
    });
  });

  describe('setTextContent', () => {
    it('should update text content', async () => {
      const { addNode } = useDocumentStore.getState();
      addNode(createTestNode({ id: 't1', type: 'text', textContent: 'Hello' }));

      await handleSetTextContent({ nodeId: 't1', content: 'World' });

      expect(useDocumentStore.getState().activePage()?.nodes['t1']?.textContent).toBe('World');
    });

    it('should be undoable', async () => {
      const { addNode } = useDocumentStore.getState();
      addNode(createTestNode({ id: 't1', type: 'text', textContent: 'Original' }));

      await handleSetTextContent({ nodeId: 't1', content: 'Changed' });
      useHistoryStore.getState().undo();

      expect(useDocumentStore.getState().activePage()?.nodes['t1']?.textContent).toBe('Original');
    });
  });

  describe('deleteNodes', () => {
    it('should delete a node and descendants', async () => {
      const { addNode } = useDocumentStore.getState();
      addNode(createTestNode({ id: 'parent', childrenIds: ['child'] }));
      addNode(createTestNode({ id: 'child', parentId: 'parent' }));

      const result = (await handleDeleteNodes({ nodeIds: ['parent'] })) as Record<string, unknown>;
      const deleted = result['deleted'] as string[];
      expect(deleted).toContain('parent');
      expect(deleted).toContain('child');

      const page = useDocumentStore.getState().activePage();
      expect(page?.nodes['parent']).toBeUndefined();
      expect(page?.nodes['child']).toBeUndefined();
    });

    it('should be undoable', async () => {
      const { addNode } = useDocumentStore.getState();
      addNode(createTestNode({ id: 'p', childrenIds: ['c'] }));
      addNode(createTestNode({ id: 'c', parentId: 'p', name: 'Child' }));

      await handleDeleteNodes({ nodeIds: ['p'] });
      expect(useDocumentStore.getState().activePage()?.nodes['p']).toBeUndefined();

      useHistoryStore.getState().undo();
      expect(useDocumentStore.getState().activePage()?.nodes['p']).toBeDefined();
      expect(useDocumentStore.getState().activePage()?.nodes['c']?.name).toBe('Child');
    });
  });

  describe('writeHtml', () => {
    it('should append HTML nodes to parent', async () => {
      const { addNode } = useDocumentStore.getState();
      addNode(
        createTestNode({
          id: 'scene',
          type: 'scene',
          name: 'Storyboard',
          x: 0,
          y: 0,
          width: 800,
          height: 600,
        }),
      );

      const result = (await handleWriteHtml({
        nodeId: 'scene',
        html: '<div style="width:200px;height:100px"><p>Hello</p></div>',
      })) as Record<string, unknown>;

      const topLevelIds = result['topLevelIds'] as string[];
      expect(topLevelIds).toHaveLength(1);

      const page = useDocumentStore.getState().activePage();
      const parent = page?.nodes['scene'];
      expect(parent?.childrenIds).toContain(topLevelIds[0]);
    });

    it('should set layoutMode flow on parent after writeHtml', async () => {
      const { addNode } = useDocumentStore.getState();
      addNode(
        createTestNode({
          id: 'scene',
          type: 'scene',
          name: 'Storyboard',
          x: 0,
          y: 0,
          width: 800,
          height: 600,
        }),
      );

      await handleWriteHtml({
        nodeId: 'scene',
        html: '<p>Hello</p>',
      });

      const page = useDocumentStore.getState().activePage();
      expect(page?.nodes['scene']?.layoutMode).toBe('flow');
    });

    it('should be undoable', async () => {
      const { addNode } = useDocumentStore.getState();
      addNode(
        createTestNode({
          id: 'storyboard',
          type: 'scene',
          x: 0,
          y: 0,
          width: 800,
          height: 600,
        }),
      );

      await handleWriteHtml({
        nodeId: 'storyboard',
        html: '<p>Test</p>',
      });

      const page = useDocumentStore.getState().activePage();
      expect(page?.nodes['storyboard']?.childrenIds.length).toBeGreaterThan(0);
      expect(page?.nodes['storyboard']?.layoutMode).toBe('flow');

      useHistoryStore.getState().undo();
      const after = useDocumentStore.getState().activePage();
      expect(after?.nodes['storyboard']?.childrenIds.length).toBe(0);
      // layoutMode restored to original (undefined)
      expect(after?.nodes['storyboard']?.layoutMode).toBeUndefined();
    });
  });

  describe('getAnnotations', () => {
    it('should return empty threads when none exist', async () => {
      const result = (await handleGetAnnotations({})) as Record<string, unknown>;
      expect(result['threads']).toEqual([]);
    });

    it('should return open threads by default', async () => {
      const id1 = useAnnotationsStore.getState().createThread('n1', 'Open thread');
      const id2 = useAnnotationsStore.getState().createThread('n2', 'Also open');
      useAnnotationsStore.getState().resolveThread(id2);

      const result = (await handleGetAnnotations({})) as Record<string, unknown>;
      const threads = result['threads'] as Array<Record<string, unknown>>;
      expect(threads).toHaveLength(1);
      expect(threads[0]?.['id']).toBe(id1);
    });

    it('should filter by nodeIds', async () => {
      useAnnotationsStore.getState().createThread('n1', 'Thread on n1');
      useAnnotationsStore.getState().createThread('n2', 'Thread on n2');

      const result = (await handleGetAnnotations({ nodeIds: ['n1'] })) as Record<string, unknown>;
      const threads = result['threads'] as Array<Record<string, unknown>>;
      expect(threads).toHaveLength(1);
      expect(threads[0]?.['nodeId']).toBe('n1');
    });

    it('should include resolved threads when requested', async () => {
      useAnnotationsStore.getState().createThread('n1', 'Open');
      const id2 = useAnnotationsStore.getState().createThread('n1', 'Will resolve');
      useAnnotationsStore.getState().resolveThread(id2);

      const result = (await handleGetAnnotations({
        nodeIds: ['n1'],
        includeResolved: true,
      })) as Record<string, unknown>;
      const threads = result['threads'] as Array<Record<string, unknown>>;
      expect(threads).toHaveLength(2);
    });
  });

  describe('replyAnnotation', () => {
    it('should add an AI message to a thread', async () => {
      const threadId = useAnnotationsStore.getState().createThread('n1', 'Fix this');

      const result = (await handleReplyAnnotation({
        threadId,
        content: 'Done!',
      })) as Record<string, unknown>;

      expect(result['threadId']).toBe(threadId);
      expect(result['messageCount']).toBe(2);

      const thread = useAnnotationsStore.getState().threads[threadId];
      expect(thread?.messages[1]?.role).toBe('assistant');
      expect(thread?.messages[1]?.content).toBe('Done!');
    });

    it('should reject for non-existent thread', async () => {
      await expect(
        handleReplyAnnotation({ threadId: 'fake', content: 'Hello' }),
      ).rejects.toThrow('Thread not found');
    });

    it('should reject without required params', async () => {
      await expect(handleReplyAnnotation({})).rejects.toThrow('threadId is required');
      await expect(handleReplyAnnotation({ threadId: 'x' })).rejects.toThrow('content is required');
    });
  });

  describe('resolveAnnotation', () => {
    it('should resolve a thread', async () => {
      const threadId = useAnnotationsStore.getState().createThread('n1', 'Fix');

      const result = (await handleResolveAnnotation({ threadId })) as Record<string, unknown>;
      expect(result['status']).toBe('resolved');

      expect(useAnnotationsStore.getState().threads[threadId]?.status).toBe('resolved');
    });

    it('should reject for non-existent thread', async () => {
      await expect(handleResolveAnnotation({ threadId: 'fake' })).rejects.toThrow(
        'Thread not found',
      );
    });

    it('should reject without threadId', async () => {
      await expect(handleResolveAnnotation({})).rejects.toThrow('threadId is required');
    });
  });
});

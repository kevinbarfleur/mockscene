import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from './document';
import type { FlowArrow } from '@/types/arrows';
import type { MocksceneNode } from '@/types/document';

function createTestNode(overrides: Partial<MocksceneNode> = {}): MocksceneNode {
  return {
    id: 'node-1',
    type: 'frame',
    name: 'Test Frame',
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

describe('DocumentStore', () => {
  beforeEach(() => {
    // Reset store to default state
    useDocumentStore.setState({
      document: {
        id: 'doc-1',
        name: 'Untitled',
        pages: [
          {
            id: 'page-1',
            name: 'Page 1',
            nodes: {},
            rootIds: [],
            arrows: [],
          },
        ],
        fonts: [],
      },
      activePageIndex: 0,
    });
  });

  describe('addNode', () => {
    it('should add a node to the active page', () => {
      const node = createTestNode();
      useDocumentStore.getState().addNode(node);

      const page = useDocumentStore.getState().document.pages[0];
      expect(page?.nodes['node-1']).toEqual(node);
    });

    it('should add root node id to rootIds', () => {
      const node = createTestNode({ parentId: null });
      useDocumentStore.getState().addNode(node);

      const page = useDocumentStore.getState().document.pages[0];
      expect(page?.rootIds).toContain('node-1');
    });

    it('should not add to rootIds if node has a parent', () => {
      const node = createTestNode({ parentId: 'parent-1' });
      useDocumentStore.getState().addNode(node);

      const page = useDocumentStore.getState().document.pages[0];
      expect(page?.rootIds).not.toContain('node-1');
    });
  });

  describe('removeNode', () => {
    it('should remove a node from the active page', () => {
      const node = createTestNode();
      useDocumentStore.getState().addNode(node);
      useDocumentStore.getState().removeNode('node-1');

      const page = useDocumentStore.getState().document.pages[0];
      expect(page?.nodes['node-1']).toBeUndefined();
    });

    it('should remove node id from rootIds', () => {
      const node = createTestNode();
      useDocumentStore.getState().addNode(node);
      useDocumentStore.getState().removeNode('node-1');

      const page = useDocumentStore.getState().document.pages[0];
      expect(page?.rootIds).not.toContain('node-1');
    });
  });

  describe('updateNode', () => {
    it('should update node properties', () => {
      const node = createTestNode();
      useDocumentStore.getState().addNode(node);
      useDocumentStore.getState().updateNode('node-1', { name: 'Updated' });

      const page = useDocumentStore.getState().document.pages[0];
      expect(page?.nodes['node-1']?.name).toBe('Updated');
    });
  });

  describe('updateNodes', () => {
    it('should batch update multiple nodes in a single mutation', () => {
      useDocumentStore.getState().addNode(createTestNode({ id: 'a', x: 0, y: 0 }));
      useDocumentStore.getState().addNode(createTestNode({ id: 'b', x: 10, y: 10, parentId: 'a' }));

      useDocumentStore.getState().updateNodes([
        { id: 'a', changes: { x: 50, y: 50 } },
        { id: 'b', changes: { x: 60, y: 60 } },
      ]);

      const page = useDocumentStore.getState().document.pages[0];
      expect(page?.nodes['a']?.x).toBe(50);
      expect(page?.nodes['a']?.y).toBe(50);
      expect(page?.nodes['b']?.x).toBe(60);
      expect(page?.nodes['b']?.y).toBe(60);
    });

    it('should skip unknown node ids without error', () => {
      useDocumentStore.getState().addNode(createTestNode({ id: 'a' }));

      useDocumentStore.getState().updateNodes([
        { id: 'a', changes: { name: 'Updated' } },
        { id: 'unknown', changes: { name: 'Nope' } },
      ]);

      const page = useDocumentStore.getState().document.pages[0];
      expect(page?.nodes['a']?.name).toBe('Updated');
    });
  });

  describe('setDocumentName', () => {
    it('should update the document name', () => {
      useDocumentStore.getState().setDocumentName('My Design');
      expect(useDocumentStore.getState().document.name).toBe('My Design');
    });
  });

  describe('arrows', () => {
    function createTestArrow(overrides: Partial<FlowArrow> = {}): FlowArrow {
      return {
        id: 'arrow-1',
        sourceId: 'node-a',
        targetId: 'node-b',
        ...overrides,
      };
    }

    it('should add an arrow to the active page', () => {
      const arrow = createTestArrow();
      useDocumentStore.getState().addArrow(arrow);

      const page = useDocumentStore.getState().document.pages[0];
      expect(page?.arrows).toHaveLength(1);
      expect(page?.arrows?.[0]).toEqual(arrow);
    });

    it('should update an arrow', () => {
      useDocumentStore.getState().addArrow(createTestArrow());
      useDocumentStore.getState().updateArrow('arrow-1', { label: 'Login flow' });

      const page = useDocumentStore.getState().document.pages[0];
      expect(page?.arrows?.[0]?.label).toBe('Login flow');
    });

    it('should remove arrows by id', () => {
      useDocumentStore.getState().addArrow(createTestArrow({ id: 'a1' }));
      useDocumentStore.getState().addArrow(createTestArrow({ id: 'a2' }));
      useDocumentStore.getState().removeArrow(['a1']);

      const page = useDocumentStore.getState().document.pages[0];
      expect(page?.arrows).toHaveLength(1);
      expect(page?.arrows?.[0]?.id).toBe('a2');
    });

    it('should remove arrows when source node is removed', () => {
      useDocumentStore.getState().addNode(createTestNode({ id: 'node-a' }));
      useDocumentStore.getState().addNode(createTestNode({ id: 'node-b', parentId: 'node-a' }));
      useDocumentStore.getState().addArrow(createTestArrow({ sourceId: 'node-a', targetId: 'node-b' }));

      useDocumentStore.getState().removeNode('node-a');

      const page = useDocumentStore.getState().document.pages[0];
      expect(page?.arrows).toHaveLength(0);
    });

    it('should remove arrows when target node is removed', () => {
      useDocumentStore.getState().addNode(createTestNode({ id: 'node-a' }));
      useDocumentStore.getState().addNode(createTestNode({ id: 'node-b', parentId: 'node-a' }));
      useDocumentStore.getState().addArrow(createTestArrow({ sourceId: 'node-a', targetId: 'node-b' }));

      useDocumentStore.getState().removeNode('node-b');

      const page = useDocumentStore.getState().document.pages[0];
      expect(page?.arrows).toHaveLength(0);
    });

    it('should handle page without arrows field (backward compat)', () => {
      // Simulate old page without arrows
      useDocumentStore.setState({
        document: {
          id: 'doc-1',
          name: 'Old Storyboard',
          pages: [{ id: 'page-1', name: 'Page 1', nodes: {}, rootIds: [] }],
          fonts: [],
        },
        activePageIndex: 0,
      });

      // Should not crash when adding
      useDocumentStore.getState().addArrow(createTestArrow());
      const page = useDocumentStore.getState().document.pages[0];
      expect(page?.arrows).toHaveLength(1);
    });
  });
});

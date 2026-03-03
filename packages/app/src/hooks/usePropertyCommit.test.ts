import { describe, it, expect, beforeEach } from 'vitest';
import { useDocumentStore } from '@/stores/document';
import { useHistoryStore } from '@/stores/history';
import { commitDimensionEdit, commitStyleEdit, commitNameEdit } from './usePropertyCommit';
import type { MocksceneNode } from '@/types/document';

function createTestNode(overrides: Partial<MocksceneNode> = {}): MocksceneNode {
  return {
    id: 'test-node',
    type: 'frame',
    name: 'Test Frame',
    parentId: null,
    childrenIds: [],
    styles: {},
    visible: true,
    locked: false,
    x: 100,
    y: 200,
    width: 300,
    height: 400,
    ...overrides,
  };
}

function resetStores(): void {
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
  useHistoryStore.getState().clear();
}

function getNode(id: string): MocksceneNode | undefined {
  const state = useDocumentStore.getState();
  const page = state.document.pages[state.activePageIndex];
  return page?.nodes[id];
}

describe('commitDimensionEdit', () => {
  beforeEach(() => {
    resetStores();
    useDocumentStore.getState().addNode(createTestNode());
  });

  it('should update the dimension value', () => {
    commitDimensionEdit('test-node', 'x', 100, 250);
    expect(getNode('test-node')?.x).toBe(250);
  });

  it('should be undoable', () => {
    commitDimensionEdit('test-node', 'x', 100, 250);
    expect(getNode('test-node')?.x).toBe(250);

    useHistoryStore.getState().undo();
    expect(getNode('test-node')?.x).toBe(100);
  });

  it('should be redoable', () => {
    commitDimensionEdit('test-node', 'x', 100, 250);
    useHistoryStore.getState().undo();
    useHistoryStore.getState().redo();
    expect(getNode('test-node')?.x).toBe(250);
  });

  it('should not create a command when old equals new', () => {
    commitDimensionEdit('test-node', 'x', 100, 100);
    expect(useHistoryStore.getState().undoStack).toHaveLength(0);
  });

  it('should update width and height', () => {
    commitDimensionEdit('test-node', 'width', 300, 500);
    expect(getNode('test-node')?.width).toBe(500);

    commitDimensionEdit('test-node', 'height', 400, 600);
    expect(getNode('test-node')?.height).toBe(600);
  });
});

describe('commitStyleEdit', () => {
  beforeEach(() => {
    resetStores();
    useDocumentStore.getState().addNode(
      createTestNode({
        styles: { 'background-color': '#fff', 'font-size': '16px' },
      }),
    );
  });

  it('should update a style property', () => {
    commitStyleEdit('test-node', 'background-color', '#fff', '#000');
    expect(getNode('test-node')?.styles['background-color']).toBe('#000');
  });

  it('should be undoable', () => {
    commitStyleEdit('test-node', 'background-color', '#fff', '#000');
    useHistoryStore.getState().undo();
    expect(getNode('test-node')?.styles['background-color']).toBe('#fff');
  });

  it('should remove property when value is empty', () => {
    commitStyleEdit('test-node', 'background-color', '#fff', '');
    expect(getNode('test-node')?.styles['background-color']).toBeUndefined();
  });

  it('should restore property on undo after removal', () => {
    commitStyleEdit('test-node', 'background-color', '#fff', '');
    useHistoryStore.getState().undo();
    expect(getNode('test-node')?.styles['background-color']).toBe('#fff');
  });

  it('should not create a command when old equals new', () => {
    commitStyleEdit('test-node', 'background-color', '#fff', '#fff');
    expect(useHistoryStore.getState().undoStack).toHaveLength(0);
  });

  it('should handle shorthand collapse with sourceProperties', () => {
    // Setup node with longhands
    useDocumentStore.getState().updateNode('test-node', {
      styles: {
        'padding-top': '10px',
        'padding-right': '10px',
        'padding-bottom': '10px',
        'padding-left': '10px',
      },
    });

    const sourceProps = ['padding-top', 'padding-right', 'padding-bottom', 'padding-left'];
    commitStyleEdit('test-node', 'padding', '10px', '20px', sourceProps);

    const node = getNode('test-node');
    expect(node?.styles['padding-top']).toBe('20px');
    expect(node?.styles['padding-right']).toBe('20px');
    expect(node?.styles['padding-bottom']).toBe('20px');
    expect(node?.styles['padding-left']).toBe('20px');
  });

  it('should expand multi-value shorthand to longhands', () => {
    useDocumentStore.getState().updateNode('test-node', {
      styles: {
        'padding-top': '10px',
        'padding-right': '20px',
        'padding-bottom': '10px',
        'padding-left': '20px',
      },
    });

    const sourceProps = ['padding-top', 'padding-right', 'padding-bottom', 'padding-left'];
    commitStyleEdit('test-node', 'padding', '10px 20px 10px 20px', '5px 10px 15px 20px', sourceProps);

    const node = getNode('test-node');
    expect(node?.styles['padding-top']).toBe('5px');
    expect(node?.styles['padding-right']).toBe('10px');
    expect(node?.styles['padding-bottom']).toBe('15px');
    expect(node?.styles['padding-left']).toBe('20px');
  });

  it('should undo shorthand expansion', () => {
    useDocumentStore.getState().updateNode('test-node', {
      styles: {
        'padding-top': '10px',
        'padding-right': '10px',
        'padding-bottom': '10px',
        'padding-left': '10px',
      },
    });

    const sourceProps = ['padding-top', 'padding-right', 'padding-bottom', 'padding-left'];
    commitStyleEdit('test-node', 'padding', '10px', '20px', sourceProps);
    useHistoryStore.getState().undo();

    const node = getNode('test-node');
    expect(node?.styles['padding-top']).toBe('10px');
    expect(node?.styles['padding-right']).toBe('10px');
    expect(node?.styles['padding-bottom']).toBe('10px');
    expect(node?.styles['padding-left']).toBe('10px');
  });

  it('should remove all longhands when shorthand value is empty', () => {
    useDocumentStore.getState().updateNode('test-node', {
      styles: {
        'padding-top': '10px',
        'padding-right': '10px',
        'padding-bottom': '10px',
        'padding-left': '10px',
      },
    });

    const sourceProps = ['padding-top', 'padding-right', 'padding-bottom', 'padding-left'];
    commitStyleEdit('test-node', 'padding', '10px', '', sourceProps);

    const node = getNode('test-node');
    expect(node?.styles['padding-top']).toBeUndefined();
    expect(node?.styles['padding-right']).toBeUndefined();
    expect(node?.styles['padding-bottom']).toBeUndefined();
    expect(node?.styles['padding-left']).toBeUndefined();
  });
});

describe('commitNameEdit', () => {
  beforeEach(() => {
    resetStores();
    useDocumentStore.getState().addNode(createTestNode());
  });

  it('should update the node name', () => {
    commitNameEdit('test-node', 'Test Frame', 'New Name');
    expect(getNode('test-node')?.name).toBe('New Name');
  });

  it('should be undoable', () => {
    commitNameEdit('test-node', 'Test Frame', 'New Name');
    useHistoryStore.getState().undo();
    expect(getNode('test-node')?.name).toBe('Test Frame');
  });

  it('should be redoable', () => {
    commitNameEdit('test-node', 'Test Frame', 'New Name');
    useHistoryStore.getState().undo();
    useHistoryStore.getState().redo();
    expect(getNode('test-node')?.name).toBe('New Name');
  });

  it('should not create a command when old equals new', () => {
    commitNameEdit('test-node', 'Test Frame', 'Test Frame');
    expect(useHistoryStore.getState().undoStack).toHaveLength(0);
  });
});

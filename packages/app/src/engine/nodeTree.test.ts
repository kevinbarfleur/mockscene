import { describe, it, expect } from 'vitest';
import { getDescendantIds } from './nodeTree';
import type { MocksceneNode } from '@/types/document';

function makeNode(overrides: Partial<MocksceneNode> = {}): MocksceneNode {
  return {
    id: 'n',
    type: 'frame',
    name: 'N',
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

describe('getDescendantIds', () => {
  it('should return empty array for a leaf node', () => {
    const nodes: Record<string, MocksceneNode> = {
      a: makeNode({ id: 'a' }),
    };
    expect(getDescendantIds('a', nodes)).toEqual([]);
  });

  it('should return direct children', () => {
    const nodes: Record<string, MocksceneNode> = {
      a: makeNode({ id: 'a', childrenIds: ['b', 'c'] }),
      b: makeNode({ id: 'b', parentId: 'a' }),
      c: makeNode({ id: 'c', parentId: 'a' }),
    };
    expect(getDescendantIds('a', nodes)).toEqual(['b', 'c']);
  });

  it('should return deeply nested descendants', () => {
    const nodes: Record<string, MocksceneNode> = {
      a: makeNode({ id: 'a', childrenIds: ['b'] }),
      b: makeNode({ id: 'b', parentId: 'a', childrenIds: ['c'] }),
      c: makeNode({ id: 'c', parentId: 'b', childrenIds: ['d'] }),
      d: makeNode({ id: 'd', parentId: 'c' }),
    };
    expect(getDescendantIds('a', nodes)).toEqual(['b', 'c', 'd']);
  });

  it('should return empty array for unknown node', () => {
    expect(getDescendantIds('unknown', {})).toEqual([]);
  });

  it('should not include the node itself', () => {
    const nodes: Record<string, MocksceneNode> = {
      a: makeNode({ id: 'a', childrenIds: ['b'] }),
      b: makeNode({ id: 'b', parentId: 'a' }),
    };
    const result = getDescendantIds('a', nodes);
    expect(result).not.toContain('a');
  });
});

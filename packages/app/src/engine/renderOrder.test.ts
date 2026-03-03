import { describe, it, expect } from 'vitest';
import { computeRenderOrder } from './renderOrder';
import type { MocksceneNode } from '@/types/document';

function makeNode(id: string, childrenIds: string[] = []): MocksceneNode {
  return {
    id,
    type: 'frame',
    name: id,
    parentId: null,
    childrenIds,
    styles: {},
    visible: true,
    locked: false,
    x: 0,
    y: 0,
    width: 100,
    height: 100,
  };
}

describe('computeRenderOrder', () => {
  it('should return empty for no roots', () => {
    expect(computeRenderOrder([], {})).toEqual([]);
  });

  it('should return single root', () => {
    const nodes = { a: makeNode('a') };
    expect(computeRenderOrder(['a'], nodes)).toEqual(['a']);
  });

  it('should return DFS order for nested nodes', () => {
    const nodes: Record<string, MocksceneNode> = {
      a: makeNode('a', ['b', 'c']),
      b: makeNode('b', ['d']),
      c: makeNode('c'),
      d: makeNode('d'),
    };
    expect(computeRenderOrder(['a'], nodes)).toEqual(['a', 'b', 'd', 'c']);
  });

  it('should handle multiple rootIds', () => {
    const nodes: Record<string, MocksceneNode> = {
      a: makeNode('a', ['b']),
      b: makeNode('b'),
      c: makeNode('c', ['d']),
      d: makeNode('d'),
    };
    expect(computeRenderOrder(['a', 'c'], nodes)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('should skip missing nodes gracefully', () => {
    const nodes = { a: makeNode('a', ['missing']) };
    expect(computeRenderOrder(['a'], nodes)).toEqual(['a']);
  });
});

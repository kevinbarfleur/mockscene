import { describe, it, expect } from 'vitest';
import { SpatialIndex } from './spatialIndex';
import type { MocksceneNode } from '@/types/document';

function makeNode(
  id: string,
  x: number,
  y: number,
  width: number,
  height: number,
): MocksceneNode {
  return {
    id,
    type: 'frame',
    name: id,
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
}

describe('SpatialIndex', () => {
  it('should query nodes intersecting a rect', () => {
    const index = new SpatialIndex();
    index.rebuild({
      a: makeNode('a', 0, 0, 100, 100),
      b: makeNode('b', 200, 200, 100, 100),
      c: makeNode('c', 50, 50, 100, 100),
    });

    const results = index.query({ x: 0, y: 0, width: 120, height: 120 });
    expect(results.sort()).toEqual(['a', 'c']);
  });

  it('should return empty for no intersections', () => {
    const index = new SpatialIndex();
    index.rebuild({
      a: makeNode('a', 0, 0, 100, 100),
    });

    const results = index.query({ x: 500, y: 500, width: 50, height: 50 });
    expect(results).toEqual([]);
  });

  it('should handle empty rebuild', () => {
    const index = new SpatialIndex();
    index.rebuild({});
    const results = index.query({ x: 0, y: 0, width: 1000, height: 1000 });
    expect(results).toEqual([]);
  });

  it('should clear previous data on rebuild', () => {
    const index = new SpatialIndex();
    index.rebuild({ a: makeNode('a', 0, 0, 100, 100) });
    index.rebuild({ b: makeNode('b', 0, 0, 100, 100) });

    const results = index.query({ x: 0, y: 0, width: 200, height: 200 });
    expect(results).toEqual(['b']);
  });
});

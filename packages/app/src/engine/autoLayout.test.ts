import { describe, it, expect } from 'vitest';
import type { FlowArrow } from '@/types/arrows';
import type { MocksceneNode } from '@/types/document';
import { computeAutoLayout } from './autoLayout';

// ── Helpers ──────────────────────────────────────────────

function makeScene(
  id: string,
  width = 400,
  height = 300,
): MocksceneNode {
  return {
    id,
    type: 'scene',
    name: id,
    parentId: null,
    childrenIds: [],
    styles: {},
    visible: true,
    locked: false,
    x: 0,
    y: 0,
    width,
    height,
  };
}

function makeChild(id: string, parentId: string): MocksceneNode {
  return {
    id,
    type: 'frame',
    name: id,
    parentId,
    childrenIds: [],
    styles: {},
    visible: true,
    locked: false,
    x: 0,
    y: 0,
    width: 100,
    height: 50,
  };
}

function makeArrow(id: string, sourceId: string, targetId: string): FlowArrow {
  return { id, sourceId, targetId };
}

function toNodes(
  ...items: MocksceneNode[]
): Record<string, MocksceneNode> {
  const map: Record<string, MocksceneNode> = {};
  for (const item of items) map[item.id] = item;
  return map;
}

/** Get position with assertion that it exists. */
function getPos(
  positions: Map<string, { x: number; y: number }>,
  id: string,
): { x: number; y: number } {
  const pos = positions.get(id);
  if (!pos) throw new Error(`Position not found for ${id}`);
  return pos;
}

// ── Tests ────────────────────────────────────────────────

describe('computeAutoLayout', () => {
  it('should return empty map for empty input', () => {
    const result = computeAutoLayout({
      scenes: [],
      arrows: [],
      nodes: {},
    });
    expect(result.positions.size).toBe(0);
  });

  it('should position a single scene without arrows', () => {
    const scene = makeScene('A');
    const result = computeAutoLayout({
      scenes: [scene],
      arrows: [],
      nodes: toNodes(scene),
    });
    expect(result.positions.size).toBe(1);
    expect(result.positions.get('A')).toBeDefined();
  });

  it('should layout linear chain A→B→C in 3 columns', () => {
    const scenes = [makeScene('A'), makeScene('B'), makeScene('C')];
    const arrows = [makeArrow('a1', 'A', 'B'), makeArrow('a2', 'B', 'C')];
    const nodes = toNodes(...scenes);

    const result = computeAutoLayout({ scenes, arrows, nodes });

    const posA = getPos(result.positions, 'A');
    const posB = getPos(result.positions, 'B');
    const posC = getPos(result.positions, 'C');

    // A should be left of B, B left of C (horizontal layout)
    expect(posA.x).toBeLessThan(posB.x);
    expect(posB.x).toBeLessThan(posC.x);
    // All on same Y since single node per layer
    expect(posA.y).toBe(posB.y);
    expect(posB.y).toBe(posC.y);
  });

  it('should layout fork A→B, A→C with B and C in same column', () => {
    const scenes = [makeScene('A'), makeScene('B'), makeScene('C')];
    const arrows = [makeArrow('a1', 'A', 'B'), makeArrow('a2', 'A', 'C')];
    const nodes = toNodes(...scenes);

    const result = computeAutoLayout({ scenes, arrows, nodes });

    const posA = getPos(result.positions, 'A');
    const posB = getPos(result.positions, 'B');
    const posC = getPos(result.positions, 'C');

    // A in first column, B and C in second
    expect(posA.x).toBeLessThan(posB.x);
    expect(posB.x).toBe(posC.x);
    // B and C should have different Y positions
    expect(posB.y).not.toBe(posC.y);
  });

  it('should layout diamond A→B→D, A→C→D in 3 columns', () => {
    const scenes = [
      makeScene('A'),
      makeScene('B'),
      makeScene('C'),
      makeScene('D'),
    ];
    const arrows = [
      makeArrow('a1', 'A', 'B'),
      makeArrow('a2', 'A', 'C'),
      makeArrow('a3', 'B', 'D'),
      makeArrow('a4', 'C', 'D'),
    ];
    const nodes = toNodes(...scenes);

    const result = computeAutoLayout({ scenes, arrows, nodes });

    const posA = getPos(result.positions, 'A');
    const posB = getPos(result.positions, 'B');
    const posD = getPos(result.positions, 'D');

    expect(posA.x).toBeLessThan(posB.x);
    expect(posB.x).toBeLessThan(posD.x);
  });

  it('should handle cycles without crashing', () => {
    const scenes = [makeScene('A'), makeScene('B')];
    const arrows = [makeArrow('a1', 'A', 'B'), makeArrow('a2', 'B', 'A')];
    const nodes = toNodes(...scenes);

    const result = computeAutoLayout({ scenes, arrows, nodes });

    expect(result.positions.size).toBe(2);
    expect(result.positions.get('A')).toBeDefined();
    expect(result.positions.get('B')).toBeDefined();
  });

  it('should layout disconnected components side by side', () => {
    const scenes = [
      makeScene('A'),
      makeScene('B'),
      makeScene('C'),
      makeScene('D'),
    ];
    const arrows = [
      makeArrow('a1', 'A', 'B'),
      makeArrow('a2', 'C', 'D'),
    ];
    const nodes = toNodes(...scenes);

    const result = computeAutoLayout({ scenes, arrows, nodes });

    expect(result.positions.size).toBe(4);
    // All 4 scenes should be positioned
    for (const id of ['A', 'B', 'C', 'D']) {
      expect(result.positions.get(id)).toBeDefined();
    }
  });

  it('should place orphan scenes (no arrows) in a separate column', () => {
    const scenes = [makeScene('A'), makeScene('B'), makeScene('orphan')];
    const arrows = [makeArrow('a1', 'A', 'B')];
    const nodes = toNodes(...scenes);

    const result = computeAutoLayout({ scenes, arrows, nodes });

    const posB = getPos(result.positions, 'B');
    const posOrphan = getPos(result.positions, 'orphan');

    // Orphan should be to the right of B
    expect(posOrphan.x).toBeGreaterThan(posB.x);
  });

  it('should lift child-node arrows to scene level', () => {
    const sceneA = makeScene('A');
    sceneA.childrenIds = ['btn'];
    const btn = makeChild('btn', 'A');
    const sceneB = makeScene('B');

    const scenes = [sceneA, sceneB];
    const arrows = [makeArrow('a1', 'btn', 'B')];
    const nodes = toNodes(sceneA, btn, sceneB);

    const result = computeAutoLayout({ scenes, arrows, nodes });

    const posA = getPos(result.positions, 'A');
    const posB = getPos(result.positions, 'B');

    expect(posA.x).toBeLessThan(posB.x);
  });

  it('should support vertical direction', () => {
    const scenes = [makeScene('A'), makeScene('B')];
    const arrows = [makeArrow('a1', 'A', 'B')];
    const nodes = toNodes(...scenes);

    const result = computeAutoLayout({
      scenes,
      arrows,
      nodes,
      direction: 'vertical',
    });

    const posA = getPos(result.positions, 'A');
    const posB = getPos(result.positions, 'B');

    // In vertical mode, A should be above B
    expect(posA.y).toBeLessThan(posB.y);
  });
});

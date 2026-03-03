import { describe, it, expect } from 'vitest';
import type { FlowArrow } from '@/types/arrows';
import type { MocksceneNode } from '@/types/document';
import {
  getAncestorScene,
  getDirectNeighborScenes,
  getTransitiveNeighborScenes,
} from './flowGraph';

// ── Helpers ──────────────────────────────────────────────

function makeScene(id: string, childrenIds: string[] = []): MocksceneNode {
  return {
    id,
    type: 'scene',
    name: id,
    parentId: null,
    childrenIds,
    styles: {},
    visible: true,
    locked: false,
    x: 0,
    y: 0,
    width: 400,
    height: 300,
  };
}

function makeChild(
  id: string,
  parentId: string,
  type: MocksceneNode['type'] = 'frame',
): MocksceneNode {
  return {
    id,
    type,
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

function makeArrow(
  id: string,
  sourceId: string,
  targetId: string,
  bidirectional = false,
): FlowArrow {
  return { id, sourceId, targetId, bidirectional };
}

// ── Tests ────────────────────────────────────────────────

describe('getAncestorScene', () => {
  it('should return sceneId for a scene node', () => {
    const nodes: Record<string, MocksceneNode> = {
      'scene-A': makeScene('scene-A'),
    };
    expect(getAncestorScene('scene-A', nodes)).toBe('scene-A');
  });

  it('should walk up to ancestor scene from child', () => {
    const nodes: Record<string, MocksceneNode> = {
      'scene-A': makeScene('scene-A', ['frame-1']),
      'frame-1': makeChild('frame-1', 'scene-A'),
    };
    expect(getAncestorScene('frame-1', nodes)).toBe('scene-A');
  });

  it('should walk up deeply nested children', () => {
    const btn = makeChild('btn', 'frame-1', 'frame');
    const frame = makeChild('frame-1', 'scene-A');
    frame.childrenIds = ['btn'];
    const nodes: Record<string, MocksceneNode> = {
      'scene-A': makeScene('scene-A', ['frame-1']),
      'frame-1': frame,
      btn,
    };
    expect(getAncestorScene('btn', nodes)).toBe('scene-A');
  });

  it('should return null for non-existent node', () => {
    expect(getAncestorScene('missing', {})).toBeNull();
  });

  it('should return null for root non-scene node', () => {
    const nodes: Record<string, MocksceneNode> = {
      'lone-frame': { ...makeChild('lone-frame', ''), parentId: null },
    };
    expect(getAncestorScene('lone-frame', nodes)).toBeNull();
  });
});

describe('getDirectNeighborScenes', () => {
  it('should return only the hovered scene when no arrows exist', () => {
    const nodes: Record<string, MocksceneNode> = {
      'scene-A': makeScene('scene-A'),
    };
    const result = getDirectNeighborScenes([], 'scene-A', nodes);
    expect(result.sceneIds).toEqual(new Set(['scene-A']));
    expect(result.arrowIds.size).toBe(0);
  });

  it('should find direct scene-to-scene connection', () => {
    const nodes: Record<string, MocksceneNode> = {
      'scene-A': makeScene('scene-A'),
      'scene-B': makeScene('scene-B'),
    };
    const arrows = [makeArrow('a1', 'scene-A', 'scene-B')];
    const result = getDirectNeighborScenes(arrows, 'scene-A', nodes);
    expect(result.sceneIds).toEqual(new Set(['scene-A', 'scene-B']));
    expect(result.arrowIds).toEqual(new Set(['a1']));
  });

  it('should lift child-to-scene arrows to scene level', () => {
    const nodes: Record<string, MocksceneNode> = {
      'scene-A': makeScene('scene-A', ['btn']),
      btn: makeChild('btn', 'scene-A'),
      'scene-B': makeScene('scene-B'),
    };
    const arrows = [makeArrow('a1', 'btn', 'scene-B')];
    const result = getDirectNeighborScenes(arrows, 'scene-A', nodes);
    expect(result.sceneIds).toEqual(new Set(['scene-A', 'scene-B']));
    expect(result.arrowIds).toEqual(new Set(['a1']));
  });

  it('should include bidirectional arrows from both sides', () => {
    const nodes: Record<string, MocksceneNode> = {
      'scene-A': makeScene('scene-A'),
      'scene-B': makeScene('scene-B'),
    };
    const arrows = [makeArrow('a1', 'scene-A', 'scene-B', true)];
    const fromA = getDirectNeighborScenes(arrows, 'scene-A', nodes);
    const fromB = getDirectNeighborScenes(arrows, 'scene-B', nodes);
    expect(fromA.sceneIds).toEqual(new Set(['scene-A', 'scene-B']));
    expect(fromB.sceneIds).toEqual(new Set(['scene-A', 'scene-B']));
    expect(fromA.arrowIds).toEqual(new Set(['a1']));
    expect(fromB.arrowIds).toEqual(new Set(['a1']));
  });

  it('should not include disconnected scenes', () => {
    const nodes: Record<string, MocksceneNode> = {
      'scene-A': makeScene('scene-A'),
      'scene-B': makeScene('scene-B'),
      'scene-C': makeScene('scene-C'),
    };
    const arrows = [makeArrow('a1', 'scene-A', 'scene-B')];
    const result = getDirectNeighborScenes(arrows, 'scene-A', nodes);
    expect(result.sceneIds).toEqual(new Set(['scene-A', 'scene-B']));
    expect(result.sceneIds.has('scene-C')).toBe(false);
  });
});

describe('getTransitiveNeighborScenes', () => {
  it('should traverse A→B→C chain', () => {
    const nodes: Record<string, MocksceneNode> = {
      'scene-A': makeScene('scene-A'),
      'scene-B': makeScene('scene-B'),
      'scene-C': makeScene('scene-C'),
    };
    const arrows = [
      makeArrow('a1', 'scene-A', 'scene-B'),
      makeArrow('a2', 'scene-B', 'scene-C'),
    ];
    const result = getTransitiveNeighborScenes(arrows, 'scene-A', nodes);
    expect(result.sceneIds).toEqual(
      new Set(['scene-A', 'scene-B', 'scene-C']),
    );
    expect(result.arrowIds).toEqual(new Set(['a1', 'a2']));
  });

  it('should exclude disconnected scenes in transitive mode', () => {
    const nodes: Record<string, MocksceneNode> = {
      'scene-A': makeScene('scene-A'),
      'scene-B': makeScene('scene-B'),
      'scene-C': makeScene('scene-C'),
      'scene-D': makeScene('scene-D'),
    };
    const arrows = [
      makeArrow('a1', 'scene-A', 'scene-B'),
      makeArrow('a2', 'scene-C', 'scene-D'),
    ];
    const result = getTransitiveNeighborScenes(arrows, 'scene-A', nodes);
    expect(result.sceneIds).toEqual(new Set(['scene-A', 'scene-B']));
    expect(result.arrowIds).toEqual(new Set(['a1']));
  });

  it('should handle cycles without infinite loop', () => {
    const nodes: Record<string, MocksceneNode> = {
      'scene-A': makeScene('scene-A'),
      'scene-B': makeScene('scene-B'),
    };
    const arrows = [
      makeArrow('a1', 'scene-A', 'scene-B'),
      makeArrow('a2', 'scene-B', 'scene-A'),
    ];
    const result = getTransitiveNeighborScenes(arrows, 'scene-A', nodes);
    expect(result.sceneIds).toEqual(new Set(['scene-A', 'scene-B']));
    expect(result.arrowIds).toEqual(new Set(['a1', 'a2']));
  });

  it('should handle diamond graph A→B→D, A→C→D', () => {
    const nodes: Record<string, MocksceneNode> = {
      'scene-A': makeScene('scene-A'),
      'scene-B': makeScene('scene-B'),
      'scene-C': makeScene('scene-C'),
      'scene-D': makeScene('scene-D'),
    };
    const arrows = [
      makeArrow('a1', 'scene-A', 'scene-B'),
      makeArrow('a2', 'scene-A', 'scene-C'),
      makeArrow('a3', 'scene-B', 'scene-D'),
      makeArrow('a4', 'scene-C', 'scene-D'),
    ];
    const result = getTransitiveNeighborScenes(arrows, 'scene-A', nodes);
    expect(result.sceneIds).toEqual(
      new Set(['scene-A', 'scene-B', 'scene-C', 'scene-D']),
    );
    expect(result.arrowIds).toEqual(new Set(['a1', 'a2', 'a3', 'a4']));
  });
});

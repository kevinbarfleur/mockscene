import type { FlowArrow } from '@/types/arrows';
import type { MocksceneNode } from '@/types/document';

/**
 * Walk up the parentId chain to find the root scene node.
 * Returns null if nodeId doesn't exist or has no scene ancestor.
 */
function getAncestorScene(
  nodeId: string,
  nodes: Record<string, MocksceneNode>,
): string | null {
  let current = nodes[nodeId];
  while (current) {
    if (current.type === 'scene') return current.id;
    if (!current.parentId) return null;
    current = nodes[current.parentId];
  }
  return null;
}

interface NeighborResult {
  sceneIds: Set<string>;
  arrowIds: Set<string>;
}

/** Ensure a nested Map<string, Set<string>> entry exists and return it. */
function ensureNestedSet(
  map: Map<string, Map<string, Set<string>>>,
  outerKey: string,
  innerKey: string,
): Set<string> {
  let inner = map.get(outerKey);
  if (!inner) {
    inner = new Map();
    map.set(outerKey, inner);
  }
  let set = inner.get(innerKey);
  if (!set) {
    set = new Set();
    inner.set(innerKey, set);
  }
  return set;
}

/**
 * Build a scene-level adjacency from arrows.
 * Each arrow endpoint is lifted to its ancestor scene.
 */
function buildSceneGraph(
  arrows: FlowArrow[],
  nodes: Record<string, MocksceneNode>,
): Map<string, Map<string, Set<string>>> {
  // adjacency: sceneId → Map<neighborSceneId, Set<arrowId>>
  const adjacency = new Map<string, Map<string, Set<string>>>();

  for (const arrow of arrows) {
    const srcScene = getAncestorScene(arrow.sourceId, nodes);
    const tgtScene = getAncestorScene(arrow.targetId, nodes);
    if (!srcScene || !tgtScene || srcScene === tgtScene) continue;

    // src → tgt
    ensureNestedSet(adjacency, srcScene, tgtScene).add(arrow.id);
    // tgt → src (undirected for highlight purposes)
    ensureNestedSet(adjacency, tgtScene, srcScene).add(arrow.id);
  }

  return adjacency;
}

/**
 * Get the direct neighbor scenes and the arrows connecting them.
 */
function getDirectNeighborScenes(
  arrows: FlowArrow[],
  sceneId: string,
  nodes: Record<string, MocksceneNode>,
): NeighborResult {
  const sceneIds = new Set<string>([sceneId]);
  const arrowIds = new Set<string>();

  const adjacency = buildSceneGraph(arrows, nodes);
  const neighbors = adjacency.get(sceneId);
  if (!neighbors) return { sceneIds, arrowIds };

  for (const [neighborId, arrowSet] of neighbors) {
    sceneIds.add(neighborId);
    for (const id of arrowSet) arrowIds.add(id);
  }

  return { sceneIds, arrowIds };
}

/**
 * Get all transitively reachable scenes (BFS) and their connecting arrows.
 */
function getTransitiveNeighborScenes(
  arrows: FlowArrow[],
  sceneId: string,
  nodes: Record<string, MocksceneNode>,
): NeighborResult {
  const sceneIds = new Set<string>([sceneId]);
  const arrowIds = new Set<string>();

  const adjacency = buildSceneGraph(arrows, nodes);
  const queue = [sceneId];

  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) break;
    const neighbors = adjacency.get(current);
    if (!neighbors) continue;

    for (const [neighborId, arrowSet] of neighbors) {
      for (const id of arrowSet) arrowIds.add(id);
      if (!sceneIds.has(neighborId)) {
        sceneIds.add(neighborId);
        queue.push(neighborId);
      }
    }
  }

  return { sceneIds, arrowIds };
}

export {
  getAncestorScene,
  buildSceneGraph,
  getDirectNeighborScenes,
  getTransitiveNeighborScenes,
};
export type { NeighborResult };

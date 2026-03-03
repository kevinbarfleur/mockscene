import type { FlowArrow } from '@/types/arrows';
import type { MocksceneNode } from '@/types/document';
import { getAncestorScene } from './flowGraph';

interface LayoutInput {
  scenes: MocksceneNode[];
  arrows: FlowArrow[];
  nodes: Record<string, MocksceneNode>;
  direction?: 'horizontal' | 'vertical';
  gap?: number;
}

interface LayoutResult {
  positions: Map<string, { x: number; y: number }>;
}

const DEFAULT_GAP = 200;
const CROSS_GAP = 100;
const START_X = 100;
const START_Y = 100;

/** Get or create a Set in a Map. */
function getOrCreateSet(map: Map<string, Set<string>>, key: string): Set<string> {
  let set = map.get(key);
  if (!set) {
    set = new Set();
    map.set(key, set);
  }
  return set;
}

/**
 * Build a directed scene-level graph from arrows.
 * Returns adjacency list: sceneId → Set<targetSceneId>
 */
function buildDirectedGraph(
  arrows: FlowArrow[],
  nodes: Record<string, MocksceneNode>,
  sceneIds: Set<string>,
): Map<string, Set<string>> {
  const graph = new Map<string, Set<string>>();
  for (const id of sceneIds) graph.set(id, new Set());

  for (const arrow of arrows) {
    const src = getAncestorScene(arrow.sourceId, nodes);
    const tgt = getAncestorScene(arrow.targetId, nodes);
    if (!src || !tgt || src === tgt) continue;
    if (!sceneIds.has(src) || !sceneIds.has(tgt)) continue;
    getOrCreateSet(graph, src).add(tgt);
  }

  return graph;
}

/**
 * Topological sort via Kahn's algorithm.
 * Handles cycles by breaking back-edges (removes the edge with lowest in-degree delta).
 * Returns layers: each layer is a list of scene IDs.
 */
function topoLayers(
  graph: Map<string, Set<string>>,
): string[][] {
  // Compute in-degree
  const inDegree = new Map<string, number>();
  for (const id of graph.keys()) inDegree.set(id, 0);
  for (const targets of graph.values()) {
    for (const t of targets) {
      inDegree.set(t, (inDegree.get(t) ?? 0) + 1);
    }
  }

  // Clone graph for mutation (cycle breaking)
  const adj = new Map<string, Set<string>>();
  for (const [k, v] of graph) adj.set(k, new Set(v));

  const layers: string[][] = [];
  const remaining = new Set(graph.keys());

  while (remaining.size > 0) {
    // Collect nodes with in-degree 0
    const layer: string[] = [];
    for (const id of remaining) {
      if ((inDegree.get(id) ?? 0) === 0) layer.push(id);
    }

    if (layer.length === 0) {
      // Cycle detected: break by removing the node with lowest in-degree
      let minId: string | null = null;
      let minDeg = Infinity;
      for (const id of remaining) {
        const deg = inDegree.get(id) ?? 0;
        if (deg < minDeg) {
          minDeg = deg;
          minId = id;
        }
      }
      if (minId) {
        inDegree.set(minId, 0);
        layer.push(minId);
      }
    }

    for (const id of layer) {
      remaining.delete(id);
      const targets = adj.get(id);
      if (targets) {
        for (const t of targets) {
          inDegree.set(t, (inDegree.get(t) ?? 0) - 1);
        }
      }
    }

    layers.push(layer);
  }

  return layers;
}

/**
 * Longest-path layer assignment for better layering.
 * Reassign each node to the latest possible layer.
 */
function longestPathAssignment(
  graph: Map<string, Set<string>>,
  initialLayers: string[][],
): string[][] {
  // Reverse topological order: process from last layer to first
  const allNodes = initialLayers.flat();

  // For each node, compute longest path to any sink
  const longestPath = new Map<string, number>();

  // Process in reverse topo order
  for (let i = allNodes.length - 1; i >= 0; i--) {
    const id = allNodes[i];
    if (!id) continue;
    const targets = graph.get(id);
    let maxChildPath = -1;
    if (targets) {
      for (const t of targets) {
        const childPath = longestPath.get(t) ?? 0;
        maxChildPath = Math.max(maxChildPath, childPath);
      }
    }
    longestPath.set(id, maxChildPath + 1);
  }

  // Reassign: layer = maxLongest - longestPath
  const maxLongest = Math.max(...longestPath.values(), 0);
  const newLayers: string[][] = [];
  for (let i = 0; i <= maxLongest; i++) newLayers.push([]);

  for (const id of allNodes) {
    const lp = longestPath.get(id) ?? 0;
    const layer = maxLongest - lp;
    const targetLayer = newLayers[layer];
    if (targetLayer) targetLayer.push(id);
  }

  // Filter empty layers
  return newLayers.filter((l) => l.length > 0);
}

/**
 * Barycenter ordering: minimize crossings within each layer.
 * 2 forward passes + 2 backward passes.
 */
function minimizeCrossings(
  graph: Map<string, Set<string>>,
  layers: string[][],
): string[][] {
  if (layers.length <= 1) return layers;

  // Build reverse graph
  const reverseGraph = new Map<string, Set<string>>();
  for (const id of graph.keys()) reverseGraph.set(id, new Set());
  for (const [src, targets] of graph) {
    for (const tgt of targets) {
      getOrCreateSet(reverseGraph, tgt).add(src);
    }
  }

  // Build position index
  function buildPositionIndex(ls: string[][]): Map<string, number> {
    const pos = new Map<string, number>();
    for (const layer of ls) {
      for (let i = 0; i < layer.length; i++) {
        const item = layer[i];
        if (item !== undefined) pos.set(item, i);
      }
    }
    return pos;
  }

  const result = layers.map((l) => [...l]);

  for (let pass = 0; pass < 2; pass++) {
    // Forward pass
    for (let i = 1; i < result.length; i++) {
      const pos = buildPositionIndex(result);
      const layer = result[i];
      if (!layer) continue;
      const scored: Array<{ id: string; bary: number }> = [];

      for (const id of layer) {
        const parents = reverseGraph.get(id);
        if (!parents || parents.size === 0) {
          scored.push({ id, bary: Infinity });
          continue;
        }
        let sum = 0;
        let count = 0;
        for (const p of parents) {
          const pPos = pos.get(p);
          if (pPos !== undefined) {
            sum += pPos;
            count++;
          }
        }
        scored.push({ id, bary: count > 0 ? sum / count : Infinity });
      }

      scored.sort((a, b) => a.bary - b.bary);
      result[i] = scored.map((s) => s.id);
    }

    // Backward pass
    for (let i = result.length - 2; i >= 0; i--) {
      const pos = buildPositionIndex(result);
      const layer = result[i];
      if (!layer) continue;
      const scored: Array<{ id: string; bary: number }> = [];

      for (const id of layer) {
        const children = graph.get(id);
        if (!children || children.size === 0) {
          scored.push({ id, bary: Infinity });
          continue;
        }
        let sum = 0;
        let count = 0;
        for (const c of children) {
          const cPos = pos.get(c);
          if (cPos !== undefined) {
            sum += cPos;
            count++;
          }
        }
        scored.push({ id, bary: count > 0 ? sum / count : Infinity });
      }

      scored.sort((a, b) => a.bary - b.bary);
      result[i] = scored.map((s) => s.id);
    }
  }

  return result;
}

/**
 * Find connected components in an undirected version of the graph.
 */
function findComponents(
  graph: Map<string, Set<string>>,
): Set<string>[] {
  const visited = new Set<string>();
  const components: Set<string>[] = [];

  // Build undirected adjacency
  const undirected = new Map<string, Set<string>>();
  for (const [src, targets] of graph) {
    if (!undirected.has(src)) undirected.set(src, new Set());
    for (const tgt of targets) {
      getOrCreateSet(undirected, src).add(tgt);
      getOrCreateSet(undirected, tgt).add(src);
    }
  }

  for (const id of graph.keys()) {
    if (visited.has(id)) continue;
    const component = new Set<string>();
    const queue = [id];
    while (queue.length > 0) {
      const current = queue.shift();
      if (!current || visited.has(current)) continue;
      visited.add(current);
      component.add(current);
      const neighbors = undirected.get(current);
      if (neighbors) {
        for (const n of neighbors) {
          if (!visited.has(n)) queue.push(n);
        }
      }
    }
    components.push(component);
  }

  return components;
}

/**
 * Compute auto-layout positions for scenes based on flow arrows.
 */
function computeAutoLayout(input: LayoutInput): LayoutResult {
  const { scenes, arrows, nodes, direction = 'horizontal', gap = DEFAULT_GAP } = input;
  const positions = new Map<string, { x: number; y: number }>();

  if (scenes.length === 0) return { positions };

  const sceneIds = new Set(scenes.map((s) => s.id));
  const sceneMap = new Map(scenes.map((s) => [s.id, s]));

  // Build directed graph
  const graph = buildDirectedGraph(arrows, nodes, sceneIds);

  // Find connected and orphan scenes
  const connectedIds = new Set<string>();
  for (const [src, targets] of graph) {
    if (targets.size > 0) {
      connectedIds.add(src);
      for (const t of targets) connectedIds.add(t);
    }
  }

  const orphanIds = [...sceneIds].filter((id) => !connectedIds.has(id));

  // Layout connected components separately
  const components = findComponents(graph);
  let globalOffsetX = START_X;
  let globalOffsetY = START_Y;

  for (const component of components) {
    // Skip orphan-only components
    const hasEdges = [...component].some((id) => connectedIds.has(id));
    if (!hasEdges) continue;

    // Subgraph for this component
    const subGraph = new Map<string, Set<string>>();
    for (const id of component) {
      const targets = graph.get(id);
      const filtered = new Set<string>();
      if (targets) {
        for (const t of targets) {
          if (component.has(t)) filtered.add(t);
        }
      }
      subGraph.set(id, filtered);
    }

    // Layered layout
    const initialLayers = topoLayers(subGraph);
    const assignedLayers = longestPathAssignment(subGraph, initialLayers);
    const orderedLayers = minimizeCrossings(subGraph, assignedLayers);

    // Compute max dimensions per layer
    const isHorizontal = direction === 'horizontal';
    let mainOffset = isHorizontal ? globalOffsetX : globalOffsetY;

    for (const layer of orderedLayers) {
      let crossOffset = isHorizontal ? globalOffsetY : globalOffsetX;
      let maxMain = 0;

      for (const id of layer) {
        const scene = sceneMap.get(id);
        if (!scene) continue;

        if (isHorizontal) {
          positions.set(id, { x: mainOffset, y: crossOffset });
          crossOffset += scene.height + CROSS_GAP;
          maxMain = Math.max(maxMain, scene.width);
        } else {
          positions.set(id, { x: crossOffset, y: mainOffset });
          crossOffset += scene.width + CROSS_GAP;
          maxMain = Math.max(maxMain, scene.height);
        }
      }

      mainOffset += maxMain + gap;
    }

    // Update global offset for next component
    if (isHorizontal) {
      globalOffsetX = mainOffset + gap;
    } else {
      globalOffsetY = mainOffset + gap;
    }
  }

  // Place orphan scenes in a final column to the right
  if (orphanIds.length > 0) {
    let maxX = START_X;
    for (const pos of positions.values()) {
      maxX = Math.max(maxX, pos.x);
    }
    // Find max width of positioned scenes
    let maxWidth = 0;
    for (const [id, pos] of positions) {
      const scene = sceneMap.get(id);
      if (scene && pos.x === maxX) {
        maxWidth = Math.max(maxWidth, scene.width);
      }
    }

    const orphanX = positions.size > 0 ? maxX + maxWidth + gap : START_X;
    let orphanY = START_Y;

    for (const id of orphanIds) {
      const scene = sceneMap.get(id);
      if (!scene) continue;
      positions.set(id, { x: orphanX, y: orphanY });
      orphanY += scene.height + CROSS_GAP;
    }
  }

  return { positions };
}

export { computeAutoLayout };
export type { LayoutInput, LayoutResult };

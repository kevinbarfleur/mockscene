import type { MocksceneNode } from '@/types/document';

/**
 * Returns all descendant IDs of a node using BFS traversal.
 * Does NOT include the node itself.
 */
function getDescendantIds(
  nodeId: string,
  nodes: Record<string, MocksceneNode>,
): string[] {
  const result: string[] = [];
  const queue = [nodeId];

  while (queue.length > 0) {
    const currentId = queue.shift();
    if (currentId === undefined) break;
    const node = nodes[currentId];
    if (!node) continue;

    for (const childId of node.childrenIds) {
      result.push(childId);
      queue.push(childId);
    }
  }

  return result;
}

export { getDescendantIds };

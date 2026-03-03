import type { MocksceneNode } from '@/types/document';

/**
 * Compute DFS render order from rootIds.
 * Returns an array of node IDs in the order they should be rendered (back-to-front).
 */
export function computeRenderOrder(
  rootIds: string[],
  nodes: Record<string, MocksceneNode>,
): string[] {
  const order: string[] = [];

  function visit(id: string) {
    const node = nodes[id];
    if (!node) return;
    order.push(id);
    for (const childId of node.childrenIds) {
      visit(childId);
    }
  }

  for (const rootId of rootIds) {
    visit(rootId);
  }

  return order;
}

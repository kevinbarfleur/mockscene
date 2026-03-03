import RBush from 'rbush';
import type { MocksceneNode } from '@/types/document';
import type { Rect } from '@/types/canvas';

interface SpatialItem {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  id: string;
}

function isFlowChild(node: MocksceneNode, nodes: Record<string, MocksceneNode>): boolean {
  if (!node.parentId) return false;
  const parent = nodes[node.parentId];
  return parent?.layoutMode === 'flow';
}

function nodeToItem(node: MocksceneNode): SpatialItem {
  return {
    minX: node.x,
    minY: node.y,
    maxX: node.x + node.width,
    maxY: node.y + node.height,
    id: node.id,
  };
}

class SpatialIndex {
  private tree = new RBush<SpatialItem>();
  private itemsById = new Map<string, SpatialItem>();

  rebuild(nodes: Record<string, MocksceneNode>) {
    const items: SpatialItem[] = [];
    this.itemsById.clear();
    for (const node of Object.values(nodes)) {
      if (isFlowChild(node, nodes)) continue;
      const item = nodeToItem(node);
      items.push(item);
      this.itemsById.set(node.id, item);
    }
    this.tree.clear();
    this.tree.load(items);
  }

  /** Insert a single node. O(log n). */
  insert(node: MocksceneNode, nodes: Record<string, MocksceneNode>) {
    if (isFlowChild(node, nodes)) return;
    this.remove(node.id);
    const item = nodeToItem(node);
    this.tree.insert(item);
    this.itemsById.set(node.id, item);
  }

  /** Remove a node by id. O(n) worst case due to rbush remove. */
  remove(id: string) {
    const existing = this.itemsById.get(id);
    if (existing) {
      this.tree.remove(existing);
      this.itemsById.delete(id);
    }
  }

  /** Update a node's bounds. Removes old entry and inserts new one. */
  update(node: MocksceneNode, nodes: Record<string, MocksceneNode>) {
    this.remove(node.id);
    if (!isFlowChild(node, nodes)) {
      const item = nodeToItem(node);
      this.tree.insert(item);
      this.itemsById.set(node.id, item);
    }
  }

  query(bounds: Rect): string[] {
    const results = this.tree.search({
      minX: bounds.x,
      minY: bounds.y,
      maxX: bounds.x + bounds.width,
      maxY: bounds.y + bounds.height,
    });
    return results.map((item) => item.id);
  }
}

export { SpatialIndex };

import {
  Frame,
  Type,
  Image,
  Code,
  SquareDashedBottom,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { NodeType, MocksceneNode } from '@/types/document';

const NODE_TYPE_ICONS: Record<NodeType, LucideIcon> = {
  scene: SquareDashedBottom,
  frame: Frame,
  text: Type,
  image: Image,
  svg: Code,
} as const;

/**
 * Walk the parentId chain upward, return an array of names from root to node.
 * e.g. ['Dashstoryboard', 'Header', 'Title']
 */
function buildBreadcrumb(
  nodeId: string,
  nodes: Record<string, MocksceneNode>,
): string[] {
  const crumbs: string[] = [];
  let currentId: string | null = nodeId;
  while (currentId) {
    const node: MocksceneNode | undefined = nodes[currentId];
    if (!node) break;
    crumbs.unshift(node.name);
    currentId = node.parentId;
  }
  return crumbs;
}

export { NODE_TYPE_ICONS, buildBreadcrumb };

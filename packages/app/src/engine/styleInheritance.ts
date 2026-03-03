import type { MocksceneNode } from '@/types/document';

/**
 * CSS properties that are inherited from parent to child.
 * We resolve these by walking up the node tree.
 */
const INHERITED_PROPERTIES = [
  'color',
  'font-family',
  'font-size',
  'font-weight',
  'font-style',
  'line-height',
  'letter-spacing',
  'text-align',
  'text-transform',
  'white-space',
  'word-spacing',
] as const;

/**
 * Resolve inherited CSS properties for a node by walking up the parent chain.
 * Returns the node's own styles merged with inherited values from ancestors.
 */
export function resolveInheritedStyles(
  node: MocksceneNode,
  nodes: Record<string, MocksceneNode>,
): Record<string, string | number> {
  // Collect ancestors bottom-up
  const chain: MocksceneNode[] = [];
  let current: MocksceneNode | undefined = node;
  while (current) {
    chain.push(current);
    current = current.parentId ? nodes[current.parentId] : undefined;
  }

  // Resolve inherited properties top-down
  const inherited: Record<string, string | number> = {};
  for (let i = chain.length - 1; i >= 0; i--) {
    const ancestor = chain[i];
    if (!ancestor) continue;
    for (const prop of INHERITED_PROPERTIES) {
      const value = ancestor.styles[prop];
      if (value !== undefined && value !== '') {
        inherited[prop] = value;
      }
    }
  }

  // Merge: node's own styles override inherited
  return { ...inherited, ...node.styles };
}

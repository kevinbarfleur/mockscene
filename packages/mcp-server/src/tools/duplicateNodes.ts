import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const duplicateNodesTool = {
  name: 'mockscene_duplicate_nodes',
  description:
    'Duplicate one or more nodes in the design. Creates a deep clone of each node including all descendants. Returns the source and new node IDs, plus a descendantIdMap that maps every original descendant ID to its cloned equivalent.',
  inputSchema: z.object({
    nodes: z.array(z.object({
      id: z.string().describe('The ID of the node to duplicate'),
      parentId: z.string().optional().describe('Optional parent to place the duplicate under. If omitted, uses same parent as source.'),
    })).min(1).describe('Array of nodes to duplicate'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('duplicateNodes', params);
  },
};

export { duplicateNodesTool };

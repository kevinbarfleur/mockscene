import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const deleteNodesTool = {
  name: 'mockscene_delete_nodes',
  description: 'Delete one or more nodes and all their descendants.',
  inputSchema: z.object({
    nodeIds: z.array(z.string()).min(1).describe('Array of node IDs to delete'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('deleteNodes', params);
  },
};

export { deleteNodesTool };

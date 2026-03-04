import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const getNodeNotesTool = {
  name: 'mockscene_get_node_notes',
  description:
    'Get markdown notes for one or more design nodes. Returns a map of nodeId to note content, only including nodes that have notes.',
  inputSchema: z.object({
    nodeIds: z.array(z.string()).describe('The IDs of the nodes to get notes for'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('getNodeNotes', params);
  },
};

export { getNodeNotesTool };

import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const getNodeInfoTool = {
  name: 'mockscene_get_node_info',
  description:
    'Get detailed information about a specific node including styles, position, and dimensions.',
  inputSchema: z.object({
    nodeId: z.string().describe('The ID of the node'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('getNodeInfo', params);
  },
};

export { getNodeInfoTool };

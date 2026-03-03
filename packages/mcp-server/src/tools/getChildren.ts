import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const getChildrenTool = {
  name: 'mockscene_get_children',
  description: 'Get the direct children of a node.',
  inputSchema: z.object({
    nodeId: z.string().describe('The ID of the parent node'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('getChildren', params);
  },
};

export { getChildrenTool };

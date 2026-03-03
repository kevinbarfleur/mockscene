import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const renameNodesTool = {
  name: 'mockscene_rename_nodes',
  description:
    'Rename one or more layers in the design. Sets the display name shown in the layer tree. Names longer than 50 characters are automatically truncated. Supports batch renames.',
  inputSchema: z.object({
    updates: z.array(z.object({
      nodeId: z.string().describe('The ID of the node to rename'),
      name: z.string().describe('The new display name for the layer'),
    })).min(1).describe('Array of rename updates'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('renameNodes', params);
  },
};

export { renameNodesTool };

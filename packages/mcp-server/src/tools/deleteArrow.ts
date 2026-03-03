import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const deleteArrowTool = {
  name: 'mockscene_delete_arrow',
  description: 'Delete one or more flow arrows.',
  inputSchema: z.object({
    arrowId: z.string().optional().describe('ID of a single arrow to delete'),
    arrowIds: z
      .array(z.string())
      .optional()
      .describe('Array of arrow IDs to delete (batch)'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('deleteArrow', params);
  },
};

export { deleteArrowTool };

import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const updateStylesTool = {
  name: 'mockscene_update_styles',
  description: 'Update CSS styles on one or more nodes.',
  inputSchema: z.object({
    nodeIds: z.array(z.string()).min(1).describe('Array of node IDs to update'),
    styles: z
      .record(z.union([z.string(), z.number()]))
      .describe('CSS styles to apply (kebab-case keys)'),
    className: z
      .string()
      .optional()
      .describe('Optional Tailwind CSS class string to store on the node (e.g. "flex items-center gap-4")'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('updateStyles', params);
  },
};

export { updateStylesTool };

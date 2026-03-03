import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const getComputedStylesTool = {
  name: 'mockscene_get_computed_styles',
  description: 'Get the computed CSS styles and position of one or more nodes. Resolves inherited CSS properties (color, font-family, font-size, etc.) from parent chain. Returns a map of nodeId to { styles, x, y, width, height }. Supports batch requests.',
  inputSchema: z.object({
    nodeIds: z.array(z.string()).min(1).describe('Array of node IDs to get styles from'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('getComputedStyles', params);
  },
};

export { getComputedStylesTool };

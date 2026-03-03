import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const getArrowsTool = {
  name: 'mockscene_get_arrows',
  description:
    'Get flow arrows. Without nodeId, returns all arrows. With nodeId, returns only arrows connected to that node.',
  inputSchema: z.object({
    nodeId: z
      .string()
      .optional()
      .describe(
        'Filter arrows by connected node ID. Returns arrows where this node is either source or target.',
      ),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('getArrows', params);
  },
};

export { getArrowsTool };

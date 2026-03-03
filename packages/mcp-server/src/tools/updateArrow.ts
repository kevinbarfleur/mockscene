import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const updateArrowTool = {
  name: 'mockscene_update_arrow',
  description: 'Update properties of an existing flow arrow.',
  inputSchema: z.object({
    arrowId: z.string().describe('ID of the arrow to update'),
    sourceId: z.string().optional().describe('New source node ID'),
    targetId: z.string().optional().describe('New target node ID'),
    label: z.string().optional().describe('New label text'),
    description: z.string().optional().describe('New description'),
    color: z
      .string()
      .optional()
      .describe(
        'New color: "default", "success", "error", "warning", "info", or hex',
      ),
    animated: z.boolean().optional().describe('Enable/disable animation'),
    bidirectional: z
      .boolean()
      .optional()
      .describe('Enable/disable bidirectional arrowheads'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('updateArrow', params);
  },
};

export { updateArrowTool };

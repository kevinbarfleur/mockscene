import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const autoLayoutTool = {
  name: 'mockscene_auto_layout',
  description:
    'Automatically arrange scenes on the canvas based on the flow arrow graph. Positions scenes left-to-right (or top-to-bottom) following the directed flow. Supports undo/redo. IMPORTANT: call this AFTER creating all flow arrows, not after each individual arrow. One call at the end is sufficient.',
  inputSchema: z.object({
    direction: z
      .enum(['horizontal', 'vertical'])
      .optional()
      .describe(
        'Layout direction: "horizontal" (left-to-right, default) or "vertical" (top-to-bottom)',
      ),
    gap: z
      .number()
      .optional()
      .describe('Gap in pixels between columns/rows (default: 200)'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('autoLayout', params);
  },
};

export { autoLayoutTool };

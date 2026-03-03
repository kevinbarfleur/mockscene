import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const createArrowTool = {
  name: 'mockscene_create_arrow',
  description: `Create a flow arrow connecting two nodes. Arrows visualize user flows between screens, frames, or individual elements. Supports animated dashed lines, labels, semantic colors, and bidirectional arrows.

Best practices:
- Target interactive children (buttons, tabs, links) rather than entire scenes for more precise flows.
- Labels should describe user actions ("Tap Login", "Submit form"), not destinations.
- Semantic colors: "success" (happy path), "error" (failures), "warning" (caution), "info" (help), "default" (neutral), or any hex color.
- Call mockscene_auto_layout AFTER creating all arrows to arrange scenes based on the flow graph.`,
  inputSchema: z.object({
    sourceId: z.string().describe('ID of the source node'),
    targetId: z.string().describe('ID of the target node'),
    label: z
      .string()
      .optional()
      .describe('Short label displayed at the midpoint of the arrow'),
    description: z
      .string()
      .optional()
      .describe('Longer description (shown on hover/select)'),
    color: z
      .string()
      .optional()
      .describe(
        'Arrow color: "default", "success", "error", "warning", "info", or a hex color',
      ),
    animated: z
      .boolean()
      .optional()
      .describe('Marching ants animation (default true)'),
    bidirectional: z
      .boolean()
      .optional()
      .describe('Show arrowheads on both ends (default false)'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('createArrow', params);
  },
};

export { createArrowTool };

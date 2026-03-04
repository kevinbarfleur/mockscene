import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const setNodeNoteTool = {
  name: 'mockscene_set_node_note',
  description:
    'Set or clear a markdown note on a design node. Notes document design decisions, rationale, and intent. Pass an empty string or omit note to clear.',
  inputSchema: z.object({
    nodeId: z.string().describe('The ID of the node to annotate'),
    note: z
      .string()
      .optional()
      .describe('Markdown note content. Omit or empty to clear.'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('setNodeNote', params);
  },
};

export { setNodeNoteTool };

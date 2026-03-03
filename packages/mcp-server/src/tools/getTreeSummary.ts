import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const getTreeSummaryTool = {
  name: 'mockscene_get_tree_summary',
  description:
    'Get a hierarchical tree summary of all nodes in the active page. This is the cheapest exploration tool — always prefer it over get_children or get_node_info for initial structure discovery. Each node includes dimensions, visibility, and layout mode. Use depth to limit tree traversal (default 3, max 10). Nodes beyond depth show a childCount hint instead of children.',
  inputSchema: z.object({
    depth: z.number().min(1).max(10).optional().describe('Maximum tree depth (default: 3, max: 10). Nodes beyond this depth show a childCount hint.'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('getTreeSummary', params);
  },
};

export { getTreeSummaryTool };

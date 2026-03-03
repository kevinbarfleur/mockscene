import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const getJsxTool = {
  name: 'mockscene_get_jsx',
  description:
    'Get the JSX code representation of a node and its descendants. Supports two styling formats: Tailwind CSS classes (default) or inline styles.',
  inputSchema: z.object({
    nodeId: z.string().describe('The ID of the node to generate JSX from'),
    format: z.enum(['tailwind', 'inline-styles']).optional().describe('Style format: "tailwind" (default) uses Tailwind classes with inline fallback, "inline-styles" uses pure inline styles'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('getJsx', params);
  },
};

export { getJsxTool };

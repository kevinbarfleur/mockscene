import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const getAnnotationsTool = {
  name: 'mockscene_get_annotations',
  description:
    'Get annotation threads on design nodes. Without nodeIds, returns all open threads. Use includeResolved to also get resolved threads.',
  inputSchema: z.object({
    nodeIds: z
      .array(z.string())
      .optional()
      .describe('Filter threads by node IDs. If omitted, returns all open threads.'),
    includeResolved: z
      .boolean()
      .optional()
      .describe('Include resolved threads in results. Defaults to false.'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('getAnnotations', params);
  },
};

export { getAnnotationsTool };

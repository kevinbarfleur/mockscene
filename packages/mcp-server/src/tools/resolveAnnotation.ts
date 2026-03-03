import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const resolveAnnotationTool = {
  name: 'mockscene_resolve_annotation',
  description: 'Mark an annotation thread as resolved.',
  inputSchema: z.object({
    threadId: z.string().describe('The ID of the annotation thread to resolve.'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('resolveAnnotation', params);
  },
};

export { resolveAnnotationTool };

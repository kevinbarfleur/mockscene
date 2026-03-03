import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const replyAnnotationTool = {
  name: 'mockscene_reply_annotation',
  description: 'Reply to an annotation thread with an AI message.',
  inputSchema: z.object({
    threadId: z.string().describe('The ID of the annotation thread to reply to.'),
    content: z.string().describe('The reply message content.'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('replyAnnotation', params);
  },
};

export { replyAnnotationTool };

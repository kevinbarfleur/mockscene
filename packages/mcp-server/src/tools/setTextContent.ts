import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const setTextContentTool = {
  name: 'mockscene_set_text_content',
  description: 'Set the text content of a text node.',
  inputSchema: z.object({
    nodeId: z.string().describe('The ID of the text node'),
    content: z.string().describe('The new text content'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('setTextContent', params);
  },
};

export { setTextContentTool };

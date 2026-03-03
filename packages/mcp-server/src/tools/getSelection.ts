import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const getSelectionTool = {
  name: 'mockscene_get_selection',
  description: 'Get the currently selected nodes with their details.',
  inputSchema: z.object({}),
  handler: (_params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('getSelection');
  },
};

export { getSelectionTool };

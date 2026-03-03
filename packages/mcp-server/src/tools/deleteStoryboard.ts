import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const deleteStoryboardTool = {
  name: 'mockscene_delete_storyboard',
  description:
    'Delete a storyboard by slug. Cannot delete the currently active storyboard.',
  inputSchema: z.object({
    slug: z.string().describe('The slug of the storyboard to delete'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('deleteStoryboard', params);
  },
};

export { deleteStoryboardTool };

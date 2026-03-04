import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const deleteGlobalNoteTool = {
  name: 'mockscene_delete_global_note',
  description: 'Permanently delete a global note.',
  inputSchema: z.object({
    noteId: z.string().describe('The ID of the global note to delete'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('deleteGlobalNote', params);
  },
};

export { deleteGlobalNoteTool };

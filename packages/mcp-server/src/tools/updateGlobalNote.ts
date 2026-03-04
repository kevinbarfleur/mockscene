import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const updateGlobalNoteTool = {
  name: 'mockscene_update_global_note',
  description: 'Update the title or content of an existing global note.',
  inputSchema: z.object({
    noteId: z.string().describe('The ID of the global note to update'),
    title: z.string().optional().describe('New title for the note.'),
    content: z.string().optional().describe('New markdown content for the note.'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('updateGlobalNote', params);
  },
};

export { updateGlobalNoteTool };

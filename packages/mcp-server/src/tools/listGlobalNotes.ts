import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const listGlobalNotesTool = {
  name: 'mockscene_list_global_notes',
  description:
    'List all global notes with their titles and a content preview. Use mockscene_update_global_note to read or modify full content.',
  inputSchema: z.object({}),
  handler: (_params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('listGlobalNotes', {});
  },
};

export { listGlobalNotesTool };

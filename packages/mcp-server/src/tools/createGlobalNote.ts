import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const createGlobalNoteTool = {
  name: 'mockscene_create_global_note',
  description:
    'Create a new global note document for brainstorming, design concepts, or documentation. Global notes are not attached to a specific node.',
  inputSchema: z.object({
    title: z.string().optional().describe('The note title. Defaults to "Untitled".'),
    content: z.string().optional().describe('Initial markdown content.'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('createGlobalNote', params);
  },
};

export { createGlobalNoteTool };

import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const renameStoryboardTool = {
  name: 'mockscene_rename_storyboard',
  description:
    'Rename a storyboard. If the slug changes, the file is moved accordingly.',
  inputSchema: z.object({
    slug: z.string().describe('Current slug of the storyboard to rename'),
    name: z.string().describe('New name for the storyboard'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('renameStoryboard', params);
  },
};

export { renameStoryboardTool };

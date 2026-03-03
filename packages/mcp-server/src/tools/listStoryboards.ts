import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const listStoryboardsTool = {
  name: 'mockscene_list_storyboards',
  description:
    'List all available storyboards in the .mockscene/ directory. Returns storyboard slugs, names, and which storyboard is currently active.',
  inputSchema: z.object({}),
  handler: (_params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('listStoryboards', {});
  },
};

export { listStoryboardsTool };

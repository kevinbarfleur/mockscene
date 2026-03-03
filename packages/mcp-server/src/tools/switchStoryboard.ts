import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const switchStoryboardTool = {
  name: 'mockscene_switch_storyboard',
  description:
    'Switch to a different storyboard. Saves the current storyboard, clears selection and undo history, then loads the target storyboard.',
  inputSchema: z.object({
    slug: z.string().describe('The slug of the storyboard to switch to'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('switchStoryboard', params);
  },
};

export { switchStoryboardTool };

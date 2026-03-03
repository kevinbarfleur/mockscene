import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const createStoryboardTool = {
  name: 'mockscene_create_storyboard',
  description:
    'Create a new empty storyboard. Optionally switch to it immediately.',
  inputSchema: z.object({
    name: z
      .string()
      .optional()
      .describe('Name for the new storyboard (defaults to "Untitled")'),
    switch: z
      .boolean()
      .optional()
      .describe('Whether to switch to the new storyboard after creation (defaults to false)'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('createStoryboard', params);
  },
};

export { createStoryboardTool };

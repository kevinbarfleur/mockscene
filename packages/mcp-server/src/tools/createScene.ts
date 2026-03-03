import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const createSceneTool = {
  name: 'mockscene_create_scene',
  description: `Create a new scene at the specified position and dimensions.

Default sizes by device (when the user doesn't specify a size):
- Desktop: 1440 x 900 px
- Tablet: 768 x 1024 px
- Mobile: 390 x 844 px

When designing multi-screen flows that will be connected with arrows (mockscene_create_arrow), space scenes about 175–200px apart so arrows remain readable without wasting canvas space.`,
  inputSchema: z.object({
    name: z.string().optional().describe('Name for the scene'),
    x: z
      .number()
      .optional()
      .describe('X position of the scene on the canvas'),
    y: z
      .number()
      .optional()
      .describe('Y position of the scene on the canvas'),
    width: z.number().optional().describe('Width of the scene in pixels'),
    height: z.number().optional().describe('Height of the scene in pixels'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('createScene', params);
  },
};

export { createSceneTool };

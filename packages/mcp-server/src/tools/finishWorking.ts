import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const finishWorkingTool = {
  name: 'mockscene_finish_working',
  description:
    'Remove the working indicator from nodes you were editing. ALWAYS call this tool when you are done making changes to the design. Call with no arguments to release all working indicators at once. The indicator auto-clears after inactivity, but calling this provides a cleaner experience.',
  inputSchema: z.object({
    nodeIds: z.array(z.string()).optional().describe('Optional specific node IDs to release. If omitted, all indicators are released.'),
  }),
  handler: (params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('finishWorking', params);
  },
};

export { finishWorkingTool };

import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const pingTool = {
  name: 'mockscene_ping',
  description: 'Test MCP→relay→browser connectivity. Returns { pong: true, timestamp } if the full chain is healthy.',
  inputSchema: z.object({}),
  handler: (_params: Record<string, unknown>, bridge: Bridge) => {
    return bridge.request('ping', {}, 5_000);
  },
};

export { pingTool };

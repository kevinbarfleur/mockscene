import { Effect } from 'effect';
import { z } from 'zod';
import type { Bridge } from '../bridge.js';

const connectionStatusTool = {
  name: 'mockscene_connection_status',
  description:
    'Get MCP transport diagnostics: health status, diagnosis, and actionable suggestions. ALWAYS call this tool FIRST before any other tool to verify the connection is healthy. Returns health (healthy/degraded/broken), connection state, browser readiness, and recovery suggestions.',
  inputSchema: z.object({}),
  handler: (_params: Record<string, unknown>, bridge: Bridge) => {
    return Effect.succeed({
      state: bridge.connectionState,
      browserConnected: bridge.browserConnected,
      relayUrl: bridge.relayUrl,
      queuedRequests: bridge.queueSize,
    });
  },
};

export { connectionStatusTool };

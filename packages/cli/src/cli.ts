import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { Bridge } from '@mockscene/mcp-server/bridge';
import { tools } from '@mockscene/mcp-server/tools';
import { startServer } from './server.js';
import { findFreePort, openBrowser } from './utils.js';

// ─── Configuration ──────────────────────────────────────

const DEFAULT_PORT = 5100;
const envPort = process.env['MOCKSCENE_PORT'] ? Number(process.env['MOCKSCENE_PORT']) : undefined;
const noOpen = process.env['MOCKSCENE_NO_OPEN'] === 'true';

// ─── Resolve paths ──────────────────────────────────────

const thisDir = path.dirname(fileURLToPath(import.meta.url));
const staticDir = path.resolve(thisDir, '..', 'static');
const storyboardDir = path.join(process.cwd(), '.mockscene');

// ─── Start server ───────────────────────────────────────

const port = envPort ?? (await findFreePort(DEFAULT_PORT));
const serverResult = await startServer(port, staticDir, storyboardDir);

console.error(`[mockscene] ─────────────────────────────────`);
console.error(`[mockscene] Web app:  ${serverResult.url}`);
console.error(`[mockscene] .mockscene dir: ${storyboardDir}`);
console.error(`[mockscene] ─────────────────────────────────`);

// ─── Open browser ───────────────────────────────────────

if (!noOpen) {
  openBrowser(serverResult.url);
}

// ─── Create MCP bridge ──────────────────────────────────

const wsUrl = `ws://localhost:${String(port)}/ws`;
const bridge = new Bridge(wsUrl);

// ─── Create MCP server ─────────────────────────────────

const mcpServer = new McpServer({
  name: 'mockscene-mcp-server',
  version: '0.1.0',
});

// Register all tools
for (const tool of tools) {
  mcpServer.registerTool(
    tool.name,
    {
      description: tool.description,
      inputSchema: tool.inputSchema,
    },
    async (args) => {
      const result = await tool.handler(args as Record<string, unknown>, bridge);

      // Support image responses (e.g. screenshots)
      if (result && typeof result === 'object' && '_imageContent' in result) {
        const img = result as unknown as { data: string; mimeType: string };
        return {
          content: [
            {
              type: 'image' as const,
              data: img.data,
              mimeType: img.mimeType,
            },
          ],
        };
      }

      return {
        content: [
          {
            type: 'text' as const,
            text: typeof result === 'string' ? result : JSON.stringify(result, null, 2),
          },
        ],
      };
    },
  );
}

// ─── Cleanup ────────────────────────────────────────────

function cleanup(): void {
  bridge.disconnect();
  serverResult.close();
}

process.on('SIGTERM', () => {
  cleanup();
  process.exit(0);
});
process.on('SIGINT', () => {
  cleanup();
  process.exit(0);
});
process.on('exit', cleanup);

// ─── Start ──────────────────────────────────────────────

bridge.connect();
const transport = new StdioServerTransport();
await mcpServer.connect(transport);

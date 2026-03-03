import { Effect } from 'effect';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { Bridge } from './bridge.js';
import { buildInstructions } from './instructions.js';
import { isRelayRunning, launchApp, cleanupApp, type LaunchResult } from './launcher.js';
import { tools } from './tools/index.js';
import { connectionStatusTool } from './tools/connectionStatus.js';

// ─── Resolve relay URL ───────────────────────────────────

let relayUrl: string;
let launched: LaunchResult | null = null;

const envWsUrl = process.env['MOCKSCENE_WS_URL'];
const autoLaunch = process.env['MOCKSCENE_AUTO_LAUNCH'] !== 'false';
const envWebPort = process.env['MOCKSCENE_WEB_PORT'] ? Number(process.env['MOCKSCENE_WEB_PORT']) : undefined;
const envRelayPort = process.env['MOCKSCENE_RELAY_PORT'] ? Number(process.env['MOCKSCENE_RELAY_PORT']) : undefined;
const noOpen = process.env['MOCKSCENE_NO_OPEN'] !== 'false';

if (envWsUrl) {
  relayUrl = envWsUrl;
} else if (autoLaunch) {
  const defaultRelay = `ws://localhost:${envRelayPort ?? 5174}`;
  const alreadyRunning = await isRelayRunning(defaultRelay);

  if (alreadyRunning) {
    relayUrl = defaultRelay;
    console.error(`[mockscene-mcp] Relay already running at ${relayUrl}`);
  } else {
    launched = await launchApp({
      webPort: envWebPort,
      relayPort: envRelayPort,
      noOpen,
    });
    relayUrl = launched.relayUrl;
  }
} else {
  relayUrl = `ws://localhost:${envRelayPort ?? 5174}`;
}

// Derive the app URL the user should open in their browser
const appUrl: string = launched
  ? launched.webUrl
  : `http://localhost:${envWebPort ?? 5173}`;

console.error(`[mockscene-mcp] ─────────────────────────────────`);
console.error(`[mockscene-mcp] Relay URL:   ${relayUrl}`);
console.error(`[mockscene-mcp] App URL:     ${appUrl}`);
console.error(`[mockscene-mcp] Project dir: ${process.cwd()}`);
console.error(`[mockscene-mcp] ─────────────────────────────────`);

// ─── Image content type guard ────────────────────────────

interface ImageContent {
  _imageContent: true;
  data: string;
  mimeType: string;
}

function isImageContent(value: unknown): value is ImageContent {
  return (
    typeof value === 'object' &&
    value !== null &&
    '_imageContent' in value &&
    (value as Record<string, unknown>)['_imageContent'] === true
  );
}

// ─── Create server + bridge ──────────────────────────────

const server = new McpServer(
  { name: 'mockscene-mcp-server', version: '0.1.0' },
  { instructions: buildInstructions(appUrl) },
);

const bridge = new Bridge(relayUrl);

for (const tool of tools) {
  server.registerTool(
    tool.name,
    {
      description: tool.description,
      inputSchema: tool.inputSchema,
    },
    async (args) => {
      const effect = tool.handler(args as Record<string, unknown>, bridge);

      let result: unknown;
      try {
        result = await Effect.runPromise(effect);
      } catch (err: unknown) {
        // Effect.runPromise wraps errors in FiberFailure. Extract the real error:
        // FiberFailure → cause (Cause.Fail) → error (our TaggedError)
        const fiberCause = (
          typeof err === 'object' && err !== null
            ? (err as Record<string | symbol, unknown>)[Symbol.for('effect/Runtime/FiberFailure/Cause')]
            : undefined
        ) as { _tag?: string; error?: Record<string, unknown> } | undefined;

        const realError = fiberCause?._tag === 'Fail' ? fiberCause.error : undefined;
        const tag = realError?.['_tag'] as string | undefined;
        const message = (realError?.['message'] as string | undefined)
          ?? (err instanceof Error && err.message !== 'An error has occurred' ? err.message : undefined)
          ?? (tag ? `${tag}: ${JSON.stringify(realError)}` : String(err));

        // Browser not connected — provide actionable message with the app URL
        if (tag === 'BrowserNotReady' || tag === 'QueueFull' || tag === 'BridgeDisconnected') {
          const hint = `Mockscene browser is not connected. Please open ${appUrl} in your browser, then retry the tool call.`;
          console.error(`[mockscene-mcp] Tool "${tool.name}" failed: ${hint}`);
          return {
            content: [
              {
                type: 'text' as const,
                text: JSON.stringify({ error: hint, appUrl }),
              },
            ],
            isError: true,
          };
        }

        console.error(`[mockscene-mcp] Tool "${tool.name}" failed: ${message}`);
        return {
          content: [
            {
              type: 'text' as const,
              text: JSON.stringify({ error: message }),
            },
          ],
          isError: true,
        };
      }

      if (isImageContent(result)) {
        return {
          content: [
            {
              type: 'image' as const,
              data: result.data,
              mimeType: result.mimeType,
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

// ─── Register connection_status (needs appUrl from server scope) ─

server.registerTool(
  connectionStatusTool.name,
  {
    description: connectionStatusTool.description,
    inputSchema: connectionStatusTool.inputSchema,
  },
  async () => {
    const state = bridge.connectionState;
    const browserConnected = bridge.browserConnected;
    const queueSize = bridge.queueSize;

    let health: string;
    let diagnosis: string;
    let suggestions: string[];

    if (state === 'connected' && browserConnected) {
      health = 'healthy';
      diagnosis = 'MCP connected to relay, browser app is ready.';
      suggestions = [];
    } else if (state === 'connected' && !browserConnected) {
      health = 'degraded';
      diagnosis = 'MCP connected to relay, but browser is not ready. The browser may need to be opened or reloaded.';
      suggestions = [
        `Open ${appUrl} in your browser`,
        'If already open, reload the page',
        'Wait a few seconds for the browser to signal readiness',
      ];
    } else if (state === 'connecting') {
      health = 'degraded';
      diagnosis = 'MCP is reconnecting to the relay. This usually resolves automatically.';
      suggestions = ['Wait a few seconds for reconnection'];
    } else {
      health = 'broken';
      diagnosis = 'MCP is disconnected from the relay.';
      suggestions = [
        'The server may still be starting — wait a few seconds and retry',
        `If persistent, ask user to check server logs`,
        `Verify relay is listening on ${bridge.relayUrl}`,
      ];
    }

    return {
      content: [
        {
          type: 'text' as const,
          text: JSON.stringify(
            {
              health,
              state,
              browserConnected,
              relayUrl: bridge.relayUrl,
              appUrl,
              queuedRequests: queueSize,
              diagnosis,
              suggestions,
            },
            null,
            2,
          ),
        },
      ],
    };
  },
);

// ─── Cleanup handlers ────────────────────────────────────

function cleanup(): void {
  bridge.disconnect();
  if (launched) {
    cleanupApp(launched.child);
    launched = null;
  }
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

// ─── Start ───────────────────────────────────────────────

bridge.connect();
const transport = new StdioServerTransport();
await server.connect(transport);

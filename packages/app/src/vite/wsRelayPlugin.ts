import type { Plugin } from 'vite';
import { WebSocketServer, type WebSocket } from 'ws';

const RELAY_PORT = Number(process.env['MOCKSCENE_RELAY_PORT']) || 5174;
const BUFFER_TIMEOUT_MS = 35_000;
const HEARTBEAT_INTERVAL_MS = 20_000;
const HEARTBEAT_TIMEOUT_MS = 20_000;
const MAX_BUFFER_SIZE = 50;

interface BufferedMessage {
  data: string;
  timer: ReturnType<typeof setTimeout>;
}

// ─── Type guards ──────────────────────────────────────────

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseJson(text: string): Record<string, unknown> | null {
  try {
    const parsed: unknown = JSON.parse(text);
    return isRecord(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function getStringField(obj: Record<string, unknown>, key: string): string | undefined {
  const val = obj[key];
  return typeof val === 'string' ? val : undefined;
}

// ─── Plugin ───────────────────────────────────────────────

function wsRelayPlugin(): Plugin {
  return {
    name: 'mockscene-ws-relay',
    configureServer() {
      let mcpClient: WebSocket | null = null;
      let browserClient: WebSocket | null = null;
      let browserReady = false;
      const buffered: BufferedMessage[] = [];

      // Heartbeat timers
      let mcpPingInterval: ReturnType<typeof setInterval> | null = null;
      let browserPingInterval: ReturnType<typeof setInterval> | null = null;
      let browserPongTimer: ReturnType<typeof setTimeout> | null = null;

      const wss = new WebSocketServer({ port: RELAY_PORT });

      console.log(`[ws-relay] Listening on port ${RELAY_PORT}`);

      function startMcpHeartbeat(ws: WebSocket): void {
        stopMcpHeartbeat();
        mcpPingInterval = setInterval(() => {
          if (ws.readyState === 1) {
            ws.ping();
          }
        }, HEARTBEAT_INTERVAL_MS);
      }

      function stopMcpHeartbeat(): void {
        if (mcpPingInterval) {
          clearInterval(mcpPingInterval);
          mcpPingInterval = null;
        }
      }

      function startBrowserHeartbeat(ws: WebSocket): void {
        stopBrowserHeartbeat();
        browserPingInterval = setInterval(() => {
          if (ws.readyState === 1) {
            ws.send(JSON.stringify({ type: 'heartbeat' }));
            setBrowserPongTimer();
          }
        }, HEARTBEAT_INTERVAL_MS);
      }

      function setBrowserPongTimer(): void {
        if (browserPongTimer) clearTimeout(browserPongTimer);
        browserPongTimer = setTimeout(() => {
          if (browserClient && browserClient.readyState === 1) {
            console.log('[ws-relay] Browser heartbeat timeout, closing connection');
            browserClient.close(4001, 'Heartbeat timeout');
          }
        }, HEARTBEAT_TIMEOUT_MS);
      }

      function onBrowserHeartbeatAck(): void {
        if (browserPongTimer) {
          clearTimeout(browserPongTimer);
          browserPongTimer = null;
        }
      }

      function stopBrowserHeartbeat(): void {
        if (browserPingInterval) {
          clearInterval(browserPingInterval);
          browserPingInterval = null;
        }
        if (browserPongTimer) {
          clearTimeout(browserPongTimer);
          browserPongTimer = null;
        }
      }

      wss.on('connection', (ws) => {
        let identified = false;

        ws.on('message', (raw) => {
          const text = String(raw);

          // First message is handshake
          if (!identified) {
            const msg = parseJson(text);
            if (!msg) {
              ws.close(4000, 'Invalid handshake');
              return;
            }

            const role = getStringField(msg, 'role');

            if (role === 'mcp') {
              // Close previous MCP client if still open
              if (mcpClient && mcpClient !== ws && mcpClient.readyState === 1) {
                console.log('[ws-relay] Closing previous MCP client');
                mcpClient.close(4002, 'Replaced by new connection');
              }
              mcpClient = ws;
              identified = true;
              console.log('[ws-relay] MCP client connected');
              startMcpHeartbeat(ws);
              // If browser is already ready, notify the new MCP client immediately
              if (browserReady && browserClient && browserClient.readyState === 1) {
                ws.send(JSON.stringify({ type: 'browser_ready' }));
                console.log('[ws-relay] Sent browser_ready to new MCP client (browser already ready)');
              }
              ws.on('close', () => {
                mcpClient = null;
                stopMcpHeartbeat();
                // Purge buffered requests to prevent stale replays
                if (buffered.length > 0) {
                  console.log(`[ws-relay] Purging ${String(buffered.length)} buffered request(s)`);
                  for (const item of buffered) clearTimeout(item.timer);
                  buffered.length = 0;
                }
                console.log('[ws-relay] MCP client disconnected');
              });
              return;
            }

            if (role === 'browser') {
              // Close previous browser client if still open
              if (browserClient && browserClient !== ws && browserClient.readyState === 1) {
                console.log('[ws-relay] Closing previous browser client');
                browserClient.close(4002, 'Replaced by new connection');
              }
              browserClient = ws;
              browserReady = false;
              identified = true;
              console.log('[ws-relay] Browser client connected');
              startBrowserHeartbeat(ws);

              // Buffered messages will be flushed when browser sends 'ready'

              ws.on('close', () => {
                browserClient = null;
                browserReady = false;
                stopBrowserHeartbeat();
                // Notify MCP that browser is gone so it resets readiness
                if (mcpClient && mcpClient.readyState === 1) {
                  mcpClient.send(JSON.stringify({ type: 'browser_disconnected' }));
                }
                console.log('[ws-relay] Browser client disconnected');
              });
              return;
            }

            ws.close(4000, 'Invalid handshake');
            return;
          }

          // Route messages after identification
          if (ws === mcpClient) {
            // BridgeRequest → forward to browser (only if ready)
            if (browserClient && browserClient.readyState === 1 && browserReady) {
              browserClient.send(text);
            } else if (buffered.length >= MAX_BUFFER_SIZE) {
              // Buffer full — reject immediately
              const req = parseJson(text);
              const requestId = req ? getStringField(req, 'requestId') : undefined;
              if (requestId && mcpClient && mcpClient.readyState === 1) {
                mcpClient.send(
                  JSON.stringify({
                    requestId,
                    error: {
                      code: 'BUFFER_FULL',
                      message: `Relay buffer full (max ${MAX_BUFFER_SIZE}). Is the browser open?`,
                    },
                  }),
                );
              }
            } else {
              // Buffer with timeout
              const timer = setTimeout(() => {
                const idx = buffered.findIndex((b) => b.data === text);
                if (idx !== -1) buffered.splice(idx, 1);
                // Send error response back to MCP
                const req = parseJson(text);
                const requestId = req ? getStringField(req, 'requestId') : undefined;
                if (requestId && mcpClient && mcpClient.readyState === 1) {
                  mcpClient.send(
                    JSON.stringify({
                      requestId,
                      error: {
                        code: 'BROWSER_UNAVAILABLE',
                        message: `Browser client not connected (timed out after ${BUFFER_TIMEOUT_MS / 1000}s)`,
                      },
                    }),
                  );
                }
              }, BUFFER_TIMEOUT_MS);
              buffered.push({ data: text, timer });
            }
          } else if (ws === browserClient) {
            const msg = parseJson(text);

            // Browser signals readiness — flush buffered requests and relay to MCP
            if (msg && getStringField(msg, 'type') === 'ready') {
              browserReady = true;
              console.log('[ws-relay] Browser ready');
              // Flush buffered MCP requests now that browser can handle them
              for (const item of buffered) {
                clearTimeout(item.timer);
                if (browserClient && browserClient.readyState === 1) {
                  browserClient.send(item.data);
                }
              }
              buffered.length = 0;
              // Notify MCP
              if (mcpClient && mcpClient.readyState === 1) {
                mcpClient.send(JSON.stringify({ type: 'browser_ready' }));
              }
              return;
            }

            // Check for heartbeat ack from browser
            if (msg && getStringField(msg, 'type') === 'heartbeat_ack') {
              onBrowserHeartbeatAck();
              return;
            }

            // BridgeResponse → forward to MCP
            if (mcpClient && mcpClient.readyState === 1) {
              mcpClient.send(text);
            } else {
              console.warn('[ws-relay] MCP client unavailable, dropping browser response');
            }
          }
        });
      });

      wss.on('error', (err) => {
        console.error('[ws-relay] Server error:', err.message);
      });
    },
  };
}

export { wsRelayPlugin };

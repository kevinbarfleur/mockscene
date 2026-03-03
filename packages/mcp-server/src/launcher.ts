import { Effect } from 'effect';
import { exec, spawn, type ChildProcess } from 'node:child_process';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { AppLaunchFailure } from './errors.js';

interface LaunchOptions {
  webPort?: number;
  relayPort?: number;
  noOpen?: boolean;
}

interface LaunchResult {
  child: ChildProcess;
  webPort: number;
  relayPort: number;
  webUrl: string;
  relayUrl: string;
}

const PREFERRED_WEB_PORT = 5173;
const PREFERRED_RELAY_PORT = 5174;
const READINESS_TIMEOUT_MS = 30_000;
const READINESS_POLL_MS = 500;
const RELAY_PROBE_TIMEOUT_MS = 2_000;

/**
 * Find a free TCP port. If `preferred` is available, use it; otherwise pick a random one.
 */
async function findFreePort(preferred: number): Promise<number> {
  return Effect.runPromise(
    Effect.async<number, AppLaunchFailure>((resume) => {
      const server = net.createServer();
      server.once('error', () => {
        const fallback = net.createServer();
        fallback.once('error', () => {
          resume(Effect.fail(new AppLaunchFailure({ reason: 'No free port available' })));
        });
        fallback.listen(0, () => {
          const addr = fallback.address();
          const port = typeof addr === 'object' && addr !== null ? addr.port : 0;
          fallback.close(() => resume(Effect.succeed(port)));
        });
      });
      server.listen(preferred, () => {
        server.close(() => resume(Effect.succeed(preferred)));
      });
    }),
  );
}

/**
 * Check if the WS relay is already running by attempting a quick WebSocket connect.
 */
function isRelayRunning(url: string, timeoutMs: number = RELAY_PROBE_TIMEOUT_MS): Promise<boolean> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      ws.close();
      resolve(false);
    }, timeoutMs);

    const ws = new WebSocket(url);
    ws.on('open', () => {
      clearTimeout(timer);
      ws.close();
      resolve(true);
    });
    ws.on('error', () => {
      clearTimeout(timer);
      resolve(false);
    });
  });
}

/**
 * Poll an HTTP URL until it returns 200 or the timeout expires.
 */
function waitForHttp(url: string, timeoutMs: number = READINESS_TIMEOUT_MS): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;

  return new Promise((resolve) => {
    function poll() {
      if (Date.now() > deadline) {
        resolve(false);
        return;
      }
      http
        .get(url, (res) => {
          if (res.statusCode === 200) {
            resolve(true);
          } else {
            setTimeout(poll, READINESS_POLL_MS);
          }
          res.resume();
        })
        .on('error', () => {
          setTimeout(poll, READINESS_POLL_MS);
        });
    }
    poll();
  });
}

/**
 * Poll the relay WS until it accepts connections or the timeout expires.
 */
async function waitForRelay(url: string, timeoutMs: number = 10_000): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const up = await isRelayRunning(url, RELAY_PROBE_TIMEOUT_MS);
    if (up) return true;
    await new Promise((r) => setTimeout(r, READINESS_POLL_MS));
  }
  return false;
}

/**
 * Open a URL in the user's default browser (platform-aware).
 */
function openBrowser(url: string): void {
  const platform = process.platform;
  const cmd =
    platform === 'darwin'
      ? 'open'
      : platform === 'win32'
        ? 'start'
        : 'xdg-open';

  exec(`${cmd} ${url}`, (err) => {
    if (err) {
      console.error(`[launcher] Failed to open browser: ${err.message}`);
    }
  });
}

/**
 * Gracefully terminate a child process.
 */
function cleanupApp(child: ChildProcess): void {
  if (!child.killed) {
    child.kill('SIGTERM');
  }
}

/**
 * Launch the Mockscene web app (Vite dev server).
 *
 * 1. Find free ports for web server and WS relay
 * 2. Spawn `pnpm dev` in the app package directory
 * 3. Wait for the HTTP server to be ready
 * 4. Optionally open the browser
 */
async function launchApp(options: LaunchOptions = {}): Promise<LaunchResult> {
  const webPort = options.webPort ?? (await findFreePort(PREFERRED_WEB_PORT));
  const relayPort = options.relayPort ?? (await findFreePort(PREFERRED_RELAY_PORT));

  const thisDir = path.dirname(fileURLToPath(import.meta.url));
  const appDir = path.resolve(thisDir, '..', '..', 'app');

  console.error(`[launcher] Starting web app on port ${webPort} (relay: ${relayPort})...`);

  const child = spawn('pnpm', ['dev'], {
    cwd: appDir,
    env: {
      ...process.env,
      MOCKSCENE_WEB_PORT: String(webPort),
      MOCKSCENE_RELAY_PORT: String(relayPort),
      MOCKSCENE_PROJECT_DIR: process.cwd(),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  // Pipe child output to stderr so it doesn't pollute MCP stdio transport
  child.stdout?.on('data', (data: Buffer) => {
    process.stderr.write(`[vite] ${data.toString()}`);
  });
  child.stderr?.on('data', (data: Buffer) => {
    process.stderr.write(`[vite] ${data.toString()}`);
  });

  child.on('error', (err) => {
    console.error(`[launcher] Failed to start web app: ${err.message}`);
  });

  const webUrl = `http://localhost:${webPort}`;
  const relayUrl = `ws://localhost:${relayPort}`;

  // Wait for Vite to be ready
  const ready = await waitForHttp(webUrl, READINESS_TIMEOUT_MS);
  if (!ready) {
    cleanupApp(child);
    throw new AppLaunchFailure({ reason: `Web app failed to start within ${READINESS_TIMEOUT_MS / 1000}s` });
  }

  console.error(`[launcher] Web app ready at ${webUrl}`);

  // Wait for the WS relay to be ready (not just the HTTP server)
  const relayReady = await waitForRelay(relayUrl, 10_000);
  if (!relayReady) {
    console.error('[launcher] Warning: Relay WS not responding, continuing anyway');
  }

  // Auto-open browser unless disabled
  if (!options.noOpen) {
    openBrowser(webUrl);
  }

  return { child, webPort, relayPort, webUrl, relayUrl };
}

export { findFreePort, isRelayRunning, waitForHttp, waitForRelay, launchApp, cleanupApp, openBrowser };
export type { LaunchOptions, LaunchResult };

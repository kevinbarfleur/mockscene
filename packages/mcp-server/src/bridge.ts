import { Effect } from 'effect';
import { randomUUID } from 'node:crypto';
import WebSocket from 'ws';
import type { BridgeRequest, BridgeResponse } from './types.js';
import {
  BridgeDisconnected,
  BridgeTimeout,
  BrowserNotReady,
  QueueFull,
  BridgeRequestError,
  type BridgeError,
} from './errors.js';

const BRIDGE_TIMEOUT_DEFAULT = 45_000;
const RECONNECT_BASE_MS = 200;
const RECONNECT_MAX_MS = 10_000;
const MAX_QUEUE_SIZE = 20;
const BROWSER_READY_MAX_RETRIES = 3;

type ConnectionState = 'connected' | 'disconnected' | 'connecting';

interface PendingRequest {
  resolve: (value: unknown) => void;
  reject: (reason: BridgeError) => void;
  timer: ReturnType<typeof setTimeout>;
}

interface QueuedRequest {
  message: BridgeRequest;
  resolve: (value: unknown) => void;
  reject: (reason: BridgeError) => void;
  timeout: number;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isBridgeResponse(value: unknown): value is BridgeResponse {
  return (
    isRecord(value) &&
    typeof value['requestId'] === 'string'
  );
}

class Bridge {
  private ws: WebSocket | null = null;
  private pending = new Map<string, PendingRequest>();
  private queue: QueuedRequest[] = [];
  private _url: string;
  private reconnectAttempts = 0;
  private _connectionState: ConnectionState = 'disconnected';
  private _browserIsReady = false;
  private browserReadyResolve: (() => void) | null = null;
  private browserReadyReject: ((reason: Error) => void) | null = null;
  private browserReady: Promise<void>;

  constructor(url: string) {
    this._url = url;
    this.browserReady = new Promise<void>((resolve, reject) => {
      this.browserReadyResolve = resolve;
      this.browserReadyReject = reject;
    });
  }

  get connectionState(): ConnectionState {
    return this._connectionState;
  }

  get queueSize(): number {
    return this.queue.length;
  }

  get relayUrl(): string {
    return this._url;
  }

  get browserConnected(): boolean {
    return this._browserIsReady;
  }

  private onBrowserReady(): void {
    this._browserIsReady = true;
    this.browserReadyResolve?.();
    console.error('[bridge] Browser is ready — accepting tool calls');
  }

  private resetBrowserReady(): void {
    this._browserIsReady = false;
    this.browserReadyReject?.(new Error('Browser disconnected, resetting readiness'));
    this.browserReady = new Promise<void>((resolve, reject) => {
      this.browserReadyResolve = resolve;
      this.browserReadyReject = reject;
    });
  }

  connect(): void {
    this._connectionState = 'connecting';
    this.ws = new WebSocket(this._url);

    this.ws.on('open', () => {
      this.reconnectAttempts = 0;
      this._connectionState = 'connected';
      this.ws?.send(JSON.stringify({ role: 'mcp' }));
      console.error('[bridge] Connected to relay');
      this.flushQueue();
    });

    this.ws.on('message', (data) => {
      const raw = String(data);
      try {
        const parsed: unknown = JSON.parse(raw);

        if (isRecord(parsed) && parsed['type'] === 'browser_ready') {
          this.onBrowserReady();
          return;
        }

        if (isRecord(parsed) && parsed['type'] === 'browser_disconnected') {
          console.error('[bridge] Browser disconnected — resetting readiness');
          this.resetBrowserReady();
          return;
        }

        if (!isBridgeResponse(parsed)) return;

        const pending = this.pending.get(parsed.requestId);
        if (!pending) return;

        clearTimeout(pending.timer);
        this.pending.delete(parsed.requestId);

        if (parsed.error) {
          pending.reject(new BridgeRequestError({
            code: parsed.error.code,
            message: parsed.error.message,
          }));
        } else {
          pending.resolve(parsed.result);
        }
      } catch {
        const preview = raw.length > 200 ? raw.slice(0, 200) + '...' : raw;
        console.error(`[bridge] Failed to parse message: ${preview}`);
      }
    });

    this.ws.on('close', (code: number) => {
      this._connectionState = 'disconnected';
      this.resetBrowserReady();
      if (code === 4002) {
        console.error('[bridge] Replaced by newer MCP client — terminating');
        process.exit(0);
        return;
      }
      console.error('[bridge] Disconnected, scheduling reconnect...');
      this.scheduleReconnect();
    });

    this.ws.on('error', (err) => {
      console.error('[bridge] WebSocket error:', err.message);
    });
  }

  /**
   * Send a request to the browser via the relay.
   * Returns an Effect that succeeds with the response or fails with a typed BridgeError.
   */
  request(
    method: string,
    params: Record<string, unknown> = {},
    timeout?: number,
  ): Effect.Effect<unknown, BridgeError> {
    const ms = timeout ?? BRIDGE_TIMEOUT_DEFAULT;
    const message: BridgeRequest = { requestId: randomUUID(), method, params };

    return Effect.async<unknown, BridgeError>((resume) => {
      this.waitForBrowserThenSend(message, ms, resume);
    });
  }

  private waitForBrowserThenSend(
    message: BridgeRequest,
    ms: number,
    resume: (effect: Effect.Effect<unknown, BridgeError>) => void,
  ): void {
    if (this._browserIsReady) {
      this.sendOrQueue(message, ms, resume);
      return;
    }

    const readyWait = Math.min(ms, 45_000);
    let attempt = 0;

    const tryWait = (): void => {
      Promise.race([
        this.browserReady.then(() => true as const),
        new Promise<false>((r) => setTimeout(() => r(false), readyWait)),
      ]).then(
        (ready) => {
          if (ready) {
            this.sendOrQueue(message, ms, resume);
          } else {
            resume(Effect.fail(new BrowserNotReady({ retries: attempt })));
          }
        },
        () => {
          attempt++;
          if (attempt < BROWSER_READY_MAX_RETRIES) {
            console.error(`[bridge] Browser ready rejected, retrying (${String(attempt)}/${String(BROWSER_READY_MAX_RETRIES)})`);
            tryWait();
          } else {
            resume(Effect.fail(new BrowserNotReady({ retries: attempt })));
          }
        },
      );
    };

    tryWait();
  }

  private sendOrQueue(
    message: BridgeRequest,
    ms: number,
    resume: (effect: Effect.Effect<unknown, BridgeError>) => void,
  ): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.sendRequest(message, ms, resume);
      return;
    }

    if (this.queue.length >= MAX_QUEUE_SIZE) {
      resume(Effect.fail(new QueueFull({ maxSize: MAX_QUEUE_SIZE })));
      return;
    }

    this.queue.push({
      message,
      resolve: (value) => resume(Effect.succeed(value)),
      reject: (error) => resume(Effect.fail(error)),
      timeout: ms,
    });
    console.error(`[bridge] Queued request "${message.method}" (queue size: ${this.queue.length})`);
  }

  private sendRequest(
    message: BridgeRequest,
    ms: number,
    resume: (effect: Effect.Effect<unknown, BridgeError>) => void,
  ): void {
    const timer = setTimeout(() => {
      this.pending.delete(message.requestId);
      resume(Effect.fail(new BridgeTimeout({ method: message.method, timeoutMs: ms })));
    }, ms);

    this.pending.set(message.requestId, {
      resolve: (value) => {
        clearTimeout(timer);
        resume(Effect.succeed(value));
      },
      reject: (error) => {
        clearTimeout(timer);
        resume(Effect.fail(error));
      },
      timer,
    });

    this.ws?.send(JSON.stringify(message));
  }

  private flushQueue(): void {
    const items = [...this.queue];
    this.queue.length = 0;

    for (const item of items) {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        const timer = setTimeout(() => {
          this.pending.delete(item.message.requestId);
          item.reject(new BridgeTimeout({ method: item.message.method, timeoutMs: item.timeout }));
        }, item.timeout);

        this.pending.set(item.message.requestId, {
          resolve: (value) => {
            clearTimeout(timer);
            item.resolve(value);
          },
          reject: (error) => {
            clearTimeout(timer);
            item.reject(error);
          },
          timer,
        });

        this.ws.send(JSON.stringify(item.message));
      } else {
        this.queue.push(item);
        console.error(`[bridge] WS closed during flush, re-queued "${item.message.method}"`);
        break;
      }
    }

    if (items.length > 0 && this.queue.length === 0) {
      console.error(`[bridge] Flushed ${items.length} queued request(s)`);
    }
  }

  private scheduleReconnect(): void {
    const delay = Math.min(
      RECONNECT_BASE_MS * 2 ** this.reconnectAttempts,
      RECONNECT_MAX_MS,
    );
    this.reconnectAttempts++;
    setTimeout(() => this.connect(), delay);
  }

  disconnect(): void {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this._connectionState = 'disconnected';

    const disconnectedError = new BridgeDisconnected({ url: this._url });

    for (const [id, pending] of this.pending) {
      clearTimeout(pending.timer);
      pending.reject(disconnectedError);
      this.pending.delete(id);
    }

    for (const item of this.queue) {
      item.reject(disconnectedError);
    }
    this.queue.length = 0;
  }
}

export { Bridge };
export type { ConnectionState };

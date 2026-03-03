import type { BridgeRequest, BridgeResponse } from '@/types/bridge';

type Handler = (params: Record<string, unknown>) => Promise<unknown>;

const RECONNECT_BASE_MS = 200;
const RECONNECT_MAX_MS = 10_000;
const HANDLER_TIMEOUT_MS = 30_000;
declare const __MOCKSCENE_RELAY_PORT__: string;
const WS_URL = __MOCKSCENE_RELAY_PORT__
  ? `ws://localhost:${__MOCKSCENE_RELAY_PORT__}`
  : `ws://${window.location.host}/ws`;

function withTimeout<TResult>(promise: Promise<TResult>, ms: number, label: string): Promise<TResult> {
  return Promise.race([
    promise,
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms),
    ),
  ]);
}

type BridgeStatus = 'connected' | 'disconnected' | 'connecting';

let ws: WebSocket | null = null;
let reconnectAttempts = 0;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let storyboardSwitchLock = false;
let storyboardLockTimer: ReturnType<typeof setTimeout> | null = null;
let intentionalDisconnect = false;
const handlers = new Map<string, Handler>();

// ─── Status tracking for useSyncExternalStore ─────────────
let currentStatus: BridgeStatus = 'disconnected';
const statusListeners = new Set<() => void>();

function setStatus(status: BridgeStatus): void {
  if (currentStatus === status) return;
  currentStatus = status;
  for (const listener of statusListeners) {
    listener();
  }
}

function getBridgeStatus(): BridgeStatus {
  return currentStatus;
}

function subscribeBridgeStatus(listener: () => void): () => void {
  statusListeners.add(listener);
  return () => {
    statusListeners.delete(listener);
  };
}

function registerHandler(method: string, handler: Handler): void {
  handlers.set(method, handler);
}

function connect(): void {
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) {
    return;
  }

  intentionalDisconnect = false;
  setStatus('connecting');
  ws = new WebSocket(WS_URL);

  ws.addEventListener('open', () => {
    reconnectAttempts = 0;
    setStatus('connected');
    // Identify as browser client
    ws?.send(JSON.stringify({ role: 'browser' }));
    console.log('[bridge-client] Connected to relay');
    // Re-send ready on reconnect (HMR) — handlers are already registered
    queueMicrotask(() => {
      sendReady();
    });
  });

  ws.addEventListener('message', (event) => {
    handleMessage(String(event.data));
  });

  ws.addEventListener('close', () => {
    setStatus('disconnected');
    if (intentionalDisconnect) {
      console.log('[bridge-client] Disconnected intentionally');
      return;
    }
    console.log('[bridge-client] Disconnected, scheduling reconnect...');
    scheduleReconnect();
  });

  ws.addEventListener('error', () => {
    // Error fires before close, no-op here
  });
}

function scheduleReconnect(): void {
  if (reconnectTimer !== null) return;
  const delay = Math.min(RECONNECT_BASE_MS * 2 ** reconnectAttempts, RECONNECT_MAX_MS);
  reconnectAttempts++;
  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connect();
  }, delay);
}

function sendRaw(data: string): void {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(data);
  }
}

function isBridgeRequest(value: unknown): value is BridgeRequest {
  return (
    typeof value === 'object' &&
    value !== null &&
    typeof (value as Record<string, unknown>)['requestId'] === 'string' &&
    typeof (value as Record<string, unknown>)['method'] === 'string'
  );
}

function handleMessage(raw: string): void {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    console.warn('[bridge-client] Failed to parse message');
    return;
  }

  // Intercept heartbeat from relay
  if (
    typeof parsed === 'object' &&
    parsed !== null &&
    (parsed as Record<string, unknown>)['type'] === 'heartbeat'
  ) {
    sendRaw(JSON.stringify({ type: 'heartbeat_ack' }));
    return;
  }

  if (!isBridgeRequest(parsed)) return;

  const request = parsed;

  // Reject requests during storyboard switch (except read-only storyboard queries)
  if (storyboardSwitchLock && request.method !== 'listStoryboards' && request.method !== 'getBasicInfo') {
    sendResponse({
      requestId: request.requestId,
      error: { code: 'STORYBOARD_SWITCHING', message: 'Storyboard switch in progress, retry shortly' },
    });
    return;
  }

  const handler = handlers.get(request.method);
  if (!handler) {
    sendResponse({
      requestId: request.requestId,
      error: { code: 'UNKNOWN_METHOD', message: `No handler for method: ${request.method}` },
    });
    return;
  }

  withTimeout(handler(request.params), HANDLER_TIMEOUT_MS, `handler:${request.method}`)
    .then((result) => {
      sendResponse({ requestId: request.requestId, result });
    })
    .catch((err: unknown) => {
      const message = err instanceof Error ? err.message : String(err);
      sendResponse({
        requestId: request.requestId,
        error: { code: 'HANDLER_ERROR', message },
      });
    });
}

function sendResponse(response: BridgeResponse): void {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(response));
  }
}

function setStoryboardSwitchLock(locked: boolean): void {
  storyboardSwitchLock = locked;
  if (storyboardLockTimer) {
    clearTimeout(storyboardLockTimer);
    storyboardLockTimer = null;
  }
  if (locked) {
    storyboardLockTimer = setTimeout(() => {
      console.warn('[bridge-client] Storyboard switch lock auto-released after 30s');
      storyboardSwitchLock = false;
      storyboardLockTimer = null;
    }, 30_000);
  }
}

function sendReady(): void {
  if (ws && ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: 'ready' }));
    console.log('[bridge-client] Sent ready signal');
  }
}

function disconnect(): void {
  intentionalDisconnect = true;
  if (reconnectTimer !== null) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (storyboardLockTimer) {
    clearTimeout(storyboardLockTimer);
    storyboardLockTimer = null;
  }
  storyboardSwitchLock = false;
  if (ws) {
    ws.close();
    ws = null;
  }
}

export { registerHandler, connect, disconnect, sendReady, setStoryboardSwitchLock, getBridgeStatus, subscribeBridgeStatus };
export type { BridgeStatus };

import { Data } from 'effect';

/** Bridge WebSocket is not connected to the relay */
class BridgeDisconnected extends Data.TaggedError('BridgeDisconnected')<{
  readonly url: string;
}> {}

/** A bridge request exceeded its timeout */
class BridgeTimeout extends Data.TaggedError('BridgeTimeout')<{
  readonly method: string;
  readonly timeoutMs: number;
}> {}

/** The browser app has not signaled readiness */
class BrowserNotReady extends Data.TaggedError('BrowserNotReady')<{
  readonly retries: number;
}> {}

/** The bridge request queue is full (browser likely not running) */
class QueueFull extends Data.TaggedError('QueueFull')<{
  readonly maxSize: number;
}> {}

/** The relay returned an application-level error for a request */
class BridgeRequestError extends Data.TaggedError('BridgeRequestError')<{
  readonly code: string;
  readonly message: string;
}> {}

/** Failed to probe whether the WS relay is running */
class RelayProbeFailure extends Data.TaggedError('RelayProbeFailure')<{
  readonly url: string;
}> {}

/** The web app (Vite) failed to launch or become ready */
class AppLaunchFailure extends Data.TaggedError('AppLaunchFailure')<{
  readonly reason: string;
}> {}

type BridgeError =
  | BridgeDisconnected
  | BridgeTimeout
  | BrowserNotReady
  | QueueFull
  | BridgeRequestError;

export {
  BridgeDisconnected,
  BridgeTimeout,
  BrowserNotReady,
  QueueFull,
  BridgeRequestError,
  RelayProbeFailure,
  AppLaunchFailure,
};
export type { BridgeError };

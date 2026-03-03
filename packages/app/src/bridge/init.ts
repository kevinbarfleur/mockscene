import { connect } from './bridgeClient';
import { registerAllHandlers } from './handlers';

let connected = false;

function initBridge(): void {
  // Always re-register handlers so HMR picks up new handler code.
  // registerHandler() overwrites existing entries in the Map.
  registerAllHandlers();

  if (!connected) {
    connected = true;
    connect();
    console.log('[bridge] Initialized and connecting to relay...');
  }
}

export { initBridge };

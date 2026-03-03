import { useSyncExternalStore } from 'react';
import { getBridgeStatus, subscribeBridgeStatus } from '@/bridge/bridgeClient';
import type { BridgeStatus } from '@/bridge/bridgeClient';

function useBridgeStatus(): BridgeStatus {
  return useSyncExternalStore(subscribeBridgeStatus, getBridgeStatus);
}

export { useBridgeStatus };

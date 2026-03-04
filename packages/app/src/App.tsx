import '@/hmrGuard';
import { initBridge } from '@/bridge/init';
import { AppLayout } from '@/components/app/AppLayout';
import { KeyboardShortcutsDialog } from '@/components/app/KeyboardShortcutsDialog';
import { useTheme } from '@/hooks/useTheme';
import { initAnnotations } from '@/stores/annotationsInit';
import { loadStoryboardList, loadActiveStoryboard, bootstrapFirstStoryboard, startAutoSave } from '@/stores/persistence';

// Boot in dev (Vite HMR) AND production (CLI static server) modes.
// In dev: Vite injects __MOCKSCENE_RELAY_PORT__ → separate WS port.
// In prod: __MOCKSCENE_RELAY_PORT__ is "" → same-origin /ws via CLI server.
{
  // 1. Connect bridge WS immediately (parallel to store hydration)
  initBridge();

  // 2. Hydrate stores, then signal readiness
  loadStoryboardList().then(async () => {
    const loaded = await loadActiveStoryboard();
    if (!loaded) {
      await bootstrapFirstStoryboard();
    }
    startAutoSave();
    initAnnotations();

    // 3. Signal browser ready AFTER stores hydrated + handlers registered
    const { sendReady } = await import('@/bridge/bridgeClient');
    sendReady();
  }).catch(async (err: unknown) => {
    console.error('[boot] Store hydration failed, signaling ready anyway:', err);
    // Still signal ready so MCP doesn't block for 45s with no feedback
    const { sendReady } = await import('@/bridge/bridgeClient');
    sendReady();
  });
}

function App() {
  // Init theme (applies .dark class, listens to OS changes)
  useTheme();
  return (
    <>
      <AppLayout />
      <KeyboardShortcutsDialog />
    </>
  );
}

export { App };

import { loadAnnotations, setupPersistence, setupOrphanCleanup } from './annotations';
import { useStoryboardStore } from './storyboard';

let persistenceUnsub: (() => void) | null = null;
let orphanUnsub: (() => void) | null = null;

function initAnnotations(): void {
  const storyboardSlug = useStoryboardStore.getState().activeSlug;
  if (!storyboardSlug) return;
  loadAnnotations(storyboardSlug);
  persistenceUnsub = setupPersistence(storyboardSlug);
  orphanUnsub = setupOrphanCleanup();
}

/**
 * Reinitialize annotations for a new document (after storyboard switch).
 * Cleans up previous subscriptions before setting up new ones.
 */
function reinitAnnotations(): void {
  if (persistenceUnsub) {
    persistenceUnsub();
    persistenceUnsub = null;
  }
  if (orphanUnsub) {
    orphanUnsub();
    orphanUnsub = null;
  }
  initAnnotations();
}

export { initAnnotations, reinitAnnotations };

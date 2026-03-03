/**
 * HMR Guard — saves the document to disk before Vite's HMR replaces modules.
 *
 * Uses the multi-storyboard /api/mockscene-storyboards/:slug endpoint.
 * navigator.sendBeacon is used instead of fetch because it reliably completes
 * even when the page is being torn down during HMR module replacement.
 *
 * The mockscenePersistencePlugin accepts text/plain for sendBeacon compatibility.
 */

import { useStoryboardStore } from '@/stores/storyboard';
import { useDocumentStore } from '@/stores/document';

if (import.meta.hot) {
  import.meta.hot.on('vite:beforeUpdate', () => {
    try {
      const slug = useStoryboardStore.getState().activeSlug;
      if (!slug) return;

      const doc = useDocumentStore.getState().document;
      const body = JSON.stringify(doc);
      const blob = new Blob([body], { type: 'text/plain' });
      const sent = navigator.sendBeacon(`/api/mockscene-storyboards/${slug}`, blob);
      if (sent) {
        console.log('[hmr-guard] Saved document before HMR update');
      } else {
        console.warn('[hmr-guard] sendBeacon failed, document may not be persisted');
      }
    } catch (err) {
      console.warn('[hmr-guard] Error saving document before HMR:', err);
    }
  });
}

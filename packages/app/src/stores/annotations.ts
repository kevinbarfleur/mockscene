import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import { useDocumentStore } from './document';
import type { AnnotationThread, MessageRole } from '@/types/annotations';

let idCounter = 0;

function generateId(prefix: string): string {
  idCounter++;
  return `${prefix}-${Date.now()}-${idCounter}`;
}

interface AnnotationsState {
  threads: Record<string, AnnotationThread>;

  // Actions
  createThread: (nodeId: string, firstMessage: string) => string;
  addMessage: (threadId: string, role: MessageRole, content: string) => void;
  resolveThread: (threadId: string) => void;
  reopenThread: (threadId: string) => void;
  deleteThread: (threadId: string) => void;

  // Bulk load (for persistence)
  loadThreads: (threads: Record<string, AnnotationThread>) => void;
}

const useAnnotationsStore = create<AnnotationsState>()(
  immer((set) => ({
    threads: {},

    createThread: (nodeId, firstMessage) => {
      const threadId = generateId('thread');
      const messageId = generateId('msg');
      const now = Date.now();

      set((state) => {
        state.threads[threadId] = {
          id: threadId,
          nodeId,
          status: 'open',
          messages: [
            {
              id: messageId,
              role: 'user',
              content: firstMessage,
              createdAt: now,
            },
          ],
          createdAt: now,
          updatedAt: now,
        };
      });

      return threadId;
    },

    addMessage: (threadId, role, content) =>
      set((state) => {
        const thread = state.threads[threadId];
        if (!thread) return;

        const messageId = generateId('msg');
        const now = Date.now();

        thread.messages.push({
          id: messageId,
          role,
          content,
          createdAt: now,
        });
        thread.updatedAt = now;
      }),

    resolveThread: (threadId) =>
      set((state) => {
        const thread = state.threads[threadId];
        if (!thread) return;
        thread.status = 'resolved';
        thread.updatedAt = Date.now();
      }),

    reopenThread: (threadId) =>
      set((state) => {
        const thread = state.threads[threadId];
        if (!thread) return;
        thread.status = 'open';
        thread.updatedAt = Date.now();
      }),

    deleteThread: (threadId) =>
      set((state) => {
        // eslint-disable-next-line @typescript-eslint/no-dynamic-delete -- Immer draft mutation
        delete state.threads[threadId];
      }),

    loadThreads: (threads) =>
      set((state) => {
        state.threads = threads;
      }),
  })),
);

// ─── Selectors ────────────────────────────────────────────

function getThreadsForNode(nodeId: string): AnnotationThread[] {
  const { threads } = useAnnotationsStore.getState();
  return Object.values(threads).filter((t) => t.nodeId === nodeId);
}

function getOpenThreads(): AnnotationThread[] {
  const { threads } = useAnnotationsStore.getState();
  return Object.values(threads).filter((t) => t.status === 'open');
}

function getOpenCountByNode(): Record<string, number> {
  const { threads } = useAnnotationsStore.getState();
  const counts: Record<string, number> = {};
  for (const thread of Object.values(threads)) {
    if (thread.status === 'open') {
      counts[thread.nodeId] = (counts[thread.nodeId] ?? 0) + 1;
    }
  }
  return counts;
}

// ─── Persistence ──────────────────────────────────────────

function storageKey(storyboardSlug: string): string {
  return `mockscene-annotations-${storyboardSlug}`;
}

function loadAnnotations(storyboardSlug: string): void {
  try {
    // Clear in-memory state first to avoid stale threads from previous storyboard
    useAnnotationsStore.getState().loadThreads({});

    const raw = localStorage.getItem(storageKey(storyboardSlug));
    if (!raw) return;
    const threads = JSON.parse(raw) as Record<string, AnnotationThread>;
    useAnnotationsStore.getState().loadThreads(threads);
  } catch {
    // Corrupted data — start fresh
  }
}

function setupPersistence(storyboardSlug: string): () => void {
  return useAnnotationsStore.subscribe((state) => {
    try {
      localStorage.setItem(storageKey(storyboardSlug), JSON.stringify(state.threads));
    } catch {
      // localStorage full or unavailable
    }
  });
}

// ─── Orphan Cleanup ───────────────────────────────────────

function setupOrphanCleanup(): () => void {
  return useDocumentStore.subscribe((state) => {
    const page = state.document.pages[state.activePageIndex];
    if (!page) return;

    const { threads, deleteThread } = useAnnotationsStore.getState();
    for (const thread of Object.values(threads)) {
      if (!page.nodes[thread.nodeId]) {
        deleteThread(thread.id);
      }
    }
  });
}

export {
  useAnnotationsStore,
  getThreadsForNode,
  getOpenThreads,
  getOpenCountByNode,
  loadAnnotations,
  setupPersistence,
  setupOrphanCleanup,
};

import { Effect, Data } from 'effect';
import type { MocksceneDocument } from '@/types/document';
import { useStoryboardStore } from './storyboard';
import type { StoryboardEntry } from './storyboard';
import { useDocumentStore, createDefaultDocument } from './document';
import { useHistoryStore } from './history';
import { useSelectionStore } from './selection';

const SAVE_DEBOUNCE_MS = 1_000;
const SAVE_DEDUP_MS = 500;

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let subscribed = false;
let switchInProgress = false;
let lastSaveTime = 0;

// ─── Typed Errors ────────────────────────────────────────

class PersistenceError extends Data.TaggedError('PersistenceError')<{
  readonly operation: string;
  readonly slug: string;
  readonly status?: number;
}> {}

// ─── Effect-based fetch helpers ──────────────────────────

function fetchJson<T>(url: string, slug: string, operation: string): Effect.Effect<T, PersistenceError> {
  return Effect.tryPromise({
    try: async () => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${String(res.status)}`);
      return (await res.json()) as T;
    },
    catch: () => new PersistenceError({ operation, slug }),
  });
}

function postJson(url: string, body: unknown, slug: string, operation: string): Effect.Effect<void, PersistenceError> {
  return Effect.tryPromise({
    try: async () => {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`HTTP ${String(res.status)}`);
    },
    catch: () => new PersistenceError({ operation, slug }),
  });
}

function postText(url: string, body: string, slug: string, operation: string): Effect.Effect<void, PersistenceError> {
  return Effect.tryPromise({
    try: async () => {
      const res = await fetch(url, { method: 'POST', body });
      if (!res.ok) throw new Error(`HTTP ${String(res.status)}`);
    },
    catch: () => new PersistenceError({ operation, slug }),
  });
}

function deleteRequest(url: string, slug: string, operation: string): Effect.Effect<void, PersistenceError> {
  return Effect.tryPromise({
    try: async () => {
      const res = await fetch(url, { method: 'DELETE' });
      if (!res.ok) throw new Error(`HTTP ${String(res.status)}`);
    },
    catch: () => new PersistenceError({ operation, slug }),
  });
}

// ─── Storyboard List ──────────────────────────────────────────

const loadStoryboardListEffect: Effect.Effect<StoryboardEntry[], never> =
  fetchJson<{ storyboards: StoryboardEntry[] }>('/api/mockscene-storyboards', '', 'loadStoryboardList').pipe(
    Effect.map((data) => {
      const storyboards = data.storyboards ?? [];
      useStoryboardStore.getState().setStoryboards(storyboards);
      return storyboards;
    }),
    Effect.catchAll(() => {
      console.warn('[persistence] Failed to load storyboard list');
      return Effect.succeed([] as StoryboardEntry[]);
    }),
  );

async function loadStoryboardList(): Promise<StoryboardEntry[]> {
  return Effect.runPromise(loadStoryboardListEffect);
}

// ─── Storyboard CRUD ──────────────────────────────────────────

function loadStoryboardEffect(slug: string): Effect.Effect<boolean, never> {
  return fetchJson<MocksceneDocument>(`/api/mockscene-storyboards/${slug}`, slug, 'loadStoryboard').pipe(
    Effect.flatMap((data) => {
      if (!data.id || !data.pages) return Effect.succeed(false);
      useDocumentStore.getState().replaceDocument(data);
      useStoryboardStore.getState().setActiveSlug(slug);
      console.log(`[persistence] Loaded storyboard: ${slug}`);
      return Effect.succeed(true);
    }),
    Effect.catchAll(() => {
      console.warn(`[persistence] Failed to load storyboard: ${slug}`);
      return Effect.succeed(false);
    }),
  );
}

async function loadStoryboard(slug: string): Promise<boolean> {
  return Effect.runPromise(loadStoryboardEffect(slug));
}

function saveStoryboardEffect(slug?: string): Effect.Effect<void, never> {
  const targetSlug = slug ?? useStoryboardStore.getState().activeSlug;
  if (!targetSlug) return Effect.void;

  const doc = useDocumentStore.getState().document;
  return postJson(`/api/mockscene-storyboards/${targetSlug}`, doc, targetSlug, 'saveStoryboard').pipe(
    Effect.catchAll((err) => {
      console.error(`[persistence] Save storyboard failed: ${err.slug} (${String(err.status ?? 'network')})`);
      return Effect.void;
    }),
  );
}

async function saveStoryboard(slug?: string): Promise<void> {
  return Effect.runPromise(saveStoryboardEffect(slug));
}

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50) || 'untitled';
}

function dedupeSlug(slug: string, existingSlugs: string[]): string {
  if (!existingSlugs.includes(slug)) return slug;
  let i = 2;
  while (existingSlugs.includes(`${slug}-${String(i)}`)) i++;
  return `${slug}-${String(i)}`;
}

function createStoryboardEffect(name?: string): Effect.Effect<string | null, never> {
  const storyboardName = name ?? 'Untitled';
  const slug = slugify(storyboardName);
  const existingSlugs = useStoryboardStore.getState().storyboards.map((b) => b.slug);
  const finalSlug = dedupeSlug(slug, existingSlugs);
  const doc = createDefaultDocument();
  doc.name = storyboardName;

  return postJson(`/api/mockscene-storyboards/${finalSlug}`, doc, finalSlug, 'createStoryboard').pipe(
    Effect.flatMap(() => loadStoryboardListEffect),
    Effect.map(() => {
      console.log(`[persistence] Created storyboard: ${finalSlug}`);
      return finalSlug as string | null;
    }),
    Effect.catchAll(() => {
      console.warn('[persistence] Failed to create storyboard');
      return Effect.succeed(null as string | null);
    }),
  );
}

async function createStoryboard(name?: string): Promise<string | null> {
  return Effect.runPromise(createStoryboardEffect(name));
}

function deleteStoryboardEffect(slug: string): Effect.Effect<boolean, never> {
  const activeSlug = useStoryboardStore.getState().activeSlug;
  if (slug === activeSlug) {
    console.warn('[persistence] Cannot delete the active storyboard');
    return Effect.succeed(false);
  }

  return deleteRequest(`/api/mockscene-storyboards/${slug}`, slug, 'deleteStoryboard').pipe(
    Effect.flatMap(() => loadStoryboardListEffect),
    Effect.map(() => {
      console.log(`[persistence] Deleted storyboard: ${slug}`);
      return true;
    }),
    Effect.catchAll(() => {
      console.warn(`[persistence] Failed to delete storyboard: ${slug}`);
      return Effect.succeed(false);
    }),
  );
}

async function deleteStoryboard(slug: string): Promise<boolean> {
  return Effect.runPromise(deleteStoryboardEffect(slug));
}

function renameStoryboardEffect(oldSlug: string, newName: string): Effect.Effect<string | null, never> {
  const newSlug = slugify(newName);

  if (newSlug === oldSlug) {
    return renameSameSlug(oldSlug, newName);
  }

  return renameDifferentSlug(oldSlug, newName, newSlug);
}

function renameSameSlug(slug: string, newName: string): Effect.Effect<string | null, never> {
  return fetchJson<MocksceneDocument>(`/api/mockscene-storyboards/${slug}`, slug, 'renameStoryboard').pipe(
    Effect.flatMap((doc) => {
      doc.name = newName;
      return postJson(`/api/mockscene-storyboards/${slug}`, doc, slug, 'renameStoryboard');
    }),
    Effect.tap(() => {
      if (useStoryboardStore.getState().activeSlug === slug) {
        useDocumentStore.getState().setDocumentName(newName);
      }
    }),
    Effect.flatMap(() => loadStoryboardListEffect),
    Effect.map(() => slug as string | null),
    Effect.catchAll(() => Effect.succeed(null as string | null)),
  );
}

function renameDifferentSlug(oldSlug: string, newName: string, newSlug: string): Effect.Effect<string | null, never> {
  const existingSlugs = useStoryboardStore.getState().storyboards.map((b) => b.slug);
  const otherSlugs = existingSlugs.filter((s) => s !== oldSlug);
  const finalSlug = dedupeSlug(newSlug, otherSlugs);

  return fetchJson<MocksceneDocument>(`/api/mockscene-storyboards/${oldSlug}`, oldSlug, 'renameStoryboard').pipe(
    Effect.map((doc) => {
      doc.name = newName;
      return doc;
    }),
    Effect.flatMap((doc) => postJson(`/api/mockscene-storyboards/${finalSlug}`, doc, finalSlug, 'renameStoryboard')),
    Effect.flatMap(() =>
      deleteRequest(`/api/mockscene-storyboards/${oldSlug}`, oldSlug, 'renameStoryboard').pipe(
        Effect.catchAll(() => {
          console.error(`[persistence] Rename delete failed: ${oldSlug}`);
          return Effect.void;
        }),
      ),
    ),
    Effect.tap(() => {
      if (useStoryboardStore.getState().activeSlug === oldSlug) {
        useStoryboardStore.getState().setActiveSlug(finalSlug);
        return postText('/api/mockscene-active', finalSlug, finalSlug, 'setActive').pipe(
          Effect.catchAll(() => Effect.void),
        );
      }
      return Effect.void;
    }),
    Effect.flatMap(() => loadStoryboardListEffect),
    Effect.map(() => {
      console.log(`[persistence] Renamed storyboard: ${oldSlug} → ${finalSlug}`);
      return finalSlug as string | null;
    }),
    Effect.catchAll(() => {
      console.warn('[persistence] Failed to rename storyboard');
      return Effect.succeed(null as string | null);
    }),
  );
}

async function renameStoryboard(oldSlug: string, newName: string): Promise<string | null> {
  return Effect.runPromise(renameStoryboardEffect(oldSlug, newName));
}

// ─── Storyboard Switch (Orchestrator) ─────────────────────────

function switchStoryboardEffect(slug: string): Effect.Effect<boolean, never> {
  if (switchInProgress) {
    console.warn('[persistence] switchStoryboard already in progress, ignoring');
    return Effect.succeed(false);
  }

  return Effect.gen(function* () {
    const { setSwitching } = useStoryboardStore.getState();
    const { setStoryboardSwitchLock } = yield* Effect.promise(
      () => import('@/bridge/bridgeClient'),
    );

    switchInProgress = true;
    setStoryboardSwitchLock(true);

    return yield* Effect.gen(function* () {
      yield* saveStoryboardEffect();

      setSwitching(true);

      useSelectionStore.getState().clearSelection();
      useHistoryStore.getState().clear();

      const loaded = yield* loadStoryboardEffect(slug);
      if (!loaded) return false;

      yield* postText('/api/mockscene-active', slug, slug, 'setActive').pipe(
        Effect.catchAll((err) => {
          console.error(`[persistence] Set active storyboard failed: ${slug} (${String(err.status ?? 'network')})`);
          return Effect.void;
        }),
      );

      const { reinitAnnotations } = yield* Effect.promise(
        () => import('./annotationsInit'),
      );
      reinitAnnotations();

      return true;
    }).pipe(
      Effect.ensuring(Effect.sync(() => {
        setSwitching(false);
        setStoryboardSwitchLock(false);
        switchInProgress = false;
      })),
    );
  });
}

async function switchStoryboard(slug: string): Promise<boolean> {
  return Effect.runPromise(switchStoryboardEffect(slug));
}

// ─── Active Storyboard Boot ───────────────────────────────────

function loadActiveStoryboardEffect(): Effect.Effect<boolean, never> {
  return fetchJson<{ slug: string | null }>('/api/mockscene-active', '', 'loadActiveStoryboard').pipe(
    Effect.flatMap((data) => {
      if (data.slug) return loadStoryboardEffect(data.slug);

      const storyboards = useStoryboardStore.getState().storyboards;
      if (storyboards.length > 0 && storyboards[0]) {
        const firstSlug = storyboards[0].slug;
        return loadStoryboardEffect(firstSlug).pipe(
          Effect.tap((loaded) => {
            if (loaded) {
              return postText('/api/mockscene-active', firstSlug, firstSlug, 'setActive').pipe(
                Effect.catchAll(() => Effect.void),
              );
            }
            return Effect.void;
          }),
        );
      }

      return Effect.succeed(false);
    }),
    Effect.catchAll(() => Effect.succeed(false)),
  );
}

async function loadActiveStoryboard(): Promise<boolean> {
  return Effect.runPromise(loadActiveStoryboardEffect());
}

function bootstrapFirstStoryboardEffect(): Effect.Effect<void, never> {
  return Effect.gen(function* () {
    const { seedDevData } = yield* Effect.promise(() => import('./document'));
    seedDevData();
    useStoryboardStore.getState().setActiveSlug('untitled');
    yield* saveStoryboardEffect('untitled');
    yield* loadStoryboardListEffect;
    yield* postText('/api/mockscene-active', 'untitled', 'untitled', 'setActive').pipe(
      Effect.catchAll(() => Effect.void),
    );
  });
}

async function bootstrapFirstStoryboard(): Promise<void> {
  return Effect.runPromise(bootstrapFirstStoryboardEffect());
}

// ─── Save Helpers ────────────────────────────────────────

async function saveToDisk(): Promise<void> {
  const { setIsSaving, setLastSaved } = useStoryboardStore.getState();
  setIsSaving(true);
  try {
    await saveStoryboard();
    setLastSaved(Date.now());
  } finally {
    setIsSaving(false);
  }
}

function scheduleSave(): void {
  if (Date.now() - lastSaveTime < SAVE_DEDUP_MS) return;

  if (saveTimer !== null) {
    clearTimeout(saveTimer);
  }
  saveTimer = setTimeout(() => {
    saveTimer = null;
    void saveToDisk();
  }, SAVE_DEBOUNCE_MS);
}

async function saveNow(): Promise<void> {
  if (useStoryboardStore.getState().switching) return;
  if (saveTimer !== null) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  await saveToDisk();
  lastSaveTime = Date.now();
}

function isStoryboardSwitching(): boolean {
  return useStoryboardStore.getState().switching;
}

function startAutoSave(): void {
  if (subscribed) return;
  subscribed = true;

  useDocumentStore.subscribe(() => {
    if (useStoryboardStore.getState().switching) return;
    scheduleSave();
  });

  console.log('[persistence] Auto-save enabled');
}

export {
  loadStoryboardList,
  loadStoryboard,
  saveStoryboard,
  createStoryboard,
  deleteStoryboard,
  renameStoryboard,
  switchStoryboard,
  loadActiveStoryboard,
  bootstrapFirstStoryboard,
  isStoryboardSwitching,
  saveToDisk,
  saveNow,
  startAutoSave,
};

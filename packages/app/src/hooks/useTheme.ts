import { useCallback, useEffect, useSyncExternalStore } from 'react';

const THEME_MODES = ['light', 'dark', 'system'] as const;
type ThemeMode = (typeof THEME_MODES)[number];

const STORAGE_KEY = 'mockscene-theme';

let currentMode: ThemeMode = 'system';
const listeners = new Set<() => void>();

function notify() {
  for (const l of listeners) l();
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

function getSnapshot(): ThemeMode {
  return currentMode;
}

function resolveEffective(mode: ThemeMode): 'light' | 'dark' {
  if (mode !== 'system') return mode;
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

function applyTheme(mode: ThemeMode) {
  const effective = resolveEffective(mode);
  document.documentElement.classList.toggle('dark', effective === 'dark');
}

function setMode(mode: ThemeMode) {
  currentMode = mode;
  localStorage.setItem(STORAGE_KEY, mode);
  applyTheme(mode);
  notify();
}

// Init from localStorage on module load
{
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored && THEME_MODES.includes(stored as ThemeMode)) {
    currentMode = stored as ThemeMode;
  }
  applyTheme(currentMode);
}

function useTheme() {
  const mode = useSyncExternalStore(subscribe, getSnapshot);

  // Listen for OS theme changes when in system mode
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => {
      if (currentMode === 'system') {
        applyTheme('system');
      }
    };
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const cycleTheme = useCallback(() => {
    const idx = THEME_MODES.indexOf(currentMode);
    const next = THEME_MODES[(idx + 1) % THEME_MODES.length];
    if (next !== undefined) {
      setMode(next);
    }
  }, []);

  return { mode, setMode, cycleTheme } as const;
}

export { useTheme };
export type { ThemeMode };

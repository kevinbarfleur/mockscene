import { create } from 'zustand';

const VIEW_MODES = ['canvas', 'flow'] as const;
type ViewMode = (typeof VIEW_MODES)[number];

interface ViewModeState {
  mode: ViewMode;
  previewSceneId: string | null;
  setMode: (mode: ViewMode) => void;
  setPreviewSceneId: (id: string | null) => void;
}

const useViewModeStore = create<ViewModeState>()((set) => ({
  mode: 'canvas',
  previewSceneId: null,
  setMode: (mode) => set({ mode, previewSceneId: null }),
  setPreviewSceneId: (id) => set({ previewSceneId: id }),
}));

export { useViewModeStore, VIEW_MODES };
export type { ViewMode };

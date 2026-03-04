import { create } from 'zustand';

const VIEW_MODES = ['canvas', 'flow'] as const;
type ViewMode = (typeof VIEW_MODES)[number];

interface ViewModeState {
  mode: ViewMode;
  previewSceneId: string | null;
  /** Callback registered by FlowView to trigger ReactFlow's fitView. */
  flowFitView: (() => void) | null;
  setMode: (mode: ViewMode) => void;
  setPreviewSceneId: (id: string | null) => void;
  setFlowFitView: (fn: (() => void) | null) => void;
}

const useViewModeStore = create<ViewModeState>()((set) => ({
  mode: 'canvas',
  previewSceneId: null,
  flowFitView: null,
  setMode: (mode) => set({ mode, previewSceneId: null }),
  setPreviewSceneId: (id) => set({ previewSceneId: id }),
  setFlowFitView: (fn) => set({ flowFitView: fn }),
}));

export { useViewModeStore, VIEW_MODES };
export type { ViewMode };

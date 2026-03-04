import { create } from 'zustand';

interface StoryboardEntry {
  slug: string;
  name: string;
}

interface StoryboardState {
  storyboards: StoryboardEntry[];
  activeSlug: string | null;
  switching: boolean;
  isSaving: boolean;
  lastSaved: number | null;

  setStoryboards: (storyboards: StoryboardEntry[]) => void;
  setActiveSlug: (slug: string | null) => void;
  setSwitching: (v: boolean) => void;
  setIsSaving: (v: boolean) => void;
  setLastSaved: (t: number) => void;
}

const useStoryboardStore = create<StoryboardState>()((set) => ({
  storyboards: [],
  activeSlug: null,
  switching: false,
  isSaving: false,
  lastSaved: null,

  setStoryboards: (storyboards) => set({ storyboards }),
  setActiveSlug: (slug) => set({ activeSlug: slug }),
  setSwitching: (v) => set({ switching: v }),
  setIsSaving: (v) => set({ isSaving: v }),
  setLastSaved: (t) => set({ lastSaved: t }),
}));

export { useStoryboardStore };
export type { StoryboardEntry, StoryboardState };

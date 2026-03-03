import { create } from 'zustand';

interface StoryboardEntry {
  slug: string;
  name: string;
}

interface StoryboardState {
  storyboards: StoryboardEntry[];
  activeSlug: string | null;
  switching: boolean;

  setStoryboards: (storyboards: StoryboardEntry[]) => void;
  setActiveSlug: (slug: string | null) => void;
  setSwitching: (v: boolean) => void;
}

const useStoryboardStore = create<StoryboardState>()((set) => ({
  storyboards: [],
  activeSlug: null,
  switching: false,

  setStoryboards: (storyboards) => set({ storyboards }),
  setActiveSlug: (slug) => set({ activeSlug: slug }),
  setSwitching: (v) => set({ switching: v }),
}));

export { useStoryboardStore };
export type { StoryboardEntry, StoryboardState };

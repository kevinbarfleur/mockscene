import { create } from 'zustand';

interface SelectionState {
  selectedIds: Set<string>;
  select: (id: string) => void;
  toggle: (id: string) => void;
  selectMany: (ids: string[]) => void;
  clearSelection: () => void;
}

const useSelectionStore = create<SelectionState>()((set) => ({
  selectedIds: new Set<string>(),

  select: (id) =>
    set(() => ({
      selectedIds: new Set([id]),
    })),

  toggle: (id) =>
    set((state) => {
      const next = new Set(state.selectedIds);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return { selectedIds: next };
    }),

  selectMany: (ids) =>
    set(() => ({
      selectedIds: new Set(ids),
    })),

  clearSelection: () =>
    set(() => ({
      selectedIds: new Set<string>(),
    })),
}));

export { useSelectionStore };

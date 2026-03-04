import { create } from 'zustand';

interface ShortcutsDialogState {
  open: boolean;
  toggle: () => void;
  close: () => void;
}

const useShortcutsDialogStore = create<ShortcutsDialogState>((set) => ({
  open: false,
  toggle: () => set((s) => ({ open: !s.open })),
  close: () => set({ open: false }),
}));

export { useShortcutsDialogStore };

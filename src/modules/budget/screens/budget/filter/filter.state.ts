import { create } from 'zustand';

import { createMoneyAppSelectors } from '@/utils/zustand_selectors';

type BudgetFilterSection = 'categories' | 'group' | null;

interface BudgetFilterSheetStateShape {
  visible: boolean;
  openSection: BudgetFilterSection;
}

type BudgetFilterSheetState = BudgetFilterSheetStateShape & {
  open: () => void;
  close: () => void;
  toggleSection: (target: BudgetFilterSection) => void;
  reset: () => void;
};

const INITIAL_STATE: BudgetFilterSheetStateShape = {
  visible: false,
  openSection: null,
};

export const useBudgetFilterSheetState = createMoneyAppSelectors(
  create<BudgetFilterSheetState>((set) => ({
    ...INITIAL_STATE,
    open: () => set({ visible: true }),
    close: () => set(INITIAL_STATE),
    toggleSection: (target) =>
      set((state) => ({ openSection: state.openSection === target ? null : target })),
    reset: () => set(INITIAL_STATE),
  })),
);

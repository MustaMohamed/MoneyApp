import { create } from 'zustand';

import { createMoneyAppSelectors } from '@/utils/zustand_selectors';

type BudgetFilterSection = 'categories' | 'group';

interface BudgetFilterSheetStateShape {
  visible: boolean;
  openSection: BudgetFilterSection | undefined;
}

type BudgetFilterSheetState = BudgetFilterSheetStateShape & {
  open: () => void;
  close: () => void;
  toggleSection: (target: BudgetFilterSection) => void;
  reset: () => void;
};

const INITIAL_STATE: BudgetFilterSheetStateShape = {
  visible: false,
  openSection: undefined,
};

export const useBudgetFilterSheetState = createMoneyAppSelectors(
  create<BudgetFilterSheetState>((set) => ({
    ...INITIAL_STATE,
    open: () => set({ visible: true }),
    close: () => set(INITIAL_STATE),
    toggleSection: (target) =>
      set((state) => ({ openSection: state.openSection === target ? undefined : target })),
    reset: () => set(INITIAL_STATE),
  })),
);

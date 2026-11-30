import { create } from 'zustand';

import { currentYearMonth } from '@/modules/budget/repositories/budget.repository';
import type { RemoveBudgetTarget } from '@/modules/budget/screens/budget/category_detail/remove_budget_dialog.helpers';
import { createMoneyAppSelectors } from '@/utils/zustand_selectors';

interface CategoryDetailStateShape {
  month: string;
  removeOpen: boolean;
  // No close clears it, so the dialog keeps its title and body through the close animation.
  removeTarget: RemoveBudgetTarget | undefined;
  removeBusy: boolean;
  removeFailed: boolean;
}

type CategoryDetailState = CategoryDetailStateShape & {
  setMonth: (month: string) => void;
  openRemove: (target: RemoveBudgetTarget) => void;
  cancelRemove: () => void;
  beginRemove: () => void;
  failRemove: () => void;
  succeedRemove: () => void;
  reset: () => void;
};

function initialState(): CategoryDetailStateShape {
  return {
    month: currentYearMonth(),
    removeOpen: false,
    removeTarget: undefined,
    removeBusy: false,
    removeFailed: false,
  };
}

// One Remove slot, not keyed (MA-329 Decisions): the busy dialog blocks Back and the overlay, so no other detail acts on it mid-write.
export const useCategoryDetailState = createMoneyAppSelectors(
  create<CategoryDetailState>((set, get) => ({
    ...initialState(),
    setMonth: (month) => set({ month }),
    openRemove: (target) => {
      if (get().removeBusy) return;
      set({ removeTarget: target, removeOpen: true, removeFailed: false });
    },
    cancelRemove: () => {
      if (get().removeBusy) return;
      set({ removeOpen: false, removeFailed: false });
    },
    beginRemove: () => set({ removeBusy: true, removeFailed: false }),
    failRemove: () => set({ removeBusy: false, removeFailed: true }),
    succeedRemove: () => set({ removeBusy: false, removeOpen: false }),
    reset: () => set(initialState()),
  })),
);

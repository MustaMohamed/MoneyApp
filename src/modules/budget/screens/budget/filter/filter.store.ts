import { create } from 'zustand';

import type { BudgetStateKey } from '@/modules/budget/screens/budget/budget_categories.types';
import { createMoneyAppSelectors } from '@/utils/zustand_selectors';

export interface BudgetFilter {
  /** `undefined` is All. */
  stateChip: BudgetStateKey | undefined;
  searchQuery: string;
}

type BudgetFilterStore = BudgetFilter & {
  setStateChip: (chip: BudgetStateKey | undefined) => void;
  setSearchQuery: (query: string) => void;
  resetFilters: () => void;
};

const INITIAL_STATE: BudgetFilter = {
  stateChip: undefined,
  searchQuery: '',
};

export const useBudgetFilterStore = createMoneyAppSelectors(
  create<BudgetFilterStore>((set) => ({
    ...INITIAL_STATE,
    setStateChip: (chip) => set({ stateChip: chip }),
    setSearchQuery: (query) => set({ searchQuery: query }),
    resetFilters: () => set(INITIAL_STATE),
  })),
);

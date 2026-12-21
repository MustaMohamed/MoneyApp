import { create } from 'zustand';

import type { BudgetGroup } from '@/constants/enums';
import type { BudgetStateKey } from '@/modules/budget/screens/budget/budget_categories.types';
import { toggleValue } from '@/modules/transactions/utils/filter_selection';
import { createMoneyAppSelectors } from '@/utils/zustand_selectors';

export const BUDGET_NOT_GROUPED = 'notGrouped';

export type BudgetGroupFilter = BudgetGroup | typeof BUDGET_NOT_GROUPED;

export interface BudgetFilter {
  /** `undefined` is All. */
  stateChip: BudgetStateKey | undefined;
  searchQuery: string;
}

export interface BudgetSheetFilters {
  categoryIds: string[];
  groups: BudgetGroupFilter[];
}

export const EMPTY_BUDGET_SHEET_FILTERS: BudgetSheetFilters = { categoryIds: [], groups: [] };

interface BudgetFilterShape extends BudgetFilter {
  sheet: BudgetSheetFilters;
  draft: BudgetSheetFilters;
}

type BudgetFilterStore = BudgetFilterShape & {
  setStateChip: (chip: BudgetStateKey | undefined) => void;
  setSearchQuery: (query: string) => void;
  seedDraft: () => void;
  resetDraft: () => void;
  toggleDraftCategoryId: (id: string) => void;
  toggleDraftGroup: (group: BudgetGroupFilter) => void;
  applyDraft: () => void;
  resetFilters: () => void;
};

const INITIAL_STATE: BudgetFilterShape = {
  stateChip: undefined,
  searchQuery: '',
  sheet: EMPTY_BUDGET_SHEET_FILTERS,
  draft: EMPTY_BUDGET_SHEET_FILTERS,
};

export const useBudgetFilterStore = createMoneyAppSelectors(
  create<BudgetFilterStore>((set) => ({
    ...INITIAL_STATE,
    setStateChip: (chip) => set({ stateChip: chip }),
    setSearchQuery: (query) => set({ searchQuery: query }),
    seedDraft: () => set((state) => ({ draft: state.sheet })),
    resetDraft: () => set({ draft: EMPTY_BUDGET_SHEET_FILTERS }),
    toggleDraftCategoryId: (id) =>
      set((state) => ({
        draft: { ...state.draft, categoryIds: toggleValue(state.draft.categoryIds, id) },
      })),
    toggleDraftGroup: (group) =>
      set((state) => ({
        draft: { ...state.draft, groups: toggleValue(state.draft.groups, group) },
      })),
    applyDraft: () => set((state) => ({ sheet: state.draft })),
    resetFilters: () => set(INITIAL_STATE),
  })),
);

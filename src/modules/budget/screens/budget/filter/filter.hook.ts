import { useCallback, useEffect, useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';

import type { ChipRowModel } from '@/components/ui/chip_row.helpers';
import { resolveMonthLifecycle } from '@/modules/budget/screens/budget/budget.helpers';
import type { CategoryBudgetRowVM } from '@/modules/budget/screens/budget/budget_categories.types';
import {
  type BudgetSectionHeader,
  buildBudgetSectionHeader,
  buildBudgetStateChips,
  filterBudgetRows,
  isBudgetFilterOn,
  pruneBudgetStateChip,
  toggleBudgetStateChip,
} from '@/modules/budget/screens/budget/filter/filter.helpers';
import { useBudgetFilterStore } from '@/modules/budget/screens/budget/filter/filter.store';
import { useDebouncedSearch } from '@/utils/use_debounced_value.hook';

export interface BudgetFilterInput {
  rows: CategoryBudgetRowVM[];
  selectedMonth: string;
  today: string;
  unfilteredTitle: string;
}

export interface BudgetFilterView {
  stateChips: ChipRowModel[];
  searchQuery: string;
  shownRows: CategoryBudgetRowVM[];
  sectionHeader: BudgetSectionHeader;
  /** `undefined` is All. */
  toggleStateChip: (id: string | undefined) => void;
  setSearchQuery: (query: string) => void;
  resetFilters: () => void;
}

/** The Budgets lens's state chips and search over its rows, which drops a chip the month's lifecycle lacks. */
export function useBudgetFilter({
  rows,
  selectedMonth,
  today,
  unfilteredTitle,
}: BudgetFilterInput): BudgetFilterView {
  const { stateChip, searchQuery } = useBudgetFilterStore(
    useShallow((s) => ({ stateChip: s.stateChip, searchQuery: s.searchQuery })),
  );
  const debouncedSearch = useDebouncedSearch(searchQuery, 300);
  const lifecycle = resolveMonthLifecycle(selectedMonth, today.slice(0, 7));
  const effectiveChip = pruneBudgetStateChip(stateChip, lifecycle);
  useEffect(() => {
    // Prunes the store's current chip, never this render's, so a press that landed first survives.
    const { stateChip: current, setStateChip } = useBudgetFilterStore.getState();
    const pruned = pruneBudgetStateChip(current, lifecycle);
    if (pruned !== current) setStateChip(pruned);
  }, [lifecycle, stateChip]);
  const stateChips = useMemo(
    () => buildBudgetStateChips(lifecycle, effectiveChip),
    [effectiveChip, lifecycle],
  );
  const shownRows = useMemo(
    () => filterBudgetRows(rows, { stateChip: effectiveChip, searchQuery: debouncedSearch }),
    [debouncedSearch, effectiveChip, rows],
  );
  const sectionHeader = useMemo(
    () =>
      buildBudgetSectionHeader({
        unfilteredTitle,
        totalCount: rows.length,
        shownRows,
        filterOn: isBudgetFilterOn({ stateChip: effectiveChip, searchQuery: debouncedSearch }),
      }),
    [debouncedSearch, effectiveChip, rows.length, shownRows, unfilteredTitle],
  );
  const toggleStateChip = useCallback(
    (id: string | undefined) => {
      const { stateChip: current, setStateChip } = useBudgetFilterStore.getState();
      setStateChip(toggleBudgetStateChip(current, id, lifecycle));
    },
    [lifecycle],
  );
  const { setSearchQuery, resetFilters } = useBudgetFilterStore.getState();

  return {
    stateChips,
    searchQuery,
    shownRows,
    sectionHeader,
    toggleStateChip,
    setSearchQuery,
    resetFilters,
  };
}

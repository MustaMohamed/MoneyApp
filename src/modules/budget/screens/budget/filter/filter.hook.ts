import { useCallback, useEffect, useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';

import type { ChipRowModel } from '@/components/ui/chip_row.helpers';
import { Strings } from '@/constants/strings';
import type { BudgetMonthGroupMap } from '@/modules/budget/entities/budget.entity';
import { resolveMonthLifecycle } from '@/modules/budget/screens/budget/budget.helpers';
import type { CategoryBudgetRowVM } from '@/modules/budget/screens/budget/budget_categories.types';
import {
  type BudgetSectionHeader,
  budgetSheetFiltersEqual,
  buildBudgetSectionHeader,
  buildBudgetStateChips,
  countBudgetSheetFilters,
  filterBudgetRows,
  formatBudgetGroupSummary,
  isBudgetFilterOn,
  listBudgetFilterCategories,
  pruneBudgetStateChip,
  toggleBudgetStateChip,
} from '@/modules/budget/screens/budget/filter/filter.helpers';
import { useBudgetFilterSheetState } from '@/modules/budget/screens/budget/filter/filter.state';
import { useBudgetFilterStore } from '@/modules/budget/screens/budget/filter/filter.store';
import { useCategoryStore } from '@/modules/categories/store/category.store';
import { formatSelectionSummary } from '@/modules/transactions/utils/filter_selection';
import { useDebouncedSearch } from '@/utils/use_debounced_value.hook';

export interface BudgetFilterInput {
  rows: CategoryBudgetRowVM[];
  /** The month's group per category; one it lacks is not grouped. */
  groupByCategoryId: BudgetMonthGroupMap;
  selectedMonth: string;
  today: string;
  unfilteredTitle: string;
}

export interface BudgetFilterView {
  stateChips: ChipRowModel[];
  searchQuery: string;
  shownRows: CategoryBudgetRowVM[];
  sectionHeader: BudgetSectionHeader;
  activeFilterCount: number;
  /** `undefined` is All. */
  toggleStateChip: (id: string | undefined) => void;
  setSearchQuery: (query: string) => void;
  resetFilters: () => void;
  openFilter: () => void;
}

// Seeds the draft first, so picks abandoned by a close never show on the next open.
function openFilter(): void {
  useBudgetFilterStore.getState().seedDraft();
  useBudgetFilterSheetState.getState().open();
}

/** The Budgets lens's state chips, search and sheet filters over its rows, which drops a chip the month's lifecycle lacks. */
export function useBudgetFilter({
  rows,
  groupByCategoryId,
  selectedMonth,
  today,
  unfilteredTitle,
}: BudgetFilterInput): BudgetFilterView {
  const { stateChip, searchQuery, sheet } = useBudgetFilterStore(
    useShallow((s) => ({ stateChip: s.stateChip, searchQuery: s.searchQuery, sheet: s.sheet })),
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
    () =>
      filterBudgetRows(
        rows,
        { stateChip: effectiveChip, searchQuery: debouncedSearch },
        { filters: sheet, groupByCategoryId },
      ),
    [debouncedSearch, effectiveChip, groupByCategoryId, rows, sheet],
  );
  const activeFilterCount = countBudgetSheetFilters(sheet);
  const sectionHeader = useMemo(
    () =>
      buildBudgetSectionHeader({
        unfilteredTitle,
        totalCount: rows.length,
        shownRows,
        filterOn:
          activeFilterCount > 0 ||
          isBudgetFilterOn({ stateChip: effectiveChip, searchQuery: debouncedSearch }),
      }),
    [activeFilterCount, debouncedSearch, effectiveChip, rows.length, shownRows, unfilteredTitle],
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
    activeFilterCount,
    toggleStateChip,
    setSearchQuery,
    resetFilters,
    openFilter,
  };
}

export function useBudgetFilterSheet({ rows }: { rows: readonly CategoryBudgetRowVM[] }) {
  const { visible, openSection } = useBudgetFilterSheetState(
    useShallow((s) => ({ visible: s.visible, openSection: s.openSection })),
  );
  const { sheet, draft } = useBudgetFilterStore(
    useShallow((s) => ({ sheet: s.sheet, draft: s.draft })),
  );
  const { close, toggleSection } = useBudgetFilterSheetState.getState();
  const { resetDraft, toggleDraftCategoryId, toggleDraftGroup, applyDraft } =
    useBudgetFilterStore.getState();
  const categories = listBudgetFilterCategories(useCategoryStore.useState.categories(), rows, [
    ...sheet.categoryIds,
    ...draft.categoryIds,
  ]);
  const categorySummary = formatSelectionSummary(
    categories
      .filter((category) => draft.categoryIds.includes(category.id))
      .map((category) => category.name),
    Strings.filterSummaryCategoriesEmpty,
  );
  const draftCount = countBudgetSheetFilters(draft);
  const canApply = !budgetSheetFiltersEqual(draft, sheet);

  return {
    state: {
      visible,
      openSection,
      draft,
      draftCount,
      canApply,
      canReset: draftCount > 0,
      categories,
      categorySummary,
      groupSummary: formatBudgetGroupSummary(draft.groups),
    },
    close,
    toggleSection,
    resetDraft,
    toggleCategoryId: toggleDraftCategoryId,
    toggleGroup: toggleDraftGroup,
    applyDraft: () => {
      if (!canApply) return;
      applyDraft();
      close();
    },
  };
}

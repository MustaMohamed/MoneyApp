import { act, renderHook } from '@testing-library/react-native';

import { BudgetGroup, CategoryType } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import type { Budget } from '@/modules/budget/entities/budget.entity';
import {
  buildCategoryBudgetRows,
  resolveMonthLifecycle,
} from '@/modules/budget/screens/budget/budget.helpers';
import type { CategoryBudgetRowVM } from '@/modules/budget/screens/budget/budget_categories.types';
import {
  buildBudgetSectionHeader,
  buildBudgetStateChips,
} from '@/modules/budget/screens/budget/filter/filter.helpers';
import {
  type BudgetFilterInput,
  useBudgetFilter,
} from '@/modules/budget/screens/budget/filter/filter.hook';
import { useBudgetFilterSheetState } from '@/modules/budget/screens/budget/filter/filter.state';
import {
  BUDGET_NOT_GROUPED,
  useBudgetFilterStore,
} from '@/modules/budget/screens/budget/filter/filter.store';
import type { Category } from '@/modules/categories/entities/category.entity';

const NOW = '2026-01-01T00:00:00.000Z';
const MONTH = '2026-11';
const TODAY = '2026-11-14';
const NEXT_MONTH_DAY = '2026-12-01';
const UNFILTERED_TITLE = 'All four categories';
const LIMIT = 1000;

interface Entry {
  id: string;
  name: string;
  budget: string;
  spent: number;
}

// Limit 1,000: 799.99 is On track, 800 and 1,000 are Watch, 1,000.01 is Over.
const WORKED: Entry[] = [
  { id: 'food', name: 'Food & Dining', budget: 'Groceries', spent: 799.99 },
  { id: 'transport', name: 'Transport', budget: 'Fuel', spent: 800 },
  { id: 'health', name: 'Health', budget: 'Running Gear', spent: 1000 },
  { id: 'leisure', name: 'Leisure', budget: 'Outings', spent: 1000.01 },
];

function category(id: string, name: string): Category {
  return {
    id,
    name,
    type: CategoryType.Expense,
    icon: 'tag',
    color: '#caa445',
    is_default: 0,
    sort_order: 0,
    budget_group: null,
    created_at: NOW,
    updated_at: NOW,
  };
}

function budget(categoryId: string, name: string): Budget {
  return {
    id: `b-${categoryId}`,
    category_id: categoryId,
    name,
    limit_amount: LIMIT,
    effective_from: MONTH,
    created_at: NOW,
    updated_at: NOW,
  };
}

function rowsFor(entries: Entry[]): CategoryBudgetRowVM[] {
  const spendByMonth: Record<string, Record<string, number>> = {};
  const spendByBudgetId: Record<string, number> = {};
  for (const entry of entries) {
    spendByMonth[entry.id] = { [MONTH]: entry.spent };
    spendByBudgetId[`b-${entry.id}`] = entry.spent;
  }
  return buildCategoryBudgetRows({
    categories: entries.map((entry) => category(entry.id, entry.name)),
    budgets: entries.map((entry) => budget(entry.id, entry.budget)),
    spendByMonth,
    spendByBudgetId,
    yearMonth: MONTH,
    currentMonth: TODAY.slice(0, 7),
  }).rows;
}

const ROWS = rowsFor(WORKED);

function renderFilter(initial: Partial<BudgetFilterInput> = {}) {
  return renderHook((props: BudgetFilterInput) => useBudgetFilter(props), {
    initialProps: {
      rows: ROWS,
      selectedMonth: MONTH,
      today: TODAY,
      unfilteredTitle: UNFILTERED_TITLE,
      groupByCategoryId: {},
      ...initial,
    },
  });
}

beforeEach(() => {
  useBudgetFilterStore.getState().resetFilters();
  useBudgetFilterSheetState.getState().reset();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('useBudgetFilter', () => {
  it('drops Watch from the store and lights All when the day makes the open month past', async () => {
    useBudgetFilterStore.getState().setStateChip('watch');
    const { result, rerender } = await renderFilter();
    expect(result.current.stateChips).toEqual(
      buildBudgetStateChips(resolveMonthLifecycle(MONTH, TODAY.slice(0, 7)), 'watch'),
    );

    await rerender({
      rows: ROWS,
      selectedMonth: MONTH,
      today: NEXT_MONTH_DAY,
      unfilteredTitle: UNFILTERED_TITLE,
      groupByCategoryId: {},
    });

    expect(result.current.stateChips).toEqual(
      buildBudgetStateChips(resolveMonthLifecycle(MONTH, NEXT_MONTH_DAY.slice(0, 7)), undefined),
    );
    expect(useBudgetFilterStore.getState().stateChip).toBeUndefined();
    expect(result.current.shownRows).toEqual(ROWS);
  });

  it('narrows by chip at once and by search after the debounce, and resets to every row', async () => {
    jest.useFakeTimers();
    const { result } = await renderFilter();
    expect(result.current.shownRows).toEqual(ROWS);
    expect(result.current.sectionHeader).toEqual(
      buildBudgetSectionHeader({
        unfilteredTitle: UNFILTERED_TITLE,
        totalCount: ROWS.length,
        shownRows: ROWS,
        filterOn: false,
      }),
    );

    await act(() => result.current.toggleStateChip('watch'));
    expect(useBudgetFilterStore.getState().stateChip).toBe('watch');
    expect(result.current.shownRows.map((row) => row.categoryId)).toEqual(['transport', 'health']);

    await act(() => result.current.setSearchQuery('fuel'));
    expect(result.current.searchQuery).toBe('fuel');
    expect(result.current.shownRows.map((row) => row.categoryId)).toEqual(['transport', 'health']);

    await act(() => jest.advanceTimersByTime(300));
    const narrowed = result.current.shownRows;
    expect(narrowed.map((row) => row.categoryId)).toEqual(['transport']);
    expect(result.current.sectionHeader).toEqual(
      buildBudgetSectionHeader({
        unfilteredTitle: UNFILTERED_TITLE,
        totalCount: ROWS.length,
        shownRows: narrowed,
        filterOn: true,
      }),
    );

    await act(() => result.current.resetFilters());
    expect(useBudgetFilterStore.getState().stateChip).toBeUndefined();
    expect(result.current.searchQuery).toBe('');
    expect(result.current.shownRows).toEqual(ROWS);
  });
});

describe("useBudgetFilter with the sheet's filters (MA-353)", () => {
  // Leisure has no group for the month.
  const GROUPS = {
    food: BudgetGroup.Need,
    transport: BudgetGroup.Need,
    health: BudgetGroup.Want,
  };

  it('keeps the picked group, reads shown of total in the header and counts one section', async () => {
    useBudgetFilterStore.setState({ sheet: { categoryIds: [], groups: [BudgetGroup.Need] } });
    const { result } = await renderFilter({ groupByCategoryId: GROUPS });

    expect(result.current.shownRows.map((row) => row.categoryId)).toEqual(['food', 'transport']);
    expect(result.current.sectionHeader.title).toBe(Strings.budgetFilteredCategoryCountLabel(2, 4));
    expect(result.current.sectionHeader).toEqual(
      buildBudgetSectionHeader({
        unfilteredTitle: UNFILTERED_TITLE,
        totalCount: ROWS.length,
        shownRows: ROWS.slice(0, 2),
        filterOn: true,
      }),
    );
    expect(result.current.activeFilterCount).toBe(1);
  });

  it('keeps a row only when both sections match it and counts two sections', async () => {
    useBudgetFilterStore.setState({
      sheet: { categoryIds: ['food', 'leisure'], groups: [BUDGET_NOT_GROUPED] },
    });
    const { result } = await renderFilter({ groupByCategoryId: GROUPS });

    expect(result.current.shownRows.map((row) => row.categoryId)).toEqual(['leisure']);
    expect(result.current.sectionHeader.title).toBe(Strings.budgetFilteredCategoryCountLabel(1, 4));
    expect(result.current.activeFilterCount).toBe(2);
  });

  it('opens the sheet on the applied filters, not on an abandoned draft', async () => {
    const { toggleDraftCategoryId, applyDraft } = useBudgetFilterStore.getState();
    toggleDraftCategoryId('food');
    applyDraft();
    toggleDraftCategoryId('health');
    const { result } = await renderFilter();
    expect(useBudgetFilterStore.getState().draft.categoryIds).toEqual(['food', 'health']);
    expect(useBudgetFilterSheetState.getState().visible).toBe(false);

    await act(() => result.current.openFilter());

    const { draft, sheet } = useBudgetFilterStore.getState();
    expect(sheet).toEqual({ categoryIds: ['food'], groups: [] });
    expect(draft).toEqual(sheet);
    expect(useBudgetFilterSheetState.getState().visible).toBe(true);
  });
});

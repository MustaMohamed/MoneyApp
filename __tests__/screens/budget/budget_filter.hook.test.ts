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
  useBudgetFilterSheet,
} from '@/modules/budget/screens/budget/filter/filter.hook';
import { useBudgetFilterSheetState } from '@/modules/budget/screens/budget/filter/filter.state';
import {
  BUDGET_NOT_GROUPED,
  type BudgetSheetFilters,
  useBudgetFilterStore,
} from '@/modules/budget/screens/budget/filter/filter.store';
import type { Category } from '@/modules/categories/entities/category.entity';
import { useCategoryStore } from '@/modules/categories/store/category.store';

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

describe('useBudgetFilterSheet', () => {
  // Travel and Gifts have no row in the month; `gone` is a deleted category's id.
  const CATEGORIES = [
    category('food', 'Food & Dining'),
    category('travel', 'Travel'),
    category('transport', 'Transport'),
    category('health', 'Health'),
    category('gifts', 'Gifts'),
    category('leisure', 'Leisure'),
  ];
  const BUDGETED = ['food', 'transport', 'health', 'leisure'];

  function applySheet(sheet: BudgetSheetFilters) {
    useBudgetFilterStore.setState({ sheet });
    useBudgetFilterStore.getState().seedDraft();
    useBudgetFilterSheetState.getState().open();
  }

  function renderSheet(rows: readonly CategoryBudgetRowVM[] = ROWS) {
    return renderHook(
      (props: { rows: readonly CategoryBudgetRowVM[] }) => useBudgetFilterSheet(props),
      { initialProps: { rows } },
    );
  }

  beforeEach(() => {
    useCategoryStore.setState({ categories: CATEGORIES });
  });

  afterEach(() => {
    useCategoryStore.getState().reset();
  });

  it("lists the rows' categories and a held one, and drops a deleted one from list and summary", async () => {
    applySheet({ categoryIds: ['travel', 'gone'], groups: [] });
    const { result } = await renderSheet();

    expect(result.current.state.categories.map((item) => item.id)).toEqual([
      'food',
      'travel',
      'transport',
      'health',
      'leisure',
    ]);
    expect(result.current.state.categorySummary).toBe('Travel');
  });

  it('keeps an applied category the rows lack listed while the draft drops it', async () => {
    applySheet({ categoryIds: ['travel'], groups: [] });
    const { result } = await renderSheet();

    await act(() => result.current.toggleCategoryId('travel'));

    expect(result.current.state.draft.categoryIds).toEqual([]);
    expect(result.current.state.categories.map((item) => item.id)).toContain('travel');
  });

  it('counts a deleted held category in the draft while its summary reads as empty', async () => {
    applySheet({ categoryIds: ['gone'], groups: [] });
    const { result } = await renderSheet();

    expect(result.current.state.categories.map((item) => item.id)).toEqual(BUDGETED);
    expect(result.current.state.categorySummary).toBe(Strings.filterSummaryCategoriesEmpty);
    expect(result.current.state.draftCount).toBe(1);
    expect(result.current.state.canReset).toBe(true);
  });

  it('turns Apply off on a draft equal to the applied filters and Reset off on an empty one', async () => {
    applySheet({ categoryIds: ['food'], groups: [] });
    const { result } = await renderSheet();
    expect(result.current.state.canApply).toBe(false);
    expect(result.current.state.canReset).toBe(true);

    await act(() => result.current.toggleGroup(BudgetGroup.Need));
    expect(result.current.state.canApply).toBe(true);
    expect(result.current.state.draftCount).toBe(2);

    await act(() => result.current.resetDraft());
    expect(result.current.state.draftCount).toBe(0);
    expect(result.current.state.canReset).toBe(false);
    expect(result.current.state.canApply).toBe(true);
  });

  it('summarises no group as All groups, then the picked names in option order', async () => {
    const { result } = await renderSheet();
    expect(result.current.state.groupSummary).toBe(Strings.filterAllGroups);

    await act(() => result.current.toggleGroup(BudgetGroup.Want));
    expect(result.current.state.groupSummary).toBe('Want');

    await act(() => result.current.toggleGroup(BudgetGroup.Need));
    expect(result.current.state.groupSummary).toBe('Need, Want');

    await act(() => result.current.toggleGroup(BUDGET_NOT_GROUPED));
    expect(result.current.state.groupSummary).toBe('Need, Want +1');
  });

  it('publishes the draft and hides the sheet on Apply', async () => {
    applySheet({ categoryIds: [], groups: [] });
    const { result } = await renderSheet();
    await act(() => result.current.toggleCategoryId('food'));
    await act(() => result.current.toggleGroup(BUDGET_NOT_GROUPED));
    expect(result.current.state.visible).toBe(true);

    await act(() => result.current.applyDraft());

    expect(useBudgetFilterStore.getState().sheet).toEqual({
      categoryIds: ['food'],
      groups: [BUDGET_NOT_GROUPED],
    });
    expect(result.current.state.visible).toBe(false);
  });

  it('leaves the applied filters unchanged on a close without Apply', async () => {
    applySheet({ categoryIds: ['food'], groups: [] });
    const { result } = await renderSheet();
    await act(() => result.current.toggleCategoryId('health'));
    expect(result.current.state.draft.categoryIds).toEqual(['food', 'health']);

    await act(() => result.current.close());

    expect(result.current.state.visible).toBe(false);
    expect(useBudgetFilterStore.getState().sheet).toEqual({ categoryIds: ['food'], groups: [] });
  });

  it('fills Categories when the rows load under an open sheet', async () => {
    applySheet({ categoryIds: [], groups: [] });
    const { result, rerender } = await renderSheet([]);
    expect(result.current.state.categories).toEqual([]);

    await rerender({ rows: ROWS });

    expect(result.current.state.visible).toBe(true);
    expect(result.current.state.categories.map((item) => item.id)).toEqual(BUDGETED);
  });
});

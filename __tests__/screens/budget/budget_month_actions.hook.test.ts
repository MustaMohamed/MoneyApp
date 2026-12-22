import { act, renderHook } from '@testing-library/react-native';

import { BudgetGroup, CategoryType } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import type { Budget } from '@/modules/budget/entities/budget.entity';
import { useIncomeSheetState } from '@/modules/budget/screens/budget/components/income_sheet.state';
import {
  BUDGET_NOT_GROUPED,
  type BudgetGroupFilter,
  useBudgetFilterStore,
} from '@/modules/budget/screens/budget/filter/filter.store';
import {
  BUDGET_TAB_SHEET_OWNER,
  useSetBudgetSheetState,
} from '@/modules/budget/store/set_budget_sheet.state';
import type { Category } from '@/modules/categories/entities/category.entity';
import { attachMockSelectorStore } from '@/test_helpers/mock_zustand_selectors';

const mockToast = { show: jest.fn() };
jest.mock('@/components/ui/toast', () => ({
  useToast: () => ({ toast: mockToast, isToastVisible: false }),
}));

const mockPush = jest.fn();
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockPush, back: jest.fn() }),
  useFocusEffect: jest.fn(),
}));

jest.mock('@/modules/categories/store/category.store', () => ({ useCategoryStore: jest.fn() }));
jest.mock('@/modules/budget/store/budget.store', () => ({ useBudgetStore: jest.fn() }));
jest.mock('@/modules/budget/store/budget.state', () => ({ useBudgetState: jest.fn() }));

const { useCategoryStore } = jest.requireMock('@/modules/categories/store/category.store');
const { useBudgetStore } = jest.requireMock('@/modules/budget/store/budget.store');
const { useBudgetState } = jest.requireMock('@/modules/budget/store/budget.state');

import { useBudget } from '@/modules/budget/screens/budget/budget.hook';

const NOW = '2026-07-01T00:00:00.000Z';

function category(id: string, name: string, budgetGroup: BudgetGroup | null): Category {
  return {
    id,
    name,
    type: CategoryType.Expense,
    icon: 'tag',
    color: '#caa445',
    is_default: 0,
    sort_order: 0,
    budget_group: budgetGroup,
    created_at: NOW,
    updated_at: NOW,
  };
}

function budget(
  id: string,
  categoryId: string,
  name: string,
  limit: number,
  effectiveFrom: string,
): Budget {
  return {
    id,
    category_id: categoryId,
    name,
    limit_amount: limit,
    effective_from: effectiveFrom,
    created_at: NOW,
    updated_at: NOW,
  };
}

const categories = [
  category('food', 'Food', BudgetGroup.Need),
  category('car', 'Car', BudgetGroup.Want),
];
const budgetRows = [
  budget('budget-car-may', 'car', 'Fuel', 900, '2026-05'),
  budget('budget-food-jun', 'food', 'Monthly Food', 3000, '2026-06'),
  budget('budget-car-jun', 'car', 'Fuel', 1200, '2026-06'),
  budget('budget-food-jul', 'food', 'Monthly Food', 3500, '2026-07'),
  budget('budget-trip-food-jul', 'food', 'Alexandria Trip Food', 1500, '2026-07'),
];

let loadBudgetMock: jest.Mock;
let loadCategoriesMock: jest.Mock;
let setSelectedMonthMock: jest.Mock;
let setRefreshingMock: jest.Mock;
let setCopySourceMonthMock: jest.Mock;
let setCopySelectedBudgetIdsMock: jest.Mock;
let clearCopySelectionMock: jest.Mock;
let openCopyMock: jest.Mock;
let copySourceMonthState = '2026-06';
let closeCopyMock: jest.Mock;
let loadCopyPreviewMock: jest.Mock;
let copyBudgetsToMonthMock: jest.Mock;
let setLensTabMock: jest.Mock;
let setExpandedCategoryIdMock: jest.Mock;
let setExpandedBudgetGroupMock: jest.Mock;
let openAddWithContextMock: jest.Mock;
let setCopyBusyMock: jest.Mock;
let setCopyErrorMock: jest.Mock;

function setupStores(
  selectedMonth = '2026-07',
  expectedIncome: number | null = 10000,
  groupMap: Record<string, BudgetGroup> = {
    food: BudgetGroup.Need,
    car: BudgetGroup.Want,
  },
  targetBudgetId?: string,
  options: {
    categoriesLoaded?: boolean;
    loadedMonth?: string;
    copySheetVisible?: boolean;
    copyBusy?: boolean;
    copyError?: boolean;
    copyPreviewLoaded?: boolean;
    copyPreviewError?: boolean;
    incomeSuggestion?: number | null;
    categories?: Category[];
    rows?: Budget[];
    copyPreviewSourceGroupByCategoryId?: Record<string, BudgetGroup>;
    expandedCategoryId?: string;
    spendByMonth?: Record<string, Record<string, number>>;
  } = {},
) {
  loadBudgetMock = jest.fn().mockResolvedValue(undefined);
  loadCategoriesMock = jest.fn().mockResolvedValue(undefined);
  copyBudgetsToMonthMock = jest.fn().mockResolvedValue(undefined);
  setSelectedMonthMock = jest.fn();
  setRefreshingMock = jest.fn();
  setCopySourceMonthMock = jest.fn();
  setCopySelectedBudgetIdsMock = jest.fn();
  clearCopySelectionMock = jest.fn();
  openCopyMock = jest.fn();
  copySourceMonthState = '2026-06';
  closeCopyMock = jest.fn();
  loadCopyPreviewMock = jest.fn().mockResolvedValue(undefined);
  setLensTabMock = jest.fn();
  setExpandedCategoryIdMock = jest.fn();
  setExpandedBudgetGroupMock = jest.fn();
  openAddWithContextMock = jest.fn();
  setCopyBusyMock = jest.fn();
  setCopyErrorMock = jest.fn();

  attachMockSelectorStore(useCategoryStore as jest.Mock, () => ({
    categories: options.categories ?? categories,
    hasLoaded: options.categoriesLoaded ?? true,
    loadCategories: loadCategoriesMock,
  }));
  attachMockSelectorStore(useBudgetStore as jest.Mock, () => ({
    rows: options.rows ?? budgetRows,
    spendByMonth: options.spendByMonth ?? { food: { '2026-07': 1200 } },
    spendByBudgetId: { 'budget-food-jul': 900, 'budget-trip-food-jul': 300 },
    spendingPlans: [],
    spendingPlanSpendById: {},
    loaded: true,
    loadedMonth: options.loadedMonth ?? selectedMonth,
    expectedIncome,
    incomeSuggestion: options.incomeSuggestion ?? null,
    budgetGroupByCategoryId: groupMap,
    copyPreviewRows: options.rows ?? budgetRows,
    copyPreviewSourceGroupByCategoryId: options.copyPreviewSourceGroupByCategoryId ?? {},
    copyPreviewSourceMonth: '2026-06',
    copyPreviewTargetMonth: selectedMonth,
    copyPreviewLoaded: options.copyPreviewLoaded ?? true,
    copyPreviewLoading: false,
    copyPreviewError: options.copyPreviewError ?? false,
    load: loadBudgetMock,
    loadCopyPreview: loadCopyPreviewMock,
    copyBudgetsToMonth: copyBudgetsToMonthMock,
    removeBudget: jest.fn(),
    setSpendingPlan: jest.fn(),
    removeSpendingPlan: jest.fn(),
  }));
  attachMockSelectorStore(useBudgetState as jest.Mock, () => ({
    startEmptyMonths: [],
    previewCopyBusy: false,
    previewCopyFailedMonth: undefined,
    setEmptyMonthPreviewShown: jest.fn(),
    selectedMonth,
    copySourceMonth: copySourceMonthState,
    lensTab: 'categories',
    copySheetVisible: options.copySheetVisible ?? false,
    copySelectedBudgetIds: ['budget-food-jun'],
    copyBusy: options.copyBusy ?? false,
    copyError: options.copyError ?? false,
    targetBudgetId,
    refreshing: false,
    expandedCategoryId: options.expandedCategoryId,
    expandedBudgetGroup: BudgetGroup.Need,
    openAdd: jest.fn(),
    openAddWithContext: openAddWithContextMock,
    openEdit: jest.fn(),
    setLensTab: setLensTabMock,
    setSelectedMonth: setSelectedMonthMock,
    setRefreshing: setRefreshingMock,
    setCopySourceMonth: setCopySourceMonthMock,
    resetSelectedMonthToCurrent: jest.fn(),
    openCopy: openCopyMock,
    closeCopy: closeCopyMock,
    setCopySelectedBudgetIds: setCopySelectedBudgetIdsMock,
    clearCopySelection: clearCopySelectionMock,
    setCopyBusy: setCopyBusyMock,
    setCopyError: setCopyErrorMock,
    setExpandedCategoryId: setExpandedCategoryIdMock,
    setExpandedBudgetGroup: setExpandedBudgetGroupMock,
  }));
}

beforeEach(() => {
  useIncomeSheetState.getState().reset();
  useSetBudgetSheetState.getState().reset();
  useBudgetFilterStore.getState().resetFilters();
  mockToast.show.mockClear();
  mockPush.mockClear();
  setupStores();
});

describe('useBudget month actions', () => {
  it('composes the monthly rule lens from the selected month profile', async () => {
    const { result } = await renderHook(() => useBudget());

    expect(result.current.state.ruleLens.summary).toMatchObject({
      income: 10000,
      hasIncome: true,
      totalPlanned: 5000,
    });
    expect(result.current.state.ruleLens.buckets).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ group: BudgetGroup.Need, planned: 5000 }),
        expect.objectContaining({ group: BudgetGroup.Want, planned: 0 }),
      ]),
    );
    expect(result.current.state.expandedBudgetGroup).toBe(BudgetGroup.Need);
  });

  it('switches to Categories and expands the first category in the managed rule group', async () => {
    const { result } = await renderHook(() => useBudget());

    await act(() => result.current.manageRuleGroup(BudgetGroup.Need));

    expect(setLensTabMock).toHaveBeenCalledWith('categories');
    expect(setExpandedCategoryIdMock).toHaveBeenCalledWith('food');
    expect(openAddWithContextMock).not.toHaveBeenCalled();
  });

  it('targets a zero-activity category already assigned to the managed group', async () => {
    const { result } = await renderHook(() => useBudget());

    await act(() => result.current.manageRuleGroup(BudgetGroup.Want));

    expect(setLensTabMock).toHaveBeenCalledWith('categories');
    expect(setExpandedCategoryIdMock).toHaveBeenCalledWith(undefined);
    expect(openAddWithContextMock).toHaveBeenCalledWith('car', BudgetGroup.Want);
    expect(useSetBudgetSheetState.getState().openOwner).toBeDefined();
    expect(useSetBudgetSheetState.getState().openOwner).toBe(BUDGET_TAB_SHEET_OWNER);
  });

  it('stamps the budget tab as the sheet owner on add and on edit (MA-295)', async () => {
    const { result } = await renderHook(() => useBudget());

    await act(() => result.current.openAdd());
    expect(useSetBudgetSheetState.getState().openOwner).toBeDefined();
    expect(useSetBudgetSheetState.getState().openOwner).toBe(BUDGET_TAB_SHEET_OWNER);

    useSetBudgetSheetState.getState().reset();
    await act(() => result.current.openEdit('b1'));
    expect(useSetBudgetSheetState.getState().openOwner).toBeDefined();
    expect(useSetBudgetSheetState.getState().openOwner).toBe(BUDGET_TAB_SHEET_OWNER);
  });

  it('uses the category default when editing before monthly group snapshots exist', async () => {
    setupStores('2026-07', null, {}, 'budget-food-jul');

    const { result } = await renderHook(() => useBudget());

    expect(result.current.state.editingRow?.categoryGroup).toBe(BudgetGroup.Need);
  });

  it('preserves controlled rule expansion while refreshing', async () => {
    const { result } = await renderHook(() => useBudget());

    await act(async () => {
      await result.current.refresh();
    });

    expect(result.current.state.expandedBudgetGroup).toBe(BudgetGroup.Need);
    expect(setExpandedBudgetGroupMock).not.toHaveBeenCalled();
  });

  it('opens income editing with the explicitly selected past month', async () => {
    setupStores('2000-05');
    const { result } = await renderHook(() => useBudget());

    await act(() => result.current.openIncomeSheet());

    expect(useIncomeSheetState.getState()).toMatchObject({
      isOpen: true,
      yearMonth: '2000-05',
      monthLabel: 'May 2000',
    });
  });

  it('changes UI selection and explicitly loads the selected month', async () => {
    const { result } = await renderHook(() => useBudget());

    await act(() => result.current.setSelectedMonth('2026-06'));

    expect(setSelectedMonthMock).toHaveBeenCalledWith('2026-06');
    expect(loadBudgetMock).toHaveBeenCalledWith('2026-06');
  });

  it('refreshes the selected month without reloading successful category data', async () => {
    const { result } = await renderHook(() => useBudget());

    await act(async () => {
      await result.current.refresh();
    });

    expect(setRefreshingMock).toHaveBeenNthCalledWith(1, true);
    expect(loadCategoriesMock).not.toHaveBeenCalled();
    expect(loadBudgetMock).toHaveBeenCalledWith('2026-07');
    expect(setRefreshingMock).toHaveBeenLastCalledWith(false);
  });

  it('reloads categories during refresh only when no successful category data exists', async () => {
    setupStores('2026-07', 10000, undefined, undefined, { categoriesLoaded: false });
    const { result } = await renderHook(() => useBudget());

    await act(async () => {
      await result.current.refresh();
    });

    expect(loadCategoriesMock).toHaveBeenCalledTimes(1);
  });

  it('resolves refresh and clears refreshing when the category reload rejects (MA-300)', async () => {
    setupStores('2026-07', 10000, undefined, undefined, { categoriesLoaded: false });
    loadCategoriesMock.mockRejectedValue(new Error('category read failed'));
    const { result } = await renderHook(() => useBudget());

    let outcome: 'resolved' | 'rejected' | undefined;
    await act(async () => {
      outcome = await result.current.refresh().then(
        () => 'resolved' as const,
        () => 'rejected' as const,
      );
    });

    expect(loadCategoriesMock).toHaveBeenCalledTimes(1);
    expect(outcome).toBe('resolved');
    expect(setRefreshingMock).toHaveBeenLastCalledWith(false);
  });

  it('uses income suggestion and formulas only from a matching month snapshot', async () => {
    setupStores('2026-07', 10000, undefined, undefined, {
      loadedMonth: '2026-06',
      incomeSuggestion: 22000,
    });

    const { result } = await renderHook(() => useBudget());

    expect(result.current.state.rows).toEqual([]);
    expect(result.current.state.ruleLens.summary.hasIncome).toBe(false);
    expect(result.current.state.suggestion).toBeNull();
    expect(result.current.state.presentation).toBe('coldLoading');
  });

  it('groups multiple named budgets under one category and counts category spend once', async () => {
    const { result } = await renderHook(() => useBudget());

    expect(result.current.state.rows).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          categoryId: 'food',
          planned: 5000,
          spent: 1200,
          budgets: expect.arrayContaining([
            expect.objectContaining({
              id: 'budget-food-jul',
              name: 'Monthly Food',
              planned: 3500,
              spent: 900,
            }),
            expect.objectContaining({
              id: 'budget-trip-food-jul',
              name: 'Alexandria Trip Food',
              planned: 1500,
              spent: 300,
            }),
          ]),
        }),
      ]),
    );
    expect(result.current.state.budgetableCategories.map((category) => category.id)).toEqual([
      'food',
      'car',
    ]);
  });

  it('opens copy with cleared selection and requests the preview for the source month the open set', async () => {
    copySourceMonthState = '2026-04';
    openCopyMock.mockImplementation(() => {
      copySourceMonthState = '2026-06';
    });
    const { result } = await renderHook(() => useBudget());

    await act(() => result.current.openCopy());

    expect(clearCopySelectionMock).toHaveBeenCalledTimes(1);
    expect(openCopyMock).toHaveBeenCalledWith();
    expect(loadCopyPreviewMock).toHaveBeenCalledWith('2026-06', '2026-07');
    expect(loadCopyPreviewMock).not.toHaveBeenCalledWith('2026-04', '2026-07');
  });

  it('copies selected source-month budgets into the selected month', async () => {
    const { result } = await renderHook(() => useBudget());

    await act(async () => {
      await result.current.copySelectedBudgets(['budget-food-jun']);
    });

    expect(copyBudgetsToMonthMock).toHaveBeenCalledWith('2026-06', '2026-07', ['budget-food-jun']);
    expect(closeCopyMock).toHaveBeenCalledTimes(1);
  });

  it('toasts the count of budgets copied after a successful copy (MA-297)', async () => {
    const { result } = await renderHook(() => useBudget());

    await act(async () => {
      await result.current.copySelectedBudgets(['budget-food-jun']);
    });

    expect(mockToast.show).toHaveBeenCalledTimes(1);
    expect(mockToast.show).toHaveBeenCalledWith(
      expect.objectContaining({ label: Strings.budgetCopiedToast(1) }),
    );

    mockToast.show.mockClear();
    await act(async () => {
      await result.current.copySelectedBudgets(['budget-food-jun', 'budget-car-jun']);
    });

    expect(mockToast.show).toHaveBeenCalledTimes(1);
    expect(mockToast.show).toHaveBeenCalledWith(
      expect.objectContaining({ label: Strings.budgetCopiedToast(2) }),
    );
    expect(Strings.budgetCopiedToast(2)).not.toBe(Strings.budgetCopiedToast(1));
  });

  it("gives each copy row the source month's group, else the target month's (MA-343)", async () => {
    setupStores('2026-07', 10000, { car: BudgetGroup.Need, food: BudgetGroup.Need }, undefined, {
      categories: [...categories, category('gifts', 'Gifts', null)],
      rows: [...budgetRows, budget('budget-gifts-jun', 'gifts', 'Gifts', 500, '2026-06')],
      copyPreviewSourceGroupByCategoryId: { food: BudgetGroup.Want },
    });
    const { result } = await renderHook(() => useBudget());

    const groupById = Object.fromEntries(
      result.current.state.copyRows.map((row) => [row.id, row.group]),
    );
    expect(groupById).toEqual({
      'budget-food-jun': BudgetGroup.Want,
      'budget-car-jun': BudgetGroup.Need,
      'budget-gifts-jun': undefined,
    });
    expect(Object.keys(groupById)).toContain('budget-gifts-jun');
    expect(result.current.state.copyRows.every((row) => Object.hasOwn(row, 'group'))).toBe(true);
  });

  it("falls back to the target month's resolved group when the target month has no income (MA-343)", async () => {
    setupStores('2026-07', null, { car: BudgetGroup.Need }, undefined, {
      copyPreviewSourceGroupByCategoryId: {},
    });
    const { result } = await renderHook(() => useBudget());

    const groupById = Object.fromEntries(
      result.current.state.copyRows.map((row) => [row.id, row.group]),
    );
    expect(groupById).toEqual({
      'budget-food-jun': BudgetGroup.Need,
      'budget-car-jun': BudgetGroup.Need,
    });
  });

  it('changes source month by clearing selection and requesting only the new preview', async () => {
    const { result } = await renderHook(() => useBudget());

    await act(() => result.current.setCopySourceMonth('2026-05'));

    expect(setCopySourceMonthMock).toHaveBeenCalledWith('2026-05');
    expect(clearCopySelectionMock).toHaveBeenCalledTimes(1);
    expect(loadCopyPreviewMock).toHaveBeenCalledWith('2026-05', '2026-07');
  });

  it('retries only the current copy preview', async () => {
    setupStores('2026-07', 10000, undefined, undefined, {
      copySheetVisible: true,
      copyPreviewError: true,
    });
    const { result } = await renderHook(() => useBudget());

    await act(() => result.current.retryCopyPreview());

    expect(loadCopyPreviewMock).toHaveBeenCalledWith('2026-06', '2026-07');
    expect(loadBudgetMock).not.toHaveBeenCalled();
    expect(loadCategoriesMock).not.toHaveBeenCalled();
  });

  it('ignores Apply while copy persistence is busy', async () => {
    setupStores('2026-07', 10000, undefined, undefined, {
      copySheetVisible: true,
      copyBusy: true,
    });
    const { result } = await renderHook(() => useBudget());

    await act(async () => {
      await result.current.copySelectedBudgets(['budget-food-jun']);
    });

    expect(copyBudgetsToMonthMock).not.toHaveBeenCalled();
    expect(closeCopyMock).not.toHaveBeenCalled();
  });

  it('keeps copy state open and reports an operational error when persistence fails', async () => {
    setupStores('2026-07', 10000, undefined, undefined, { copySheetVisible: true });
    copyBudgetsToMonthMock.mockRejectedValueOnce(new Error('copy failed'));
    const { result } = await renderHook(() => useBudget());

    await act(async () => {
      await result.current.copySelectedBudgets(['budget-food-jun']);
    });

    expect(setCopyBusyMock).toHaveBeenNthCalledWith(1, true);
    expect(setCopyErrorMock).toHaveBeenNthCalledWith(1, false);
    expect(setCopyErrorMock).toHaveBeenLastCalledWith(true);
    expect(setCopyBusyMock).toHaveBeenLastCalledWith(false);
    expect(closeCopyMock).not.toHaveBeenCalled();
    expect(mockToast.show).not.toHaveBeenCalled();
  });

  it('closes once after committed copy even when its snapshot reload records a read failure', async () => {
    copyBudgetsToMonthMock.mockResolvedValueOnce(undefined);
    const { result } = await renderHook(() => useBudget());

    await act(async () => {
      await result.current.copySelectedBudgets(['budget-food-jun']);
    });

    expect(copyBudgetsToMonthMock).toHaveBeenCalledTimes(1);
    expect(closeCopyMock).toHaveBeenCalledTimes(1);
    expect(mockToast.show).toHaveBeenCalledWith(
      expect.objectContaining({ label: Strings.budgetCopiedToast(1) }),
    );
  });
});

describe('useBudget category row press (MA-299)', () => {
  const carFuelJul = budget('budget-car-jul', 'car', 'Fuel', 1200, '2026-07');
  const carTripJul = budget('budget-trip-car-jul', 'car', 'Alexandria Trip Fuel', 400, '2026-07');

  it('opens a two-budget row when no row is open', async () => {
    const { result } = await renderHook(() => useBudget());

    await act(() => result.current.pressCategoryRow('food'));

    expect(setExpandedCategoryIdMock).toHaveBeenCalledWith('food');
  });

  it('closes a two-budget row on a second press', async () => {
    setupStores('2026-07', 10000, undefined, undefined, { expandedCategoryId: 'food' });
    const { result } = await renderHook(() => useBudget());

    await act(() => result.current.pressCategoryRow('food'));

    expect(setExpandedCategoryIdMock).toHaveBeenCalledWith(undefined);
  });

  it('moves the open row to the pressed one when another two-budget row is open', async () => {
    setupStores('2026-07', 10000, undefined, undefined, {
      rows: [...budgetRows, carFuelJul, carTripJul],
      expandedCategoryId: 'car',
    });
    const { result } = await renderHook(() => useBudget());

    await act(() => result.current.pressCategoryRow('food'));

    expect(setExpandedCategoryIdMock).toHaveBeenCalledWith('food');
  });

  it('opens category detail for the selected month from a one-budget row and opens no row', async () => {
    setupStores('2026-07', 10000, undefined, undefined, { rows: [...budgetRows, carFuelJul] });
    const { result } = await renderHook(() => useBudget());

    await act(() => result.current.pressCategoryRow('car'));

    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/(app)/(tabs)/budget/[id]',
      params: { id: 'car', month: '2026-07' },
    });
    expect(setExpandedCategoryIdMock).not.toHaveBeenCalled();
  });

  it('reads no open row when the stored id names a one-budget row', async () => {
    setupStores('2026-07', 10000, undefined, undefined, {
      rows: [...budgetRows, carFuelJul],
      expandedCategoryId: 'car',
    });
    const { result } = await renderHook(() => useBudget());

    expect(result.current.state.expandedCategoryId).toBeUndefined();
  });

  it('switches to Categories with every row closed and no add sheet when the managed group starts with a one-budget row', async () => {
    setupStores('2026-07', 10000, undefined, undefined, { rows: [...budgetRows, carFuelJul] });
    const { result } = await renderHook(() => useBudget());

    await act(() => result.current.manageRuleGroup(BudgetGroup.Want));

    expect(setLensTabMock).toHaveBeenCalledWith('categories');
    expect(setExpandedCategoryIdMock).toHaveBeenCalledWith(undefined);
    expect(openAddWithContextMock).not.toHaveBeenCalled();
  });
});

describe('useBudget empty-month preview (MA-301)', () => {
  it("previews the month before's budgets when the selected month has none", async () => {
    setupStores('2026-08');

    const { result } = await renderHook(() => useBudget());

    expect(result.current.state.hasBudgets).toBe(false);
    expect(result.current.state.categoriesSummary.hero).toBeUndefined();
    expect(result.current.state.emptyMonthPreview?.count).toBe(2);
    expect(result.current.state.emptyMonthPreview?.rows.map((row) => row.id)).toEqual([
      'budget-food-jul',
      'budget-trip-food-jul',
    ]);
  });

  it('returns no preview in a month with a budget', async () => {
    setupStores('2026-07');

    const { result } = await renderHook(() => useBudget());

    expect(Object.keys(result.current.state)).toContain('emptyMonthPreview');
    expect(result.current.state.emptyMonthPreview).toBeUndefined();
  });

  it("returns no preview before the selected month's snapshot loads", async () => {
    setupStores('2026-06', 10000, undefined, undefined, { loadedMonth: '2026-07' });

    const { result } = await renderHook(() => useBudget());

    expect(Object.keys(result.current.state)).toContain('emptyMonthPreview');
    expect(result.current.state.emptyMonthPreview).toBeUndefined();
  });
});

describe('useBudget state chips and search (MA-302)', () => {
  // July holds Food (5,000, spent 1,200: on track) and Car (1,200, spent 1,300: over).
  const JULY_OPTIONS = {
    rows: [...budgetRows, budget('budget-car-jul', 'car', 'Fuel', 1200, '2026-07')],
    spendByMonth: { food: { '2026-07': 1200 }, car: { '2026-07': 1300 } },
  };
  const idsOf = (rows: { categoryId: string }[]) => rows.map((row) => row.categoryId);

  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2026-07-14T12:00:00') });
    setupStores('2026-07', 10000, undefined, undefined, JULY_OPTIONS);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('narrows shownRows by the Over chip and a search while the summary keeps the whole month', async () => {
    const { result } = await renderHook(() => useBudget());
    const wholeMonth = result.current.state.categoriesSummary;
    expect(idsOf(result.current.state.shownRows)).toEqual(['food', 'car']);

    await act(() => result.current.toggleStateChip('over'));
    expect(idsOf(result.current.state.shownRows)).toEqual(['car']);
    expect(result.current.state.sectionHeader.title).toBe(
      Strings.budgetFilteredCategoryCountLabel(1, 2),
    );

    await act(() => result.current.setSearchQuery('trip'));
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    expect(result.current.state.searchQuery).toBe('trip');
    expect(result.current.state.shownRows).toEqual([]);

    await act(() => result.current.toggleStateChip(undefined));
    expect(idsOf(result.current.state.shownRows)).toEqual(['food']);
    expect(idsOf(result.current.state.rows)).toEqual(['food', 'car']);
    expect(result.current.state.categoriesSummary).toEqual(wholeMonth);
  });

  it('turns All on when a move to a past month drops the lit Watch chip, and keeps the search', async () => {
    const { result, rerender } = await renderHook(() => useBudget());
    await act(() => result.current.toggleStateChip('watch'));
    await act(() => result.current.setSearchQuery('fuel'));
    expect(result.current.state.stateChips.find((chip) => chip.selected)?.id).toBe('watch');

    setSelectedMonthMock.mockImplementation((month: string) =>
      setupStores(month, 10000, undefined, undefined, JULY_OPTIONS),
    );
    await act(() => result.current.setSelectedMonth('2026-06'));
    await rerender(undefined);

    expect(result.current.state.stateChips.map((chip) => [chip.id, chip.selected])).toEqual([
      [undefined, true],
      ['over', false],
      ['withinLimit', false],
    ]);
    expect(useBudgetFilterStore.getState().stateChip).toBeUndefined();
    expect(useBudgetFilterStore.getState().searchQuery).toBe('fuel');
    expect(result.current.state.searchQuery).toBe('fuel');
  });

  it('resetFilters turns All on and empties the search', async () => {
    const { result } = await renderHook(() => useBudget());
    await act(() => result.current.toggleStateChip('over'));
    await act(() => result.current.setSearchQuery('fuel'));

    await act(() => result.current.resetFilters());

    expect(useBudgetFilterStore.getState().stateChip).toBeUndefined();
    expect(useBudgetFilterStore.getState().searchQuery).toBe('');
    expect(result.current.state.stateChips[0]?.selected).toBe(true);
    expect(result.current.state.searchQuery).toBe('');
    expect(idsOf(result.current.state.shownRows)).toEqual(['food', 'car']);
  });
});

describe('useBudget sheet filters (MA-353)', () => {
  // July holds Food (5,000, spent 1,200: on track) and Car (1,200, spent 1,300: over).
  const JULY_OPTIONS = {
    rows: [...budgetRows, budget('budget-car-jul', 'car', 'Fuel', 1200, '2026-07')],
    spendByMonth: { food: { '2026-07': 1200 }, car: { '2026-07': 1300 } },
  };
  const FOOD_ONLY = { categoryIds: ['food'], groups: [] };
  const idsOf = (rows: { categoryId: string }[]) => rows.map((row) => row.categoryId);

  function applyFood() {
    const { toggleDraftCategoryId, applyDraft } = useBudgetFilterStore.getState();
    toggleDraftCategoryId('food');
    applyDraft();
  }

  beforeEach(() => {
    jest.useFakeTimers({ now: new Date('2026-07-14T12:00:00') });
    setupStores('2026-07', 10000, undefined, undefined, JULY_OPTIONS);
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('narrows shownRows by the applied sheet while the hero keeps the whole month', async () => {
    const { result } = await renderHook(() => useBudget());
    const wholeMonth = result.current.state.categoriesSummary;
    expect(wholeMonth.hero).toBeDefined();
    expect(result.current.state.activeFilterCount).toBe(0);

    await act(applyFood);

    expect(idsOf(result.current.state.shownRows)).toEqual(['food']);
    expect(result.current.state.activeFilterCount).toBe(1);
    expect(result.current.state.sectionHeader.title).toBe(
      Strings.budgetFilteredCategoryCountLabel(1, 2),
    );
    expect(result.current.state.categoriesSummary).toEqual(wholeMonth);
  });

  it.each<[BudgetGroupFilter, string]>([
    [BudgetGroup.Savings, 'food'],
    [BUDGET_NOT_GROUPED, 'car'],
  ])("the group pick %s reads the month's groups, not the category defaults", async (group, id) => {
    setupStores('2026-07', 10000, { food: BudgetGroup.Savings }, undefined, JULY_OPTIONS);
    const { toggleDraftGroup, applyDraft } = useBudgetFilterStore.getState();
    toggleDraftGroup(group);
    applyDraft();

    const { result } = await renderHook(() => useBudget());

    expect(idsOf(result.current.state.shownRows)).toEqual([id]);
  });

  it('keeps the applied sheet through a month with no budgets, whose preview stays unfiltered', async () => {
    const { result, rerender } = await renderHook(() => useBudget());
    const moveTo = async (month: string) => {
      setSelectedMonthMock.mockImplementation((next: string) =>
        setupStores(next, 10000, undefined, undefined, JULY_OPTIONS),
      );
      await act(() => result.current.setSelectedMonth(month));
      await rerender(undefined);
    };
    await act(applyFood);

    await moveTo('2026-08');
    expect(result.current.state.hasBudgets).toBe(false);
    expect(result.current.state.emptyMonthPreview?.count).toBe(3);
    expect(useBudgetFilterStore.getState().sheet).toEqual(FOOD_ONLY);
    expect(result.current.state.activeFilterCount).toBe(1);

    await moveTo('2026-06');
    expect(idsOf(result.current.state.rows)).toEqual(['food', 'car']);
    expect(idsOf(result.current.state.shownRows)).toEqual(['food']);
    expect(useBudgetFilterStore.getState().sheet).toEqual(FOOD_ONLY);
    expect(result.current.state.activeFilterCount).toBe(1);
  });

  it('resetFilters clears a sheet and a chip that match no row together', async () => {
    const { result } = await renderHook(() => useBudget());
    await act(applyFood);
    await act(() => result.current.toggleStateChip('over'));
    expect(result.current.state.shownRows).toEqual([]);
    expect(result.current.state.activeFilterCount).toBe(1);

    await act(() => result.current.resetFilters());

    expect(result.current.state.activeFilterCount).toBe(0);
    expect(useBudgetFilterStore.getState().sheet).toEqual({ categoryIds: [], groups: [] });
    expect(idsOf(result.current.state.shownRows)).toEqual(['food', 'car']);
  });

  it('keeps the applied sheet when the tab unmounts and mounts again', async () => {
    const first = await renderHook(() => useBudget());
    await act(applyFood);
    await first.unmount();

    const { result } = await renderHook(() => useBudget());

    expect(useBudgetFilterStore.getState().sheet).toEqual(FOOD_ONLY);
    expect(result.current.state.activeFilterCount).toBe(1);
    expect(idsOf(result.current.state.shownRows)).toEqual(['food']);
  });
});

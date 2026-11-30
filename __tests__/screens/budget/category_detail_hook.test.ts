import { act, renderHook, waitFor } from '@testing-library/react-native';

import { Currency } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import type { Account } from '@/modules/accounts/entities/account.entity';
import { useCategoryDetail } from '@/modules/budget/screens/budget/category_detail/category_detail.hook';
import {
  categorySpendingKey,
  useCategorySpendingStore,
} from '@/modules/budget/screens/budget/category_detail/category_detail.store';
import { stackedTransactionDetailRoute } from '@/modules/navigation/domain/stacked_route';
import type { Transaction } from '@/modules/transactions/entities/transaction.entity';
import { deferred } from '@/test_helpers/deferred';
import { attachMockSelectorStore } from '@/test_helpers/mock_zustand_selectors';
import { makeTestBudget, makeTestCategory, makeTestTransaction } from '@/test_helpers/transaction';
import { formatCurrencyAmount } from '@/utils/format_amount';
import { fullMonthName } from '@/utils/year_month';

const MONTH = '2026-11';
const SPENT = 1150;

const mockRouterPush = jest.fn();
const mockRouterBack = jest.fn();
const mockFocusEffect = jest.fn();
const mockReadTransactions = jest.fn<Promise<Transaction[]>, [string, string]>();
const mockReadCount = jest.fn<Promise<number>, [string, string]>();
const mockNavigation = { getState: jest.fn(), dispatch: jest.fn(), getParent: jest.fn() };
const mockJumpToTab = jest.fn();
const mockSeedCategoryFilter = jest.fn();
const mockLoadAccountLookup = jest.fn<Promise<void>, [string[]]>();
const mockLoadBudget = jest.fn<Promise<void>, [string]>();
const mockAccountsRead: {
  accountsById: ReadonlyMap<string, Account>;
  lookupFailedIds: Readonly<Record<string, true>>;
} = {
  accountsById: new Map(),
  lookupFailedIds: {},
};
let mockRouteParams: { id: string; month: string | undefined } = { id: 'cat_food', month: MONTH };
let mockMutationVersion = 0;

jest.mock('zustand/react/shallow', () => ({ useShallow: (sel: unknown) => sel }));
jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void | (() => void)) => mockFocusEffect(effect),
  useLocalSearchParams: () => mockRouteParams,
  useRouter: () => ({ back: mockRouterBack, push: mockRouterPush }),
  useNavigation: () => mockNavigation,
  router: { back: mockRouterBack, push: mockRouterPush },
}));
jest.mock('@/utils/run_after_interactions', () => ({
  runAfterInteractions: (task: () => void) => {
    task();
    return { cancel: jest.fn() };
  },
}));
jest.mock('@/utils/local_day_ticker', () => ({
  subscribeToLocalDay: jest.fn(() => () => undefined),
}));
jest.mock('@/modules/categories/store/category.store', () => ({ useCategoryStore: jest.fn() }));
jest.mock('@/modules/budget/store/budget.store', () => ({ useBudgetStore: jest.fn() }));
jest.mock('@/modules/budget/screens/budget/budget.state', () => ({ useBudgetState: jest.fn() }));
jest.mock('@/modules/transactions/store/transaction.store', () => ({
  useTransactionStore: jest.fn(),
}));
jest.mock('@/modules/accounts/store/account.store', () => ({ useAccountStore: jest.fn() }));
jest.mock('@/modules/accounts/store/use_accounts_by_id.hook', () => ({
  useAccountsById: () => mockAccountsRead,
}));
jest.mock('@/modules/budget/repositories/budget.repository', () => ({
  ...jest.requireActual('@/modules/budget/repositories/budget.repository'),
  budgetRepository: {
    getCategoryMonthTransactions: (...args: [string, string]) => mockReadTransactions(...args),
    getCategoryMonthTransactionCount: (...args: [string, string]) => mockReadCount(...args),
  },
}));
jest.mock('@/modules/navigation/utils/jump_to_tab', () => ({
  jumpToTab: (...args: unknown[]) => mockJumpToTab(...args),
}));
jest.mock('@/modules/transactions/store/transactions.store', () => ({
  ...jest.requireActual('@/modules/transactions/store/transactions.store'),
  useTransactionsScreenStore: {
    getState: () => ({ seedCategoryFilter: mockSeedCategoryFilter }),
  },
}));

const { useCategoryStore } = jest.requireMock('@/modules/categories/store/category.store') as {
  useCategoryStore: jest.Mock;
};
const { useBudgetStore } = jest.requireMock('@/modules/budget/store/budget.store') as {
  useBudgetStore: jest.Mock;
};
const { useBudgetState } = jest.requireMock('@/modules/budget/screens/budget/budget.state') as {
  useBudgetState: jest.Mock;
};
const { useTransactionStore } = jest.requireMock(
  '@/modules/transactions/store/transaction.store',
) as { useTransactionStore: jest.Mock };
const { useAccountStore } = jest.requireMock('@/modules/accounts/store/account.store') as {
  useAccountStore: jest.Mock;
};

const food = makeTestCategory({ id: 'cat_food', name: 'Food' });
const groceries = makeTestBudget({
  id: 'b_groceries',
  category_id: 'cat_food',
  name: 'Groceries',
  effective_from: MONTH,
});

function tx(id: string, day: string, accountId = 'acc_cash'): Transaction {
  return makeTestTransaction({
    id,
    account_id: accountId,
    category_id: 'cat_food',
    amount: 100,
    egp_amount: 100,
    transaction_date: `${MONTH}-${day}`,
  });
}

const t1 = tx('t1', '12');
const t2 = tx('t2', '10', 'acc_card');
const TOTAL = formatCurrencyAmount(SPENT, Currency.EGP);

function fireFocus(): void {
  mockFocusEffect.mock.calls.at(-1)?.[0]();
}

function rowIds(card: { rows: { id: string }[] } | undefined): string[] | undefined {
  return card?.rows.map((row) => row.id);
}

let consoleError: jest.SpyInstance;

beforeEach(() => {
  mockRouteParams = { id: 'cat_food', month: MONTH };
  mockMutationVersion = 0;
  mockAccountsRead.lookupFailedIds = {};
  jest.useFakeTimers().setSystemTime(new Date(2026, 10, 20, 12));
  consoleError = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  mockReadTransactions.mockReset().mockResolvedValue([t1, t2]);
  mockReadCount.mockReset().mockResolvedValue(2);
  mockLoadAccountLookup.mockReset().mockResolvedValue(undefined);
  mockLoadBudget.mockReset().mockResolvedValue(undefined);
  attachMockSelectorStore(useCategoryStore, () => ({
    categories: [food],
    hasLoaded: true,
    loadError: false,
    loadCategories: jest.fn().mockResolvedValue(undefined),
  }));
  attachMockSelectorStore(useBudgetStore, () => ({
    rows: [groceries],
    spendByMonth: { cat_food: { [MONTH]: SPENT } },
    spendByBudgetId: {},
    spendingPlans: [],
    spendingPlanSpendById: {},
    loaded: true,
    loadedMonth: mockRouteParams.month ?? MONTH,
    loadError: false,
    expectedIncome: null,
    incomeSuggestion: null,
    budgetGroupByCategoryId: {},
    load: mockLoadBudget,
    removeBudget: jest.fn(),
  }));
  attachMockSelectorStore(useBudgetState, () => ({
    selectedMonth: MONTH,
    openAdd: jest.fn(),
    openEdit: jest.fn(),
  }));
  attachMockSelectorStore(useTransactionStore, () => ({ mutationVersion: mockMutationVersion }));
  attachMockSelectorStore(useAccountStore, () => ({ loadAccountLookup: mockLoadAccountLookup }));
});

afterEach(() => {
  consoleError.mockRestore();
  jest.useRealTimers();
  jest.clearAllMocks();
  useCategorySpendingStore.getState().reset();
});

describe('useCategoryDetail spending card (MA-338)', () => {
  it("a focus ensures the month's rows with the category, the month and the current mutationVersion", async () => {
    mockMutationVersion = 3;
    const { result } = await renderHook(() => useCategoryDetail());

    await act(async () => {
      fireFocus();
    });

    await waitFor(() => expect(rowIds(result.current.state.spendingCard)).toEqual(['t1', 't2']));
    expect(mockReadTransactions).toHaveBeenCalledTimes(1);
    expect(mockReadTransactions).toHaveBeenCalledWith('cat_food', MONTH);
    expect(useCategorySpendingStore.getState().requestedKey).toBe(
      categorySpendingKey({ categoryId: 'cat_food', yearMonth: MONTH, mutationVersion: 3 }),
    );
    expect(result.current.state.spendingCard?.totalLabel).toBe(TOTAL);
    expect(result.current.state.spendingCard?.emptyLine).toBeUndefined();
  });

  it('a month read with no rows gives the empty line under the hero total', async () => {
    mockReadTransactions.mockResolvedValue([]);
    const { result } = await renderHook(() => useCategoryDetail());

    await act(async () => {
      fireFocus();
    });

    await waitFor(() =>
      expect(result.current.state.spendingCard?.emptyLine).toBe(
        Strings.budgetCategoryDetailSpendingEmpty(fullMonthName(MONTH)),
      ),
    );
    expect(result.current.state.spendingCard?.rows).toEqual([]);
    expect(result.current.state.spendingCard?.totalLabel).toBe(TOTAL);
  });

  it.each([
    ['another category', { categoryId: 'cat_other', yearMonth: MONTH }, [t1, t2]],
    ['another month', { categoryId: 'cat_food', yearMonth: '2026-10' }, [t1, t2]],
    ['another month that read empty', { categoryId: 'cat_food', yearMonth: '2026-10' }, []],
  ])('rows held for %s give no rows and no empty line', async (_name, held, heldRows) => {
    mockReadTransactions.mockResolvedValue(heldRows);
    await useCategorySpendingStore.getState().ensure({ ...held, mutationVersion: 0 });
    expect(useCategorySpendingStore.getState().status).toBe('ready');

    const { result } = await renderHook(() => useCategoryDetail());

    expect(result.current.state.hero).toBeDefined();
    expect(result.current.state.budgetsCard).toBeDefined();
    expect(result.current.state.spendingCard).toBeDefined();
    expect(result.current.state.spendingCard?.rows).toEqual([]);
    expect(result.current.state.spendingCard?.emptyLine).toBeUndefined();
    expect(result.current.state.spendingCard?.totalLabel).toBe(TOTAL);
  });

  it('carries the hero total and no rows while the read is pending and after it rejects', async () => {
    const read = deferred<Transaction[]>();
    mockReadTransactions.mockImplementation(() => read.promise);
    const { result } = await renderHook(() => useCategoryDetail());

    await act(async () => {
      fireFocus();
    });

    expect(useCategorySpendingStore.getState().status).toBe('loading');
    expect(result.current.state.spendingCard?.title).toBe(
      Strings.budgetCategoryDetailSpendingTitle(fullMonthName(MONTH)),
    );
    expect(result.current.state.spendingCard?.totalLabel).toBe(TOTAL);
    expect(result.current.state.spendingCard?.rows).toEqual([]);
    expect(result.current.state.spendingCard?.emptyLine).toBeUndefined();

    await act(async () => {
      read.reject(new Error('database unavailable'));
    });

    await waitFor(() => expect(useCategorySpendingStore.getState().status).toBe('error'));
    expect(result.current.state.spendingCard?.totalLabel).toBe(TOTAL);
    expect(result.current.state.spendingCard?.rows).toEqual([]);
    expect(result.current.state.spendingCard?.emptyLine).toBeUndefined();
    expect(result.current.state.hero).toBeDefined();
    expect(result.current.state.budgetsCard).toBeDefined();
  });

  it('a version bump then a refocus reads again and shows the new rows', async () => {
    mockReadTransactions.mockResolvedValueOnce([t1, t2]).mockResolvedValueOnce([t2]);
    const { result, rerender } = await renderHook(() => useCategoryDetail());
    await act(async () => {
      fireFocus();
    });
    await waitFor(() => expect(rowIds(result.current.state.spendingCard)).toEqual(['t1', 't2']));

    mockMutationVersion = 1;
    await rerender({});
    await act(async () => {
      fireFocus();
    });

    await waitFor(() => expect(rowIds(result.current.state.spendingCard)).toEqual(['t2']));
    expect(mockReadTransactions).toHaveBeenCalledTimes(2);
    expect(useCategorySpendingStore.getState().requestedKey).toBe(
      categorySpendingKey({ categoryId: 'cat_food', yearMonth: MONTH, mutationVersion: 1 }),
    );
  });

  it("opening a spending row pushes that transaction's stacked detail", async () => {
    const { result } = await renderHook(() => useCategoryDetail());

    await act(async () => result.current.openTransaction('t1'));

    expect(mockRouterPush).toHaveBeenCalledTimes(1);
    expect(mockRouterPush).toHaveBeenCalledWith(stackedTransactionDetailRoute('t1'));
  });

  it("a failed lookup over a row's account reads refreshErrorWithData, and retry asks the lookup again for the row ids", async () => {
    mockAccountsRead.lookupFailedIds = { [t1.account_id]: true };
    mockReadTransactions.mockResolvedValue([t1]);
    const { result } = await renderHook(() => useCategoryDetail());
    await act(async () => {
      fireFocus();
    });

    await waitFor(() => expect(result.current.state.viewState).toBe('refreshErrorWithData'));
    expect(rowIds(result.current.state.spendingCard)).toEqual(['t1']);
    expect(result.current.state.hero).toBeDefined();
    expect(result.current.state.budgetsCard).toBeDefined();
    const asked = mockLoadAccountLookup.mock.calls.length;

    await act(async () => result.current.retry());

    expect(mockLoadAccountLookup.mock.calls.length).toBeGreaterThan(asked);
    expect(mockLoadAccountLookup).toHaveBeenLastCalledWith([t1.account_id]);
  });

  it("MA-340: a lookup failure marked on an account outside the rows leaves the screen ready while a row's account is missing", async () => {
    mockAccountsRead.lookupFailedIds = { acc_elsewhere: true };
    mockReadTransactions.mockResolvedValue([t1]);
    const { result } = await renderHook(() => useCategoryDetail());
    await act(async () => {
      fireFocus();
    });

    await waitFor(() => expect(rowIds(result.current.state.spendingCard)).toEqual(['t1']));
    expect(result.current.state.viewState).toBe('ready');
  });

  it('a lookup that resolved every row account leaves the screen ready', async () => {
    mockReadTransactions.mockResolvedValue([t1]);
    const { result } = await renderHook(() => useCategoryDetail());
    await act(async () => {
      fireFocus();
    });

    await waitFor(() => expect(rowIds(result.current.state.spendingCard)).toEqual(['t1']));
    expect(result.current.state.viewState).toBe('ready');
    expect(mockLoadAccountLookup).toHaveBeenCalledWith([t1.account_id]);
  });

  it('unmount resets the spending store', async () => {
    const { result, unmount } = await renderHook(() => useCategoryDetail());
    await act(async () => {
      fireFocus();
    });
    await waitFor(() => expect(rowIds(result.current.state.spendingCard)).toEqual(['t1', 't2']));

    await unmount();

    expect(useCategorySpendingStore.getState().status).toBe('idle');
    expect(useCategorySpendingStore.getState().requestedKey).toBeUndefined();
    expect(useCategorySpendingStore.getState().transactions).toEqual([]);
  });
});

describe('useCategoryDetail spending card count and See all (MA-337)', () => {
  it('seeAllSpending seeds the category and the shown month, then jumps to transactions with the screen navigation', async () => {
    mockRouteParams = { id: 'cat_food', month: '2026-09' };
    const { result } = await renderHook(() => useCategoryDetail());

    await act(async () => result.current.seeAllSpending());

    expect(mockSeedCategoryFilter).toHaveBeenCalledTimes(1);
    expect(mockSeedCategoryFilter).toHaveBeenCalledWith('cat_food', '2026-09');
    expect(mockJumpToTab).toHaveBeenCalledTimes(1);
    expect(mockJumpToTab).toHaveBeenCalledWith(mockNavigation, 'transactions');
    expect(mockSeedCategoryFilter.mock.invocationCallOrder[0]).toBeLessThan(
      mockJumpToTab.mock.invocationCallOrder[0],
    );
  });

  it('a rejected read gives the error body, and retrySpending reads again and lands the rows with the count', async () => {
    mockReadTransactions
      .mockRejectedValueOnce(new Error('database unavailable'))
      .mockResolvedValue([t1, t2]);
    mockReadCount.mockResolvedValue(12);
    const { result } = await renderHook(() => useCategoryDetail());
    await act(async () => {
      fireFocus();
    });
    await waitFor(() => expect(result.current.state.spendingCard?.body).toBe('error'));
    expect(result.current.state.spendingCard?.count).toBeUndefined();
    expect(result.current.state.spendingCard?.showSeeAll).toBe(true);

    await act(async () => result.current.retrySpending());

    await waitFor(() => expect(result.current.state.spendingCard?.body).toBe('rows'));
    expect(result.current.state.spendingCard?.count).toBe(12);
    expect(rowIds(result.current.state.spendingCard)).toEqual(['t1', 't2']);
    expect(mockReadTransactions).toHaveBeenCalledTimes(2);
    expect(mockReadTransactions).toHaveBeenLastCalledWith('cat_food', MONTH);
  });

  it.each([
    ['ready', () => mockReadTransactions.mockResolvedValue([t1, t2])],
    ['error', () => mockReadTransactions.mockRejectedValue(new Error('database unavailable'))],
  ])(
    'a store key %s at another mutationVersion gives the loading body',
    async (status, arrange) => {
      arrange();
      await useCategorySpendingStore
        .getState()
        .ensure({ categoryId: 'cat_food', yearMonth: MONTH, mutationVersion: 0 });
      expect(useCategorySpendingStore.getState().status).toBe(status);
      mockMutationVersion = 1;

      const { result } = await renderHook(() => useCategoryDetail());

      expect(result.current.state.spendingCard?.body).toBe('loading');
      expect(result.current.state.spendingCard?.count).toBeUndefined();
      expect(result.current.state.spendingCard?.showSeeAll).toBe(false);
      expect(result.current.state.spendingCard?.rows).toEqual([]);
    },
  );
});

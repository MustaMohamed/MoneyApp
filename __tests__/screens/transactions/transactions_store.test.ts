import { TransactionType } from '@/constants/enums';
import {
  countActiveFilters,
  formatAppliedFilterSummary,
} from '@/modules/transactions/screens/transactions/filter/filter.helpers';
import {
  EMPTY_FILTERS,
  type AdvancedFilters,
} from '@/modules/transactions/screens/transactions/filter/filter.store';
import { totalsScopeKey } from '@/modules/transactions/screens/transactions/transactions.helpers';
import {
  type TransactionTotalsState,
  useTransactionsScreenStore,
} from '@/modules/transactions/store/transactions.store';

beforeEach(() => {
  useTransactionsScreenStore.getState().reset();
});

describe('useTransactionsScreenStore initial state', () => {
  it('starts with empty search, "all" filter, a month period, and empty applied filters', () => {
    const s = useTransactionsScreenStore.getState();
    expect(s.searchQuery).toBe('');
    expect(s.activeFilter).toBe('all');
    expect(s.period.type).toBe('month');
    expect(s.appliedFilters).toEqual(EMPTY_FILTERS);
    expect(s.totals).toBeNull();
    expect(s.totalsYearMonth).toBeNull();
    expect(s.totalsQueryKey).toBeNull();
  });

  it('seeds the period with the current year-month string', () => {
    const s = useTransactionsScreenStore.getState();
    expect(s.period.yearMonth).toMatch(/^\d{4}-\d{2}$/);
  });
});

describe('useTransactionsScreenStore totals ownership', () => {
  const JULY_KEY = 'july';
  const JULY_SEARCH_KEY = 'july:coffee';
  const AUGUST_KEY = 'august';
  const older: Omit<TransactionTotalsState, 'queryKey'> = {
    current: { incomeEgp: 100, expenseEgp: 80, netEgp: 20 },
    previous: null,
    days: [],
    matchCount: 0,
    matchNetEgp: 0,
  };
  const newer: Omit<TransactionTotalsState, 'queryKey'> = {
    current: { incomeEgp: 300, expenseEgp: 100, netEgp: 200 },
    previous: null,
    days: [],
    matchCount: 0,
    matchNetEgp: 0,
  };

  it('accepts only the latest request for a month', () => {
    const store = useTransactionsScreenStore.getState();
    const first = store.beginTotalsRequest(JULY_KEY, '2026-07', undefined).requestId;
    const second = useTransactionsScreenStore
      .getState()
      .beginTotalsRequest(JULY_KEY, '2026-07', undefined).requestId;

    expect(useTransactionsScreenStore.getState().resolveTotals(JULY_KEY, first, older)).toBe(false);
    expect(useTransactionsScreenStore.getState().resolveTotals(JULY_KEY, second, newer)).toBe(true);
    expect(useTransactionsScreenStore.getState().totals).toEqual({ ...newer, queryKey: JULY_KEY });
  });

  it('rejects completion owned by another month', () => {
    const july = useTransactionsScreenStore
      .getState()
      .beginTotalsRequest(JULY_KEY, '2026-07', undefined).requestId;
    useTransactionsScreenStore.getState().beginTotalsRequest(AUGUST_KEY, '2026-08', undefined);

    expect(useTransactionsScreenStore.getState().resolveTotals(JULY_KEY, july, older)).toBe(false);
    expect(useTransactionsScreenStore.getState()).toMatchObject({
      totals: null,
      totalsYearMonth: '2026-08',
      totalsQueryKey: AUGUST_KEY,
    });
  });

  it('rejects completion owned by another query key', () => {
    useTransactionsScreenStore.getState().beginTotalsRequest(JULY_KEY, '2026-07', undefined);
    const search = useTransactionsScreenStore
      .getState()
      .beginTotalsRequest(JULY_SEARCH_KEY, '2026-07', undefined).requestId;

    expect(useTransactionsScreenStore.getState().resolveTotals(JULY_KEY, search, older)).toBe(
      false,
    );
    expect(useTransactionsScreenStore.getState()).toMatchObject({
      totals: null,
      totalsYearMonth: '2026-07',
      totalsQueryKey: JULY_SEARCH_KEY,
    });
    expect(
      useTransactionsScreenStore.getState().resolveTotals(JULY_SEARCH_KEY, search, newer),
    ).toBe(true);
    expect(useTransactionsScreenStore.getState().totals).toEqual({
      ...newer,
      queryKey: JULY_SEARCH_KEY,
    });
  });

  it('preserves only same-month totals, across a key change', () => {
    const first = useTransactionsScreenStore
      .getState()
      .beginTotalsRequest(JULY_KEY, '2026-07', undefined).requestId;
    useTransactionsScreenStore.getState().resolveTotals(JULY_KEY, first, older);

    const search = useTransactionsScreenStore
      .getState()
      .beginTotalsRequest(JULY_SEARCH_KEY, '2026-07', undefined);
    expect(useTransactionsScreenStore.getState().totals).toEqual({ ...older, queryKey: JULY_KEY });
    expect(useTransactionsScreenStore.getState().totalsQueryKey).toBe(JULY_SEARCH_KEY);
    expect(search.keptTotals).toBe(true);

    const august = useTransactionsScreenStore
      .getState()
      .beginTotalsRequest(AUGUST_KEY, '2026-08', undefined);
    expect(useTransactionsScreenStore.getState().totals).toBeNull();
    expect(august.keptTotals).toBe(false);
  });

  it('stamps the resolved data with the key it was computed for, which a same-month begin keeps', () => {
    const first = useTransactionsScreenStore
      .getState()
      .beginTotalsRequest(JULY_KEY, '2026-07', undefined).requestId;
    useTransactionsScreenStore.getState().resolveTotals(JULY_KEY, first, older);
    expect(useTransactionsScreenStore.getState().totals?.queryKey).toBe(JULY_KEY);

    useTransactionsScreenStore.getState().beginTotalsRequest(JULY_SEARCH_KEY, '2026-07', undefined);
    expect(useTransactionsScreenStore.getState()).toMatchObject({
      totalsQueryKey: JULY_SEARCH_KEY,
      totals: { queryKey: JULY_KEY },
    });
  });

  describe('account scope (MA-107)', () => {
    const JULY_SCOPED_KEY = 'july:scoped';
    const store = () => useTransactionsScreenStore.getState();

    function landJuly(accountIds: string[] | undefined): void {
      const { requestId } = store().beginTotalsRequest(JULY_KEY, '2026-07', accountIds);
      store().resolveTotals(JULY_KEY, requestId, older);
    }

    it.each<[string, string[] | undefined, string[] | undefined]>([
      ['all accounts to one', undefined, ['acc-1']],
      ['one account to another', ['acc-1'], ['acc-2']],
      ['one account to two', ['acc-1'], ['acc-1', 'acc-2']],
      ['two accounts back to all', ['acc-1', 'acc-2'], []],
    ])('drops same-month totals from %s', (_, from, to) => {
      landJuly(from);

      const { keptTotals } = store().beginTotalsRequest(JULY_SCOPED_KEY, '2026-07', to);

      expect(keptTotals).toBe(false);
      expect(store().totals).toBeNull();
      expect(store().totalsQueryKey).toBe(JULY_SCOPED_KEY);
    });

    it.each<[string, string[] | undefined, string[] | undefined]>([
      ['the same ids in another order', ['acc-1', 'acc-2'], ['acc-2', 'acc-1']],
      ['no ids and an empty list, both all accounts', undefined, []],
      ['one id and that id repeated', ['acc-1'], ['acc-1', 'acc-1']],
    ])('keeps same-month totals across a key change with %s', (_, from, to) => {
      landJuly(from);

      const { keptTotals } = store().beginTotalsRequest(JULY_SCOPED_KEY, '2026-07', to);

      expect(store().totals).toEqual({ ...older, queryKey: JULY_KEY });
      expect(keptTotals).toBe(true);
    });

    it('reports totals for the held scope only, never for another filter or another month', () => {
      store().beginTotalsRequest(JULY_KEY, '2026-07', ['acc-1']);
      expect(store().beginTotalsRequest(JULY_KEY, '2026-07', ['acc-1']).keptTotals).toBe(false);

      const fromLanded: Array<[string, string, string[] | undefined, boolean]> = [
        [JULY_SCOPED_KEY, '2026-07', ['acc-1'], true],
        [JULY_SCOPED_KEY, '2026-07', ['acc-2'], false],
        [JULY_SCOPED_KEY, '2026-07', undefined, false],
        [AUGUST_KEY, '2026-08', ['acc-1'], false],
      ];
      for (const [queryKey, yearMonth, accountIds, kept] of fromLanded) {
        store().reset();
        landJuly(['acc-1']);
        expect(store().beginTotalsRequest(queryKey, yearMonth, accountIds).keptTotals).toBe(kept);
      }
    });

    it('names no loaded month before a resolve, after a refused resolve, or after a first load that only failed', () => {
      expect(store()).toHaveProperty('totalsLoadedYearMonth', undefined);

      const stale = store().beginTotalsRequest(JULY_KEY, '2026-07', undefined).requestId;
      const failed = store().beginTotalsRequest(JULY_KEY, '2026-07', undefined).requestId;
      expect(store().resolveTotals(JULY_KEY, stale, older)).toBe(false);
      expect(store().failTotals(JULY_KEY, failed)).toBe(true);

      expect(store()).toHaveProperty('totalsLoadedYearMonth', undefined);
    });

    it('names the request month once its totals resolve, and a same-month request under another filter keeps it', () => {
      landJuly(undefined);
      expect(store().totalsLoadedYearMonth).toBe('2026-07');

      store().beginTotalsRequest(JULY_SCOPED_KEY, '2026-07', ['acc-1']);

      expect(store()).toMatchObject({ totals: null, totalsLoadedYearMonth: '2026-07' });
    });

    it('clears the loaded month on a request for another month, and the way back does not restore it', () => {
      landJuly(undefined);
      expect(store().totalsLoadedYearMonth).toBe('2026-07');

      store().beginTotalsRequest(AUGUST_KEY, '2026-08', undefined);
      expect(store().totalsLoadedYearMonth).toBeUndefined();

      store().beginTotalsRequest(JULY_KEY, '2026-07', undefined);
      expect(store().totalsLoadedYearMonth).toBeUndefined();
    });

    it('publishes the totals and the loaded month in one update', () => {
      const { requestId } = store().beginTotalsRequest(JULY_KEY, '2026-07', undefined);
      const listener = jest.fn();
      const unsubscribe = useTransactionsScreenStore.subscribe(listener);

      store().resolveTotals(JULY_KEY, requestId, older);

      expect(listener).toHaveBeenCalledTimes(1);
      expect(store()).toMatchObject({
        totals: { queryKey: JULY_KEY },
        totalsLoadedYearMonth: '2026-07',
      });
      unsubscribe();
    });

    it('reset drops the held scope and the loaded month', () => {
      landJuly(['acc-1']);
      expect(store().totals).not.toBeNull();
      expect(store().totalsLoadedYearMonth).toBe('2026-07');

      store().reset();

      expect(store().totals).toBeNull();
      expect(store().totalsLoadedYearMonth).toBeUndefined();
      expect(store().beginTotalsRequest(JULY_KEY, '2026-07', ['acc-1']).keptTotals).toBe(false);
    });

    it('keeps the held totals object on a second request for a landed scope under the same key', () => {
      landJuly(['acc-1']);
      const held = store().totals;

      const { keptTotals } = store().beginTotalsRequest(JULY_KEY, '2026-07', ['acc-1']);

      expect(store().totals).toBe(held);
      expect(keptTotals).toBe(true);
      expect(keptTotals).toBe(store().totals !== null);
    });

    it('returns the scope key of the request month and ids, one string for either id order', () => {
      const first = store().beginTotalsRequest(JULY_KEY, '2026-07', ['acc-1', 'acc-2']);
      expect(first.scope).toBe(totalsScopeKey('2026-07', ['acc-1', 'acc-2']));
      expect(first.keptTotals).toBe(store().totals !== null);
      store().resolveTotals(JULY_KEY, first.requestId, older);

      const second = store().beginTotalsRequest(JULY_KEY, '2026-07', ['acc-2', 'acc-1']);
      expect(second.scope).toBe(first.scope);
      expect(second.keptTotals).toBe(store().totals !== null);
    });
  });

  it('reports whether a failed request still owns the current key', () => {
    const first = useTransactionsScreenStore
      .getState()
      .beginTotalsRequest(JULY_KEY, '2026-07', undefined).requestId;
    const second = useTransactionsScreenStore
      .getState()
      .beginTotalsRequest(JULY_SEARCH_KEY, '2026-07', undefined).requestId;

    expect(useTransactionsScreenStore.getState().failTotals(JULY_KEY, first)).toBe(false);
    expect(useTransactionsScreenStore.getState().failTotals(JULY_KEY, second)).toBe(false);
    expect(useTransactionsScreenStore.getState().failTotals(JULY_SEARCH_KEY, second)).toBe(true);
    expect(useTransactionsScreenStore.getState().totalsQueryKey).toBe(JULY_SEARCH_KEY);
  });

  it("keeps the scoped totals' identity when a new key resolves equal figures", () => {
    const scopedCurrent = { incomeEgp: 22300, expenseEgp: 10750, netEgp: 11550 };
    const scopedPrevious = { incomeEgp: 0, expenseEgp: 16900, netEgp: -16900 };
    const first = useTransactionsScreenStore
      .getState()
      .beginTotalsRequest(JULY_KEY, '2026-07', undefined).requestId;
    useTransactionsScreenStore.getState().resolveTotals(JULY_KEY, first, {
      current: { ...scopedCurrent },
      previous: { ...scopedPrevious },
      days: [],
      matchCount: 0,
      matchNetEgp: 0,
    });
    const heldCurrent = useTransactionsScreenStore.getState().totals?.current;
    const heldPrevious = useTransactionsScreenStore.getState().totals?.previous;

    const search = useTransactionsScreenStore
      .getState()
      .beginTotalsRequest(JULY_SEARCH_KEY, '2026-07', undefined).requestId;
    const days = [{ date: '2026-07-03', netEgp: -2100, count: 2 }];
    expect(
      useTransactionsScreenStore.getState().resolveTotals(JULY_SEARCH_KEY, search, {
        current: { ...scopedCurrent },
        previous: { ...scopedPrevious },
        days,
        matchCount: 2,
        matchNetEgp: -2100,
      }),
    ).toBe(true);

    const afterEqual = useTransactionsScreenStore.getState().totals;
    expect(afterEqual?.current).toBe(heldCurrent);
    expect(afterEqual?.previous).toBe(heldPrevious);
    expect(afterEqual).toMatchObject({ days, matchCount: 2, matchNetEgp: -2100 });

    const typed = useTransactionsScreenStore
      .getState()
      .beginTotalsRequest(`${JULY_SEARCH_KEY}:expense`, '2026-07', undefined).requestId;
    const changedCurrent = { incomeEgp: 22300, expenseEgp: 10000, netEgp: 12300 };
    useTransactionsScreenStore.getState().resolveTotals(`${JULY_SEARCH_KEY}:expense`, typed, {
      current: changedCurrent,
      previous: { ...scopedPrevious },
      days,
      matchCount: 2,
      matchNetEgp: -2100,
    });

    const afterUnequal = useTransactionsScreenStore.getState().totals;
    expect(afterUnequal?.current).not.toBe(heldCurrent);
    expect(afterUnequal?.current).toEqual(changedCurrent);
    expect(afterUnequal?.previous).toBe(heldPrevious);
  });
});

describe('useTransactionsScreenStore setters', () => {
  it('setSearchQuery updates the query', () => {
    useTransactionsScreenStore.getState().setSearchQuery('coffee');
    expect(useTransactionsScreenStore.getState().searchQuery).toBe('coffee');
  });

  it('setActiveFilter updates the active filter', () => {
    useTransactionsScreenStore.getState().setActiveFilter(TransactionType.Expense);
    expect(useTransactionsScreenStore.getState().activeFilter).toBe(TransactionType.Expense);
  });

  it('setSelectedMonth replaces the period with the selected month', () => {
    useTransactionsScreenStore.getState().setSelectedMonth('2026-08');
    expect(useTransactionsScreenStore.getState().period).toEqual({
      type: 'month',
      yearMonth: '2026-08',
    });
  });

  it('setAppliedFilters replaces the applied filters', () => {
    const next: AdvancedFilters = { ...EMPTY_FILTERS, accountIds: ['a1'] };
    useTransactionsScreenStore.getState().setAppliedFilters(next);
    expect(useTransactionsScreenStore.getState().appliedFilters).toEqual(next);
  });

  it('clearSearch empties the query without touching other fields', () => {
    useTransactionsScreenStore.getState().setSearchQuery('rent');
    useTransactionsScreenStore.getState().setActiveFilter(TransactionType.Income);
    useTransactionsScreenStore.getState().clearSearch();
    expect(useTransactionsScreenStore.getState().searchQuery).toBe('');
    expect(useTransactionsScreenStore.getState().activeFilter).toBe(TransactionType.Income);
  });
});

describe('useTransactionsScreenStore seedAccountFilter', () => {
  const accountsById = new Map([['acc1', { id: 'acc1', name: 'CIB' }]]);
  const categoriesById = new Map<string, { id: string; name: string }>();

  it('publishes the account filter, the month, and a cleared search and chip together', () => {
    useTransactionsScreenStore.getState().seedAccountFilter('acc1', '2026-09');

    const s = useTransactionsScreenStore.getState();
    expect(s.searchQuery).toBe('');
    expect(s.activeFilter).toBe('all');
    expect(s.period).toEqual({ type: 'month', yearMonth: '2026-09' });
    expect(s.appliedFilters).toEqual({ ...EMPTY_FILTERS, accountIds: ['acc1'] });
  });

  it('reads as exactly one active filter, labelled with the account name', () => {
    useTransactionsScreenStore.getState().seedAccountFilter('acc1', '2026-09');

    const { appliedFilters } = useTransactionsScreenStore.getState();
    expect(countActiveFilters(appliedFilters)).toBe(1);
    expect(formatAppliedFilterSummary(appliedFilters, accountsById, categoriesById)).toBe('CIB');
  });

  it('clears a typed search and a type chip that were already applied', () => {
    useTransactionsScreenStore.getState().setSearchQuery('coffee');
    useTransactionsScreenStore.getState().setActiveFilter(TransactionType.Expense);
    useTransactionsScreenStore
      .getState()
      .setAppliedFilters({ ...EMPTY_FILTERS, categoryIds: ['cat1'] });

    useTransactionsScreenStore.getState().seedAccountFilter('acc1', '2026-09');

    const s = useTransactionsScreenStore.getState();
    expect(s.searchQuery).toBe('');
    expect(s.activeFilter).toBe('all');
    expect(s.appliedFilters.categoryIds).toEqual([]);
  });

  it('leaves the totals slot to its own owner', () => {
    const requestId = useTransactionsScreenStore
      .getState()
      .beginTotalsRequest('august', '2026-08', undefined).requestId;
    useTransactionsScreenStore.getState().resolveTotals('august', requestId, {
      current: { incomeEgp: 100, expenseEgp: 80, netEgp: 20 },
      previous: null,
      days: [],
      matchCount: 0,
      matchNetEgp: 0,
    });

    useTransactionsScreenStore.getState().seedAccountFilter('acc1', '2026-09');

    const s = useTransactionsScreenStore.getState();
    expect(s.totalsYearMonth).toBe('2026-08');
    expect(s.totalsQueryKey).toBe('august');
    expect(s.totals?.current.netEgp).toBe(20);
  });
});

describe('useTransactionsScreenStore seedCategoryFilter', () => {
  const accountsById = new Map<string, { id: string; name: string }>();
  const categoriesById = new Map([['cat_food', { id: 'cat_food', name: 'Groceries' }]]);

  it('publishes the category, the month, a cleared search and chip and no account in one update', () => {
    useTransactionsScreenStore.getState().setSearchQuery('coffee');
    useTransactionsScreenStore.getState().setActiveFilter(TransactionType.Income);
    const listener = jest.fn();
    const unsubscribe = useTransactionsScreenStore.subscribe(listener);

    useTransactionsScreenStore.getState().seedCategoryFilter('cat_food', '2026-07');
    unsubscribe();

    const s = useTransactionsScreenStore.getState();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(s.searchQuery).toBe('');
    expect(s.activeFilter).toBe('all');
    expect(s.period).toEqual({ type: 'month', yearMonth: '2026-07' });
    expect(s.appliedFilters).toEqual({ ...EMPTY_FILTERS, categoryIds: ['cat_food'] });
    expect(s.appliedFilters.accountIds).toEqual([]);
  });

  it('leaves no account after an account seed', () => {
    useTransactionsScreenStore.getState().seedAccountFilter('acc1', '2026-09');

    useTransactionsScreenStore.getState().seedCategoryFilter('cat_food', '2026-07');

    const s = useTransactionsScreenStore.getState();
    expect(s.appliedFilters.accountIds).toEqual([]);
    expect(s.appliedFilters.categoryIds).toEqual(['cat_food']);
    expect(s.period).toEqual({ type: 'month', yearMonth: '2026-07' });
  });

  it('reads as exactly one active filter, labelled with the category name', () => {
    useTransactionsScreenStore.getState().seedCategoryFilter('cat_food', '2026-07');

    const { appliedFilters } = useTransactionsScreenStore.getState();
    expect(countActiveFilters(appliedFilters)).toBe(1);
    expect(formatAppliedFilterSummary(appliedFilters, accountsById, categoriesById)).toBe(
      'Groceries',
    );
  });

  it('leaves the totals slot to its own owner', () => {
    const requestId = useTransactionsScreenStore
      .getState()
      .beginTotalsRequest('august', '2026-08', undefined).requestId;
    useTransactionsScreenStore.getState().resolveTotals('august', requestId, {
      current: { incomeEgp: 100, expenseEgp: 80, netEgp: 20 },
      previous: null,
      days: [],
      matchCount: 0,
      matchNetEgp: 0,
    });

    useTransactionsScreenStore.getState().seedCategoryFilter('cat_food', '2026-07');

    const s = useTransactionsScreenStore.getState();
    expect(s.totalsYearMonth).toBe('2026-08');
    expect(s.totalsQueryKey).toBe('august');
    expect(s.totals?.current.netEgp).toBe(20);
  });
});

describe('useTransactionsScreenStore reset', () => {
  it('returns every field to its initial value', () => {
    useTransactionsScreenStore.getState().setSearchQuery('x');
    useTransactionsScreenStore.getState().setActiveFilter(TransactionType.Expense);
    useTransactionsScreenStore.getState().setSelectedMonth('2026-08');
    useTransactionsScreenStore
      .getState()
      .setAppliedFilters({ ...EMPTY_FILTERS, accountIds: ['a'] });
    useTransactionsScreenStore.getState().beginTotalsRequest('august', '2026-08', undefined);
    useTransactionsScreenStore.getState().reset();
    const s = useTransactionsScreenStore.getState();
    expect(s.searchQuery).toBe('');
    expect(s.activeFilter).toBe('all');
    expect(s.period.type).toBe('month');
    expect(s.appliedFilters).toEqual(EMPTY_FILTERS);
    expect(s.totalsYearMonth).toBeNull();
    expect(s.totalsQueryKey).toBeNull();
  });
});

describe('useTransactionsScreenStore any-transaction read (MA-093)', () => {
  function answer() {
    const { hasAnyTransaction, existenceVersion } = useTransactionsScreenStore.getState();
    return { hasAnyTransaction, existenceVersion };
  }

  it('starts with no answer and the request id at 0', () => {
    expect(answer()).toEqual({ hasAnyTransaction: undefined, existenceVersion: undefined });
    expect(useTransactionsScreenStore.getState().existenceRequestId).toBe(0);
  });

  it('of two requests the later wins, and the earlier answer publishes nothing', () => {
    const first = useTransactionsScreenStore.getState().beginExistenceRequest();
    const second = useTransactionsScreenStore.getState().beginExistenceRequest();

    expect(second).not.toBe(first);
    expect(useTransactionsScreenStore.getState().existenceRequestId).toBe(second);
    expect(useTransactionsScreenStore.getState().resolveExistence(first, 3, true)).toBe(false);
    expect(answer()).toEqual({ hasAnyTransaction: undefined, existenceVersion: undefined });

    expect(useTransactionsScreenStore.getState().resolveExistence(second, 4, false)).toBe(true);
    expect(answer()).toEqual({ hasAnyTransaction: false, existenceVersion: 4 });
  });

  it('publishes the answer and its version in one update', () => {
    const requestId = useTransactionsScreenStore.getState().beginExistenceRequest();
    const listener = jest.fn();
    const unsubscribe = useTransactionsScreenStore.subscribe(listener);

    useTransactionsScreenStore.getState().resolveExistence(requestId, 7, true);

    expect(listener).toHaveBeenCalledTimes(1);
    expect(answer()).toEqual({ hasAnyTransaction: true, existenceVersion: 7 });
    unsubscribe();
  });

  it('reports a failure as owned only for the latest request', () => {
    const first = useTransactionsScreenStore.getState().beginExistenceRequest();
    const second = useTransactionsScreenStore.getState().beginExistenceRequest();

    expect(useTransactionsScreenStore.getState().failExistence(first)).toBe(false);
    expect(useTransactionsScreenStore.getState().failExistence(second)).toBe(true);
  });

  it('a new request keeps the held answer in place', () => {
    const requestId = useTransactionsScreenStore.getState().beginExistenceRequest();
    useTransactionsScreenStore.getState().resolveExistence(requestId, 2, true);

    const next = useTransactionsScreenStore.getState().beginExistenceRequest();

    expect(next).not.toBe(requestId);
    expect(answer()).toEqual({ hasAnyTransaction: true, existenceVersion: 2 });
  });

  it('reset returns the answer to undefined and the request id to 0', () => {
    const requestId = useTransactionsScreenStore.getState().beginExistenceRequest();
    useTransactionsScreenStore.getState().resolveExistence(requestId, 5, true);
    expect(answer()).toEqual({ hasAnyTransaction: true, existenceVersion: 5 });

    useTransactionsScreenStore.getState().reset();

    expect(answer()).toEqual({ hasAnyTransaction: undefined, existenceVersion: undefined });
    expect(useTransactionsScreenStore.getState().existenceRequestId).toBe(0);
  });
});

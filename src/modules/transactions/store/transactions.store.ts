import { create } from 'zustand';
import { shallow } from 'zustand/shallow';

import { TransactionType } from '@/constants/enums';
import type {
  PeriodTotals,
  TransactionDayAggregate,
} from '@/modules/transactions/database/transactions';
import {
  EMPTY_FILTERS,
  type AdvancedFilters,
} from '@/modules/transactions/screens/transactions/filter/filter.store';
import {
  currentYearMonth,
  totalsScopeKey,
  type TransactionPeriod,
} from '@/modules/transactions/screens/transactions/transactions.helpers';
import { createMoneyAppSelectors } from '@/utils/zustand_selectors';

export type TransactionFilter = TransactionType | 'all';

export interface TransactionTotalsState {
  queryKey: string;
  current: PeriodTotals;
  previous: PeriodTotals | null;
  days: TransactionDayAggregate[];
  matchCount: number;
  matchNetEgp: number;
}

interface StateShape {
  searchQuery: string;
  activeFilter: TransactionFilter;
  period: TransactionPeriod;
  appliedFilters: AdvancedFilters;
  totals: TransactionTotalsState | null;
  /** The month of the latest request; `resolveTotals` is its one reader. */
  totalsYearMonth: string | null;
  /** The month and accounts filter of the latest request; held `totals` always belong to it. */
  totalsScope: string | undefined;
  /** The requested month once its totals have landed under any accounts filter; a request for another month clears it. */
  totalsLoadedYearMonth: string | undefined;
  totalsQueryKey: string | null;
  totalsRequestId: number;
  /** Whether any transaction exists at all; `undefined` until a read lands. */
  hasAnyTransaction: boolean | undefined;
  /** The `mutationVersion` the held answer was read at. */
  existenceVersion: number | undefined;
  existenceRequestId: number;
}

type TransactionsScreenStore = StateShape & {
  setSearchQuery: (q: string) => void;
  setActiveFilter: (f: TransactionFilter) => void;
  setSelectedMonth: (yearMonth: string) => void;
  setAppliedFilters: (f: AdvancedFilters) => void;
  seedAccountFilter: (accountId: string, yearMonth: string) => void;
  seedCategoryFilter: (categoryId: string, yearMonth: string) => void;
  clearSearch: () => void;
  beginTotalsRequest: (
    queryKey: string,
    yearMonth: string,
    accountIds: readonly string[] | undefined,
  ) => { requestId: number; scope: string; keptTotals: boolean };
  resolveTotals: (
    queryKey: string,
    requestId: number,
    totals: Omit<TransactionTotalsState, 'queryKey'>,
  ) => boolean;
  failTotals: (queryKey: string, requestId: number) => boolean;
  beginExistenceRequest: () => number;
  resolveExistence: (requestId: number, mutationVersion: number, hasAny: boolean) => boolean;
  failExistence: (requestId: number) => boolean;
  reset: () => void;
};

function initialState(): StateShape {
  return {
    searchQuery: '',
    activeFilter: 'all',
    period: { type: 'month', yearMonth: currentYearMonth() },
    appliedFilters: EMPTY_FILTERS,
    totals: null,
    totalsYearMonth: null,
    totalsScope: undefined,
    totalsLoadedYearMonth: undefined,
    totalsQueryKey: null,
    totalsRequestId: 0,
    hasAnyTransaction: undefined,
    existenceVersion: undefined,
    existenceRequestId: 0,
  };
}

// One publication: the screen's query and totals effects both key off these four fields.
function seededFilters(
  appliedFilters: AdvancedFilters,
  yearMonth: string,
): Pick<TransactionsScreenStore, 'searchQuery' | 'activeFilter' | 'period' | 'appliedFilters'> {
  return {
    searchQuery: '',
    activeFilter: 'all',
    period: { type: 'month', yearMonth },
    appliedFilters,
  };
}

export const useTransactionsScreenStore = createMoneyAppSelectors(
  create<TransactionsScreenStore>((set, get) => ({
    ...initialState(),
    setSearchQuery: (q) => set({ searchQuery: q }),
    setActiveFilter: (f) => set({ activeFilter: f }),
    setSelectedMonth: (yearMonth) => set({ period: { type: 'month', yearMonth } }),
    setAppliedFilters: (f) => set({ appliedFilters: f }),
    seedAccountFilter: (accountId, yearMonth) =>
      set(seededFilters({ ...EMPTY_FILTERS, accountIds: [accountId] }, yearMonth)),
    seedCategoryFilter: (categoryId, yearMonth) =>
      set(seededFilters({ ...EMPTY_FILTERS, categoryIds: [categoryId] }, yearMonth)),
    clearSearch: () => set({ searchQuery: '' }),
    beginTotalsRequest: (queryKey, yearMonth, accountIds) => {
      const state = get();
      const requestId = state.totalsRequestId + 1;
      const scope = totalsScopeKey(yearMonth, accountIds);
      const keptTotals = state.totalsScope === scope && state.totals !== null;
      set({
        totals: keptTotals ? state.totals : null,
        totalsYearMonth: yearMonth,
        totalsScope: scope,
        totalsLoadedYearMonth: state.totalsLoadedYearMonth === yearMonth ? yearMonth : undefined,
        totalsQueryKey: queryKey,
        totalsRequestId: requestId,
      });
      return { requestId, scope, keptTotals };
    },
    resolveTotals: (queryKey, requestId, totals) => {
      const state = get();
      if (state.totalsQueryKey !== queryKey || state.totalsRequestId !== requestId) return false;
      const held = state.totals;
      // M25: equal scoped figures keep their identity so the hero skips a keystroke's render.
      const current = held && shallow(held.current, totals.current) ? held.current : totals.current;
      const previous =
        held && shallow(held.previous, totals.previous) ? held.previous : totals.previous;
      set({
        totals: { ...totals, queryKey, current, previous },
        totalsLoadedYearMonth: state.totalsYearMonth ?? undefined,
      });
      return true;
    },
    failTotals: (queryKey, requestId) => {
      const state = get();
      return state.totalsQueryKey === queryKey && state.totalsRequestId === requestId;
    },
    beginExistenceRequest: () => {
      const requestId = get().existenceRequestId + 1;
      set({ existenceRequestId: requestId });
      return requestId;
    },
    resolveExistence: (requestId, mutationVersion, hasAny) => {
      if (get().existenceRequestId !== requestId) return false;
      set({ hasAnyTransaction: hasAny, existenceVersion: mutationVersion });
      return true;
    },
    failExistence: (requestId) => get().existenceRequestId === requestId,
    reset: () => set(initialState()),
  })),
);

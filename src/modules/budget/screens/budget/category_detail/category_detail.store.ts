import { create } from 'zustand';

import {
  budgetRepository,
  type IBudgetRepository,
} from '@/modules/budget/repositories/budget.repository';
import type { Transaction } from '@/modules/transactions/entities/transaction.entity';
import { createMoneyAppSelectors } from '@/utils/zustand_selectors';

export type CategorySpendingStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface CategorySpendingLoadInput {
  categoryId: string;
  yearMonth: string;
  mutationVersion: number;
}

interface CategorySpendingStoreShape {
  requestedKey: string | undefined;
  transactions: readonly Transaction[];
  count: number;
  status: CategorySpendingStatus;
}

interface CategorySpendingStoreActions {
  ensure: (input: CategorySpendingLoadInput) => Promise<void>;
  retry: (input: CategorySpendingLoadInput) => Promise<void>;
  reset: () => void;
}

type CategorySpendingStore = CategorySpendingStoreShape & CategorySpendingStoreActions;

type InFlight = {
  key: string;
  generation: number;
  promise: Promise<void>;
};

const NO_TRANSACTIONS: readonly Transaction[] = Object.freeze([]);

const INITIAL_STATE: CategorySpendingStoreShape = {
  requestedKey: undefined,
  transactions: NO_TRANSACTIONS,
  count: 0,
  status: 'idle',
};

export function categorySpendingKey(input: CategorySpendingLoadInput): string {
  return `${input.categoryId}:${input.yearMonth}:${input.mutationVersion}`;
}

export function createCategorySpendingStore(
  repository: Pick<
    IBudgetRepository,
    'getCategoryMonthTransactions' | 'getCategoryMonthTransactionCount'
  >,
) {
  let generation = 0;
  let inFlight: InFlight | undefined;

  return createMoneyAppSelectors(
    create<CategorySpendingStore>((set, get) => {
      const startRequest = (input: CategorySpendingLoadInput, force: boolean): Promise<void> => {
        const requestedKey = categorySpendingKey(input);
        if (inFlight?.key === requestedKey) return inFlight.promise;

        if (!force && get().requestedKey === requestedKey && get().status === 'ready') {
          return Promise.resolve();
        }

        const ownerGeneration = ++generation;
        set({ requestedKey, transactions: NO_TRANSACTIONS, count: 0, status: 'loading' });

        let repositoryRequest: Promise<[Transaction[], number]>;
        try {
          repositoryRequest = Promise.all([
            repository.getCategoryMonthTransactions(input.categoryId, input.yearMonth),
            repository.getCategoryMonthTransactionCount(input.categoryId, input.yearMonth),
          ]);
        } catch (error) {
          repositoryRequest = Promise.reject(error);
        }

        const request = repositoryRequest
          .then(
            ([transactions, count]) => {
              if (ownerGeneration !== generation) return;
              set({ transactions: Object.freeze(transactions), count, status: 'ready' });
            },
            (error: unknown) => {
              if (ownerGeneration !== generation) return;
              console.error('[categorySpendingStore] month transactions request failed:', error);
              set({ status: 'error' });
            },
          )
          .finally(() => {
            if (inFlight?.generation === ownerGeneration) inFlight = undefined;
          });

        inFlight = { key: requestedKey, generation: ownerGeneration, promise: request };
        return request;
      };

      return {
        ...INITIAL_STATE,
        ensure: (input) => startRequest(input, false),
        retry: (input) => startRequest(input, true),
        reset: () => {
          generation += 1;
          inFlight = undefined;
          set(INITIAL_STATE);
        },
      };
    }),
  );
}

export const useCategorySpendingStore = createCategorySpendingStore(budgetRepository);

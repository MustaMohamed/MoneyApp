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
  status: CategorySpendingStatus;
}

interface CategorySpendingStoreActions {
  ensure: (input: CategorySpendingLoadInput) => Promise<void>;
  retry: (input: CategorySpendingLoadInput) => Promise<void>;
  reset: () => void;
}

type CategorySpendingStore = CategorySpendingStoreShape & CategorySpendingStoreActions;

const NO_TRANSACTIONS: readonly Transaction[] = Object.freeze([]);

const INITIAL_STATE: CategorySpendingStoreShape = {
  requestedKey: undefined,
  transactions: NO_TRANSACTIONS,
  status: 'idle',
};

export function categorySpendingKey(input: CategorySpendingLoadInput): string {
  return `${input.categoryId}:${input.yearMonth}:${input.mutationVersion}`;
}

export function createCategorySpendingStore(
  repository: Pick<IBudgetRepository, 'getCategoryMonthTransactions'>,
) {
  let generation = 0;

  return createMoneyAppSelectors(
    create<CategorySpendingStore>((set, get) => {
      const startRequest = async (input: CategorySpendingLoadInput): Promise<void> => {
        const requestedKey = categorySpendingKey(input);
        const ownerGeneration = ++generation;
        set({ requestedKey, transactions: NO_TRANSACTIONS, status: 'loading' });

        try {
          const transactions = await repository.getCategoryMonthTransactions(
            input.categoryId,
            input.yearMonth,
          );
          if (ownerGeneration !== generation) return;
          set({ transactions, status: 'ready' });
        } catch (error) {
          if (ownerGeneration !== generation) return;
          console.error('[categorySpendingStore] month transactions request failed:', error);
          set({ status: 'error' });
        }
      };

      return {
        ...INITIAL_STATE,
        ensure: (input) => {
          const { requestedKey, status } = get();
          const isCurrent = requestedKey === categorySpendingKey(input);
          if (isCurrent && (status === 'loading' || status === 'ready')) return Promise.resolve();
          return startRequest(input);
        },
        retry: (input) => startRequest(input),
        reset: () => {
          generation += 1;
          set(INITIAL_STATE);
        },
      };
    }),
  );
}

export const useCategorySpendingStore = createCategorySpendingStore(budgetRepository);

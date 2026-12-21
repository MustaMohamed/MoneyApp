import { create } from 'zustand';

import type { Category, CategoryUsage } from '@/modules/categories/entities/category.entity';
import { CategoryReloadError } from '@/modules/categories/repositories/category.errors';
import {
  CategoryRepository,
  type ICategoryRepository,
  type NewCategoryInput,
  type UpdateCategoryInput,
} from '@/modules/categories/repositories/category.repository';
import { useCommitmentStore } from '@/modules/commitments/store/commitment.store';
import { useTransactionStore } from '@/modules/transactions/store/transaction.store';
import { createMoneyAppSelectors } from '@/utils/zustand_selectors';

export type { Category, CategoryUsage, NewCategoryInput, UpdateCategoryInput };

const INITIAL_STATE = { categories: [] as Category[], hasLoaded: false, loadError: false };

type CategoryStore = typeof INITIAL_STATE & {
  loadCategories: () => Promise<void>;
  addCategory: (data: NewCategoryInput) => Promise<void>;
  updateCategory: (id: string, data: UpdateCategoryInput) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  reassignAndDelete: (fromId: string, toId: string) => Promise<void>;
  getCategoryUsage: (id: string) => Promise<CategoryUsage>;
  reset: () => void;
};

export function createCategoryStore(
  repo: ICategoryRepository,
  announceTransactionWrite: () => void = () =>
    useTransactionStore.getState().announceExternalWrite(),
  announceCommitmentWrite: () => void = () => useCommitmentStore.getState().announceExternalWrite(),
) {
  let requestGeneration = 0;
  let lifecycleGeneration = 0;
  let sharedLoadPromise: Promise<void> | undefined;

  return createMoneyAppSelectors(
    create<CategoryStore>((set) => {
      const loadOwned = (force: boolean): Promise<void> => {
        if (!force && sharedLoadPromise) return sharedLoadPromise;

        const ownerGeneration = ++requestGeneration;
        set({ loadError: false });

        let request!: Promise<void>;
        request = (async () => {
          try {
            const categories = await repo.getAll();
            if (ownerGeneration !== requestGeneration) return;
            set({ categories, hasLoaded: true, loadError: false });
          } catch (error) {
            if (ownerGeneration !== requestGeneration) return;
            set({ loadError: true });
            console.error('[categoryStore] loadCategories failed:', error);
            throw error;
          } finally {
            if (sharedLoadPromise === request) sharedLoadPromise = undefined;
          }
        })();

        sharedLoadPromise = request;
        return request;
      };

      const mutateAndReload = async (operation: () => Promise<unknown>, label: string) => {
        const ownerLifecycle = lifecycleGeneration;
        try {
          await operation();
        } catch (error) {
          if (ownerLifecycle !== lifecycleGeneration) return;
          console.error(`[categoryStore] ${label} failed:`, error);
          throw error;
        }
        if (ownerLifecycle !== lifecycleGeneration) return;
        try {
          await loadOwned(true);
        } catch (error) {
          if (ownerLifecycle !== lifecycleGeneration) return;
          console.error(`[categoryStore] ${label} reload failed:`, error);
          throw new CategoryReloadError(error);
        }
      };

      return {
        ...INITIAL_STATE,

        loadCategories: () => loadOwned(false),

        addCategory: (data) => mutateAndReload(() => repo.add(data), 'addCategory'),

        updateCategory: (id, data) =>
          mutateAndReload(() => repo.update(id, data), 'updateCategory'),

        deleteCategory: (id) => mutateAndReload(() => repo.delete(id), 'deleteCategory'),

        reassignAndDelete: (fromId, toId) =>
          mutateAndReload(async () => {
            await repo.reassignAndDelete(fromId, toId);
            announceTransactionWrite();
            announceCommitmentWrite();
          }, 'reassignAndDelete'),

        getCategoryUsage: (id) => repo.getUsage(id),

        reset: () => {
          requestGeneration += 1;
          lifecycleGeneration += 1;
          sharedLoadPromise = undefined;
          set(INITIAL_STATE);
        },
      };
    }),
  );
}

export const useCategoryStore = createCategoryStore(new CategoryRepository());

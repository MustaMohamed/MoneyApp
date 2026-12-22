import { create } from 'zustand';

import type { Category, CategoryUsage } from '@/modules/categories/store/category.store';
import { createMoneyAppSelectors } from '@/utils/zustand_selectors';

interface CategoriesScreenStoreShape {
  editingCategory: Category | null;
  categoryToDelete: Category | null;
  usage: CategoryUsage | undefined;
}

type CategoriesScreenStore = CategoriesScreenStoreShape & {
  setEditingCategory: (c: Category | null) => void;
  setCategoryToDelete: (c: Category | null) => void;
  setUsage: (usage: CategoryUsage | undefined) => void;
  reset: () => void;
};

const INITIAL_STATE: CategoriesScreenStoreShape = {
  editingCategory: null,
  categoryToDelete: null,
  usage: undefined,
};

export const useCategoriesScreenStore = createMoneyAppSelectors(
  create<CategoriesScreenStore>((set) => ({
    ...INITIAL_STATE,
    setEditingCategory: (c) => set({ editingCategory: c }),
    setCategoryToDelete: (c) => set({ categoryToDelete: c }),
    setUsage: (usage) => set({ usage }),
    reset: () => set(INITIAL_STATE),
  })),
);

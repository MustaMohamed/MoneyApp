jest.mock('zustand/react/shallow', () => ({ useShallow: (sel: any) => sel }));
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn() }),
}));
const mockToastShow = jest.fn();
jest.mock('@/components/ui/toast', () => ({
  useToast: () => ({ toast: { show: mockToastShow } }),
}));
jest.mock('@/modules/categories/store/category.store', () => ({ useCategoryStore: jest.fn() }));
jest.mock('@/modules/categories/screens/settings/categories/categories.state', () => ({
  useCategoriesScreenState: jest.fn(),
}));
jest.mock('@/modules/categories/screens/settings/categories/categories.store', () => ({
  useCategoriesScreenStore: jest.fn(),
}));

import { act, renderHook } from '@testing-library/react-native';

import { CategoryType, PROTECTED_CATEGORY_IDS } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import {
  CategoryNameTakenError,
  CategoryReloadError,
} from '@/modules/categories/repositories/category.errors';
import { useCategories } from '@/modules/categories/screens/settings/categories/categories.hook';
import { useCategoryStore } from '@/modules/categories/store/category.store';
import type { Category, CategoryUsage } from '@/modules/categories/store/category.store';
import { attachMockSelectorStore } from '@/test_helpers/mock_zustand_selectors';

const realCategoriesStore = jest.requireActual<
  typeof import('@/modules/categories/screens/settings/categories/categories.store')
>('@/modules/categories/screens/settings/categories/categories.store');
const realCategoriesState = jest.requireActual<
  typeof import('@/modules/categories/screens/settings/categories/categories.state')
>('@/modules/categories/screens/settings/categories/categories.state');
const { useCategoriesScreenStore: realScreenStore } = realCategoriesStore;
const { useCategoriesScreenState: realScreenState } = realCategoriesState;

const mockedState = jest.requireMock<{ useCategoriesScreenState: jest.Mock }>(
  '@/modules/categories/screens/settings/categories/categories.state',
).useCategoriesScreenState;
const mockedStore = jest.requireMock<{ useCategoriesScreenStore: jest.Mock }>(
  '@/modules/categories/screens/settings/categories/categories.store',
).useCategoriesScreenStore;

describe('useCategoriesScreenStore — usage', () => {
  beforeEach(() => {
    realScreenStore.getState().reset();
  });

  it('has no usage in initial state', () => {
    expect(realScreenStore.getState().usage).toBeUndefined();
  });

  it('setUsage stores the counts and reset drops them', () => {
    realScreenStore.getState().setUsage(usageOf(47));
    expect(realScreenStore.getState().usage).toEqual(usageOf(47));

    realScreenStore.getState().reset();
    expect(realScreenStore.getState().usage).toBeUndefined();
  });

  it('reset preserves all other INITIAL_STATE fields (editingCategory, categoryToDelete)', () => {
    realScreenStore.getState().setUsage(usageOf(12));
    realScreenStore.getState().reset();
    const state = realScreenStore.getState();
    expect(state.editingCategory).toBeNull();
    expect(state.categoryToDelete).toBeNull();
    expect(state.usage).toBeUndefined();
  });
});

describe('useCategoriesScreenState — isDeleting', () => {
  beforeEach(() => {
    realScreenState.getState().reset();
  });

  it('has isDeleting of false in initial state', () => {
    const state = realScreenState.getState();
    expect(state.isDeleting).toBe(false);
  });

  it('setIsDeleting(true) sets isDeleting to true', () => {
    realScreenState.getState().setIsDeleting(true);
    expect(realScreenState.getState().isDeleting).toBe(true);
  });

  it('setIsDeleting(false) clears isDeleting back to false', () => {
    realScreenState.getState().setIsDeleting(true);
    realScreenState.getState().setIsDeleting(false);
    expect(realScreenState.getState().isDeleting).toBe(false);
  });

  it('reset sets isDeleting back to false', () => {
    realScreenState.getState().setIsDeleting(true);
    realScreenState.getState().reset();
    expect(realScreenState.getState().isDeleting).toBe(false);
  });

  it('reset preserves all other INITIAL_STATE fields', () => {
    realScreenState.getState().setIsDeleting(true);
    realScreenState.getState().setShowAddSheet(true);
    realScreenState.getState().setShowDeleteConfirm(true);
    realScreenState.getState().setShowReassignSheet(true);
    realScreenState.getState().setActiveTab(CategoryType.Income);
    realScreenState.getState().reset();
    const state = realScreenState.getState();
    expect(state.isDeleting).toBe(false);
    expect(state.showAddSheet).toBe(false);
    expect(state.showDeleteConfirm).toBe(false);
    expect(state.showReassignSheet).toBe(false);
    expect(state.activeTab).toBe('expense');
  });
});

// UI protection gates on `is_default === 1`, not on membership in `PROTECTED_CATEGORY_IDS`.
describe('PROTECTED_CATEGORY_IDS constant membership (TC-04)', () => {
  const isInProtectedList = (id: string): boolean =>
    (PROTECTED_CATEGORY_IDS as readonly string[]).includes(id);

  it('cat_other_expense is in PROTECTED_CATEGORY_IDS', () => {
    expect(isInProtectedList('cat_other_expense')).toBe(true);
  });

  it('cat_other_income is in PROTECTED_CATEGORY_IDS', () => {
    expect(isInProtectedList('cat_other_income')).toBe(true);
  });

  it('cat_groceries is NOT in PROTECTED_CATEGORY_IDS (but is still UI-protected via is_default=1)', () => {
    expect(isInProtectedList('cat_groceries')).toBe(false);
  });

  it('cat_food is NOT in PROTECTED_CATEGORY_IDS (but is still UI-protected via is_default=1)', () => {
    expect(isInProtectedList('cat_food')).toBe(false);
  });
});

const usageOf = (transactions: number): CategoryUsage => ({
  transactions,
  commitments: 0,
  budgets: 0,
  plans: 0,
});

const fakeExpenseCategory: Category = {
  id: 'cat_food',
  name: 'Food',
  type: 'expense' as any,
  icon: 'food-fork-drink',
  color: '#C9973A',
  is_default: 1,
  sort_order: 1,
  budget_group: null,
  created_at: '2026-01-01T00:00:00.000Z',
  updated_at: '2026-01-01T00:00:00.000Z',
};

let capturedSetIsDeleting: jest.Mock;
let capturedSetShowAddSheet: jest.Mock;
let capturedSetUsage: jest.Mock;
let capturedSetShowDeleteConfirm: jest.Mock;
let capturedSetShowReassignSheet: jest.Mock;
let capturedGetCategoryUsage: jest.Mock;

function setupMocks(
  overrides: {
    isDeleting?: boolean;
    usage?: CategoryUsage;
    categoryToDelete?: Category | null;
    showDeleteConfirm?: boolean;
    showReassignSheet?: boolean;
    addCategory?: jest.Mock;
    loadError?: boolean;
    reassignAndDelete?: jest.Mock;
    getCategoryUsage?: jest.Mock;
  } = {},
) {
  mockToastShow.mockClear();
  capturedSetIsDeleting = jest.fn();
  capturedSetShowAddSheet = jest.fn();
  capturedSetUsage = jest.fn();
  capturedSetShowDeleteConfirm = jest.fn();
  capturedSetShowReassignSheet = jest.fn();
  capturedGetCategoryUsage = overrides.getCategoryUsage ?? jest.fn().mockResolvedValue(usageOf(0));

  attachMockSelectorStore(mockedState, () => ({
    activeTab: 'expense',
    showAddSheet: false,
    showDeleteConfirm: overrides.showDeleteConfirm ?? false,
    showReassignSheet: overrides.showReassignSheet ?? false,
    isDeleting: overrides.isDeleting ?? false,
    setActiveTab: jest.fn(),
    setShowAddSheet: capturedSetShowAddSheet,
    setShowDeleteConfirm: capturedSetShowDeleteConfirm,
    setShowReassignSheet: capturedSetShowReassignSheet,
    setIsDeleting: capturedSetIsDeleting,
    setDeleteError: jest.fn(),
  }));

  attachMockSelectorStore(mockedStore, () => ({
    editingCategory: null,
    categoryToDelete: overrides.categoryToDelete ?? null,
    usage: overrides.usage,
    setEditingCategory: jest.fn(),
    setCategoryToDelete: jest.fn(),
    setUsage: capturedSetUsage,
  }));

  attachMockSelectorStore(useCategoryStore as unknown as jest.Mock, () => ({
    categories: [],
    loadError: overrides.loadError ?? false,
    addCategory: overrides.addCategory ?? jest.fn().mockResolvedValue(undefined),
    updateCategory: jest.fn().mockResolvedValue(undefined),
    deleteCategory: jest.fn().mockResolvedValue(undefined),
    reassignAndDelete: overrides.reassignAndDelete ?? jest.fn().mockResolvedValue(undefined),
    getCategoryUsage: capturedGetCategoryUsage,
  }));
}

describe('useCategories — usage + isDeleting in hook state', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    setupMocks();
  });

  it('exposes usage in state (default undefined)', async () => {
    const { result } = await renderHook(() => useCategories());
    expect(result.current.state.usage).toBeUndefined();
  });

  it('exposes isDeleting in state (default false)', async () => {
    const { result } = await renderHook(() => useCategories());
    expect(result.current.state.isDeleting).toBe(false);
  });

  it('handleDeletePress calls getCategoryUsage with correct id (TC-03)', async () => {
    capturedGetCategoryUsage.mockResolvedValueOnce(usageOf(0));
    const { result } = await renderHook(() => useCategories());

    await act(async () => {
      await result.current.handleDeletePress(fakeExpenseCategory);
    });

    expect(capturedGetCategoryUsage).toHaveBeenCalledWith('cat_food');
  });

  it('handleDeletePress opens DeleteConfirmationDialog when count = 0 (TC-03)', async () => {
    capturedGetCategoryUsage.mockResolvedValueOnce(usageOf(0));
    const { result } = await renderHook(() => useCategories());

    await act(async () => {
      await result.current.handleDeletePress(fakeExpenseCategory);
    });

    expect(capturedSetShowDeleteConfirm).toHaveBeenCalledWith(true);
    expect(capturedSetShowReassignSheet).not.toHaveBeenCalledWith(true);
  });

  it('handleDeletePress opens ReassignSheet when count > 0 (TC-01, TC-02)', async () => {
    capturedGetCategoryUsage.mockResolvedValueOnce(usageOf(47));
    const { result } = await renderHook(() => useCategories());

    await act(async () => {
      await result.current.handleDeletePress(fakeExpenseCategory);
    });

    expect(capturedSetShowReassignSheet).toHaveBeenCalledWith(true);
    expect(capturedSetShowDeleteConfirm).not.toHaveBeenCalledWith(true);
  });

  it('handleDeletePress stores the count in usage before branching', async () => {
    capturedGetCategoryUsage.mockResolvedValueOnce(usageOf(47));
    const { result } = await renderHook(() => useCategories());

    await act(async () => {
      await result.current.handleDeletePress(fakeExpenseCategory);
    });

    expect(capturedSetUsage).toHaveBeenCalledWith(usageOf(47));
  });

  it('handleDeletePress calls setIsDeleting(true) then setIsDeleting(false) — finally block', async () => {
    capturedGetCategoryUsage.mockResolvedValueOnce(usageOf(0));
    const { result } = await renderHook(() => useCategories());

    await act(async () => {
      await result.current.handleDeletePress(fakeExpenseCategory);
    });

    expect(capturedSetIsDeleting).toHaveBeenNthCalledWith(1, true);
    expect(capturedSetIsDeleting).toHaveBeenNthCalledWith(2, false);
  });

  it('handleDeletePress shows a danger toast and opens nothing when the usage read fails (TC-09)', async () => {
    capturedGetCategoryUsage.mockRejectedValueOnce(new Error('DB error'));
    const { result } = await renderHook(() => useCategories());

    await act(async () => {
      await result.current.handleDeletePress(fakeExpenseCategory);
    });

    expect(mockToastShow).toHaveBeenCalledTimes(1);
    expect(mockToastShow).toHaveBeenCalledWith({
      label: Strings.categoriesDeleteError,
      variant: 'danger',
    });
    expect(capturedSetIsDeleting).toHaveBeenNthCalledWith(1, true);
    expect(capturedSetIsDeleting).toHaveBeenNthCalledWith(2, false);
    expect(capturedSetShowDeleteConfirm).not.toHaveBeenCalledWith(true);
    expect(capturedSetShowReassignSheet).not.toHaveBeenCalledWith(true);
  });
});

describe('useCategories — handleSave name-duplicate error (TC-06)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('re-throws when addCategory rejects with a duplicate name error', async () => {
    setupMocks({ addCategory: jest.fn().mockRejectedValue(new CategoryNameTakenError()) });

    const { result } = await renderHook(() => useCategories());

    await expect(
      act(async () => {
        await result.current.handleSave({
          name: 'Food',
          type: 'expense' as any,
          icon: 'food-fork-drink',
          color: '#C9',
        });
      }),
    ).rejects.toThrow(CategoryNameTakenError);
  });
});

describe('useCategories — handleSave when the reload after the write fails', () => {
  const input = {
    name: 'Food',
    type: CategoryType.Expense,
    icon: 'food-fork-drink',
    color: '#C9',
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('closes the sheet and resolves when the write committed and its reload failed', async () => {
    setupMocks({
      addCategory: jest.fn().mockRejectedValue(new CategoryReloadError(new Error('reload failed'))),
      loadError: true,
    });
    const { result } = await renderHook(() => useCategories());

    await act(async () => {
      await result.current.handleSave(input);
    });

    expect(capturedSetShowAddSheet).toHaveBeenCalledWith(false);
  });

  it('re-throws a failed write and leaves the sheet open beside a load error left by an earlier load', async () => {
    const writeFailure = new Error('write failed');
    setupMocks({ addCategory: jest.fn().mockRejectedValue(writeFailure), loadError: true });
    const { result } = await renderHook(() => useCategories());

    await expect(
      act(async () => {
        await result.current.handleSave(input);
      }),
    ).rejects.toBe(writeFailure);
    expect(capturedSetShowAddSheet).not.toHaveBeenCalledWith(false);
  });

  it('re-throws a refused duplicate beside a load error left by an earlier load', async () => {
    setupMocks({
      addCategory: jest.fn().mockRejectedValue(new CategoryNameTakenError()),
      loadError: true,
    });
    const { result } = await renderHook(() => useCategories());

    await expect(
      act(async () => {
        await result.current.handleSave(input);
      }),
    ).rejects.toThrow(CategoryNameTakenError);
    expect(capturedSetShowAddSheet).not.toHaveBeenCalledWith(false);
  });
});

describe('useCategories — handleReassignConfirm error propagation (TC-09)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('re-throws when reassignAndDelete rejects', async () => {
    const dbError = new Error('DB write failed');
    setupMocks({
      reassignAndDelete: jest.fn().mockRejectedValue(dbError),
      categoryToDelete: fakeExpenseCategory,
    });

    const { result } = await renderHook(() => useCategories());

    await expect(
      act(async () => {
        await result.current.handleReassignConfirm('cat_food');
      }),
    ).rejects.toThrow('DB write failed');
  });
});

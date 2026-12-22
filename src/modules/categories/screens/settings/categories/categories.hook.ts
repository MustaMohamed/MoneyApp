import { useRouter } from 'expo-router';
import { useCallback, useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { useToast } from '@/components/ui/toast';
import { Strings } from '@/constants/strings';
import { CategoryReloadError } from '@/modules/categories/repositories/category.errors';
import type {
  Category,
  NewCategoryInput,
  UpdateCategoryInput,
} from '@/modules/categories/store/category.store';
import { useCategoryStore } from '@/modules/categories/store/category.store';

import { blocksDelete } from './categories.helpers';
import { useCategoriesScreenState } from './categories.state';
import { useCategoriesScreenStore } from './categories.store';

/** A committed write whose list reload failed is done; the screen's load error reports the reload. */
async function settleCommittedWrite(write: Promise<void>): Promise<void> {
  try {
    await write;
  } catch (error) {
    if (!(error instanceof CategoryReloadError)) throw error;
  }
}

export function useCategories() {
  const router = useRouter();
  const { toast } = useToast();
  const { categories, hasLoaded, loadError } = useCategoryStore(
    useShallow((s) => ({
      categories: s.categories,
      hasLoaded: s.hasLoaded,
      loadError: s.loadError,
    })),
  );
  const loadCategories = useCategoryStore.getState().loadCategories;
  const addCategory = useCategoryStore.getState().addCategory;
  const updateCategory = useCategoryStore.getState().updateCategory;
  const deleteCategory = useCategoryStore.getState().deleteCategory;
  const reassignAndDelete = useCategoryStore.getState().reassignAndDelete;
  const getCategoryUsage = useCategoryStore.getState().getCategoryUsage;
  const { editingCategory, categoryToDelete, usage } = useCategoriesScreenStore(
    useShallow((s) => ({
      editingCategory: s.editingCategory,
      categoryToDelete: s.categoryToDelete,
      usage: s.usage,
    })),
  );
  const setEditingCategory = useCategoriesScreenStore.getState().setEditingCategory;
  const setCategoryToDelete = useCategoriesScreenStore.getState().setCategoryToDelete;
  const setUsage = useCategoriesScreenStore.getState().setUsage;
  const { activeTab, showAddSheet, showDeleteConfirm, showReassignSheet, isDeleting, deleteError } =
    useCategoriesScreenState(
      useShallow((s) => ({
        activeTab: s.activeTab,
        showAddSheet: s.showAddSheet,
        showDeleteConfirm: s.showDeleteConfirm,
        showReassignSheet: s.showReassignSheet,
        isDeleting: s.isDeleting,
        deleteError: s.deleteError,
      })),
    );
  const setActiveTab = useCategoriesScreenState.getState().setActiveTab;
  const setShowAddSheet = useCategoriesScreenState.getState().setShowAddSheet;
  const setShowDeleteConfirm = useCategoriesScreenState.getState().setShowDeleteConfirm;
  const setShowReassignSheet = useCategoriesScreenState.getState().setShowReassignSheet;
  const setIsDeleting = useCategoriesScreenState.getState().setIsDeleting;
  const setDeleteError = useCategoriesScreenState.getState().setDeleteError;

  const displayedCategories = useMemo(
    () => categories.filter((c) => c.type === activeTab),
    [activeTab, categories],
  );
  const defaultCategories = useMemo(
    () => displayedCategories.filter((c) => c.is_default === 1),
    [displayedCategories],
  );
  const customCategories = useMemo(
    () => displayedCategories.filter((c) => c.is_default === 0),
    [displayedCategories],
  );
  const customCount = useMemo(
    () => categories.filter((c) => c.is_default === 0).length,
    [categories],
  );
  const isAtLimit = customCount >= 30;

  const openAddSheet = useCallback(() => {
    setEditingCategory(null);
    setShowAddSheet(true);
  }, [setEditingCategory, setShowAddSheet]);

  const openEditSheet = useCallback(
    (category: Category) => {
      setEditingCategory(category);
      setShowAddSheet(true);
    },
    [setEditingCategory, setShowAddSheet],
  );

  const closeSheet = useCallback(() => {
    setShowAddSheet(false);
    setEditingCategory(null);
  }, [setEditingCategory, setShowAddSheet]);

  const openDeleteConfirm = useCallback(
    (category: Category) => {
      setCategoryToDelete(category);
      setShowDeleteConfirm(true);
    },
    [setCategoryToDelete, setShowDeleteConfirm],
  );

  const openReassignSheet = useCallback(
    (category: Category) => {
      setCategoryToDelete(category);
      setShowReassignSheet(true);
    },
    [setCategoryToDelete, setShowReassignSheet],
  );

  const closeDeleteFlow = useCallback(() => {
    setCategoryToDelete(null);
    setShowDeleteConfirm(false);
    setShowReassignSheet(false);
    setUsage(undefined);
    setDeleteError(undefined);
  }, [setCategoryToDelete, setDeleteError, setShowDeleteConfirm, setShowReassignSheet, setUsage]);

  const handleSave = useCallback(
    async (data: NewCategoryInput | UpdateCategoryInput) => {
      if (editingCategory) {
        await settleCommittedWrite(updateCategory(editingCategory.id, data));
      } else {
        // `addCategory` throws `CategoryNameTakenError` on a name+type collision; the sheet surfaces it.
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- else-branch means editingCategory is null, so data is always NewCategoryInput
        await settleCommittedWrite(addCategory(data as NewCategoryInput));
      }
      closeSheet();
    },
    [addCategory, closeSheet, editingCategory, updateCategory],
  );

  /** The protected-ID guard lives in `CategoryRow`; this never sees a protected ID. */
  const handleDeletePress = useCallback(
    async (category: Category) => {
      setIsDeleting(true);
      try {
        const categoryUsage = await getCategoryUsage(category.id);
        setUsage(categoryUsage);
        if (blocksDelete(categoryUsage)) {
          openReassignSheet(category);
        } else {
          openDeleteConfirm(category);
        }
      } catch {
        toast.show({ label: Strings.categoriesDeleteError, variant: 'danger' });
      } finally {
        setIsDeleting(false);
      }
    },
    [getCategoryUsage, openDeleteConfirm, openReassignSheet, setIsDeleting, setUsage, toast],
  );

  const handleDeleteConfirm = useCallback(async () => {
    if (!categoryToDelete) return;
    setDeleteError(undefined);
    setIsDeleting(true);
    try {
      await settleCommittedWrite(deleteCategory(categoryToDelete.id));
      closeDeleteFlow();
    } catch {
      setDeleteError(Strings.categoriesDeleteError);
    } finally {
      setIsDeleting(false);
    }
  }, [categoryToDelete, closeDeleteFlow, deleteCategory, setDeleteError, setIsDeleting]);

  /** `reassignAndDelete` is atomic and throws on rollback; the caller surfaces the error. */
  const handleReassignConfirm = useCallback(
    async (toId: string) => {
      if (!categoryToDelete) return;
      await settleCommittedWrite(reassignAndDelete(categoryToDelete.id, toId));
      closeDeleteFlow();
    },
    [categoryToDelete, closeDeleteFlow, reassignAndDelete],
  );

  /** The protected "Other" categories are valid reassign targets, so they stay in the list. */
  const reassignOptions = useMemo(
    () =>
      categories.filter(
        // Only the first access needs `?.`; `&&` short-circuits and narrows the right-hand side.
        (c) => c.type === categoryToDelete?.type && c.id !== categoryToDelete.id,
      ),
    [categories, categoryToDelete],
  );

  const goBack = useCallback(() => router.back(), [router]);
  const retryLoad = useCallback(async () => {
    try {
      await loadCategories();
    } catch {
      // The category store owns the retryable error state.
    }
  }, [loadCategories]);

  return {
    state: {
      defaultCategories,
      customCategories,
      isAtLimit,
      hasLoaded,
      loadError,
      activeTab,
      showAddSheet,
      editingCategory,
      categoryToDelete,
      showDeleteConfirm,
      showReassignSheet,
      reassignOptions,
      usage,
      isDeleting,
      deleteError,
    },
    setActiveTab,
    openAddSheet,
    openEditSheet,
    closeSheet,
    handleSave,
    handleDeletePress,
    handleDeleteConfirm,
    handleReassignConfirm,
    closeDeleteFlow,
    retryLoad,
    goBack,
  };
}

import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { useToast } from '@/components/ui/toast';
import { BudgetGroup, CategoryType } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import type {
  Budget,
  BudgetMonthGroupMap,
  SpendingPlanWithCategories,
} from '@/modules/budget/entities/budget.entity';
import {
  buildBudgetCopyRows,
  buildCategoryBudgetRows,
  resolveBudgetPresentation,
  resolveMonthLifecycle,
} from '@/modules/budget/screens/budget/budget.helpers';
import {
  buildBudgetRuleLens,
  hasBudgetRuleIncome,
  resolveBudgetRuleGroup,
  resolveBudgetRuleGroups,
} from '@/modules/budget/screens/budget/budget_buckets.helpers';
import type { NamedBudgetVM } from '@/modules/budget/screens/budget/budget_categories.types';
import { buildBudgetCategoriesSummary } from '@/modules/budget/screens/budget/budget_categories_summary.helpers';
import { useIncomeSheetState } from '@/modules/budget/screens/budget/components/income_sheet.state';
import { buildEmptyMonthPreview } from '@/modules/budget/screens/budget/empty_month_preview.helpers';
import {
  buildBudgetSectionHeader,
  buildBudgetStateChips,
  filterBudgetRows,
  isBudgetFilterOn,
  pruneBudgetStateChip,
  toggleBudgetStateChip,
} from '@/modules/budget/screens/budget/filter/filter.helpers';
import { useBudgetFilterStore } from '@/modules/budget/screens/budget/filter/filter.store';
import { buildSpendingPlanRows } from '@/modules/budget/screens/budget/spending_plans.helpers';
import { computeSpendingPlansSummary } from '@/modules/budget/screens/budget/spending_plans_summary.helpers';
import { openBudgetTabAddPlan, useBudgetState } from '@/modules/budget/store/budget.state';
import { useBudgetStore } from '@/modules/budget/store/budget.store';
import { useBudgetTabLoadState } from '@/modules/budget/store/budget_tab_load.state';
import {
  BUDGET_TAB_SHEET_OWNER,
  openSetBudgetAdd,
  openSetBudgetAddWithContext,
  openSetBudgetEdit,
} from '@/modules/budget/store/set_budget_sheet.state';
import { useCategoryStore } from '@/modules/categories/store/category.store';
import { formatMonthYear, toLocalDateString } from '@/utils/format_date';
import { runAfterInteractions } from '@/utils/run_after_interactions';
import { useDebouncedSearch } from '@/utils/use_debounced_value.hook';
import { useLocalToday } from '@/utils/use_local_today.hook';

const EMPTY_BUDGET_ROWS: Budget[] = [];
const EMPTY_SPENDING_PLANS: SpendingPlanWithCategories[] = [];
const EMPTY_SPEND_BY_MONTH: Record<string, Record<string, number>> = {};
const EMPTY_SPEND_BY_ID: Record<string, number> = {};
const EMPTY_BUDGET_GROUP_MAP: BudgetMonthGroupMap = {};

export interface BudgetEditTargetVM extends NamedBudgetVM {
  categoryId: string;
  categoryName: string;
  categoryGroup: BudgetGroup | null;
  icon: string;
  color: string;
  limit: number;
}

// The Filters sheet lands with MA-303; until then the filter button opens nothing.
const openFilter = (): void => undefined;

function openEditPlan(planId: string): void {
  useBudgetState.getState().openEditPlan('budget', planId);
}

export function useBudget() {
  const router = useRouter();
  const { toast } = useToast();

  const { categories, categoriesLoaded, categoryLoadError } = useCategoryStore(
    useShallow((s) => ({
      categories: s.categories,
      categoriesLoaded: s.hasLoaded,
      categoryLoadError: s.loadError,
    })),
  );
  const loadCategories = useCategoryStore.getState().loadCategories;
  const {
    budgetRows,
    spendByMonth,
    spendByBudgetId,
    spendingPlans,
    spendingPlanSpendById,
    budgetLoaded,
    loadedMonth,
    expectedIncome,
    budgetGroupByCategoryId,
    incomeSuggestion,
    copyPreviewRows,
    copyPreviewSourceGroupByCategoryId,
    copyPreviewSourceMonth,
    copyPreviewTargetMonth,
    copyPreviewLoaded,
    copyPreviewLoading,
    copyPreviewError,
    loadError,
  } = useBudgetStore(
    useShallow((s) => ({
      budgetRows: s.rows,
      spendByMonth: s.spendByMonth,
      spendByBudgetId: s.spendByBudgetId,
      spendingPlans: s.spendingPlans,
      spendingPlanSpendById: s.spendingPlanSpendById,
      budgetLoaded: s.loaded,
      loadedMonth: s.loadedMonth,
      expectedIncome: s.expectedIncome,
      budgetGroupByCategoryId: s.budgetGroupByCategoryId,
      incomeSuggestion: s.incomeSuggestion,
      copyPreviewRows: s.copyPreviewRows,
      copyPreviewSourceGroupByCategoryId: s.copyPreviewSourceGroupByCategoryId,
      copyPreviewSourceMonth: s.copyPreviewSourceMonth,
      copyPreviewTargetMonth: s.copyPreviewTargetMonth,
      copyPreviewLoaded: s.copyPreviewLoaded,
      copyPreviewLoading: s.copyPreviewLoading,
      copyPreviewError: s.copyPreviewError,
      loadError: s.loadError,
    })),
  );
  const load = useBudgetStore.getState().load;
  const loadCopyPreview = useBudgetStore.getState().loadCopyPreview;
  const copyBudgetsToMonth = useBudgetStore.getState().copyBudgetsToMonth;
  const setSpendingPlan = useBudgetStore.getState().setSpendingPlan;
  const removeSpendingPlan = useBudgetStore.getState().removeSpendingPlan;
  const {
    selectedMonth,
    copySourceMonth,
    lensTab,
    copySheetVisible,
    copySelectedBudgetIds,
    copyBusy,
    copyError,
    refreshing,
    targetBudgetId,
    targetPlanId,
    expandedCategoryId,
    expandedBudgetGroup,
  } = useBudgetState(
    useShallow((s) => ({
      selectedMonth: s.selectedMonth,
      copySourceMonth: s.copySourceMonth,
      lensTab: s.lensTab,
      copySheetVisible: s.copySheetVisible,
      copySelectedBudgetIds: s.copySelectedBudgetIds,
      copyBusy: s.copyBusy,
      copyError: s.copyError,
      refreshing: s.refreshing,
      targetBudgetId: s.targetBudgetId,
      targetPlanId: s.targetPlanId,
      expandedCategoryId: s.expandedCategoryId,
      expandedBudgetGroup: s.expandedBudgetGroup,
    })),
  );
  const setLensTab = useBudgetState.getState().setLensTab;
  const setSelectedMonthState = useBudgetState.getState().setSelectedMonth;
  const setCopySourceMonthState = useBudgetState.getState().setCopySourceMonth;
  const openCopyState = useBudgetState.getState().openCopy;
  const closeCopy = useBudgetState.getState().closeCopy;
  const resetCopy = useBudgetState.getState().resetCopy;
  const setCopySelectedBudgetIds = useBudgetState.getState().setCopySelectedBudgetIds;
  const toggleCopyBudgetId = useBudgetState.getState().toggleCopyBudgetId;
  const clearCopySelection = useBudgetState.getState().clearCopySelection;
  const setCopyBusy = useBudgetState.getState().setCopyBusy;
  const setCopyError = useBudgetState.getState().setCopyError;
  const setRefreshing = useBudgetState.getState().setRefreshing;
  const setExpandedCategoryId = useBudgetState.getState().setExpandedCategoryId;
  const setExpandedBudgetGroup = useBudgetState.getState().setExpandedBudgetGroup;
  const openIncomeSheetState = useIncomeSheetState.getState().open;

  useFocusEffect(
    useCallback(() => {
      const task = runAfterInteractions(() => {
        if (!useCategoryStore.getState().hasLoaded) {
          void loadCategories().catch(() => undefined);
        }
        const focusedMonth = useBudgetState.getState().selectedMonth;
        void load(focusedMonth).catch(() => undefined);
      });
      return () => task.cancel();
    }, [loadCategories, load]),
  );

  const today = useLocalToday(toLocalDateString(new Date()), true);
  const hasMatchingBudgetSnapshot = budgetLoaded && loadedMonth === selectedMonth;
  const activeBudgetRows = hasMatchingBudgetSnapshot ? budgetRows : EMPTY_BUDGET_ROWS;
  const activeSpendByMonth = hasMatchingBudgetSnapshot ? spendByMonth : EMPTY_SPEND_BY_MONTH;
  const activeSpendByBudgetId = hasMatchingBudgetSnapshot ? spendByBudgetId : EMPTY_SPEND_BY_ID;
  const activeSpendingPlans = hasMatchingBudgetSnapshot ? spendingPlans : EMPTY_SPENDING_PLANS;
  const activeSpendingPlanSpendById = hasMatchingBudgetSnapshot
    ? spendingPlanSpendById
    : EMPTY_SPEND_BY_MONTH;
  const activeExpectedIncome = hasMatchingBudgetSnapshot ? expectedIncome : null;
  const activeBudgetGroupByCategoryId = hasMatchingBudgetSnapshot
    ? budgetGroupByCategoryId
    : EMPTY_BUDGET_GROUP_MAP;
  const activeIncomeSuggestion = hasMatchingBudgetSnapshot ? incomeSuggestion : null;

  const categoryLedger = useMemo(
    () =>
      buildCategoryBudgetRows({
        categories,
        budgets: activeBudgetRows,
        spendByMonth: activeSpendByMonth,
        spendByBudgetId: activeSpendByBudgetId,
        yearMonth: selectedMonth,
        currentMonth: today.slice(0, 7),
      }),
    [activeBudgetRows, activeSpendByBudgetId, activeSpendByMonth, categories, selectedMonth, today],
  );
  const rows = categoryLedger.rows;
  const hasBudgets = rows.length > 0;
  const emptyMonthPreview = useMemo(
    () =>
      buildEmptyMonthPreview({
        hasBudgets,
        budgets: activeBudgetRows,
        categories,
        selectedMonth,
      }),
    [activeBudgetRows, categories, hasBudgets, selectedMonth],
  );
  const hasConfiguredIncome = hasBudgetRuleIncome(activeExpectedIncome);

  const categoriesSummary = useMemo(
    () =>
      buildBudgetCategoriesSummary({
        rows,
        expectedIncome: activeExpectedIncome,
        unbudgetedSpend: categoryLedger.unbudgetedSpend,
        selectedMonth,
        today,
      }),
    [activeExpectedIncome, categoryLedger.unbudgetedSpend, rows, selectedMonth, today],
  );

  const { stateChip, searchQuery } = useBudgetFilterStore(
    useShallow((s) => ({ stateChip: s.stateChip, searchQuery: s.searchQuery })),
  );
  const debouncedSearch = useDebouncedSearch(searchQuery, 300);
  const lifecycle = resolveMonthLifecycle(selectedMonth, today.slice(0, 7));
  const effectiveChip = pruneBudgetStateChip(stateChip, lifecycle);
  useEffect(() => {
    // Prunes the store's current chip, never this render's, so a press that landed first survives.
    const { stateChip: current, setStateChip } = useBudgetFilterStore.getState();
    const pruned = pruneBudgetStateChip(current, lifecycle);
    if (pruned !== current) setStateChip(pruned);
  }, [lifecycle, stateChip]);
  const stateChips = useMemo(
    () => buildBudgetStateChips(lifecycle, effectiveChip),
    [effectiveChip, lifecycle],
  );
  const shownRows = useMemo(
    () => filterBudgetRows(rows, { stateChip: effectiveChip, searchQuery: debouncedSearch }),
    [debouncedSearch, effectiveChip, rows],
  );
  const sectionHeader = useMemo(
    () =>
      buildBudgetSectionHeader({
        unfilteredTitle: categoriesSummary.categoryCountLabel,
        totalCount: rows.length,
        shownRows,
        filterOn: isBudgetFilterOn({ stateChip: effectiveChip, searchQuery: debouncedSearch }),
      }),
    [categoriesSummary.categoryCountLabel, debouncedSearch, effectiveChip, rows.length, shownRows],
  );
  const toggleStateChip = useCallback(
    (id: string | undefined) => {
      const { stateChip: current, setStateChip } = useBudgetFilterStore.getState();
      setStateChip(toggleBudgetStateChip(current, id, lifecycle));
    },
    [lifecycle],
  );
  const { setSearchQuery, resetFilters } = useBudgetFilterStore.getState();

  const spendingPlanRows = useMemo(
    () =>
      buildSpendingPlanRows({
        plans: activeSpendingPlans,
        categories,
        spendByPlanId: activeSpendingPlanSpendById,
        selectedMonth,
        today,
      }),
    [activeSpendingPlanSpendById, activeSpendingPlans, categories, selectedMonth, today],
  );

  const spendingPlansSummary = useMemo(
    () => computeSpendingPlansSummary(spendingPlanRows, selectedMonth),
    [selectedMonth, spendingPlanRows],
  );

  const editingRow = useMemo(
    () =>
      rows
        .flatMap((row) =>
          row.budgets.map((budget) => {
            const category = categories.find((candidate) => candidate.id === row.categoryId);
            return {
              ...budget,
              limit: budget.planned,
              categoryId: row.categoryId,
              categoryName: row.name,
              categoryGroup: category
                ? (resolveBudgetRuleGroup(
                    category,
                    activeBudgetGroupByCategoryId,
                    hasConfiguredIncome,
                  ) ?? null)
                : null,
              icon: row.icon,
              color: row.color,
            };
          }),
        )
        .find((budget) => budget.id === targetBudgetId),
    [activeBudgetGroupByCategoryId, categories, hasConfiguredIncome, rows, targetBudgetId],
  );

  const editingPlan = useMemo(
    () => spendingPlanRows.find((row) => row.id === targetPlanId),
    [spendingPlanRows, targetPlanId],
  );

  const ruleLens = useMemo(
    () =>
      buildBudgetRuleLens({
        income: activeExpectedIncome,
        categories,
        budgets: activeBudgetRows,
        budgetGroupByCategoryId: activeBudgetGroupByCategoryId,
        spendByMonth: activeSpendByMonth,
        selectedMonth,
        lifecycleDate: today,
      }),
    [
      activeBudgetGroupByCategoryId,
      activeBudgetRows,
      activeExpectedIncome,
      activeSpendByMonth,
      categories,
      selectedMonth,
      today,
    ],
  );

  // A category may hold several named budgets in one month, so budgeted ones stay selectable.
  const budgetableCategories = useMemo(
    () => categories.filter((c) => c.type === CategoryType.Expense),
    [categories],
  );
  const budgetSheetGroupByCategoryId = useMemo(
    () =>
      resolveBudgetRuleGroups(
        budgetableCategories,
        activeBudgetGroupByCategoryId,
        hasConfiguredIncome,
      ),
    [activeBudgetGroupByCategoryId, budgetableCategories, hasConfiguredIncome],
  );

  const hasMatchingCopyPreview =
    copyPreviewLoaded &&
    copyPreviewSourceMonth === copySourceMonth &&
    copyPreviewTargetMonth === selectedMonth;
  const copyRows = useMemo(
    () =>
      buildBudgetCopyRows({
        rows: hasMatchingCopyPreview ? copyPreviewRows : [],
        categories,
        sourceMonth: copySourceMonth,
        targetMonth: selectedMonth,
        sourceGroupByCategoryId: hasMatchingCopyPreview
          ? copyPreviewSourceGroupByCategoryId
          : EMPTY_BUDGET_GROUP_MAP,
        targetGroupByCategoryId: budgetSheetGroupByCategoryId,
      }),
    [
      budgetSheetGroupByCategoryId,
      categories,
      copyPreviewRows,
      copyPreviewSourceGroupByCategoryId,
      copySourceMonth,
      hasMatchingCopyPreview,
      selectedMonth,
    ],
  );
  const copyPreviewMatchesSelection =
    copyPreviewSourceMonth === copySourceMonth && copyPreviewTargetMonth === selectedMonth;
  const copyPreviewIsLoading =
    copySheetVisible &&
    (!copyPreviewMatchesSelection ||
      copyPreviewLoading ||
      (!copyPreviewLoaded && !copyPreviewError));
  const copyPreviewHasError = copySheetVisible && copyPreviewMatchesSelection && copyPreviewError;

  useEffect(() => {
    if (copySheetVisible && hasMatchingCopyPreview) {
      setCopySelectedBudgetIds(copyRows.map((row) => row.id));
    }
  }, [copyRows, copySheetVisible, hasMatchingCopyPreview, setCopySelectedBudgetIds]);

  const goToCategory = useCallback(
    (categoryId: string) => {
      router.push({
        pathname: '/(app)/(tabs)/budget/[id]',
        params: { id: categoryId, month: selectedMonth },
      });
    },
    [router, selectedMonth],
  );

  // A stored id whose category dropped to one budget reads closed.
  const openCategoryId = rows.find((row) => row.categoryId === expandedCategoryId)?.expands
    ? expandedCategoryId
    : undefined;

  const pressCategoryRow = useCallback(
    (categoryId: string) => {
      const row = rows.find((candidate) => candidate.categoryId === categoryId);
      if (!row) return;
      if (!row.expands) {
        goToCategory(categoryId);
        return;
      }
      const isOpen = useBudgetState.getState().expandedCategoryId === categoryId;
      setExpandedCategoryId(isOpen ? undefined : categoryId);
    },
    [goToCategory, rows, setExpandedCategoryId],
  );

  const setSelectedMonth = useCallback(
    (month: string) => {
      setSelectedMonthState(month);
      void load(month).catch(() => undefined);
    },
    [load, setSelectedMonthState],
  );

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const tasks: Promise<void>[] = [load(selectedMonth)];
      // The category store sets the loadError the tab renders before it rethrows.
      const categoryState = useCategoryStore.getState();
      if (!categoryState.hasLoaded || categoryState.loadError) {
        tasks.push(loadCategories().catch(() => undefined));
      }
      await Promise.all(tasks);
    } finally {
      setRefreshing(false);
    }
  }, [load, loadCategories, selectedMonth, setRefreshing]);

  const openCopy = useCallback(() => {
    clearCopySelection();
    openCopyState();
    void loadCopyPreview(useBudgetState.getState().copySourceMonth, selectedMonth);
  }, [clearCopySelection, loadCopyPreview, openCopyState, selectedMonth]);

  const setCopySourceMonth = useCallback(
    (month: string) => {
      setCopySourceMonthState(month);
      clearCopySelection();
      setCopyError(false);
      void loadCopyPreview(month, selectedMonth);
    },
    [clearCopySelection, loadCopyPreview, selectedMonth, setCopyError, setCopySourceMonthState],
  );

  const retryCopyPreview = useCallback(() => {
    void loadCopyPreview(copySourceMonth, selectedMonth);
  }, [copySourceMonth, loadCopyPreview, selectedMonth]);

  const copySelectedBudgets = useCallback(
    async (budgetIds = copySelectedBudgetIds) => {
      if (useBudgetState.getState().copyBusy || budgetIds.length === 0) return;
      setCopyBusy(true);
      setCopyError(false);
      try {
        await copyBudgetsToMonth(copySourceMonth, selectedMonth, budgetIds);
        closeCopy();
        toast.show({ label: Strings.budgetCopiedToast(budgetIds.length), variant: 'success' });
      } catch {
        setCopyError(true);
      } finally {
        setCopyBusy(false);
      }
    },
    [
      closeCopy,
      copyBudgetsToMonth,
      copySelectedBudgetIds,
      copySourceMonth,
      selectedMonth,
      setCopyBusy,
      setCopyError,
      toast,
    ],
  );

  const selectAllCopyBudgets = useCallback(() => {
    setCopySelectedBudgetIds(copyRows.map((row) => row.id));
  }, [copyRows, setCopySelectedBudgetIds]);

  const removeSpendingPlanForMonth = useCallback(
    async ({ id }: { id: string; name: string }) => {
      await removeSpendingPlan(id, selectedMonth);
    },
    [removeSpendingPlan, selectedMonth],
  );

  const openPlanDetails = useCallback(
    (planId: string) => {
      router.push({
        pathname: '/(app)/(tabs)/budget/plans/[id]',
        params: { id: planId, month: selectedMonth },
      });
    },
    [router, selectedMonth],
  );

  const openIncomeSheet = useCallback(() => {
    openIncomeSheetState(
      activeIncomeSuggestion,
      activeExpectedIncome,
      selectedMonth,
      formatMonthYear(selectedMonth),
    );
  }, [activeExpectedIncome, activeIncomeSuggestion, openIncomeSheetState, selectedMonth]);

  const manageRuleGroup = useCallback(
    (group: BudgetGroup) => {
      const bucket = ruleLens.buckets.find((candidate) => candidate.group === group);
      const contributorIds = new Set(
        bucket?.contributors.map((contributor) => contributor.categoryId) ?? [],
      );
      const firstMatchingCategory = rows.find((row) => contributorIds.has(row.categoryId));
      const contextualCategoryId =
        bucket?.contributors[0]?.categoryId ??
        categories.find(
          (category) =>
            category.type === CategoryType.Expense &&
            resolveBudgetRuleGroup(category, activeBudgetGroupByCategoryId, hasConfiguredIncome) ===
              group,
        )?.id;
      setLensTab('categories');
      setExpandedCategoryId(
        firstMatchingCategory?.expands ? firstMatchingCategory.categoryId : undefined,
      );
      if (!firstMatchingCategory) {
        openSetBudgetAddWithContext(BUDGET_TAB_SHEET_OWNER, contextualCategoryId, group);
      }
    },
    [
      activeBudgetGroupByCategoryId,
      categories,
      hasConfiguredIncome,
      rows,
      ruleLens.buckets,
      setExpandedCategoryId,
      setLensTab,
    ],
  );

  const presentation = resolveBudgetPresentation({
    hasMatchingSnapshot: categoriesLoaded && hasMatchingBudgetSnapshot,
    loadError: loadError || categoryLoadError,
  });
  const setColdLoadErrorShown = useBudgetTabLoadState.getState().setColdLoadErrorShown;
  // The tab bar cannot import this screen, so its + button reads S02 from this store.
  useEffect(() => {
    setColdLoadErrorShown(presentation === 'coldError');
  }, [presentation, setColdLoadErrorShown]);

  return {
    state: {
      rows,
      categoriesSummary,
      editingRow,
      spendingPlanRows,
      editingPlan,
      spendingPlansSummary,
      month: selectedMonth,
      hasBudgets,
      emptyMonthPreview,
      hasSpendingPlans: spendingPlanRows.length > 0,
      budgetableCategories,
      budgetSheetGroupByCategoryId,
      ruleLens,
      suggestion: activeIncomeSuggestion,
      lensTab,
      copySourceMonth,
      copyRows,
      copySheetVisible,
      copySelectedBudgetIds,
      copyPreviewLoading: copyPreviewIsLoading,
      copyPreviewError: copyPreviewHasError,
      copyBusy,
      copyError,
      refreshing,
      presentation,
      loadError: loadError || categoryLoadError,
      expandedCategoryId: openCategoryId,
      expandedBudgetGroup,
      hasLoaded: Boolean(categoriesLoaded && hasMatchingBudgetSnapshot),
      stateChips,
      searchQuery,
      shownRows,
      sectionHeader,
      activeFilterCount: 0,
    },
    openAdd: () => openSetBudgetAdd(BUDGET_TAB_SHEET_OWNER),
    openEdit: (budgetId: string) => openSetBudgetEdit(BUDGET_TAB_SHEET_OWNER, budgetId),
    openAddPlan: openBudgetTabAddPlan,
    openEditPlan,
    openPlanDetails,
    openIncomeSheet,
    openMonthlyIncome: openIncomeSheet,
    setLensTab,
    setExpandedCategoryId,
    setExpandedBudgetGroup,
    manageRuleGroup,
    setSelectedMonth,
    openCopy,
    closeCopy,
    resetCopy,
    toggleCopyBudgetId,
    selectAllCopyBudgets,
    clearCopySelection,
    setCopySourceMonth,
    retryCopyPreview,
    copySelectedBudgets,
    removeSpendingPlanForMonth,
    setSpendingPlan,
    removeSpendingPlan,
    refresh,
    goToCategory,
    pressCategoryRow,
    toggleStateChip,
    setSearchQuery,
    resetFilters,
    openFilter,
  };
}

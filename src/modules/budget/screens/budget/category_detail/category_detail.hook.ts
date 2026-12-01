import { useFocusEffect, useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useCallback, useEffect, useId, useMemo } from 'react';
import { useShallow } from 'zustand/react/shallow';

import type { DetailHeroModel } from '@/components/ui/detail_hero';
import { useToast } from '@/components/ui/toast';
import { CategoryType } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import { useAccountStore } from '@/modules/accounts/store/account.store';
import {
  getTransactionAccountIds,
  lookupLeavesUnresolved,
} from '@/modules/accounts/store/account_lookup.helpers';
import { useAccountsById } from '@/modules/accounts/store/use_accounts_by_id.hook';
import type { BudgetMonthGroupMap } from '@/modules/budget/entities/budget.entity';
import { lastMonths } from '@/modules/budget/repositories/budget.repository';
import {
  type CategoryMonthVM,
  computeCategoryHistory,
  computeStatus,
  resolveLimitForMonth,
  resolveMonthLifecycle,
} from '@/modules/budget/screens/budget/budget.helpers';
import type { BudgetEditTargetVM } from '@/modules/budget/screens/budget/budget.hook';
import { useBudgetState } from '@/modules/budget/screens/budget/budget.state';
import {
  hasBudgetRuleIncome,
  resolveBudgetRuleGroup,
  resolveBudgetRuleGroups,
} from '@/modules/budget/screens/budget/budget_buckets.helpers';
import {
  type CategoryBudgetsCardVM,
  type CategorySpendingCardVM,
  type CategorySpendingRead,
  buildCategoryBudgetEditTarget,
  buildCategoryBudgetsCard,
  buildCategoryDetailHero,
  buildCategorySpendingCard,
  resolveCategoryDetailViewState,
} from '@/modules/budget/screens/budget/category_detail/category_detail.helpers';
import { useCategoryDetailState } from '@/modules/budget/screens/budget/category_detail/category_detail.state';
import {
  categorySpendingKey,
  useCategorySpendingStore,
} from '@/modules/budget/screens/budget/category_detail/category_detail.store';
import { buildRemoveBudgetTarget } from '@/modules/budget/screens/budget/category_detail/remove_budget_dialog.helpers';
import {
  BUDGET_CATEGORY_DETAIL_SHEET_OWNER,
  openSetBudgetAddWithContext,
  openSetBudgetEdit,
} from '@/modules/budget/screens/budget/components/set_budget_sheet.state';
import { useBudgetStore } from '@/modules/budget/store/budget.store';
import { useCategoryStore } from '@/modules/categories/store/category.store';
import { stackedTransactionDetailRoute } from '@/modules/navigation/domain/stacked_route';
import { jumpToTab } from '@/modules/navigation/utils/jump_to_tab';
import { useTransactionStore } from '@/modules/transactions/store/transaction.store';
import { useTransactionsScreenStore } from '@/modules/transactions/store/transactions.store';
import { toLocalDateString } from '@/utils/format_date';
import { closeAllRows } from '@/utils/swipeable_row_registry';
import { useLocalToday } from '@/utils/use_local_today.hook';

const HISTORY_MONTHS = 12;
const EMPTY_BUDGET_GROUP_MAP: BudgetMonthGroupMap = {};

export function useCategoryDetail() {
  const router = useRouter();
  const { toast } = useToast();
  const navigation = useNavigation();
  const { id, month: routeMonth } = useLocalSearchParams<{ id: string; month?: string }>();
  const storedMonth = useCategoryDetailState.useState.month();
  const setMonth = useCategoryDetailState.getState().setMonth;
  const validRouteMonth =
    typeof routeMonth === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(routeMonth)
      ? routeMonth
      : undefined;
  const today = useLocalToday(toLocalDateString(new Date()), true);
  const currentMonth = today.slice(0, 7);
  const month = validRouteMonth ?? (storedMonth === currentMonth ? storedMonth : currentMonth);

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
    budgetLoaded,
    loadedMonth,
    loadError,
    expectedIncome,
    budgetGroupByCategoryId,
  } = useBudgetStore(
    useShallow((s) => ({
      budgetRows: s.rows,
      spendByMonth: s.spendByMonth,
      spendByBudgetId: s.spendByBudgetId,
      budgetLoaded: s.loaded,
      loadedMonth: s.loadedMonth,
      loadError: s.loadError,
      expectedIncome: s.expectedIncome,
      budgetGroupByCategoryId: s.budgetGroupByCategoryId,
    })),
  );
  const load = useBudgetStore.getState().load;
  const sheetOwner = `${BUDGET_CATEGORY_DETAIL_SHEET_OWNER}:${useId()}`;
  const targetBudgetId = useBudgetState.useState.targetBudgetId();
  const mutationVersion = useTransactionStore.useState.mutationVersion();
  const spendingKey = useCategorySpendingStore.useState.requestedKey();
  const spendingStatus = useCategorySpendingStore.useState.status();
  const spendingRows = useCategorySpendingStore.useState.transactions();
  const spendingCount = useCategorySpendingStore.useState.count();
  const removeOpen = useCategoryDetailState.useState.removeOpen();
  const removeTarget = useCategoryDetailState.useState.removeTarget();
  const removeBusy = useCategoryDetailState.useState.removeBusy();
  const removeFailed = useCategoryDetailState.useState.removeFailed();
  const accountRead = useAccountsById();
  const loadAccountLookup = useAccountStore.getState().loadAccountLookup;

  const focusMonth = validRouteMonth ?? currentMonth;
  useFocusEffect(
    useCallback(() => {
      setMonth(focusMonth);
      const categoryStore = useCategoryStore.getState();
      if (!categoryStore.hasLoaded || categoryStore.loadError) {
        void loadCategories().catch(() => undefined);
      }
      void load(focusMonth).catch(() => undefined);
      // The store records a failed read in its status, which the card renders.
      void useCategorySpendingStore
        .getState()
        .ensure({ categoryId: id, yearMonth: focusMonth, mutationVersion });
      return () => closeAllRows();
    }, [focusMonth, id, loadCategories, load, mutationVersion, setMonth]),
  );
  useEffect(
    () => () => {
      useCategorySpendingStore.getState().reset();
      useCategoryDetailState.getState().reset();
    },
    [],
  );

  const category = useMemo(() => categories.find((c) => c.id === id), [categories, id]);
  const hasLoaded = categoriesLoaded && budgetLoaded && loadedMonth === month;
  const ownsSpendingRead =
    spendingKey === categorySpendingKey({ categoryId: id, yearMonth: month, mutationVersion });
  const transactions = ownsSpendingRead && spendingStatus === 'ready' ? spendingRows : undefined;
  const spendingFailed = ownsSpendingRead && spendingStatus === 'error';
  // The rows may name archived or deleted accounts; the lookup resolves them.
  const rowAccountIds = useMemo(
    () => (transactions ?? []).flatMap((tx) => getTransactionAccountIds(tx)),
    [transactions],
  );
  useEffect(() => {
    // The store marks a failed id in accountLookupFailedIds, which the floating load-error alert reads.
    loadAccountLookup(rowAccountIds).catch(() => {});
  }, [loadAccountLookup, rowAccountIds]);
  const lookupError = lookupLeavesUnresolved(accountRead, rowAccountIds);
  const viewState = resolveCategoryDetailViewState({
    hasLoaded,
    hasCategory: category !== undefined,
    loadError: loadError || categoryLoadError,
    lookupError,
  });
  const spent = spendByMonth[id]?.[month] ?? 0;
  const hasIncome = hasBudgetRuleIncome(expectedIncome);
  const categoryGroup =
    category === undefined
      ? undefined
      : resolveBudgetRuleGroup(category, budgetGroupByCategoryId, hasIncome);

  const results: CategoryMonthVM[] = useMemo(() => {
    if (!hasLoaded || !id) return [];
    const months = lastMonths(month, HISTORY_MONTHS);
    const out: CategoryMonthVM[] = [];
    for (const ym of months) {
      const limit = resolveLimitForMonth(budgetRows, id, ym);
      if (limit === null && ym !== month) continue; // only months the budget was active, and the selected one
      const spent = spendByMonth[id]?.[ym] ?? 0;
      const lifecycle = resolveMonthLifecycle(ym, currentMonth);
      const base = { yearMonth: ym, spent, isProvisional: lifecycle === 'provisional', lifecycle };
      out.push(
        limit === null
          ? { ...base, limit: undefined, delta: undefined, status: undefined }
          : { ...base, limit, delta: limit - spent, status: computeStatus(spent, limit) },
      );
    }
    return out;
  }, [budgetRows, currentMonth, hasLoaded, id, month, spendByMonth]);

  const history = useMemo(() => computeCategoryHistory(results), [results]);
  const hero: DetailHeroModel | undefined = useMemo(() => {
    if (!hasLoaded || category === undefined) return undefined;
    return buildCategoryDetailHero({
      category,
      limit: resolveLimitForMonth(budgetRows, category.id, month) ?? undefined,
      spent,
      month,
      today,
      group: categoryGroup,
    });
  }, [budgetRows, category, categoryGroup, hasLoaded, month, spent, today]);
  const budgetsCard: CategoryBudgetsCardVM | undefined = useMemo(() => {
    if (!hasLoaded || category === undefined) return undefined;
    return buildCategoryBudgetsCard({
      category,
      budgets: budgetRows,
      spendByMonth,
      spendByBudgetId,
      month,
      currentMonth,
    });
  }, [budgetRows, category, currentMonth, hasLoaded, month, spendByBudgetId, spendByMonth]);
  const budgetableCategories = useMemo(
    () => categories.filter((c) => c.type === CategoryType.Expense),
    [categories],
  );
  const shownGroupByCategoryId = useMemo(
    () =>
      hasLoaded
        ? resolveBudgetRuleGroups(budgetableCategories, budgetGroupByCategoryId, hasIncome)
        : EMPTY_BUDGET_GROUP_MAP,
    [budgetGroupByCategoryId, budgetableCategories, hasIncome, hasLoaded],
  );
  const editingRow: BudgetEditTargetVM | undefined = useMemo(() => {
    if (!hasLoaded || category === undefined) return undefined;
    return buildCategoryBudgetEditTarget({
      category,
      budgets: budgetRows,
      spendByMonth,
      spendByBudgetId,
      month,
      currentMonth,
      budgetId: targetBudgetId,
      group: categoryGroup,
    });
  }, [
    budgetRows,
    category,
    categoryGroup,
    currentMonth,
    hasLoaded,
    month,
    spendByBudgetId,
    spendByMonth,
    targetBudgetId,
  ]);
  const budgetSheet = useMemo(
    () => ({ budgetableCategories, editingRow, shownGroupByCategoryId }),
    [budgetableCategories, editingRow, shownGroupByCategoryId],
  );
  const { accountsById } = accountRead;
  const spendingCard: CategorySpendingCardVM | undefined = useMemo(() => {
    if (!hasLoaded || category === undefined) return undefined;
    const read: CategorySpendingRead =
      transactions === undefined
        ? { status: spendingFailed ? 'error' : 'loading' }
        : { status: 'ready', transactions, count: spendingCount };
    return buildCategorySpendingCard({
      category,
      budgets: budgetRows,
      month,
      spent,
      read,
      accountsById,
      today,
    });
  }, [
    accountsById,
    budgetRows,
    category,
    hasLoaded,
    month,
    spendingCount,
    spendingFailed,
    spent,
    today,
    transactions,
  ]);

  const removeDialog = useMemo(
    () => ({
      isOpen: removeOpen,
      budgetName: removeTarget?.budgetName ?? '',
      body: removeTarget?.body,
      busy: removeBusy,
      errorMessage: removeFailed ? Strings.budgetDeleteError : undefined,
    }),
    [removeBusy, removeFailed, removeOpen, removeTarget],
  );

  const confirmRemoveBudget = async (): Promise<void> => {
    const slot = useCategoryDetailState.getState();
    const target = slot.removeTarget;
    if (!slot.removeOpen || slot.removeBusy || target === undefined) return;
    const { beginRemove, failRemove, succeedRemove } = slot;
    beginRemove();
    try {
      await useBudgetStore.getState().removeBudget(target.budgetId, month);
    } catch (error) {
      console.error('Failed to remove budget', error);
      failRemove();
      return;
    }
    // A reset or another write took the slot: the write stands, but this screen neither navigates nor toasts.
    const now = useCategoryDetailState.getState();
    if (!now.removeBusy || now.removeTarget !== target) return;
    succeedRemove();
    if (target.lastInMonth) router.dismissTo('/budget');
    toast.show({ label: Strings.budgetRemovedToast, variant: 'success' });
  };

  return {
    state: {
      sheetOwner,
      budgetSheet,
      budgetsCard,
      history,
      hero,
      month,
      removeDialog,
      spendingCard,
      viewState,
    },
    addBudget:
      category?.type === CategoryType.Expense
        ? () => openSetBudgetAddWithContext(sheetOwner, id)
        : undefined,
    editBudget: (budgetId: string) => openSetBudgetEdit(sheetOwner, budgetId),
    openRemoveBudget: (budgetId: string) => {
      if (!hasLoaded || category === undefined) return;
      const target = buildRemoveBudgetTarget({
        category,
        budgets: budgetRows,
        spendByBudgetId,
        month,
        budgetId,
      });
      if (target !== undefined) useCategoryDetailState.getState().openRemove(target);
    },
    cancelRemoveBudget: () => useCategoryDetailState.getState().cancelRemove(),
    confirmRemoveBudget,
    goBack: () => router.back(),
    openTransaction: (transactionId: string) =>
      router.push(stackedTransactionDetailRoute(transactionId)),
    retry: () => {
      const categoryStore = useCategoryStore.getState();
      if (!categoryStore.hasLoaded || categoryStore.loadError) {
        void loadCategories().catch(() => undefined);
      }
      void load(month).catch(() => undefined);
      if (lookupError) loadAccountLookup(rowAccountIds).catch(() => {});
    },
    seeAllSpending: () => {
      useTransactionsScreenStore.getState().seedCategoryFilter(id, month);
      jumpToTab(navigation, 'transactions');
    },
    // Nothing to catch: a failed retry lands in the store's `error`, which the card renders.
    retrySpending: () => {
      void useCategorySpendingStore
        .getState()
        .retry({ categoryId: id, yearMonth: month, mutationVersion });
    },
  };
}

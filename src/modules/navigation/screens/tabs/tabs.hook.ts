import { useFocusEffect, usePathname, useRouter } from 'expo-router';
import { useCallback } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useShallow } from 'zustand/react/shallow';

import type { FABPrimaryAction } from '@/components/ui/fab';
import { useAnySheetOpen } from '@/components/ui/sheet_visibility.state';
import { holdToastClearance } from '@/components/ui/toast_clearance.state';
import { CategoryType } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import { openBudgetTabAddPlan, useBudgetState } from '@/modules/budget/store/budget.state';
import { useBudgetTabLoadState } from '@/modules/budget/store/budget_tab_load.state';
import {
  BUDGET_TAB_SHEET_OWNER,
  openSetBudgetAdd,
} from '@/modules/budget/store/set_budget_sheet.state';
import { useCategoryStore } from '@/modules/categories/store/category.store';
import { useCommitmentFormHostState } from '@/modules/commitments/store/commitment_form_host.state';
import {
  resolveTabLabelStyle,
  resolveTabsFabAction,
  resolveTabsGeometry,
  type TabsFabAction,
} from '@/modules/navigation/screens/tabs/tabs.helpers';
import { useTransactionFormState } from '@/modules/transactions/store/transaction_form_host.state';

const ADD_BUDGET_ACTION: FABPrimaryAction = {
  label: Strings.budgetAddCategory,
  onPress: () => openSetBudgetAdd(BUDGET_TAB_SHEET_OWNER),
};

const ADD_PLAN_ACTION: FABPrimaryAction = {
  label: Strings.fabAddPlanAccessibility,
  onPress: openBudgetTabAddPlan,
};

const FAB_PRIMARY_ACTIONS: Record<TabsFabAction, FABPrimaryAction | undefined> = {
  addTransaction: undefined,
  addBudget: ADD_BUDGET_ACTION,
  addPlan: ADD_PLAN_ACTION,
};

export function useTabsLayout() {
  const router = useRouter();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const anySheetOpen = useAnySheetOpen();
  const transactionFormVisible = useTransactionFormState(
    (state) => state.phase === 'open' || state.phase === 'closing',
  );
  const commitmentFormVisible = useCommitmentFormHostState(
    (state) => state.phase === 'open' || state.phase === 'closing',
  );

  const budget = useBudgetState(
    useShallow((state) => ({
      lensTab: state.lensTab,
      emptyMonthPreviewShown: state.emptyMonthPreviewShown,
    })),
  );
  const coldLoadErrorShown = useBudgetTabLoadState((state) => state.coldLoadErrorShown);
  const hasExpenseCategory = useCategoryStore((state) =>
    state.categories.some((category) => category.type === CategoryType.Expense),
  );

  const fabAction = resolveTabsFabAction(pathname, {
    ...budget,
    hasExpenseCategory,
    coldLoadErrorShown,
  });
  const fabActionHidesButton = fabAction === undefined;
  const { fabBottomOffset, toastClearance } = resolveTabsGeometry(
    insets.bottom,
    fabActionHidesButton,
  );

  // Blur fires before the (app) Stack freezes this subtree, so the clearance drops on leaving the tabs.
  useFocusEffect(useCallback(() => holdToastClearance(toastClearance), [toastClearance]));

  const handleAddAccount = useCallback(() => router.push('/accounts/add_account'), [router]);

  return {
    state: {
      fabHidden:
        transactionFormVisible || commitmentFormVisible || anySheetOpen || fabActionHidesButton,
      fabBottomOffset,
      fabPrimaryAction: fabAction === undefined ? undefined : FAB_PRIMARY_ACTIONS[fabAction],
    },
    handleAddTransaction: useTransactionFormState.getState().openAdd,
    handleAddAccount,
    handleAddCommitment: useCommitmentFormHostState.getState().openAdd,
  };
}

export function useTabBarLabelStyle() {
  return resolveTabLabelStyle(useWindowDimensions().fontScale);
}

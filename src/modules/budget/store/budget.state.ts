import { create } from 'zustand';

import { BudgetGroup } from '@/constants/enums';
import { currentYearMonth } from '@/modules/budget/repositories/budget.repository';
import { previousYearMonth } from '@/modules/budget/screens/budget/budget.helpers';
import { createMoneyAppSelectors } from '@/utils/zustand_selectors';

export type BudgetSheetMode = 'add' | 'edit';
export type SpendingPlanSheetMode = 'add' | 'edit';
export type SpendingPlanSheetOwner = 'budget' | 'planDetail';
export type LensTab = 'categories' | 'plans' | 'fiftythirty';

interface BudgetStateShape {
  sheetVisible: boolean;
  mode: BudgetSheetMode;
  targetBudgetId: string | undefined;
  addCategoryId: string | undefined;
  addBudgetGroup: BudgetGroup | undefined;
  planSheetVisible: boolean;
  planSheetMode: SpendingPlanSheetMode;
  planSheetOwner: SpendingPlanSheetOwner | undefined;
  targetPlanId: string | undefined;
  lensTab: LensTab;
  selectedMonth: string;
  copySourceMonth: string;
  copySheetVisible: boolean;
  copySelectedBudgetIds: string[];
  copyBusy: boolean;
  copyError: boolean;
  refreshing: boolean;
  expandedCategoryId: string | undefined;
  expandedBudgetGroup: BudgetGroup | undefined;
  emptyMonthPreviewShown: boolean;
  startEmptyMonths: string[];
  previewCopyBusy: boolean;
  previewCopyFailedMonth: string | undefined;
}

type BudgetState = BudgetStateShape & {
  openAdd: () => void;
  openAddWithContext: (categoryId: string | undefined, group?: BudgetGroup) => void;
  openEdit: (budgetId: string) => void;
  close: () => void;
  openAddPlan: (owner: SpendingPlanSheetOwner) => void;
  openEditPlan: (owner: SpendingPlanSheetOwner, planId: string) => void;
  closePlan: () => void;
  setLensTab: (tab: LensTab) => void;
  setSelectedMonth: (month: string) => void;
  setCopySourceMonth: (month: string) => void;
  resetSelectedMonthToCurrent: () => void;
  openCopy: (budgetIds?: string[]) => void;
  closeCopy: () => void;
  resetCopy: () => void;
  setCopySelectedBudgetIds: (budgetIds: string[]) => void;
  toggleCopyBudgetId: (budgetId: string) => void;
  clearCopySelection: () => void;
  setCopyBusy: (busy: boolean) => void;
  setCopyError: (error: boolean) => void;
  setRefreshing: (refreshing: boolean) => void;
  setExpandedCategoryId: (categoryId: string | undefined) => void;
  setExpandedBudgetGroup: (group: BudgetGroup | undefined) => void;
  setEmptyMonthPreviewShown: (shown: boolean) => void;
  startEmpty: (month: string) => void;
  clearStartEmpty: () => void;
  startPreviewCopy: () => void;
  finishPreviewCopy: (failedMonth: string | undefined) => void;
  reset: () => void;
};

function initialState(): BudgetStateShape {
  const selectedMonth = currentYearMonth();
  return {
    sheetVisible: false,
    mode: 'add',
    targetBudgetId: undefined,
    addCategoryId: undefined,
    addBudgetGroup: undefined,
    planSheetVisible: false,
    planSheetMode: 'add',
    planSheetOwner: undefined,
    targetPlanId: undefined,
    lensTab: 'categories',
    selectedMonth,
    copySourceMonth: previousYearMonth(selectedMonth),
    copySheetVisible: false,
    copySelectedBudgetIds: [],
    copyBusy: false,
    copyError: false,
    refreshing: false,
    expandedCategoryId: undefined,
    expandedBudgetGroup: undefined,
    emptyMonthPreviewShown: false,
    startEmptyMonths: [],
    previewCopyBusy: false,
    previewCopyFailedMonth: undefined,
  };
}

export const useBudgetState = createMoneyAppSelectors(
  create<BudgetState>((set) => ({
    ...initialState(),
    openAdd: () =>
      set({
        sheetVisible: true,
        mode: 'add',
        targetBudgetId: undefined,
        addCategoryId: undefined,
        addBudgetGroup: undefined,
      }),
    openAddWithContext: (categoryId, group) =>
      set({
        sheetVisible: true,
        mode: 'add',
        targetBudgetId: undefined,
        addCategoryId: categoryId,
        addBudgetGroup: group,
      }),
    openEdit: (budgetId) =>
      set({
        sheetVisible: true,
        mode: 'edit',
        targetBudgetId: budgetId,
        addCategoryId: undefined,
        addBudgetGroup: undefined,
      }),
    close: () => set({ sheetVisible: false, addCategoryId: undefined, addBudgetGroup: undefined }),
    openAddPlan: (owner) =>
      set({
        planSheetVisible: true,
        planSheetMode: 'add',
        planSheetOwner: owner,
        targetPlanId: undefined,
      }),
    openEditPlan: (owner, planId) =>
      set({
        planSheetVisible: true,
        planSheetMode: 'edit',
        planSheetOwner: owner,
        targetPlanId: planId,
      }),
    closePlan: () =>
      set({ planSheetVisible: false, planSheetOwner: undefined, targetPlanId: undefined }),
    setLensTab: (tab) => set({ lensTab: tab }),
    setSelectedMonth: (month) =>
      set({
        selectedMonth: month,
        copySourceMonth: previousYearMonth(month),
        expandedCategoryId: undefined,
        expandedBudgetGroup: undefined,
        previewCopyFailedMonth: undefined,
      }),
    setCopySourceMonth: (month) => set({ copySourceMonth: month }),
    resetSelectedMonthToCurrent: () => {
      const selectedMonth = currentYearMonth();
      set({
        selectedMonth,
        copySourceMonth: previousYearMonth(selectedMonth),
        expandedCategoryId: undefined,
        expandedBudgetGroup: undefined,
        previewCopyFailedMonth: undefined,
      });
    },
    openCopy: (budgetIds = []) =>
      set((state) => ({
        copySheetVisible: true,
        copySelectedBudgetIds: budgetIds,
        copySourceMonth: previousYearMonth(state.selectedMonth),
        copyBusy: false,
        copyError: false,
      })),
    closeCopy: () => set({ copySheetVisible: false }),
    resetCopy: () =>
      set((state) =>
        state.copySheetVisible
          ? state
          : {
              copySelectedBudgetIds: [],
              copySourceMonth: previousYearMonth(state.selectedMonth),
              copyBusy: false,
              copyError: false,
            },
      ),
    setCopySelectedBudgetIds: (budgetIds) => set({ copySelectedBudgetIds: budgetIds }),
    toggleCopyBudgetId: (budgetId) =>
      set((state) => {
        const selected = state.copySelectedBudgetIds.includes(budgetId);
        return {
          copySelectedBudgetIds: selected
            ? state.copySelectedBudgetIds.filter((id) => id !== budgetId)
            : [...state.copySelectedBudgetIds, budgetId],
        };
      }),
    clearCopySelection: () => set({ copySelectedBudgetIds: [] }),
    setCopyBusy: (busy) => set({ copyBusy: busy }),
    setCopyError: (error) => set({ copyError: error }),
    setRefreshing: (refreshing) => set({ refreshing }),
    setExpandedCategoryId: (categoryId) => set({ expandedCategoryId: categoryId }),
    setExpandedBudgetGroup: (group) =>
      set((state) => ({
        expandedBudgetGroup: state.expandedBudgetGroup === group ? undefined : group,
      })),
    setEmptyMonthPreviewShown: (shown) => set({ emptyMonthPreviewShown: shown }),
    startEmpty: (month) =>
      set((state) => ({
        startEmptyMonths: state.startEmptyMonths.includes(month)
          ? state.startEmptyMonths
          : [...state.startEmptyMonths, month],
        previewCopyFailedMonth:
          state.previewCopyFailedMonth === month ? undefined : state.previewCopyFailedMonth,
      })),
    clearStartEmpty: () => set({ startEmptyMonths: [] }),
    startPreviewCopy: () => set({ previewCopyBusy: true, previewCopyFailedMonth: undefined }),
    finishPreviewCopy: (failedMonth) =>
      set({ previewCopyBusy: false, previewCopyFailedMonth: failedMonth }),
    reset: () => set(initialState()),
  })),
);

export function openBudgetTabAddPlan(): void {
  useBudgetState.getState().openAddPlan('budget');
}

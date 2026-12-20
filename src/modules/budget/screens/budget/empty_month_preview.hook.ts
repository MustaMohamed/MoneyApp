import { useCallback, useEffect } from 'react';
import { useShallow } from 'zustand/react/shallow';

import { useToast } from '@/components/ui/toast';
import { Strings } from '@/constants/strings';
import type { EmptyMonthPreviewVM } from '@/modules/budget/screens/budget/empty_month_preview.helpers';
import { useBudgetState } from '@/modules/budget/store/budget.state';
import { useBudgetStore } from '@/modules/budget/store/budget.store';

export interface EmptyMonthPreviewInput {
  preview: EmptyMonthPreviewVM | undefined;
  selectedMonth: string;
}

export function useEmptyMonthPreview({
  preview: monthPreview,
  selectedMonth,
}: EmptyMonthPreviewInput) {
  const { toast } = useToast();
  const { startedEmpty, copyBusy, copyFailed } = useBudgetState(
    useShallow((s) => ({
      startedEmpty: s.startEmptyMonths.includes(selectedMonth),
      copyBusy: s.previewCopyBusy,
      copyFailed: s.previewCopyFailedMonth === selectedMonth,
    })),
  );
  const preview = startedEmpty ? undefined : monthPreview;
  const shown = preview !== undefined;
  useEffect(() => {
    useBudgetState.getState().setEmptyMonthPreviewShown(shown);
    return () => useBudgetState.getState().setEmptyMonthPreviewShown(false);
  }, [shown]);

  const copyPreviewBudgets = useCallback(async () => {
    if (preview === undefined || useBudgetState.getState().previewCopyBusy) return;
    const month = selectedMonth;
    const { startPreviewCopy, finishPreviewCopy } = useBudgetState.getState();
    startPreviewCopy();
    try {
      await useBudgetStore
        .getState()
        .copyBudgetsToMonth(preview.sourceMonth, month, preview.budgetIds);
    } catch {
      finishPreviewCopy(month);
      return;
    }
    finishPreviewCopy(undefined);
    toast.show({ label: Strings.budgetCopiedToast(preview.budgetIds.length), variant: 'success' });
  }, [preview, selectedMonth, toast]);

  const startEmpty = useCallback(() => {
    const state = useBudgetState.getState();
    if (!state.previewCopyBusy) state.startEmpty(selectedMonth);
  }, [selectedMonth]);

  return { preview, copyBusy, copyFailed, copyPreviewBudgets, startEmpty };
}

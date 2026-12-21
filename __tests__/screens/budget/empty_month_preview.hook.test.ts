import { act, renderHook } from '@testing-library/react-native';

import { Strings } from '@/constants/strings';
import type { EmptyMonthPreviewVM } from '@/modules/budget/screens/budget/empty_month_preview.helpers';
import { useEmptyMonthPreview } from '@/modules/budget/screens/budget/empty_month_preview.hook';
import { useBudgetState } from '@/modules/budget/store/budget.state';
import { useBudgetStore } from '@/modules/budget/store/budget.store';
import { deferred } from '@/test_helpers/deferred';
import { attachMockSelectorStore } from '@/test_helpers/mock_zustand_selectors';

const mockToast = { show: jest.fn() };

jest.mock('@/components/ui/toast', () => ({
  useToast: () => ({ toast: mockToast, isToastVisible: false }),
}));

jest.mock('@/modules/budget/store/budget.store', () => ({ useBudgetStore: jest.fn() }));

const DECEMBER = '2026-12';
const JANUARY = '2027-01';
const FEBRUARY = '2027-02';

function previewOf(month: string, sourceMonth: string, budgetIds: string[]): EmptyMonthPreviewVM {
  return {
    title: `title-${month}`,
    body: `body-${month}`,
    cardTitle: `card-${sourceMonth}`,
    totalLabel: 'total',
    count: budgetIds.length,
    rows: [],
    overflowLabel: undefined,
    useTheseLabel: `use-${month}`,
    sourceMonth,
    budgetIds,
  };
}

const DECEMBER_PREVIEW = previewOf(DECEMBER, '2026-11', [
  'b-housing',
  'b-groceries',
  'b-dining',
  'b-transport',
  'b-clothes',
  'b-utilities',
  'b-home',
  'b-subscriptions',
]);
const JANUARY_PREVIEW = previewOf(JANUARY, DECEMBER, ['b-rent', 'b-food']);

// February has budgets of its own, so it gets no preview.
const PREVIEWS: Record<string, EmptyMonthPreviewVM | undefined> = {
  [DECEMBER]: DECEMBER_PREVIEW,
  [JANUARY]: JANUARY_PREVIEW,
};

let copyBudgetsToMonthMock: jest.Mock;

function renderPreview() {
  return renderHook(() => {
    const selectedMonth = useBudgetState((s) => s.selectedMonth);
    return useEmptyMonthPreview({ preview: PREVIEWS[selectedMonth], selectedMonth });
  });
}

function selectMonth(month: string) {
  return act(() => useBudgetState.getState().setSelectedMonth(month));
}

beforeEach(() => {
  jest.clearAllMocks();
  useBudgetState.getState().reset();
  useBudgetState.getState().setSelectedMonth(DECEMBER);
  copyBudgetsToMonthMock = jest.fn().mockResolvedValue(undefined);
  attachMockSelectorStore(useBudgetStore as unknown as jest.Mock, () => ({
    copyBudgetsToMonth: copyBudgetsToMonthMock,
  }));
});

describe('useEmptyMonthPreview: the preview and the + button flag', () => {
  it('returns the preview and raises the flag, and drops both on a month with budgets', async () => {
    const { result } = await renderPreview();

    expect(result.current.preview).toBe(DECEMBER_PREVIEW);
    expect(result.current.copyBusy).toBe(false);
    expect(result.current.copyFailed).toBe(false);
    expect(useBudgetState.getState().emptyMonthPreviewShown).toBe(true);

    await selectMonth(FEBRUARY);

    expect(result.current.preview).toBeUndefined();
    expect(useBudgetState.getState().emptyMonthPreviewShown).toBe(false);
  });

  it('drops the flag when the screen unmounts while the preview shows', async () => {
    const { unmount } = await renderPreview();
    expect(useBudgetState.getState().emptyMonthPreviewShown).toBe(true);

    await act(() => unmount());

    expect(useBudgetState.getState().emptyMonthPreviewShown).toBe(false);
  });
});

describe('useEmptyMonthPreview: Start empty', () => {
  it('hides the preview for its own month only, until Start empty is cleared, and writes nothing', async () => {
    const { result } = await renderPreview();

    await act(() => result.current.startEmpty());
    expect(result.current.preview).toBeUndefined();
    expect(useBudgetState.getState().emptyMonthPreviewShown).toBe(false);

    await selectMonth(JANUARY);
    expect(result.current.preview).toBe(JANUARY_PREVIEW);
    expect(useBudgetState.getState().emptyMonthPreviewShown).toBe(true);

    await selectMonth(DECEMBER);
    expect(result.current.preview).toBeUndefined();
    expect(useBudgetState.getState().emptyMonthPreviewShown).toBe(false);

    await act(() => useBudgetState.getState().clearStartEmpty());
    expect(result.current.preview).toBe(DECEMBER_PREVIEW);
    expect(useBudgetState.getState().emptyMonthPreviewShown).toBe(true);
    expect(copyBudgetsToMonthMock).not.toHaveBeenCalled();
  });
});

describe('useEmptyMonthPreview: Use these', () => {
  it('copies every budget of the month before into the month, then toasts the count', async () => {
    const { result } = await renderPreview();

    await act(async () => {
      await result.current.copyPreviewBudgets();
    });

    expect(copyBudgetsToMonthMock).toHaveBeenCalledTimes(1);
    expect(copyBudgetsToMonthMock).toHaveBeenCalledWith(
      DECEMBER_PREVIEW.sourceMonth,
      DECEMBER,
      DECEMBER_PREVIEW.budgetIds,
    );
    expect(mockToast.show).toHaveBeenCalledTimes(1);
    expect(mockToast.show).toHaveBeenCalledWith({
      label: Strings.budgetCopiedToast(DECEMBER_PREVIEW.budgetIds.length),
      variant: 'success',
    });
    expect(result.current.copyBusy).toBe(false);
    expect(result.current.copyFailed).toBe(false);
  });

  it('while the write runs reads busy, and ignores a second tap, Start empty and the copy sheet opening', async () => {
    const write = deferred();
    copyBudgetsToMonthMock.mockReturnValueOnce(write.promise);
    const { result } = await renderPreview();

    let first: Promise<void> | undefined;
    await act(async () => {
      first = result.current.copyPreviewBudgets();
    });
    expect(result.current.copyBusy).toBe(true);

    await act(async () => {
      await result.current.copyPreviewBudgets();
    });
    await act(() => result.current.startEmpty());
    expect(copyBudgetsToMonthMock).toHaveBeenCalledTimes(1);
    expect(result.current.preview).toBe(DECEMBER_PREVIEW);
    expect(useBudgetState.getState().startEmptyMonths).toEqual([]);

    await act(() => useBudgetState.getState().openCopy());
    expect(result.current.copyBusy).toBe(true);
    expect(useBudgetState.getState().copyBusy).toBe(false);
    expect(useBudgetState.getState().copyError).toBe(false);

    await act(async () => {
      write.resolve();
      await first;
    });
    expect(result.current.copyBusy).toBe(false);
  });

  it('on a failed write keeps the preview, reads failed with no toast, and a month change clears it', async () => {
    copyBudgetsToMonthMock.mockRejectedValueOnce(new Error('disk full'));
    const { result } = await renderPreview();

    await act(async () => {
      await expect(result.current.copyPreviewBudgets()).resolves.toBeUndefined();
    });

    expect(result.current.copyFailed).toBe(true);
    expect(result.current.copyBusy).toBe(false);
    expect(result.current.preview).toBe(DECEMBER_PREVIEW);
    expect(mockToast.show).not.toHaveBeenCalled();
    expect(useBudgetState.getState().copyError).toBe(false);

    await selectMonth(JANUARY);
    expect(result.current.copyFailed).toBe(false);
    await selectMonth(DECEMBER);
    expect(result.current.copyFailed).toBe(false);
  });

  it('clears the failure line when Use these is tapped again', async () => {
    copyBudgetsToMonthMock.mockRejectedValueOnce(new Error('disk full'));
    const { result } = await renderPreview();
    await act(async () => {
      await result.current.copyPreviewBudgets();
    });
    expect(result.current.copyFailed).toBe(true);

    const retry = deferred();
    copyBudgetsToMonthMock.mockReturnValueOnce(retry.promise);
    let second: Promise<void> | undefined;
    await act(async () => {
      second = result.current.copyPreviewBudgets();
    });
    expect(result.current.copyFailed).toBe(false);
    expect(result.current.copyBusy).toBe(true);

    await act(async () => {
      retry.resolve();
      await second;
    });
    expect(result.current.copyFailed).toBe(false);
    expect(copyBudgetsToMonthMock).toHaveBeenCalledTimes(2);
  });

  it('a failure that lands after a month change leaves the new month clean, and the write kept its start month', async () => {
    const write = deferred();
    copyBudgetsToMonthMock.mockReturnValueOnce(write.promise);
    const { result } = await renderPreview();

    let pending: Promise<void> | undefined;
    await act(async () => {
      pending = result.current.copyPreviewBudgets();
    });
    await selectMonth(JANUARY);
    await act(async () => {
      write.reject(new Error('disk full'));
      await pending;
    });

    expect(result.current.preview).toBe(JANUARY_PREVIEW);
    expect(result.current.copyFailed).toBe(false);
    expect(result.current.copyBusy).toBe(false);
    expect(copyBudgetsToMonthMock).toHaveBeenCalledTimes(1);
    expect(copyBudgetsToMonthMock).toHaveBeenCalledWith(
      DECEMBER_PREVIEW.sourceMonth,
      DECEMBER,
      DECEMBER_PREVIEW.budgetIds,
    );
  });
});

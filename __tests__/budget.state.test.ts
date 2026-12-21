import { useBudgetState } from '@/modules/budget/store/budget.state';

beforeEach(() => useBudgetState.getState().reset());

describe('useBudgetState', () => {
  it('starts with current month state and closed sheets', () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-07-08T12:00:00'));
    useBudgetState.getState().reset();
    const s = useBudgetState.getState();
    expect(s.sheetVisible).toBe(false);
    expect(s.copySheetVisible).toBe(false);
    expect(s.mode).toBe('add');
    expect(s.targetBudgetId).toBeUndefined();
    expect(s.selectedMonth).toBe('2026-07');
    expect(s.copySourceMonth).toBe('2026-06');
    expect(s.copySelectedBudgetIds).toEqual([]);
    expect(s.copyBusy).toBe(false);
    expect(s.copyError).toBe(false);
    expect(s).not.toHaveProperty('incomeSuggestion');
    jest.useRealTimers();
  });

  it('openAdd opens in add mode with no target', () => {
    useBudgetState.getState().openEdit('budget-food');
    useBudgetState.getState().openAdd();
    const s = useBudgetState.getState();
    expect(s.sheetVisible).toBe(true);
    expect(s.mode).toBe('add');
    expect(s.targetBudgetId).toBeUndefined();
  });

  it('openEdit opens in edit mode targeting a budget', () => {
    useBudgetState.getState().openEdit('budget-food');
    const s = useBudgetState.getState();
    expect(s.sheetVisible).toBe(true);
    expect(s.mode).toBe('edit');
    expect(s.targetBudgetId).toBe('budget-food');
  });

  it('close hides the sheet', () => {
    useBudgetState.getState().openAdd();
    useBudgetState.getState().close();
    expect(useBudgetState.getState().sheetVisible).toBe(false);
  });

  it('sets and resets the selected budget month', () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-07-08T12:00:00'));
    useBudgetState.getState().setSelectedMonth('2026-06');
    expect(useBudgetState.getState().selectedMonth).toBe('2026-06');
    expect(useBudgetState.getState().copySourceMonth).toBe('2026-05');

    useBudgetState.getState().resetSelectedMonthToCurrent();
    expect(useBudgetState.getState().selectedMonth).toBe('2026-07');
    expect(useBudgetState.getState().copySourceMonth).toBe('2026-06');
    jest.useRealTimers();
  });

  it('controls one expanded category and clears it when the month changes', () => {
    useBudgetState.getState().setExpandedCategoryId('cat_food');
    expect(useBudgetState.getState().expandedCategoryId).toBe('cat_food');

    useBudgetState.getState().setSelectedMonth('2026-08');
    expect(useBudgetState.getState().expandedCategoryId).toBeUndefined();
  });

  it('stores and resets the copy source month', () => {
    useBudgetState.getState().setSelectedMonth('2026-08');
    useBudgetState.getState().setCopySourceMonth('2026-05');
    expect(useBudgetState.getState().copySourceMonth).toBe('2026-05');

    useBudgetState.getState().closeCopy();
    expect(useBudgetState.getState().copySourceMonth).toBe('2026-05');

    useBudgetState.getState().resetCopy();
    expect(useBudgetState.getState().copySourceMonth).toBe('2026-07');
  });

  it('opens copy sheet with selected source budgets by default', () => {
    useBudgetState.getState().openCopy(['budget-food', 'budget-car']);
    const s = useBudgetState.getState();
    expect(s.copySheetVisible).toBe(true);
    expect(s.copySelectedBudgetIds).toEqual(['budget-food', 'budget-car']);
  });

  it('toggles and clears copy budget selection', () => {
    useBudgetState.getState().openCopy(['budget-food', 'budget-car']);
    useBudgetState.getState().toggleCopyBudgetId('budget-food');
    expect(useBudgetState.getState().copySelectedBudgetIds).toEqual(['budget-car']);

    useBudgetState.getState().toggleCopyBudgetId('budget-rent');
    expect(useBudgetState.getState().copySelectedBudgetIds).toEqual(['budget-car', 'budget-rent']);

    useBudgetState.getState().clearCopySelection();
    expect(useBudgetState.getState().copySelectedBudgetIds).toEqual([]);
  });

  it('closes the copy sheet and keeps its selection and source month until the reset', () => {
    useBudgetState.getState().setSelectedMonth('2026-08');
    useBudgetState.getState().openCopy(['budget-food']);
    useBudgetState.getState().setCopySourceMonth('2026-04');
    useBudgetState.getState().closeCopy();
    const s = useBudgetState.getState();
    expect(s.copySheetVisible).toBe(false);
    expect(s.copySelectedBudgetIds).toEqual(['budget-food']);
    expect(s.copySourceMonth).toBe('2026-04');
  });

  it('resets the copy selection, source month, busy and error once the sheet is closed', () => {
    useBudgetState.getState().setSelectedMonth('2026-08');
    useBudgetState.getState().openCopy(['budget-food']);
    useBudgetState.getState().setCopySourceMonth('2026-04');
    useBudgetState.getState().setCopyBusy(true);
    useBudgetState.getState().setCopyError(true);
    useBudgetState.getState().closeCopy();
    useBudgetState.getState().resetCopy();
    const s = useBudgetState.getState();
    expect(s.copySheetVisible).toBe(false);
    expect(s.copySelectedBudgetIds).toEqual([]);
    expect(s.copySourceMonth).toBe('2026-07');
    expect(s.copyBusy).toBe(false);
    expect(s.copyError).toBe(false);
  });

  it('starts an open after a close that never completed on the previous month, idle', () => {
    useBudgetState.getState().setSelectedMonth('2026-08');
    useBudgetState.getState().openCopy(['budget-food']);
    useBudgetState.getState().setCopySourceMonth('2026-04');
    useBudgetState.getState().setCopyBusy(true);
    useBudgetState.getState().setCopyError(true);
    useBudgetState.getState().closeCopy();
    useBudgetState.getState().openCopy();
    const s = useBudgetState.getState();
    expect(s.copySheetVisible).toBe(true);
    expect(s.copySourceMonth).toBe('2026-07');
    expect(s.copyBusy).toBe(false);
    expect(s.copyError).toBe(false);
  });

  it('leaves the copy state alone when reset runs while the sheet is open', () => {
    useBudgetState.getState().setSelectedMonth('2026-08');
    useBudgetState.getState().openCopy(['budget-food']);
    useBudgetState.getState().setCopySourceMonth('2026-04');
    useBudgetState.getState().resetCopy();
    const s = useBudgetState.getState();
    expect(s.copySheetVisible).toBe(true);
    expect(s.copySelectedBudgetIds).toEqual(['budget-food']);
    expect(s.copySourceMonth).toBe('2026-04');
  });
});

describe('useBudgetState empty-month preview slot (MA-300)', () => {
  it('starts with the preview slot off', () => {
    expect(useBudgetState.getState().emptyMonthPreviewShown).toBe(false);
  });

  it('turns the preview slot on through its setter', () => {
    useBudgetState.getState().setEmptyMonthPreviewShown(true);

    expect(useBudgetState.getState().emptyMonthPreviewShown).toBe(true);
  });

  it('turns the preview slot back off on reset', () => {
    useBudgetState.getState().setEmptyMonthPreviewShown(true);
    useBudgetState.getState().reset();

    expect(useBudgetState.getState().emptyMonthPreviewShown).toBe(false);
  });
});

describe('useBudgetState Start empty and the preview copy (MA-349)', () => {
  it('keeps one Start empty entry per month until it is cleared, across a month change', () => {
    const state = () => useBudgetState.getState();
    state().startEmpty('2026-12');
    state().startEmpty('2026-12');
    expect(state().startEmptyMonths).toEqual(['2026-12']);

    state().startEmpty('2027-01');
    expect(state().startEmptyMonths).toEqual(['2026-12', '2027-01']);

    state().setSelectedMonth('2027-02');
    expect(state().startEmptyMonths).toEqual(['2026-12', '2027-01']);

    state().clearStartEmpty();
    expect(state().startEmptyMonths).toEqual([]);
  });

  it('keeps Start empty across a lens switch to Plans, 50/30/20 and back', () => {
    const state = () => useBudgetState.getState();
    state().startEmpty('2026-12');

    state().setLensTab('plans');
    state().setLensTab('fiftythirty');
    state().setLensTab('categories');

    expect(state().startEmptyMonths).toEqual(['2026-12']);
  });

  it("clears the copy failure on Start empty for the failed month, and keeps it for another month's", () => {
    const state = () => useBudgetState.getState();
    state().finishPreviewCopy('2026-12');
    state().startEmpty('2026-12');
    expect(state().previewCopyFailedMonth).toBeUndefined();

    state().finishPreviewCopy('2026-12');
    state().startEmpty('2027-01');
    expect(state().previewCopyFailedMonth).toBe('2026-12');
  });

  it('records the preview copy failure against its month, and a second tap or a month change clears it', () => {
    const state = () => useBudgetState.getState();
    state().startPreviewCopy();
    expect(state().previewCopyBusy).toBe(true);
    state().finishPreviewCopy('2026-12');
    expect(state().previewCopyBusy).toBe(false);
    expect(state().previewCopyFailedMonth).toBe('2026-12');

    state().startPreviewCopy();
    expect(state().previewCopyBusy).toBe(true);
    expect(state().previewCopyFailedMonth).toBeUndefined();

    state().finishPreviewCopy('2026-12');
    state().setSelectedMonth('2027-01');
    expect(state().previewCopyFailedMonth).toBeUndefined();

    state().finishPreviewCopy('2027-01');
    state().resetSelectedMonthToCurrent();
    expect(state().previewCopyFailedMonth).toBeUndefined();
  });

  it("keeps the preview copy's busy and failure apart from the copy sheet's", () => {
    const state = () => useBudgetState.getState();
    state().startPreviewCopy();
    state().openCopy();
    expect(state().previewCopyBusy).toBe(true);
    expect(state().copyBusy).toBe(false);
    expect(state().copyError).toBe(false);

    state().finishPreviewCopy('2026-12');
    state().closeCopy();
    state().resetCopy();
    expect(state().previewCopyFailedMonth).toBe('2026-12');
    state().openCopy();
    expect(state().previewCopyFailedMonth).toBe('2026-12');
    expect(state().copyError).toBe(false);

    state().setCopyBusy(true);
    state().setCopyError(true);
    expect(state().previewCopyBusy).toBe(false);
    expect(state().previewCopyFailedMonth).toBe('2026-12');
  });

  it('starts with no Start empty month and no preview copy running or failed', () => {
    const s = useBudgetState.getState();

    expect(s.startEmptyMonths).toEqual([]);
    expect(s.previewCopyBusy).toBe(false);
    expect(s.previewCopyFailedMonth).toBeUndefined();
  });
});

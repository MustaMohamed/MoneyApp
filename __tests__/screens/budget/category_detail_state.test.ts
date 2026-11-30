import { useCategoryDetailState } from '@/modules/budget/screens/budget/category_detail/category_detail.state';
import type { RemoveBudgetTarget } from '@/modules/budget/screens/budget/category_detail/remove_budget_dialog.helpers';

function target(budgetId: string): RemoveBudgetTarget {
  return {
    budgetId,
    budgetName: `Budget ${budgetId}`,
    body: `Body ${budgetId}`,
    lastInMonth: false,
  };
}

const first = target('b_first');
const second = target('b_second');

function slot() {
  const { removeOpen, removeTarget, removeBusy, removeFailed } = useCategoryDetailState.getState();
  return { removeOpen, removeTarget, removeBusy, removeFailed };
}

function actions() {
  return useCategoryDetailState.getState();
}

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date(2026, 10, 15, 12));
  useCategoryDetailState.getState().reset();
});

afterEach(() => {
  useCategoryDetailState.getState().reset();
  jest.useRealTimers();
});

describe('category detail Remove slot (MA-345)', () => {
  it('starts closed, with no target, not busy and not failed', () => {
    expect(slot()).toEqual({
      removeOpen: false,
      removeTarget: undefined,
      removeBusy: false,
      removeFailed: false,
    });
    expect(typeof actions().openRemove).toBe('function');
  });

  it('open sets the target and clears a failure', () => {
    actions().openRemove(first);
    actions().beginRemove();
    actions().failRemove();
    expect(slot()).toMatchObject({ removeOpen: true, removeFailed: true, removeBusy: false });

    actions().openRemove(second);

    expect(slot()).toEqual({
      removeOpen: true,
      removeTarget: second,
      removeBusy: false,
      removeFailed: false,
    });
  });

  it('cancel while busy keeps the dialog open', () => {
    actions().openRemove(first);
    actions().beginRemove();

    actions().cancelRemove();

    expect(slot()).toEqual({
      removeOpen: true,
      removeTarget: first,
      removeBusy: true,
      removeFailed: false,
    });
  });

  it('cancel when not busy closes the dialog and clears a failure', () => {
    actions().openRemove(first);
    actions().beginRemove();
    actions().failRemove();

    actions().cancelRemove();

    expect(slot()).toMatchObject({ removeOpen: false, removeBusy: false, removeFailed: false });
  });

  it('begin, fail and succeed move the flags as stated', () => {
    actions().openRemove(first);

    actions().beginRemove();
    expect(slot()).toMatchObject({ removeOpen: true, removeBusy: true, removeFailed: false });

    actions().failRemove();
    expect(slot()).toMatchObject({ removeOpen: true, removeBusy: false, removeFailed: true });

    actions().beginRemove();
    expect(slot()).toMatchObject({ removeOpen: true, removeBusy: true, removeFailed: false });

    actions().succeedRemove();
    expect(slot()).toMatchObject({ removeOpen: false, removeBusy: false, removeFailed: false });
  });

  it('succeed keeps the target', () => {
    actions().openRemove(first);
    actions().beginRemove();

    actions().succeedRemove();

    expect(slot().removeOpen).toBe(false);
    expect(slot().removeTarget).toEqual(first);
  });

  it('cancel keeps the target', () => {
    actions().openRemove(first);

    actions().cancelRemove();

    expect(slot().removeOpen).toBe(false);
    expect(slot().removeTarget).toEqual(first);
  });

  it('open while busy keeps the first target', () => {
    actions().openRemove(first);
    actions().beginRemove();

    actions().openRemove(second);

    expect(slot()).toEqual({
      removeOpen: true,
      removeTarget: first,
      removeBusy: true,
      removeFailed: false,
    });
  });

  it('reset returns every field to its initial value', () => {
    actions().setMonth('2025-03');
    actions().openRemove(first);
    actions().beginRemove();
    actions().failRemove();

    actions().reset();

    const { month } = useCategoryDetailState.getState();
    expect(month).toBe('2026-11');
    expect(slot()).toEqual({
      removeOpen: false,
      removeTarget: undefined,
      removeBusy: false,
      removeFailed: false,
    });
  });
});

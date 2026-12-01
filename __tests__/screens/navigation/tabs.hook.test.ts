import { act, renderHook } from '@testing-library/react-native';

import { NO_STOP_COUNTS } from '@/modules/commitments/domain/payment_state';

const mockPush = jest.fn();
const mockFocusEffect = jest.fn<void, [() => void | (() => void)]>();
let mockPathname = '/dashboard';
let mockAnySheetOpen = false;

jest.mock('expo-router', () => ({
  useFocusEffect: (effect: () => void | (() => void)) => mockFocusEffect(effect),
  usePathname: () => mockPathname,
  useRouter: () => ({ push: mockPush }),
}));

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 12, left: 0 }),
}));

jest.mock('@/components/ui/sheet_visibility.state', () => ({
  useAnySheetOpen: () => mockAnySheetOpen,
}));

import { useToastClearanceState } from '@/components/ui/toast_clearance.state';
import { CategoryType } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import { Size, Spacing } from '@/constants/theme';
import { useBudgetState } from '@/modules/budget/store/budget.state';
import { useBudgetTabLoadState } from '@/modules/budget/store/budget_tab_load.state';
import {
  BUDGET_TAB_SHEET_OWNER,
  useSetBudgetSheetState,
} from '@/modules/budget/store/set_budget_sheet.state';
import { useCategoryStore } from '@/modules/categories/store/category.store';
import { NO_SETTLED_DUE_DATES } from '@/modules/commitments/screens/commitments/commitment_form.helpers';
import { useCommitmentFormHostState } from '@/modules/commitments/store/commitment_form_host.state';
import { useTabsLayout } from '@/modules/navigation/screens/tabs/tabs.hook';
import { useTransactionFormState } from '@/modules/transactions/store/transaction_form_host.state';
import { makeTestCommitment } from '@/test_helpers/commitment';
import { makeTestCategory } from '@/test_helpers/transaction';

const FAB_BOTTOM_OFFSET = 12 + Size.tabBarHeight + Spacing.md;
const SHOWN_CLEARANCE = FAB_BOTTOM_OFFSET + Size.fab + Spacing.md;
const HIDDEN_CLEARANCE = FAB_BOTTOM_OFFSET;

describe('useTabsLayout', () => {
  beforeEach(() => {
    mockPush.mockClear();
    mockFocusEffect.mockClear();
    mockPathname = '/dashboard';
    mockAnySheetOpen = false;
    useTransactionFormState.getState().reset();
    useCommitmentFormHostState.getState().reset();
    useToastClearanceState.getState().reset();
    useBudgetState.getState().reset();
    useBudgetTabLoadState.getState().reset();
    useCategoryStore.getState().reset();
    useSetBudgetSheetState.getState().reset();
  });

  function runLatestFocusEffect(): void | (() => void) {
    const effect = mockFocusEffect.mock.calls.at(-1)?.[0];
    if (effect === undefined) throw new Error('useFocusEffect was never called');
    return effect();
  }

  it('opens Add globally without navigating away from the current tab', async () => {
    const { result } = await renderHook(() => useTabsLayout());

    await act(() => result.current.handleAddTransaction());

    expect(mockPush).not.toHaveBeenCalled();
    expect(useTransactionFormState.getState()).toMatchObject({
      mode: 'add',
      phase: 'open',
    });
    expect(result.current.state.fabHidden).toBe(true);
  });

  it('opens the add commitment sheet over the current tab without a push, hiding the + button', async () => {
    const { result } = await renderHook(() => useTabsLayout());

    await act(() => result.current.handleAddCommitment());

    expect(mockPush).not.toHaveBeenCalled();
    expect(useCommitmentFormHostState.getState().phase).toBe('open');
    expect(result.current.state.fabHidden).toBe(true);
  });

  it('hides the + button while the edit commitment sheet is open over the current tab', async () => {
    const { result } = await renderHook(() => useTabsLayout());

    await act(() =>
      useCommitmentFormHostState
        .getState()
        .openEdit(
          makeTestCommitment({ id: 'c-1' }),
          NO_SETTLED_DUE_DATES,
          undefined,
          NO_STOP_COUNTS,
        ),
    );

    expect(mockPush).not.toHaveBeenCalled();
    expect(useCommitmentFormHostState.getState().phase).toBe('open');
    expect(result.current.state.fabHidden).toBe(true);
  });

  it('keeps the + button hidden while the commitment sheet closes', async () => {
    const { result } = await renderHook(() => useTabsLayout());

    await act(() => {
      useCommitmentFormHostState.getState().openAdd();
      useCommitmentFormHostState.getState().requestClose();
    });

    expect(useCommitmentFormHostState.getState().phase).toBe('closing');
    expect(result.current.state.fabHidden).toBe(true);
  });

  it('offsets the + button from the tab layout geometry', async () => {
    const { result } = await renderHook(() => useTabsLayout());

    expect(result.current.state.fabBottomOffset).toBe(FAB_BOTTOM_OFFSET);
  });

  it('holds the toast clearance while the tabs are focused and drops it on blur', async () => {
    await renderHook(() => useTabsLayout());

    const release = runLatestFocusEffect();
    expect(useToastClearanceState.getState().bottomClearance).toBe(SHOWN_CLEARANCE);

    if (typeof release !== 'function') throw new Error('the focus effect returned no cleanup');
    release();
    expect(useToastClearanceState.getState().bottomClearance).toBeUndefined();
  });

  it('holds the lower clearance on a path that hides the + button', async () => {
    mockPathname = '/transactions/detail/tx-1';
    await renderHook(() => useTabsLayout());

    runLatestFocusEffect();
    expect(useToastClearanceState.getState().bottomClearance).toBe(HIDDEN_CLEARANCE);
  });

  it('keeps the path figure while a sheet is open, on /dashboard and on the detail path', async () => {
    mockAnySheetOpen = true;
    const { rerender } = await renderHook(() => useTabsLayout());

    runLatestFocusEffect();
    expect(useToastClearanceState.getState().bottomClearance).toBe(SHOWN_CLEARANCE);

    mockPathname = '/transactions/detail/tx-1';
    await rerender({});
    runLatestFocusEffect();
    expect(useToastClearanceState.getState().bottomClearance).toBe(HIDDEN_CLEARANCE);
  });

  describe('the + button follows the budget segment (MA-300)', () => {
    function seedCategories(type: CategoryType): void {
      useCategoryStore.setState({
        categories: [makeTestCategory({ id: `category-${type}`, type })],
        hasLoaded: true,
      });
    }

    it('adds a budget on Budgets and opens the set-budget sheet for the budget tab', async () => {
      mockPathname = '/budget';
      seedCategories(CategoryType.Expense);
      const { result } = await renderHook(() => useTabsLayout());

      expect(result.current.state.fabHidden).toBe(false);
      expect(result.current.state.fabPrimaryAction).toEqual({
        label: Strings.budgetAddCategory,
        onPress: expect.any(Function),
      });

      await act(() => result.current.state.fabPrimaryAction?.onPress());

      expect(useSetBudgetSheetState.getState().openOwner).toBe(BUDGET_TAB_SHEET_OWNER);
      expect(useBudgetState.getState()).toMatchObject({ sheetVisible: true, mode: 'add' });
    });

    it('adds a plan on Plans and opens the plan sheet for the budget tab', async () => {
      mockPathname = '/budget';
      seedCategories(CategoryType.Expense);
      useBudgetState.getState().setLensTab('plans');
      const { result } = await renderHook(() => useTabsLayout());

      expect(result.current.state.fabHidden).toBe(false);
      expect(result.current.state.fabPrimaryAction).toEqual({
        label: Strings.fabAddPlanAccessibility,
        onPress: expect.any(Function),
      });

      await act(() => result.current.state.fabPrimaryAction?.onPress());

      expect(useBudgetState.getState()).toMatchObject({
        planSheetVisible: true,
        planSheetMode: 'add',
        planSheetOwner: 'budget',
      });
    });

    it('hides the + button on 50/30/20 and holds the lower toast clearance', async () => {
      mockPathname = '/budget';
      seedCategories(CategoryType.Expense);
      useBudgetState.getState().setLensTab('fiftythirty');
      const { result } = await renderHook(() => useTabsLayout());

      runLatestFocusEffect();
      expect(result.current.state.fabHidden).toBe(true);
      expect(useToastClearanceState.getState().bottomClearance).toBe(HIDDEN_CLEARANCE);
    });

    it.each([
      ['no category loaded', undefined],
      ['only an income category', CategoryType.Income],
    ] as const)(
      'hides the + button on Budgets with %s and holds the lower toast clearance',
      async (_case, type) => {
        mockPathname = '/budget';
        if (type !== undefined) seedCategories(type);
        const { result } = await renderHook(() => useTabsLayout());

        runLatestFocusEffect();
        expect(result.current.state.fabHidden).toBe(true);
        expect(useToastClearanceState.getState().bottomClearance).toBe(HIDDEN_CLEARANCE);
      },
    );

    it.each(['categories', 'plans', 'fiftythirty'] as const)(
      'hides the + button on %s while the tab shows its failed first load, and follows the segment once it loads',
      async (lensTab) => {
        mockPathname = '/budget';
        seedCategories(CategoryType.Expense);
        useBudgetState.getState().setLensTab(lensTab);
        useBudgetTabLoadState.getState().setColdLoadErrorShown(true);
        const { result } = await renderHook(() => useTabsLayout());

        runLatestFocusEffect();
        expect(result.current.state.fabHidden).toBe(true);
        expect(result.current.state.fabPrimaryAction).toBeUndefined();
        expect(useToastClearanceState.getState().bottomClearance).toBe(HIDDEN_CLEARANCE);

        await act(() => useBudgetTabLoadState.getState().setColdLoadErrorShown(false));
        expect(result.current.state.fabHidden).toBe(lensTab === 'fiftythirty');
      },
    );

    it('follows a segment switch with no stale action, Budgets to Plans and back', async () => {
      mockPathname = '/budget';
      seedCategories(CategoryType.Expense);
      const { result, rerender } = await renderHook(() => useTabsLayout());

      expect(result.current.state.fabPrimaryAction).toEqual({
        label: Strings.budgetAddCategory,
        onPress: expect.any(Function),
      });

      await act(() => useBudgetState.getState().setLensTab('plans'));
      await rerender({});

      expect(result.current.state.fabPrimaryAction).toEqual({
        label: Strings.fabAddPlanAccessibility,
        onPress: expect.any(Function),
      });
      await act(() => result.current.state.fabPrimaryAction?.onPress());
      expect(useBudgetState.getState().planSheetOwner).toBe('budget');
      expect(useBudgetState.getState().sheetVisible).toBe(false);
      expect(useSetBudgetSheetState.getState().openOwner).toBeUndefined();

      await act(() => useBudgetState.getState().setLensTab('categories'));
      await rerender({});

      expect(result.current.state.fabPrimaryAction).toEqual({
        label: Strings.budgetAddCategory,
        onPress: expect.any(Function),
      });
    });

    it('leaves the primary action unset on /dashboard, whatever the budget segment', async () => {
      seedCategories(CategoryType.Expense);
      useBudgetState.getState().setLensTab('plans');
      const { result } = await renderHook(() => useTabsLayout());

      expect(result.current.state).toHaveProperty('fabPrimaryAction', undefined);
      expect(result.current.state.fabHidden).toBe(false);
    });
  });
});

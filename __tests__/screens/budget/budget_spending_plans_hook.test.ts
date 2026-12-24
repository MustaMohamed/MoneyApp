import { act, renderHook } from '@testing-library/react-native';

import { CategoryType } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import { Colors } from '@/constants/theme';
import type { Budget, SpendingPlanWithCategories } from '@/modules/budget/entities/budget.entity';
import type { Category } from '@/modules/categories/entities/category.entity';
import { attachMockSelectorStore } from '@/test_helpers/mock_zustand_selectors';

const mockRouterPush = jest.fn();

const mockDayListeners = new Set<(today: string) => void>();
jest.mock('@/utils/local_day_ticker', () => ({
  subscribeToLocalDay: jest.fn((listener: (today: string) => void) => {
    mockDayListeners.add(listener);
    return () => mockDayListeners.delete(listener);
  }),
}));

function emitLocalDay(today: string) {
  for (const listener of [...mockDayListeners]) listener(today);
}

const mockToast = { show: jest.fn() };
jest.mock('@/components/ui/toast', () => ({
  useToast: () => ({ toast: mockToast, isToastVisible: false }),
}));

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockRouterPush, back: jest.fn() }),
  useFocusEffect: jest.fn(),
}));

jest.mock('@/modules/categories/store/category.store', () => ({ useCategoryStore: jest.fn() }));
jest.mock('@/modules/budget/store/budget.store', () => ({ useBudgetStore: jest.fn() }));
jest.mock('@/modules/budget/store/budget.state', () => ({ useBudgetState: jest.fn() }));
jest.mock('@/modules/budget/database/budget_stats', () => ({
  getTrailingIncomeSuggestion: jest.fn().mockResolvedValue(null),
}));
jest.mock('@/database/client', () => ({ getDb: jest.fn().mockResolvedValue({}) }));

const { useCategoryStore } = jest.requireMock('@/modules/categories/store/category.store');
const { useBudgetStore } = jest.requireMock('@/modules/budget/store/budget.store');
const { useBudgetState } = jest.requireMock('@/modules/budget/store/budget.state');

import { useBudget } from '@/modules/budget/screens/budget/budget.hook';

const NOW = '2026-07-01T00:00:00.000Z';

function category(id: string, name: string): Category {
  return {
    id,
    name,
    type: CategoryType.Expense,
    icon: 'tag',
    color: '#caa445',
    is_default: 0,
    sort_order: 0,
    budget_group: null,
    created_at: NOW,
    updated_at: NOW,
  };
}

const spendingPlans: SpendingPlanWithCategories[] = [
  {
    id: 'plan_trip',
    name: 'Alexandria weekend',
    start_date: '2026-07-18',
    end_date: '2026-07-21',
    total_amount: 8000,
    created_at: NOW,
    updated_at: NOW,
    categories: [{ plan_id: 'plan_trip', category_id: 'food', allocated_amount: 3000 }],
  },
];

function setupStores(
  budgetData: {
    rows?: Budget[];
    spendByMonth?: Record<string, Record<string, number>>;
    spendByBudgetId?: Record<string, number>;
  } = {},
) {
  attachMockSelectorStore(useCategoryStore as jest.Mock, () => ({
    categories: [category('food', 'Food')],
    hasLoaded: true,
    loadCategories: jest.fn(),
  }));
  attachMockSelectorStore(useBudgetStore as jest.Mock, () => ({
    rows: budgetData.rows ?? [],
    spendByMonth: budgetData.spendByMonth ?? {},
    spendByBudgetId: budgetData.spendByBudgetId ?? {},
    spendingPlans,
    spendingPlanSpendById: { plan_trip: { food: 1200 } },
    loaded: true,
    loadedMonth: '2026-07',
    expectedIncome: null,
    budgetGroupByCategoryId: {},
    load: jest.fn().mockResolvedValue(undefined),
    copyBudgetsToMonth: jest.fn().mockResolvedValue(undefined),
    removeBudget: jest.fn().mockResolvedValue(undefined),
    removeSpendingPlan: jest.fn().mockResolvedValue(undefined),
    setSpendingPlan: jest.fn().mockResolvedValue(undefined),
  }));
  attachMockSelectorStore(useBudgetState as jest.Mock, () => ({
    startEmptyMonths: [],
    previewCopyBusy: false,
    previewCopyFailedMonth: undefined,
    setEmptyMonthPreviewShown: jest.fn(),
    selectedMonth: '2026-07',
    copySourceMonth: '2026-06',
    lensTab: 'plans',
    copySheetVisible: false,
    copySelectedBudgetIds: [],
    incomeSuggestion: null,
    expandedCategoryId: undefined,
    openAdd: jest.fn(),
    openEdit: jest.fn(),
    openAddPlan: jest.fn(),
    openEditPlan: jest.fn(),
    setLensTab: jest.fn(),
    setSelectedMonth: jest.fn(),
    setCopySourceMonth: jest.fn(),
    resetSelectedMonthToCurrent: jest.fn(),
    openCopy: jest.fn(),
    closeCopy: jest.fn(),
    setCopySelectedBudgetIds: jest.fn(),
    toggleCopyBudgetId: jest.fn(),
    clearCopySelection: jest.fn(),
    setIncomeSuggestion: jest.fn(),
    setExpandedCategoryId: jest.fn(),
  }));
}

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date(2026, 6, 13, 12));
  setupStores();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('useBudget spending plans', () => {
  it('derives spending plan rows and summary for the selected month', async () => {
    const { result } = await renderHook(() => useBudget());

    const planRow = result.current.state.spendingPlanRows[0];
    expect(planRow).toEqual(
      expect.objectContaining({
        id: 'plan_trip',
        name: 'Alexandria weekend',
        totalAmount: 8000,
        spent: 1200,
        left: 6800,
        timing: expect.objectContaining({ lifecycle: 'upcoming', daysValue: 5 }),
        status: 'upcoming',
      }),
    );
    expect(planRow.card).toMatchObject({
      caption: '18 – 21 Jul · starts in 5 days',
      amountLabel: '8,000',
      accessibilityLabel:
        'Alexandria weekend, 18 – 21 Jul · starts in 5 days, 8,000 EGP planned, Upcoming',
    });
    expect(result.current.state.spendingPlansSummary).toEqual({
      planned: 8000,
      spent: 1200,
      left: 6800,
      pct: 0.15,
      planCount: 1,
      monthLabel: 'July 2026',
      eyebrowLabel: '1 plan in July 2026',
      usedPercentage: 15,
      progressPercentage: 15,
      itemizedAmount: 3000,
      itemizedPercentage: 38,
      balanceAmount: 6800,
      balanceStatus: 'left',
      balanceColor: Colors.dark.positive,
      barColor: Colors.dark.gold,
      barStatus: 'under',
      activeCount: 0,
      upcomingCount: 1,
      onTrackCount: 0,
      watchCount: 0,
      overCount: 0,
      needsAttentionCount: 0,
      statusItems: [
        {
          key: 'onTrack',
          icon: 'check-circle-outline',
          color: Colors.dark.positive,
          label: '0 on track',
        },
        {
          key: 'watch',
          icon: 'alert-circle-outline',
          color: Colors.dark.warning,
          label: '0 watch',
        },
        {
          key: 'over',
          icon: 'alert-octagon-outline',
          color: Colors.dark.negative,
          label: '0 over',
        },
        {
          key: 'upcoming',
          icon: 'clock-outline',
          color: Colors.shared.transferBlue,
          label: '1 upcoming',
        },
      ],
    });
    expect(result.current.state.hasSpendingPlans).toBe(true);
  });

  it('carries no overall property on state', async () => {
    const { result } = await renderHook(() => useBudget());

    expect(result.current.state).not.toHaveProperty('overall');
  });

  it('reads a plan row for the new day when the local day changes with the tab open (MA-357)', async () => {
    const { result } = await renderHook(() => useBudget());
    const card = () => result.current.state.spendingPlanRows[0].card;

    expect(card()).toMatchObject({
      tag: { label: Strings.budgetPlansStatusUpcoming },
      caption: '18 – 21 Jul · starts in 5 days',
    });
    expect(card()).not.toHaveProperty('bar');

    jest.setSystemTime(new Date(2026, 6, 18, 0, 0, 1));
    await act(async () => {
      emitLocalDay('2026-07-18');
    });

    expect(card()).toMatchObject({
      tag: { label: Strings.budgetPlansStatusOnTrack },
      caption: '6,800 left of 8,000 · 3 days left',
      bar: { tickPercentage: 25 },
    });
  });

  it('routes plan cards to the full-screen plan details screen', async () => {
    const { result } = await renderHook(() => useBudget());

    result.current.openPlanDetails('plan_trip');

    expect(mockRouterPush).toHaveBeenCalledWith({
      pathname: '/(app)/(tabs)/budget/plans/[id]',
      params: { id: 'plan_trip', month: '2026-07' },
    });
  });
});

describe('useBudget turns the tab hero over when the local day changes (MA-346)', () => {
  const julyBudget: Budget = {
    id: 'budget_food',
    category_id: 'food',
    name: 'Monthly',
    limit_amount: 3000,
    effective_from: '2026-07',
    created_at: NOW,
    updated_at: NOW,
  };

  it('moves the tick and days left at midnight, and reads July as past once August starts', async () => {
    setupStores({
      rows: [julyBudget],
      spendByMonth: { food: { '2026-07': 1200 } },
      spendByBudgetId: { budget_food: 1200 },
    });
    const { result } = await renderHook(() => useBudget());
    const hero = () => {
      expect(result.current.state.categoriesSummary.hero).toBeDefined();
      return result.current.state.categoriesSummary.hero!;
    };

    expect(hero().frame.rail.tickPct).toBe(42);
    expect(hero().captionEnd).toBe(Strings.budgetCategoriesDaysLeft(18));

    jest.setSystemTime(new Date(2026, 6, 14, 0, 0, 1));
    await act(async () => {
      emitLocalDay('2026-07-14');
    });

    expect(hero().frame.rail.tickPct).toBe(45);
    expect(hero().captionEnd).toBe(Strings.budgetCategoriesDaysLeft(17));

    jest.setSystemTime(new Date(2026, 7, 1, 0, 0, 1));
    await act(async () => {
      emitLocalDay('2026-08-01');
    });

    expect(hero().frame.title).toBe(Strings.budgetHeroLeftUnspent);
    expect(hero().frame.rail.tickPct).toBeUndefined();
    expect(hero().captionEnd).toBe(Strings.budgetHeroEnded(31, 'Jul'));
  });
});

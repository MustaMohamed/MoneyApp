import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ReactElement, ReactNode } from 'react';

import { BudgetGroup, CategoryType } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import { Colors } from '@/constants/theme';
import BudgetScreen from '@/modules/budget/screens/budget';
import { useBudget } from '@/modules/budget/screens/budget/budget.hook';
import type {
  CategoryBudgetRowVM,
  NamedBudgetVM,
} from '@/modules/budget/screens/budget/budget_categories.types';
import type { EmptyMonthPreviewVM } from '@/modules/budget/screens/budget/empty_month_preview.helpers';
import { buildBudgetStateChips } from '@/modules/budget/screens/budget/filter/filter.helpers';
import { makeTestBudgetEditTarget } from '@/test_helpers/budget';

interface RefreshControlTestProps {
  refreshing: boolean;
  onRefresh: () => void;
}

let latestRefreshControl: ReactElement<RefreshControlTestProps> | undefined;
let mockPendingConfirmPayload: { id: string; name: string } | null = null;

jest.mock('@/modules/budget/screens/budget/budget.hook', () => ({
  useBudget: jest.fn(),
}));
jest.mock('@/components/ui/button', () => ({
  Button: ({ label, onPress }: { label: string; onPress: () => void }) => {
    const { Pressable, Text } = jest.requireActual<typeof import('react-native')>('react-native');
    return (
      <Pressable onPress={onPress} accessibilityRole="button">
        <Text>{label}</Text>
      </Pressable>
    );
  },
}));
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => () => null);
jest.mock('@/modules/budget/store/budget.state', () => ({
  useBudgetState: {
    useState: {
      targetBudgetId: jest.fn(() => undefined),
      targetPlanId: jest.fn(() => undefined),
    },
  },
}));
jest.mock('expo-router', () => ({
  useFocusEffect: jest.fn(),
}));
jest.mock('heroui-native', () => {
  const { Pressable, Text, View } =
    jest.requireActual<typeof import('react-native')>('react-native');
  function Typography({ children }: { children?: ReactNode }) {
    return <Text>{children}</Text>;
  }
  Typography.Heading = ({ children }: { children?: ReactNode }) => <Text>{children}</Text>;
  const Alert = ({ children }: { children?: ReactNode }) => (
    <View testID="refresh-error-alert">{children}</View>
  );
  Alert.Indicator = () => null;
  Alert.Content = ({ children }: { children?: ReactNode }) => <View>{children}</View>;
  Alert.Title = ({ children }: { children?: ReactNode }) => <Text>{children}</Text>;
  const PressableFeedback = ({
    accessibilityLabel,
    onPress,
    children,
  }: {
    accessibilityLabel?: string;
    onPress?: () => void;
    children?: ReactNode;
  }) => (
    <Pressable accessibilityLabel={accessibilityLabel} onPress={onPress}>
      {children}
    </Pressable>
  );
  return {
    Alert,
    PressableFeedback,
    Separator: () => <View testID="separator" />,
    Surface: ({ children }: { children?: ReactNode }) => <View>{children}</View>,
    Typography,
    cn: (...classes: unknown[]) => classes.filter(Boolean).join(' '),
  };
});
jest.mock('@/components/ui/screen', () => ({
  Screen: ({ children }: { children?: ReactNode }) => {
    const { View } = jest.requireActual<typeof import('react-native')>('react-native');
    return <View>{children}</View>;
  },
  ScreenScroll: ({
    children,
    refreshControl,
  }: {
    children?: ReactNode;
    refreshControl?: ReactElement<RefreshControlTestProps>;
  }) => {
    const { View } = jest.requireActual<typeof import('react-native')>('react-native');
    latestRefreshControl = refreshControl;
    return <View>{children}</View>;
  },
}));
jest.mock('@/components/ui/month_filter', () => ({
  MonthFilter: ({ selectedMonth }: { selectedMonth: string }) => {
    const { Text, View } = jest.requireActual<typeof import('react-native')>('react-native');
    return (
      <View testID="budget-month-filter">
        <Text>{selectedMonth}</Text>
      </View>
    );
  },
}));
jest.mock('@/components/ui/tabs', () => ({
  SegmentedTabs: ({
    segments,
    value,
    onValueChange,
  }: {
    segments: Array<{ label: string; value: string }>;
    value: string;
    onValueChange: (value: string) => void;
  }) => {
    const { Pressable, Text, View } =
      jest.requireActual<typeof import('react-native')>('react-native');
    return (
      <View testID="budget-tabs">
        <Text>{`tab:${value}`}</Text>
        {segments.map((segment) => (
          <Pressable key={segment.value} onPress={() => onValueChange(segment.value)}>
            <Text>{`segment:${segment.label}`}</Text>
          </Pressable>
        ))}
      </View>
    );
  },
}));
jest.mock('@/components/ui/empty_state', () => ({
  EmptyState: ({ variant, onAction }: { variant: string; onAction?: () => void }) => {
    const { Pressable, Text } = jest.requireActual<typeof import('react-native')>('react-native');
    return (
      <Pressable accessibilityLabel={`empty action ${variant}`} onPress={onAction}>
        <Text>{`empty:${variant}`}</Text>
      </Pressable>
    );
  },
}));
jest.mock('@/components/ui/chip_row', () => ({
  ChipRow: ({
    chips,
    onToggle,
    testID,
  }: {
    chips: Array<{ id: string | undefined; label: string }>;
    onToggle: (id: string | undefined) => void;
    testID: string;
  }) => {
    const { Pressable, Text, View } =
      jest.requireActual<typeof import('react-native')>('react-native');
    return (
      <View testID={testID}>
        {chips.map((chip) => (
          <Pressable
            key={chip.id ?? 'all'}
            accessibilityLabel={`chip ${chip.id ?? 'all'}`}
            onPress={() => onToggle(chip.id)}
          >
            <Text>{chip.label}</Text>
          </Pressable>
        ))}
      </View>
    );
  },
}));
jest.mock('@/components/ui/search_filter_row', () => ({
  SearchFilterRow: ({
    value,
    placeholder,
    onChangeText,
  }: {
    value: string;
    placeholder: string;
    onChangeText: (value: string) => void;
  }) => {
    const { TextInput } = jest.requireActual<typeof import('react-native')>('react-native');
    return (
      <TextInput
        testID="budget-search-field"
        value={value}
        placeholder={placeholder}
        onChangeText={onChangeText}
      />
    );
  },
}));
jest.mock('@/modules/budget/screens/budget/components/empty_month_preview', () => ({
  EmptyMonthPreview: ({ preview }: { preview: { cardTitle: string; count: number } }) => {
    const { Text, View } = jest.requireActual<typeof import('react-native')>('react-native');
    return (
      <View testID="empty-month-preview">
        <Text>{`preview:${preview.cardTitle}:${preview.count}`}</Text>
      </View>
    );
  },
}));
jest.mock('@/components/ui/swipeable_row', () => ({ closeAllRows: jest.fn() }));
jest.mock('uniwind', () => ({ withUniwind: <T,>(component: T): T => component }));
jest.mock('@/utils/use_confirm_action.hook', () => ({
  useConfirmAction: (action: (payload: { id: string; name: string }) => Promise<void>) => ({
    pendingPayload: mockPendingConfirmPayload,
    busy: false,
    request: (payload: { id: string; name: string }) => {
      mockPendingConfirmPayload = payload;
    },
    confirm: jest.fn(() =>
      mockPendingConfirmPayload === null ? undefined : action(mockPendingConfirmPayload),
    ),
    cancel: jest.fn(() => {
      mockPendingConfirmPayload = null;
    }),
    action,
  }),
}));
jest.mock('@/modules/budget/screens/budget/components/budget_screen_skeleton', () => ({
  BudgetScreenSkeleton: ({ variant = 'categories' }: { variant?: string }) => {
    const { Text, View } = jest.requireActual<typeof import('react-native')>('react-native');
    return (
      <View testID="budget-screen-skeleton">
        <Text>{`skeleton:${variant}`}</Text>
      </View>
    );
  },
  CategoryRowsSkeleton: () => null,
}));
jest.mock('@/modules/budget/screens/budget/components/budget_hero', () => ({
  BudgetHero: ({ onSetIncome }: { onSetIncome: () => void }) => {
    const { Pressable, Text } = jest.requireActual<typeof import('react-native')>('react-native');
    return (
      <Pressable onPress={onSetIncome}>
        <Text>budget-hero</Text>
      </Pressable>
    );
  },
}));
jest.mock('@/components/ui/list_card', () => ({
  ListCard: ({ children }: { children?: ReactNode }) => {
    const { View } = jest.requireActual<typeof import('react-native')>('react-native');
    return <View>{children}</View>;
  },
}));
jest.mock('@/modules/budget/screens/budget/components/category_budget_row', () => ({
  CategoryBudgetRow: ({
    row,
    isOpen,
    onPress,
    onViewDetails,
  }: {
    row: {
      categoryId: string;
      name: string;
      budgets?: Array<{ id: string; name: string; planned: number }>;
    };
    isOpen?: boolean;
    onPress?: (categoryId: string) => void;
    onViewDetails?: (categoryId: string) => void;
  }) => {
    const { Pressable, Text, View } =
      jest.requireActual<typeof import('react-native')>('react-native');
    return (
      <View>
        <Text>{`category:${row.name}:${row.budgets?.length ?? 0}`}</Text>
        <Text>{`open:${row.name}:${String(isOpen)}`}</Text>
        {row.budgets?.map((budget) => (
          <Text key={budget.id}>{`budget:${budget.name}:${budget.planned}`}</Text>
        ))}
        <Pressable
          accessibilityLabel={`press ${row.name}`}
          onPress={() => onPress?.(row.categoryId)}
        >
          <Text>press</Text>
        </Pressable>
        <Pressable
          accessibilityLabel={`details ${row.name}`}
          onPress={() => onViewDetails?.(row.categoryId)}
        >
          <Text>details</Text>
        </Pressable>
      </View>
    );
  },
}));
jest.mock('@/modules/budget/screens/budget/components/budget_copy_sheet', () => ({
  BudgetCopySheet: ({
    isOpen,
    sourceMonth,
    onSourceMonthChange,
  }: {
    isOpen: boolean;
    sourceMonth: string;
    onSourceMonthChange: (month: string) => void;
  }) => {
    const { Pressable, Text, View } =
      jest.requireActual<typeof import('react-native')>('react-native');
    if (!isOpen) return null;
    return (
      <View testID="budget-copy-sheet">
        <Text>{`copy-source:${sourceMonth}`}</Text>
        <Pressable
          accessibilityLabel="change copy source"
          onPress={() => onSourceMonthChange('2026-05')}
        >
          <Text>change copy source</Text>
        </Pressable>
      </View>
    );
  },
}));
jest.mock('@/modules/budget/screens/budget/components/set_budget_sheet', () => ({
  SetBudgetSheet: () => null,
}));
jest.mock('@/modules/budget/screens/budget/spending_plan_sheet', () => ({
  SpendingPlanSheet: ({ editingPlan }: { editingPlan?: { id: string } }) => {
    const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
    return <Text>{`plan-sheet:${editingPlan?.id ?? 'new'}`}</Text>;
  },
}));
jest.mock('@/modules/budget/screens/budget/components/spending_plans_lens', () => ({
  SpendingPlansLens: ({
    rows,
    summary,
    onOpenDetails,
    onCreate,
    onDelete,
  }: {
    rows: Array<{ id: string; name?: string }>;
    summary: { monthLabel: string };
    onOpenDetails: (id: string) => void;
    onCreate: () => void;
    onDelete: (plan: { id: string; name: string }) => void;
  }) => {
    const { Pressable, Text, View } =
      jest.requireActual<typeof import('react-native')>('react-native');
    return (
      <View testID="spending-plans-lens">
        <Text>{`plans-lens:${rows.length}`}</Text>
        <Text>{`plans-month:${summary.monthLabel}`}</Text>
        <Pressable accessibilityLabel="create spending plan" onPress={onCreate}>
          <Text>create spending plan</Text>
        </Pressable>
        {rows.map((row) => (
          <View key={row.id}>
            <Pressable
              accessibilityLabel={`open plan ${row.id}`}
              onPress={() => onOpenDetails(row.id)}
            >
              <Text>{`open plan ${row.id}`}</Text>
            </Pressable>
            <Pressable
              accessibilityLabel={`delete plan ${row.id}`}
              onPress={() => onDelete({ id: row.id, name: row.name ?? row.id })}
            >
              <Text>{`delete plan ${row.id}`}</Text>
            </Pressable>
          </View>
        ))}
      </View>
    );
  },
}));
jest.mock('@/modules/budget/screens/budget/components/spending_plan_delete_confirm_sheet', () => ({
  SpendingPlanDeleteConfirmSheet: ({
    isOpen,
    planName,
    onConfirm,
    onCancel,
  }: {
    isOpen: boolean;
    planName: string;
    onConfirm: () => void;
    onCancel: () => void;
  }) => {
    const { Pressable, Text, View } =
      jest.requireActual<typeof import('react-native')>('react-native');
    return isOpen ? (
      <View>
        <Text>{`plan-delete:${planName}`}</Text>
        <Pressable accessibilityLabel="confirm plan delete" onPress={onConfirm}>
          <Text>confirm plan delete</Text>
        </Pressable>
        <Pressable accessibilityLabel="cancel plan delete" onPress={onCancel}>
          <Text>cancel plan delete</Text>
        </Pressable>
      </View>
    ) : null;
  },
}));
jest.mock('@/modules/budget/screens/budget/components/fifty_thirty_twenty', () => ({
  FiftyThirtyTwentyLens: ({
    selectedMonth,
    expandedGroup,
    onExpandedGroupChange,
    onEditIncome,
    onManageGroup,
  }: {
    selectedMonth: string;
    expandedGroup: BudgetGroup | undefined;
    onExpandedGroupChange: (group: BudgetGroup | undefined) => void;
    onEditIncome: () => void;
    onManageGroup: (group: BudgetGroup) => void;
  }) => {
    const { BudgetGroup: MockBudgetGroup } =
      jest.requireActual<typeof import('@/constants/enums')>('@/constants/enums');
    const { Pressable, Text, View } =
      jest.requireActual<typeof import('react-native')>('react-native');
    return (
      <View testID="rule-lens">
        <Text>{`rule-month:${selectedMonth}`}</Text>
        <Text>{`rule-expanded:${expandedGroup ?? 'none'}`}</Text>
        <Pressable accessibilityLabel="edit rule income" onPress={onEditIncome} />
        <Pressable
          accessibilityLabel="expand needs"
          onPress={() => onExpandedGroupChange(MockBudgetGroup.Need)}
        />
        <Pressable
          accessibilityLabel="manage needs"
          onPress={() => onManageGroup(MockBudgetGroup.Need)}
        />
      </View>
    );
  },
}));
jest.mock('@/modules/budget/screens/budget/components/income_sheet', () => ({
  IncomeSheet: () => null,
}));
jest.mock('@/modules/budget/screens/budget/filter', () => ({
  BudgetFilterSheet: () => null,
}));

type BudgetHook = ReturnType<typeof useBudget>;
type BudgetScreenState = BudgetHook['state'];

const baseState: BudgetScreenState = {
  rows: [],
  categoriesSummary: {
    incomeLeft: undefined,
    incomeOver: false,
    categoryCountLabel: '0 category budgets',
    hero: {
      frame: {
        title: 'Left to spend',
        monthLabel: 'July',
        amount: '0',
        currencyCode: 'EGP',
        amountAccessibilityLabel: '0 EGP',
        amountColor: undefined,
        rail: {
          pct: 0,
          color: Colors.dark.budgetUnder,
          accessibilityLabel: '0% used',
          tickPct: 42,
        },
        counters: [],
      },
      columns: {
        budgeted: { label: 'Budgeted', value: '0', align: 'left', polarity: 'neutral' },
        spent: { label: 'Spent', value: '0', align: 'center', polarity: 'neutral' },
        unbudgeted: { label: 'Unbudgeted', value: '0', align: 'center', polarity: 'neutral' },
        incomeLeft: {
          label: 'Income left',
          value: 'Set income',
          align: 'right',
          polarity: 'neutral',
        },
      },
      setsIncome: true,
      captionStart: '0% used · 42% of the month gone',
      captionEnd: '18 days left',
    },
  },
  spendingPlanRows: [],
  editingRow: undefined,
  editingPlan: undefined,
  spendingPlansSummary: {
    planned: 0,
    spent: 0,
    left: 0,
    pct: 0,
    planCount: 0,
    monthLabel: 'July 2026',
    eyebrowLabel: '0 plans in July 2026',
    usedPercentage: 0,
    progressPercentage: 0,
    itemizedAmount: 0,
    itemizedPercentage: 0,
    balanceAmount: 0,
    balanceStatus: 'left',
    balanceColor: Colors.dark.positive,
    barColor: Colors.dark.budgetUnder,
    barStatus: 'under',
    activeCount: 0,
    upcomingCount: 0,
    onTrackCount: 0,
    watchCount: 0,
    overCount: 0,
    needsAttentionCount: 0,
    statusItems: [],
  },
  month: '2026-07',
  hasBudgets: false,
  emptyMonthPreview: undefined,
  previewCopyBusy: false,
  previewCopyFailed: false,
  stateChips: [],
  searchQuery: '',
  shownRows: [],
  sectionHeader: { title: '', meta: undefined },
  activeFilterCount: 0,
  hasSpendingPlans: false,
  budgetableCategories: [],
  budgetSheetGroupByCategoryId: {},
  ruleLens: {
    summary: {
      income: undefined,
      hasIncome: false,
      groupedPlanned: 0,
      notGroupedPlanned: 0,
      totalPlanned: 0,
      leftToPlan: undefined,
      progressRatio: undefined,
      lifecycle: 'current',
      daysLeft: 12,
      presentation: {
        eyebrowLabel: '50/30/20 plan · July',
        lifecycleLabel: '12 days left',
        primaryLabel: 'Set monthly planning income',
        balanceLabel: '0',
        balanceMetaLabel: 'EGP left to plan',
        balanceColor: Colors.dark.positive,
        emptyLabel: 'Set monthly planning income',
        contextLabel: 'Income is needed to calculate rule targets',
        contextSpentLabel: 'Income is needed to calculate rule targets',
        contextConnectorLabel: '',
        contextPlannedLabel: '',
        progressLabel: 'Not ready',
        progressValue: 0,
        barStatus: 'under',
        barColor: Colors.dark.positive,
        incomeMetricValue: 'Set income',
        plannedMetricValue: '0',
        notGroupedMetricValue: '0',
        statusItems: [],
      },
    },
    buckets: [],
    notGrouped: undefined,
  },
  suggestion: null,
  lensTab: 'categories',
  copySourceMonth: '2026-06',
  copyRows: [],
  copySheetVisible: false,
  copySelectedBudgetIds: [],
  copyPreviewLoading: false,
  copyPreviewError: false,
  copyBusy: false,
  copyError: false,
  presentation: 'coldLoading',
  hasLoaded: false,
  refreshing: false,
  loadError: false,
  expandedCategoryId: undefined,
  expandedBudgetGroup: undefined,
};

const mockedUseBudget = useBudget as jest.Mock;

const emptyMonthPreview: EmptyMonthPreviewVM = {
  title: 'preview-title',
  body: 'preview-body',
  cardTitle: 'preview-card',
  totalLabel: 'preview-total',
  count: 2,
  rows: [],
  overflowLabel: undefined,
  useTheseLabel: 'preview-use-these',
  sourceMonth: '2026-06',
  budgetIds: [],
};

function namedBudget(id: string, name: string, planned: number): NamedBudgetVM {
  // The three positional args also derive the dependent fields the factory cannot default.
  return makeTestBudgetEditTarget({
    id,
    name,
    planned,
    limit: planned,
    left: planned,
    balanceAmountLabel: String(planned),
    accessibilityLabel: name,
  });
}

function categoryRow(
  categoryId: string,
  name: string,
  planned: number,
  spent: number,
  budgets: NamedBudgetVM[],
): CategoryBudgetRowVM {
  return {
    categoryId,
    name,
    icon: 'food',
    color: '#caa445',
    planned,
    spent,
    left: planned - spent,
    usedPct: planned > 0 ? spent / planned : 0,
    status: 'on-track',
    balanceAmountLabel: String(planned - spent),
    ringColor: Colors.dark.positive,
    unassignedSpend: spent,
    budgets,
    accessibilityLabel: name,
    tag: undefined,
    caption: `${spent} of ${planned}`,
    amountCode: 'EGP',
    amountWord: 'left',
    amountWordColor: Colors.dark.text2,
    expands: budgets.length >= 2,
    ringRows: [],
    unassigned: undefined,
  };
}

function mockUseBudget(state: Partial<BudgetScreenState> = {}) {
  const presentation =
    state.presentation ??
    (state.hasLoaded
      ? state.loadError
        ? 'contentWithError'
        : 'content'
      : state.loadError
        ? 'coldError'
        : 'coldLoading');
  const value: BudgetHook = {
    state: { ...baseState, ...state, presentation },
    openAdd: jest.fn(),
    openEdit: jest.fn(),
    openAddPlan: jest.fn(),
    openEditPlan: jest.fn(),
    openPlanDetails: jest.fn(),
    openIncomeSheet: jest.fn(),
    openMonthlyIncome: jest.fn(),
    setLensTab: jest.fn(),
    setExpandedCategoryId: jest.fn(),
    setExpandedBudgetGroup: jest.fn(),
    manageRuleGroup: jest.fn(),
    setSelectedMonth: jest.fn(),
    openCopy: jest.fn(),
    closeCopy: jest.fn(),
    resetCopy: jest.fn(),
    toggleCopyBudgetId: jest.fn(),
    selectAllCopyBudgets: jest.fn(),
    clearCopySelection: jest.fn(),
    setCopySourceMonth: jest.fn(),
    retryCopyPreview: jest.fn(),
    copySelectedBudgets: jest.fn(),
    copyPreviewBudgets: jest.fn(),
    startEmpty: jest.fn(),
    removeSpendingPlanForMonth: jest.fn(),
    setSpendingPlan: jest.fn(),
    removeSpendingPlan: jest.fn(),
    pressCategoryRow: jest.fn(),
    refresh: jest.fn(),
    goToCategory: jest.fn(),
    toggleStateChip: jest.fn(),
    setSearchQuery: jest.fn(),
    resetFilters: jest.fn(),
    openFilter: jest.fn(),
  };
  mockedUseBudget.mockReturnValue(value);
  return value;
}

describe('BudgetScreen', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    latestRefreshControl = undefined;
    mockPendingConfirmPayload = null;
    mockUseBudget();
  });

  it('shows the monthly skeleton footprint until budget data is ready', async () => {
    const { getByTestId, getByText, queryByText } = await render(<BudgetScreen />);

    expect(getByTestId('budget-screen-skeleton')).toBeTruthy();
    expect(getByText('skeleton:categories')).toBeTruthy();
    expect(queryByText('budget-hero')).toBeNull();
  });

  it('uses the plans skeleton footprint while the plans tab is loading', async () => {
    mockUseBudget({ lensTab: 'plans' });

    const { getByText } = await render(<BudgetScreen />);

    expect(getByText('skeleton:plans')).toBeTruthy();
  });

  it('wires month, expansion, income, and manage actions to the rule lens', async () => {
    const budget = mockUseBudget({
      hasLoaded: true,
      lensTab: 'fiftythirty',
      expandedBudgetGroup: BudgetGroup.Want,
    });

    await render(<BudgetScreen />);

    expect(screen.getByText('rule-month:2026-07')).toBeTruthy();
    expect(screen.getByText('rule-expanded:want')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('edit rule income'));
    await fireEvent.press(screen.getByLabelText('expand needs'));
    await fireEvent.press(screen.getByLabelText('manage needs'));
    expect(budget.openIncomeSheet).toHaveBeenCalledTimes(1);
    expect(budget.setExpandedBudgetGroup).toHaveBeenCalledWith(BudgetGroup.Need);
    expect(budget.manageRuleGroup).toHaveBeenCalledWith(BudgetGroup.Need);
  });

  it('draws the month row and a flat error state, with no Copy budgets action or rail, when the first load fails (S02)', async () => {
    const hook = mockUseBudget({ loadError: true });

    const { getByTestId, getByText, queryByLabelText, queryByTestId } = await render(
      <BudgetScreen />,
    );

    expect(hook.state.presentation).toBe('coldError');
    expect(queryByTestId('budget-screen-skeleton')).toBeNull();
    expect(getByText(Strings.budgetLoadError)).toBeTruthy();
    expect(getByText(Strings.budgetLoadErrorDescription)).toBeTruthy();
    expect(getByTestId('budget-month-filter')).toBeTruthy();
    expect(queryByLabelText(Strings.budgetCopyBudgetsA11y)).toBeNull();
    expect(queryByTestId('budget-rail')).toBeNull();
    await fireEvent.press(getByText(Strings.budgetLoadRetry));
    expect(hook.refresh).toHaveBeenCalledTimes(1);
  });

  it('keeps the content under the floating refresh alert when a refresh fails (S03)', async () => {
    const rows = [
      categoryRow('food', 'Food', 3000, 500, [namedBudget('budget-food', 'Food', 3000)]),
    ];
    const hook = mockUseBudget({
      hasLoaded: true,
      loadError: true,
      hasBudgets: true,
      rows,
      shownRows: rows,
    });

    const { getByText, getByTestId } = await render(<BudgetScreen />);

    expect(hook.state.presentation).toBe('contentWithError');
    expect(getByTestId('refresh-error-alert')).toBeTruthy();
    expect(getByText(Strings.budgetRefreshError)).toBeTruthy();
    expect(getByText('budget-hero')).toBeTruthy();
    expect(getByText('category:Food:1')).toBeTruthy();
    await fireEvent.press(getByText(Strings.budgetLoadRetry));
    expect(hook.refresh).toHaveBeenCalledTimes(1);
  });

  it('opens the income sheet from the hero, and draws no hero on a month with no budgets (MA-346)', async () => {
    const budget = mockUseBudget({ hasLoaded: true });

    const { getByText, queryByText, rerender } = await render(<BudgetScreen />);

    await fireEvent.press(getByText('budget-hero'));
    expect(budget.openIncomeSheet).toHaveBeenCalledTimes(1);

    mockUseBudget({
      hasLoaded: true,
      categoriesSummary: { ...baseState.categoriesSummary, hero: undefined },
    });
    await rerender(<BudgetScreen />);

    expect(getByText('tab:categories')).toBeTruthy();
    expect(queryByText('budget-hero')).toBeNull();
  });

  it('draws the empty-month preview on Budgets, with no empty state and no hero (MA-301)', async () => {
    mockUseBudget({
      hasLoaded: true,
      lensTab: 'categories',
      emptyMonthPreview,
      categoriesSummary: { ...baseState.categoriesSummary, hero: undefined },
    });

    const { getByTestId, getByText, queryByText } = await render(<BudgetScreen />);

    expect(getByText('tab:categories')).toBeTruthy();
    expect(getByTestId('empty-month-preview')).toBeTruthy();
    expect(getByText('preview:preview-card:2')).toBeTruthy();
    expect(queryByText('empty:budget')).toBeNull();
    expect(queryByText('budget-hero')).toBeNull();
  });

  it('draws no empty-month preview on Plans in the same month (MA-301)', async () => {
    mockUseBudget({
      hasLoaded: true,
      lensTab: 'plans',
      emptyMonthPreview,
      categoriesSummary: { ...baseState.categoriesSummary, hero: undefined },
    });

    const { getByTestId, getByText, queryByTestId } = await render(<BudgetScreen />);

    expect(getByText('tab:plans')).toBeTruthy();
    expect(getByTestId('spending-plans-lens')).toBeTruthy();
    expect(queryByTestId('empty-month-preview')).toBeNull();
  });

  it('draws the budget empty state on Budgets when no month before has budgets (MA-301)', async () => {
    mockUseBudget({
      hasLoaded: true,
      lensTab: 'categories',
      emptyMonthPreview: undefined,
      categoriesSummary: { ...baseState.categoriesSummary, hero: undefined },
    });

    const { getByText, queryByTestId } = await render(<BudgetScreen />);

    expect(getByText('empty:budget')).toBeTruthy();
    expect(queryByTestId('empty-month-preview')).toBeNull();
  });

  it('renders the compact monthly workspace after data loads', async () => {
    const rows = [
      categoryRow('food', 'Food', 3000, 500, [namedBudget('budget-food', 'Food', 3000)]),
    ];
    mockUseBudget({
      hasLoaded: true,
      hasBudgets: true,
      budgetableCategories: [
        {
          id: 'car',
          name: 'Car',
          type: CategoryType.Expense,
          icon: 'car',
          color: '#caa445',
          is_default: 0,
          sort_order: 0,
          budget_group: null,
          created_at: '',
          updated_at: '',
        },
      ],
      copyRows: [
        {
          id: 'budget-food-copy',
          categoryId: 'food',
          categoryName: 'Food',
          name: 'Food',
          icon: 'food',
          color: '#caa445',
          amount: 3000,
          status: 'new',
          group: undefined,
        },
      ],
      rows,
      shownRows: rows,
    });

    const { getByText, queryByTestId } = await render(<BudgetScreen />);

    expect(queryByTestId('budget-screen-skeleton')).toBeNull();
    expect(getByText('budget-hero')).toBeTruthy();
    expect(getByText('segment:Budgets')).toBeTruthy();
    expect(getByText('segment:Plans')).toBeTruthy();
    expect(getByText('segment:50/30/20')).toBeTruthy();
    expect(getByText('category:Food:1')).toBeTruthy();
    expect(getByText('budget:Food:3000')).toBeTruthy();
  });

  it('wires pull-to-refresh to the budget hook', async () => {
    const refresh = jest.fn();
    mockUseBudget({ hasLoaded: true, refreshing: true });
    mockedUseBudget.mockReturnValue({
      ...mockedUseBudget(),
      refresh,
    });

    await render(<BudgetScreen />);

    expect(screen.queryByTestId('budget-screen-skeleton')).toBeNull();
    expect(screen.getByText('budget-hero')).toBeTruthy();
    expect(latestRefreshControl).toBeTruthy();
    expect(latestRefreshControl?.props.refreshing).toBe(true);
    latestRefreshControl?.props.onRefresh();
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it('renders multiple named budgets inside one category and opens copy from the header action', async () => {
    const rows = [
      categoryRow('food', 'Food', 6500, 1200, [
        namedBudget('budget-monthly-food', 'Monthly Food', 5000),
        namedBudget('budget-trip-food', 'Alexandria Trip Food', 1500),
      ]),
    ];
    const budget = mockUseBudget({
      hasLoaded: true,
      hasBudgets: true,
      budgetableCategories: [
        {
          id: 'food',
          name: 'Food',
          type: CategoryType.Expense,
          icon: 'food',
          color: '#caa445',
          is_default: 0,
          sort_order: 0,
          budget_group: null,
          created_at: '',
          updated_at: '',
        },
      ],
      rows,
      shownRows: rows,
    });

    const { getByLabelText, getByText } = await render(<BudgetScreen />);

    expect(getByText('category:Food:2')).toBeTruthy();
    expect(getByText('budget:Monthly Food:5000')).toBeTruthy();
    expect(getByText('budget:Alexandria Trip Food:1500')).toBeTruthy();
    expect(budget.openCopy).not.toHaveBeenCalled();
    await fireEvent.press(getByLabelText(Strings.budgetCopyBudgetsA11y));
    expect(budget.openCopy).toHaveBeenCalledTimes(1);
  });

  it('switches to Plans from the rail segment through the budget hook', async () => {
    const budget = mockUseBudget({ hasLoaded: true });

    const { getByTestId, getByText } = await render(<BudgetScreen />);

    expect(getByTestId('budget-rail')).toBeTruthy();
    expect(getByText('tab:categories')).toBeTruthy();
    await fireEvent.press(getByText('segment:Plans'));
    expect(budget.setLensTab).toHaveBeenCalledTimes(1);
    expect(budget.setLensTab).toHaveBeenCalledWith('plans');
  });

  it('renders spending plans from the plans tab', async () => {
    mockUseBudget({
      hasLoaded: true,
      lensTab: 'plans',
      hasSpendingPlans: true,
      spendingPlanRows: [{ id: 'plan_trip', name: 'Alexandria weekend' } as never],
      spendingPlansSummary: {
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
        barColor: Colors.dark.budgetUnder,
        barStatus: 'under',
        activeCount: 1,
        upcomingCount: 0,
        onTrackCount: 0,
        watchCount: 1,
        overCount: 0,
        needsAttentionCount: 1,
        statusItems: [],
      },
    });

    const { getByText, queryByText, queryByTestId } = await render(<BudgetScreen />);

    expect(getByText('tab:plans')).toBeTruthy();
    expect(getByText('plans-lens:1')).toBeTruthy();
    expect(getByText('plans-month:July 2026')).toBeTruthy();
    expect(queryByTestId('budget-screen-skeleton')).toBeNull();
    expect(queryByText('budget-hero')).toBeNull();
    expect(queryByText('Temporary budgets')).toBeNull();
  });

  it('draws the rail and the Copy budgets action, and no tool rail, on Budgets and on Plans', async () => {
    mockUseBudget({ hasLoaded: true });

    const { getByLabelText, getByTestId, queryByTestId, rerender } = await render(<BudgetScreen />);

    expect(getByTestId('budget-rail')).toBeTruthy();
    expect(getByLabelText(Strings.budgetCopyBudgetsA11y)).toBeTruthy();
    expect(queryByTestId('budget-tool-rail')).toBeNull();

    mockUseBudget({ hasLoaded: true, lensTab: 'plans' });
    await rerender(<BudgetScreen />);

    expect(getByTestId('spending-plans-lens')).toBeTruthy();
    expect(getByTestId('budget-rail')).toBeTruthy();
    expect(getByLabelText(Strings.budgetCopyBudgetsA11y)).toBeTruthy();
    expect(queryByTestId('budget-tool-rail')).toBeNull();
  });

  it('opens plan details from the plans list', async () => {
    const openPlanDetails = jest.fn();
    mockedUseBudget.mockReturnValue({
      state: {
        ...baseState,
        hasLoaded: true,
        presentation: 'content',
        lensTab: 'plans',
        spendingPlanRows: [{ id: 'plan_trip', name: 'Alexandria weekend' } as never],
      },
      openAdd: jest.fn(),
      openEdit: jest.fn(),
      openAddPlan: jest.fn(),
      openEditPlan: jest.fn(),
      openPlanDetails,
      setLensTab: jest.fn(),
      setSelectedMonth: jest.fn(),
      openCopy: jest.fn(),
      closeCopy: jest.fn(),
      toggleCopyBudgetId: jest.fn(),
      selectAllCopyBudgets: jest.fn(),
      clearCopySelection: jest.fn(),
      setCopySourceMonth: jest.fn(),
      copySelectedBudgets: jest.fn(),
      removeSpendingPlanForMonth: jest.fn(),
      setSpendingPlan: jest.fn(),
      removeSpendingPlan: jest.fn(),
      refresh: jest.fn(),
      goToCategory: jest.fn(),
    });

    const { getByLabelText } = await render(<BudgetScreen />);

    await fireEvent.press(getByLabelText('open plan plan_trip'));

    expect(openPlanDetails).toHaveBeenCalledWith('plan_trip');
  });

  it('confirms before removing a spending plan', async () => {
    const removeSpendingPlanForMonth = jest.fn().mockResolvedValue(undefined);
    mockedUseBudget.mockReturnValue({
      state: {
        ...baseState,
        hasLoaded: true,
        presentation: 'content',
        lensTab: 'plans',
        spendingPlanRows: [{ id: 'plan_trip', name: 'Alexandria weekend' } as never],
      },
      openAdd: jest.fn(),
      openEdit: jest.fn(),
      openAddPlan: jest.fn(),
      openEditPlan: jest.fn(),
      openPlanDetails: jest.fn(),
      setLensTab: jest.fn(),
      setSelectedMonth: jest.fn(),
      openCopy: jest.fn(),
      closeCopy: jest.fn(),
      toggleCopyBudgetId: jest.fn(),
      selectAllCopyBudgets: jest.fn(),
      clearCopySelection: jest.fn(),
      setCopySourceMonth: jest.fn(),
      copySelectedBudgets: jest.fn(),
      removeSpendingPlanForMonth,
      setSpendingPlan: jest.fn(),
      removeSpendingPlan: jest.fn(),
      refresh: jest.fn(),
      goToCategory: jest.fn(),
    });

    const { findByText, getByLabelText, rerender } = await render(<BudgetScreen />);

    await fireEvent.press(getByLabelText('delete plan plan_trip'));

    expect(removeSpendingPlanForMonth).not.toHaveBeenCalled();
    await rerender(<BudgetScreen />);
    expect(await findByText('plan-delete:Alexandria weekend')).toBeTruthy();

    await fireEvent.press(getByLabelText('confirm plan delete'));

    await waitFor(() =>
      expect(removeSpendingPlanForMonth).toHaveBeenCalledWith({
        id: 'plan_trip',
        name: 'Alexandria weekend',
      }),
    );
  });

  it('keeps the header Copy budgets action when the default source month has no rows', async () => {
    const budget = mockUseBudget({
      hasLoaded: true,
      month: '2026-09',
      copySourceMonth: '2026-08',
      copyRows: [],
    });

    const { getByLabelText } = await render(<BudgetScreen />);

    await fireEvent.press(getByLabelText(Strings.budgetCopyBudgetsA11y));
    expect(budget.openCopy).toHaveBeenCalledTimes(1);
  });

  it('passes source month changes from the copy sheet to the budget hook', async () => {
    const setCopySourceMonth = jest.fn();
    mockedUseBudget.mockReturnValue({
      state: {
        ...baseState,
        hasLoaded: true,
        presentation: 'content',
        copySheetVisible: true,
      },
      openAdd: jest.fn(),
      openEdit: jest.fn(),
      openAddPlan: jest.fn(),
      openEditPlan: jest.fn(),
      openPlanDetails: jest.fn(),
      setLensTab: jest.fn(),
      setSelectedMonth: jest.fn(),
      openCopy: jest.fn(),
      closeCopy: jest.fn(),
      toggleCopyBudgetId: jest.fn(),
      selectAllCopyBudgets: jest.fn(),
      clearCopySelection: jest.fn(),
      setCopySourceMonth,
      copySelectedBudgets: jest.fn(),
      removeSpendingPlanForMonth: jest.fn(),
      setSpendingPlan: jest.fn(),
      removeSpendingPlan: jest.fn(),
      refresh: jest.fn(),
      goToCategory: jest.fn(),
    });

    const { getByLabelText, getByText } = await render(<BudgetScreen />);

    expect(getByText('copy-source:2026-06')).toBeTruthy();
    await fireEvent.press(getByLabelText('change copy source'));

    expect(setCopySourceMonth).toHaveBeenCalledWith('2026-05');
  });

  it('hands a category row press to the hook and its details row to category detail, with only the stored row open (MA-299)', async () => {
    const rows = [
      categoryRow('food', 'Food', 6500, 1200, [
        namedBudget('budget-monthly-food', 'Monthly Food', 5000),
        namedBudget('budget-trip-food', 'Alexandria Trip Food', 1500),
      ]),
      categoryRow('car', 'Car', 1200, 300, [namedBudget('budget-car', 'Fuel', 1200)]),
    ];
    const value = mockUseBudget({
      hasLoaded: true,
      hasBudgets: true,
      expandedCategoryId: 'food',
      rows,
      shownRows: rows,
    });

    const { getByLabelText, getByText } = await render(<BudgetScreen />);

    await fireEvent.press(getByLabelText('press Food'));
    await fireEvent.press(getByLabelText('press Car'));
    await fireEvent.press(getByLabelText('details Food'));

    expect(value.pressCategoryRow).toHaveBeenNthCalledWith(1, 'food');
    expect(value.pressCategoryRow).toHaveBeenNthCalledWith(2, 'car');
    expect(value.goToCategory).toHaveBeenCalledWith('food');
    expect(getByText('open:Food:true')).toBeTruthy();
    expect(getByText('open:Car:false')).toBeTruthy();
  });

  describe('state chips and search (MA-302)', () => {
    const stateChips = buildBudgetStateChips('provisional', undefined);
    const filterRows = [
      categoryRow('food', 'Food', 3000, 500, [namedBudget('budget-food', 'Food', 3000)]),
      categoryRow('car', 'Car', 1200, 300, [namedBudget('budget-car', 'Fuel', 1200)]),
    ];

    it('draws the filtered empty state in place of the row card when no row matches, and its action clears the filters', async () => {
      const value = mockUseBudget({
        hasLoaded: true,
        hasBudgets: true,
        stateChips,
        searchQuery: 'zzz',
        rows: filterRows,
        shownRows: [],
      });

      const { getByLabelText, getByTestId, getByText, queryByText } = await render(
        <BudgetScreen />,
      );

      expect(getByText('empty:filtered')).toBeTruthy();
      expect(queryByText('category:Food:1')).toBeNull();
      expect(queryByText('category:Car:1')).toBeNull();
      expect(getByTestId('budget-state-chips')).toBeTruthy();
      expect(getByTestId('budget-search-field')).toBeTruthy();
      await fireEvent.press(getByLabelText('empty action filtered'));
      expect(value.resetFilters).toHaveBeenCalledTimes(1);
    });

    it('draws no chip row and no search field over the empty-month preview', async () => {
      mockUseBudget({
        hasLoaded: true,
        lensTab: 'categories',
        stateChips,
        emptyMonthPreview,
        categoriesSummary: { ...baseState.categoriesSummary, hero: undefined },
      });

      const { getByTestId, queryByTestId } = await render(<BudgetScreen />);

      expect(getByTestId('empty-month-preview')).toBeTruthy();
      expect(queryByTestId('budget-state-chips')).toBeNull();
      expect(queryByTestId('budget-search-field')).toBeNull();
    });

    it('draws no chip row and no search field over the budget empty state', async () => {
      mockUseBudget({
        hasLoaded: true,
        lensTab: 'categories',
        stateChips,
        emptyMonthPreview: undefined,
        categoriesSummary: { ...baseState.categoriesSummary, hero: undefined },
      });

      const { getByText, queryByTestId } = await render(<BudgetScreen />);

      expect(getByText('empty:budget')).toBeTruthy();
      expect(queryByTestId('budget-state-chips')).toBeNull();
      expect(queryByTestId('budget-search-field')).toBeNull();
    });

    it('draws no chip row and no search field when the first load fails (S02)', async () => {
      mockUseBudget({ loadError: true, stateChips });

      const { getByText, queryByTestId } = await render(<BudgetScreen />);

      expect(getByText(Strings.budgetLoadError)).toBeTruthy();
      expect(queryByTestId('budget-state-chips')).toBeNull();
      expect(queryByTestId('budget-search-field')).toBeNull();
    });

    it('hands a press on the Over chip to the hook as over, over the filtered header and rows', async () => {
      const value = mockUseBudget({
        hasLoaded: true,
        hasBudgets: true,
        stateChips,
        rows: filterRows,
        shownRows: [filterRows[0]],
        sectionHeader: { title: 'filtered-title', meta: 'filtered-meta' },
      });

      const { getByLabelText, getByText, queryByText } = await render(<BudgetScreen />);

      expect(getByText('filtered-title')).toBeTruthy();
      expect(getByText('filtered-meta')).toBeTruthy();
      expect(getByText('category:Food:1')).toBeTruthy();
      expect(queryByText('category:Car:1')).toBeNull();
      await fireEvent.press(getByLabelText('chip over'));
      expect(value.toggleStateChip).toHaveBeenCalledWith('over');
    });

    it('keeps one search field mounted from the first-load skeleton to the loaded rows', async () => {
      mockUseBudget({ stateChips });
      const { getByTestId, rerender } = await render(<BudgetScreen />);
      const skeletonField = getByTestId('budget-search-field');

      mockUseBudget({
        hasLoaded: true,
        hasBudgets: true,
        stateChips,
        rows: filterRows,
        shownRows: filterRows,
      });
      await rerender(<BudgetScreen />);

      expect(getByTestId('budget-search-field')).toBe(skeletonField);
    });

    it('hands the typed search text to the hook', async () => {
      const value = mockUseBudget({
        hasLoaded: true,
        hasBudgets: true,
        stateChips,
        rows: filterRows,
        shownRows: filterRows,
      });

      const { getByPlaceholderText } = await render(<BudgetScreen />);

      await fireEvent.changeText(getByPlaceholderText(Strings.budgetSearchPlaceholder), 'fuel');
      expect(value.setSearchQuery).toHaveBeenCalledWith('fuel');
    });
  });
});

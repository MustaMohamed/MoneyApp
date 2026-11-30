import { fireEvent, render, within } from '@testing-library/react-native';
import type { ComponentProps, ReactNode } from 'react';
import { Dimensions } from 'react-native';
import type { PressableProps, StyleProp, ViewStyle } from 'react-native';

import { resolveRowStacking } from '@/components/ui/text_scale.geometry';
import { BudgetGroup } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import type { BudgetCopyRowVM } from '@/modules/budget/screens/budget/budget.helpers';
import { BudgetCopySheet } from '@/modules/budget/screens/budget/components/budget_copy_sheet';
import {
  resolveBudgetCopyPreviewRowGeometry,
  resolveBudgetCopyRowPresentation,
} from '@/modules/budget/screens/budget/components/budget_copy_sheet.helpers';
import { formatShortMonthYear } from '@/utils/format_date';
import { fullMonthName } from '@/utils/year_month';

interface MockSheetProps {
  isOpen: boolean;
  title?: string;
  isDismissable?: boolean;
  onCloseComplete?: () => void;
  children?: ReactNode;
  footer?: ReactNode;
}

const mockSheetProps: { all: MockSheetProps[] } = { all: [] };

// MonthFilter renders its own picker Sheet; the copy sheet is the one that carries a footer.
function copySheetProps(): MockSheetProps | undefined {
  return mockSheetProps.all.filter((props) => props.footer !== undefined).at(-1);
}

jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => () => null);
jest.mock('@/components/ui/button', () => ({
  Button: ({
    label,
    onPress,
    isDisabled,
    isLoading,
  }: {
    label: string;
    onPress: () => void;
    isDisabled?: boolean;
    isLoading?: boolean;
  }) => {
    const { Pressable, Text } = jest.requireActual<typeof import('react-native')>('react-native');
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ busy: Boolean(isLoading) }}
        disabled={isDisabled}
        onPress={onPress}
      >
        <Text>{label}</Text>
      </Pressable>
    );
  },
}));
jest.mock('@gorhom/bottom-sheet', () => {
  const { View } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    BottomSheetScrollView: ({ children }: { children?: ReactNode }) => <View>{children}</View>,
  };
});
jest.mock('@/components/ui/sheet', () => ({
  Sheet: (props: MockSheetProps) => {
    const { View } = jest.requireActual<typeof import('react-native')>('react-native');
    mockSheetProps.all.push(props);
    return props.isOpen ? (
      <View>
        {props.children}
        {props.footer}
      </View>
    ) : null;
  },
}));
jest.mock('heroui-native', () => {
  const { Pressable, Text, View } =
    jest.requireActual<typeof import('react-native')>('react-native');
  const Checkbox = ({
    children,
    isSelected,
    isDisabled,
    onSelectedChange,
    accessibilityLabel,
  }: {
    children?: ReactNode;
    isSelected?: boolean;
    isDisabled?: boolean;
    onSelectedChange?: (selected: boolean) => void;
    accessibilityLabel?: string;
  }) => (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: Boolean(isSelected) }}
      disabled={isDisabled}
      onPress={() => onSelectedChange?.(!isSelected)}
    >
      {children}
    </Pressable>
  );
  Checkbox.Indicator = () => <View testID="checkbox-indicator" />;
  const Alert = ({ children }: { children?: ReactNode }) => <View>{children}</View>;
  Alert.Indicator = () => null;
  Alert.Content = ({ children }: { children?: ReactNode }) => (
    <View testID="alert-content">{children}</View>
  );
  Alert.Title = ({ children }: { children?: ReactNode }) => <Text>{children}</Text>;
  const SkeletonGroup = ({ children }: { children?: ReactNode }) => <View>{children}</View>;
  SkeletonGroup.Item = ({ style }: { style?: StyleProp<ViewStyle> }) => (
    <View testID="copy-preview-skeleton" style={style} />
  );
  const Typography = ({ children }: { children?: ReactNode }) => <Text>{children}</Text>;
  Typography.Heading = ({ children }: { children?: ReactNode }) => <Text>{children}</Text>;
  return {
    Alert,
    Checkbox,
    ListGroup: ({ children, testID }: { children?: ReactNode; testID?: string }) => (
      <View testID={testID}>{children}</View>
    ),
    PressableFeedback: ({
      children,
      isDisabled,
      ...props
    }: PressableProps & { children?: ReactNode; isDisabled?: boolean }) => (
      <Pressable {...props} disabled={isDisabled}>
        {children}
      </Pressable>
    ),
    SkeletonGroup,
    Typography,
    cn: (...args: Array<string | false | null | undefined>) => args.filter(Boolean).join(' '),
  };
});

const rows: BudgetCopyRowVM[] = [
  {
    id: 'budget-food',
    categoryId: 'food',
    categoryName: 'Food & Dining',
    name: 'Monthly Food',
    icon: 'food',
    color: '#caa445',
    amount: 3500,
    status: 'will-replace',
    group: BudgetGroup.Need,
  },
  {
    id: 'budget-car',
    categoryId: 'car',
    categoryName: 'Car',
    name: 'Fuel',
    icon: 'car',
    color: '#55aaff',
    amount: 1200,
    status: 'new',
    group: undefined,
  },
];

type SheetProps = ComponentProps<typeof BudgetCopySheet>;

const SOURCE = '2026-06';
const TARGET = '2026-07';

function sheetProps(overrides: Partial<SheetProps> = {}): SheetProps {
  return {
    isOpen: true,
    sourceMonth: SOURCE,
    targetMonth: TARGET,
    rows,
    selectedBudgetIds: ['budget-food'],
    previewLoading: false,
    previewError: false,
    copyBusy: false,
    copyError: false,
    onSourceMonthChange: jest.fn(),
    onOpenChange: jest.fn(),
    onCloseComplete: jest.fn(),
    onToggleBudget: jest.fn(),
    onSelectAll: jest.fn(),
    onClearSelection: jest.fn(),
    onRetryPreview: jest.fn(),
    onApply: jest.fn(),
    ...overrides,
  };
}

function selectionLine(checked: number, total: number): string {
  return Strings.budgetCopySelection(
    checked,
    total,
    formatShortMonthYear(SOURCE),
    formatShortMonthYear(TARGET),
  );
}

beforeEach(() => {
  mockSheetProps.all = [];
});

describe('BudgetCopySheet', () => {
  it('draws the title, the short source month, the selection line and each row, and binds the handlers', async () => {
    const props = sheetProps();
    const { getAllByLabelText, getAllByText, getByText } = await render(
      <BudgetCopySheet {...props} />,
    );

    expect(copySheetProps()?.title).toBe(Strings.budgetCopyTitle);
    expect(getByText(Strings.budgetCopySourceLabel)).toBeTruthy();
    expect(getByText(formatShortMonthYear(SOURCE))).toBeTruthy();
    expect(getByText(selectionLine(1, 2))).toBeTruthy();
    expect(getByText('Monthly Food')).toBeTruthy();
    expect(getByText(resolveBudgetCopyRowPresentation(rows[0]).caption)).toBeTruthy();
    expect(getByText(Strings.budgetCopyStatusWillReplace)).toBeTruthy();
    expect(getByText('3,500')).toBeTruthy();
    expect(getByText('Fuel')).toBeTruthy();
    expect(getByText(resolveBudgetCopyRowPresentation(rows[1]).caption)).toBeTruthy();
    expect(getByText(Strings.budgetCopyStatusNew)).toBeTruthy();
    expect(getAllByText(resolveBudgetCopyRowPresentation(rows[0]).amountCode)).toHaveLength(2);

    await fireEvent.press(getAllByLabelText(Strings.budgetCopyToggleA11y('Fuel'))[0]);
    expect(props.onToggleBudget).toHaveBeenCalledWith('budget-car');

    await fireEvent.press(getByText(Strings.budgetCopySelectAll));
    expect(props.onSelectAll).toHaveBeenCalledTimes(1);

    await fireEvent.press(getByText(Strings.budgetCopyClear));
    expect(props.onClearSelection).toHaveBeenCalledTimes(1);

    await fireEvent.press(getByText(Strings.budgetCopyApply));
    expect(props.onApply).toHaveBeenCalledTimes(1);
  });

  it('hands onCloseComplete to the sheet', async () => {
    const onCloseComplete = jest.fn();
    await render(<BudgetCopySheet {...sheetProps({ onCloseComplete })} />);

    expect(copySheetProps()?.onCloseComplete).toBe(onCloseComplete);
  });

  it('opens a direct month picker for changing the copy source month', async () => {
    const onSourceMonthChange = jest.fn();
    const { getByLabelText, queryByLabelText } = await render(
      <BudgetCopySheet {...sheetProps({ onSourceMonthChange })} />,
    );

    expect(queryByLabelText(Strings.monthFilterPreviousA11y)).toBeNull();
    expect(queryByLabelText(Strings.monthFilterNextA11y)).toBeNull();

    await fireEvent.press(
      getByLabelText(Strings.monthFilterOpenA11y(formatShortMonthYear(SOURCE))),
    );
    await fireEvent.press(getByLabelText('May 2026'));

    expect(onSourceMonthChange).toHaveBeenCalledWith('2026-05');
  });

  it.each<[string, Partial<SheetProps>]>([
    ['nothing is checked', { selectedBudgetIds: [] }],
    ['the preview loads', { previewLoading: true }],
    ['the preview failed', { previewError: true }],
    ['there are no rows', { rows: [] }],
  ])('disables Apply when %s', async (_, overrides) => {
    const props = sheetProps(overrides);
    const { getByText } = await render(<BudgetCopySheet {...props} />);

    const apply = getByText(Strings.budgetCopyApply);
    expect(apply).toBeDisabled();
    await fireEvent.press(apply);
    expect(props.onApply).not.toHaveBeenCalled();
  });

  it('shows an empty message for the source month with no selection line', async () => {
    const { getByText, queryByText } = await render(
      <BudgetCopySheet {...sheetProps({ rows: [], selectedBudgetIds: [] })} />,
    );

    expect(getByText(Strings.budgetCopyEmptyTitle)).toBeTruthy();
    expect(getByText(Strings.budgetCopyEmptyBody(fullMonthName(SOURCE)))).toBeTruthy();
    expect(queryByText(selectionLine(0, 0))).toBeNull();
    expect(queryByText(Strings.budgetCopySelectAll)).toBeNull();
  });

  it('drops the selection line after a preview failure', async () => {
    const { queryByText } = await render(
      <BudgetCopySheet {...sheetProps({ previewError: true })} />,
    );

    expect(queryByText(selectionLine(1, 2))).toBeNull();
    expect(queryByText(Strings.budgetCopySelectAll)).toBeNull();
  });

  it('shows the copy error in the footer status and keeps the checked rows checked', async () => {
    const { getAllByLabelText, getByTestId } = await render(
      <BudgetCopySheet {...sheetProps({ copyError: true })} />,
    );

    expect(
      within(getByTestId('budget-copy-status')).getByText(Strings.budgetCopyError),
    ).toBeTruthy();
    const checked = getAllByLabelText(Strings.budgetCopyToggleA11y('Monthly Food')).some(
      (element) => element.props.accessibilityState?.checked === true,
    );
    expect(checked).toBe(true);
  });

  it('disables every control, shows Apply busy and holds the sheet open while the copy runs', async () => {
    const props = sheetProps({ copyBusy: true });
    const { getAllByLabelText, getByRole, getByText } = await render(
      <BudgetCopySheet {...props} />,
    );

    for (const name of ['Monthly Food', 'Fuel']) {
      for (const element of getAllByLabelText(Strings.budgetCopyToggleA11y(name))) {
        expect(element).toBeDisabled();
      }
    }
    expect(getByText(Strings.budgetCopySelectAll)).toBeDisabled();
    expect(getByText(Strings.budgetCopyClear)).toBeDisabled();
    expect(getByText(Strings.budgetCopyCancel)).toBeDisabled();
    expect(getByRole('button', { name: Strings.budgetCopyApply })).toBeBusy();
    expect(copySheetProps()?.isDismissable).toBe(false);

    await fireEvent.press(getAllByLabelText(Strings.budgetCopyToggleA11y('Fuel'))[0]);
    expect(props.onToggleBudget).not.toHaveBeenCalled();
  });

  it('gives the skeleton rows and a loaded row one minimum height at the window font scale', async () => {
    const { fontScale } = Dimensions.get('window');
    expect(fontScale).toBeGreaterThan(1);
    const { minHeight } = resolveBudgetCopyPreviewRowGeometry(fontScale);

    const loading = await render(
      <BudgetCopySheet {...sheetProps({ previewLoading: true, selectedBudgetIds: [] })} />,
    );
    const skeletonRows = loading.getAllByTestId('copy-preview-skeleton');
    expect(skeletonRows).toHaveLength(3);
    for (const skeletonRow of skeletonRows) {
      expect(skeletonRow).toHaveStyle({ minHeight });
    }
    await loading.unmount();

    const loaded = await render(<BudgetCopySheet {...sheetProps({ selectedBudgetIds: [] })} />);
    expect(loaded.getAllByLabelText(Strings.budgetCopyToggleA11y('Fuel'))[0]).toHaveStyle({
      minHeight,
    });
  });

  it('puts the preview error retry inside the alert content with its message and disables it while a copy runs', async () => {
    expect(resolveRowStacking(Dimensions.get('window').fontScale)).toBe('stacked');
    const onRetryPreview = jest.fn();
    const sheet = (copyBusy: boolean) => (
      <BudgetCopySheet
        {...sheetProps({
          rows: [],
          selectedBudgetIds: [],
          previewError: true,
          copyBusy,
          onRetryPreview,
        })}
      />
    );

    const idle = await render(sheet(false));
    const content = within(idle.getByTestId('alert-content'));
    expect(content.getByText(Strings.budgetCopyPreviewError)).toBeTruthy();
    await fireEvent.press(content.getByText(Strings.budgetCopyRetry));
    expect(onRetryPreview).toHaveBeenCalledTimes(1);
    await idle.unmount();

    const busy = await render(sheet(true));
    const retry = within(busy.getByTestId('alert-content')).getByText(Strings.budgetCopyRetry);
    expect(retry).toBeDisabled();
    await fireEvent.press(retry);
    expect(onRetryPreview).toHaveBeenCalledTimes(1);
  });
});

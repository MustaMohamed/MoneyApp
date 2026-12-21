import { fireEvent, render } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Dimensions } from 'react-native';
import type { Insets, LayoutChangeEvent, StyleProp, ViewStyle } from 'react-native';

import { WRAPPING_PILL_STYLE } from '@/components/ui/chip.geometry';
import {
  AmountRangeFilterContent,
  FilterAccordionShell,
  FilterOptionPillList,
} from '@/components/ui/filter_accordion';
import {
  resolveFilterAmountCurrencyHitSlop,
  resolveFilterAmountSlotStyle,
  resolveFilterOptionListSpacing,
} from '@/components/ui/filter_accordion.geometry';
import { FilterAccountAccordion } from '@/components/ui/filter_account_accordion';
import { FilterAmountAccordion } from '@/components/ui/filter_amount_accordion';
import { FilterCategoryAccordion } from '@/components/ui/filter_category_accordion';
import { resolveGridItemHitSlop } from '@/components/ui/touch_floor.geometry';
import { Currency } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import { CategoryColors } from '@/constants/theme';
import { resolveAccountGlyphColor } from '@/modules/accounts/constants/account_glyph_color';
import { makeTestAccount, makeTestCategory } from '@/test_helpers/transaction';

// A host Text carrying the glyph's colour, with no text of its own.
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => {
  const { Text } = jest.requireActual<typeof import('react-native')>('react-native');
  return ({ name, color }: { name: string; color: string }) => (
    <Text testID={`icon-${name}`} style={{ color }} />
  );
});
jest.mock('heroui-native', () => {
  const { Pressable, View } = jest.requireActual<typeof import('react-native')>('react-native');
  let onValueChange: ((value: string | undefined) => void) | undefined;
  return {
    Accordion: Object.assign(
      ({
        children,
        onValueChange: nextOnValueChange,
      }: {
        children?: ReactNode;
        onValueChange?: (value: string | undefined) => void;
      }) => {
        onValueChange = nextOnValueChange;
        return <View>{children}</View>;
      },
      {
        Content: ({ children }: { children?: ReactNode }) => <View>{children}</View>,
        Indicator: ({ children }: { children?: ReactNode }) => <View>{children}</View>,
        Item: ({ children }: { children?: ReactNode }) => <View>{children}</View>,
        Trigger: ({ children, ...props }: { children?: ReactNode }) => (
          <Pressable {...props} onPress={() => onValueChange?.('section')}>
            {children}
          </Pressable>
        ),
      },
    ),
    cn: (...args: Array<string | false | null | undefined>) => args.filter(Boolean).join(' '),
  };
});
jest.mock('@/components/ui/chip', () => ({
  SelectablePill: ({
    label,
    selected,
    onPress,
    accessibilityLabel,
    startIcon,
    hitSlop,
    onLayout,
    style,
  }: {
    label: string;
    selected: boolean;
    onPress: () => void;
    accessibilityLabel: string;
    startIcon?: ReactNode;
    hitSlop?: Insets;
    onLayout?: (event: LayoutChangeEvent) => void;
    style?: StyleProp<ViewStyle>;
  }) => {
    const { Pressable, Text } = jest.requireActual<typeof import('react-native')>('react-native');
    return (
      <Pressable
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ selected }}
        onPress={onPress}
        hitSlop={hitSlop}
        onLayout={onLayout}
        style={style}
      >
        {startIcon}
        <Text>{label}</Text>
      </Pressable>
    );
  },
}));
jest.mock('@/components/ui/tabs', () => ({
  SegmentedTabs: ({
    segments,
    value,
    onValueChange,
    accessibilityLabel,
    triggerHitSlop,
  }: {
    segments: ReadonlyArray<{ value: Currency; label: string }>;
    value: Currency;
    onValueChange: (value: Currency) => void;
    accessibilityLabel: string;
    triggerHitSlop?: Insets;
  }) => {
    const { Pressable, Text, View } =
      jest.requireActual<typeof import('react-native')>('react-native');
    return (
      <View accessibilityLabel={accessibilityLabel}>
        {segments.map((segment) => (
          <Pressable
            key={segment.value}
            testID={`currency-segment-${segment.value}`}
            hitSlop={triggerHitSlop}
            onPress={() => onValueChange(segment.value)}
          >
            <Text>{segment.value === value ? `${segment.label} selected` : segment.label}</Text>
          </Pressable>
        ))}
      </View>
    );
  },
}));
jest.mock('@/components/ui/input', () => {
  const ReactLocal = jest.requireActual<typeof import('react')>('react');
  const { TextInput } = jest.requireActual<typeof import('react-native')>('react-native');
  return {
    Input: (props: object) => ReactLocal.createElement(TextInput, props),
  };
});

describe('FilterAccordionShell', () => {
  it('renders title, count, collapsed summary, and children', async () => {
    const onToggle = jest.fn();
    const { getByText } = await render(
      <FilterAccordionShell
        title="Accounts"
        count={2}
        summary="CIB, Cash"
        expanded={false}
        onToggle={onToggle}
      >
        <FilterOptionPillList
          options={[
            {
              id: 'cib',
              label: 'CIB',
              selected: true,
              accessibilityLabel: 'CIB account filter',
            },
          ]}
          onToggle={jest.fn()}
        />
      </FilterAccordionShell>,
    );

    expect(getByText('Accounts')).toBeTruthy();
    expect(getByText('2')).toBeTruthy();
    expect(getByText('CIB, Cash')).toBeTruthy();
    expect(getByText('CIB')).toBeTruthy();
    await fireEvent.press(getByText('Accounts'));
    expect(onToggle).toHaveBeenCalled();
  });

  it('hides summary while expanded', async () => {
    const { queryByText } = await render(
      <FilterAccordionShell
        title="Categories"
        count={0}
        summary="All categories"
        expanded
        onToggle={jest.fn()}
      >
        <></>
      </FilterAccordionShell>,
    );

    expect(queryByText('All categories')).toBeNull();
  });
});

describe('FilterOptionPillList', () => {
  it('renders options and calls onToggle with the option id', async () => {
    const onToggle = jest.fn();
    const { getByLabelText } = await render(
      <FilterOptionPillList
        options={[
          {
            id: 'food',
            label: 'Food',
            selected: false,
            accessibilityLabel: 'Food category filter',
          },
        ]}
        onToggle={onToggle}
      />,
    );

    await fireEvent.press(getByLabelText('Food category filter'));
    expect(onToggle).toHaveBeenCalledWith('food');
  });

  it('MA-360: the list draws the resolved gaps and top padding, and each pill takes half of each gap before layout and its row slop after, wrapping unclipped', async () => {
    const { gap, paddingTop, edge } = resolveFilterOptionListSpacing(1);
    expect(gap.rowGap).toBeGreaterThan(gap.columnGap);
    const foodBox = { y: 0, height: 29.33 };
    const rentBox = { y: 35, height: 29.33 };
    const windowAtTwo = Dimensions.get('window');
    const atOne = jest.spyOn(Dimensions, 'get').mockReturnValue({ ...windowAtTwo, fontScale: 1 });
    try {
      const { getByLabelText } = await render(
        <FilterOptionPillList
          options={[
            { id: 'food', label: 'Food', selected: false, accessibilityLabel: 'Food filter' },
            { id: 'rent', label: 'Rent', selected: false, accessibilityLabel: 'Rent filter' },
          ]}
          onToggle={jest.fn()}
        />,
      );

      expect(getByLabelText('Food filter').parent).toHaveStyle({
        rowGap: gap.rowGap,
        columnGap: gap.columnGap,
        paddingTop,
      });
      const unmeasured = {
        top: gap.rowGap / 2,
        bottom: gap.rowGap / 2,
        left: gap.columnGap / 2,
        right: gap.columnGap / 2,
      };
      for (const label of ['Food filter', 'Rent filter']) {
        expect(getByLabelText(label).props.hitSlop).toEqual(unmeasured);
        expect(getByLabelText(label)).toHaveStyle(WRAPPING_PILL_STYLE);
      }

      await fireEvent(getByLabelText('Food filter'), 'layout', {
        nativeEvent: { layout: { x: 0, width: 60, ...foodBox } },
      });
      await fireEvent(getByLabelText('Rent filter'), 'layout', {
        nativeEvent: { layout: { x: 0, width: 60, ...rentBox } },
      });

      const rows = { minY: foodBox.y, maxY: rentBox.y };
      expect(getByLabelText('Food filter').props.hitSlop).toEqual(
        resolveGridItemHitSlop(foodBox, rows, gap, edge),
      );
      expect(getByLabelText('Rent filter').props.hitSlop).toEqual(
        resolveGridItemHitSlop(rentBox, rows, gap, edge),
      );
    } finally {
      atOne.mockRestore();
    }
  });
});

describe('AmountRangeFilterContent', () => {
  it('renders currency tabs and min/max inputs', async () => {
    const onChangeCurrency = jest.fn();
    const onChangeMinText = jest.fn();
    const onChangeMaxText = jest.fn();
    const { getByLabelText, getByPlaceholderText, getByText } = await render(
      <AmountRangeFilterContent
        amountCurrency={Currency.EGP}
        minValue="100"
        maxValue=""
        onChangeCurrency={onChangeCurrency}
        onChangeMinText={onChangeMinText}
        onChangeMaxText={onChangeMaxText}
        accessibilityLabel="Amount currency"
        minError={undefined}
        maxError={undefined}
        rangeError={undefined}
      />,
    );

    expect(getByLabelText('Amount currency')).toBeTruthy();
    expect(getByText('EGP selected')).toBeTruthy();
    await fireEvent.press(getByText('USD'));
    expect(onChangeCurrency).toHaveBeenCalledWith(Currency.USD);

    await fireEvent.changeText(getByPlaceholderText('0'), '200');
    expect(onChangeMinText).toHaveBeenCalledWith('200');

    await fireEvent.changeText(getByPlaceholderText('∞'), '500');
    expect(onChangeMaxText).toHaveBeenCalledWith('500');
    expect(getByText(Strings.filterAmountMinLabel)).toBeTruthy();
    expect(getByText(Strings.filterAmountMaxLabel)).toBeTruthy();
  });

  it('reserves validation slots while amount errors appear and clear', async () => {
    const baseProps = {
      amountCurrency: Currency.EGP,
      minValue: '500',
      maxValue: '100',
      onChangeCurrency: jest.fn(),
      onChangeMinText: jest.fn(),
      onChangeMaxText: jest.fn(),
      accessibilityLabel: 'Amount currency',
      minError: undefined,
      maxError: undefined,
      rangeError: undefined,
    };
    const { fontScale } = Dimensions.get('window');
    expect(fontScale).toBeGreaterThan(1);
    const rangeSlot = resolveFilterAmountSlotStyle(fontScale).range;
    const screen = await render(<AmountRangeFilterContent {...baseProps} />);

    expect(screen.getAllByTestId('amount-field-error-slot')).toHaveLength(2);
    expect(screen.getByTestId('amount-range-error-slot')).toHaveStyle(rangeSlot);

    await screen.rerender(
      <AmountRangeFilterContent
        {...baseProps}
        minError="Enter a valid minimum"
        rangeError="Minimum cannot exceed maximum"
      />,
    );

    expect(screen.getAllByTestId('amount-field-error-slot')).toHaveLength(2);
    expect(screen.getByTestId('amount-range-error-slot')).toHaveStyle(rangeSlot);
    expect(screen.getByText('Minimum cannot exceed maximum')).toBeTruthy();
  });

  it('MA-242: each currency segment takes the touch-floor slop at the window font scale', async () => {
    const { getByTestId } = await render(
      <AmountRangeFilterContent
        amountCurrency={Currency.EGP}
        minValue=""
        maxValue=""
        onChangeCurrency={jest.fn()}
        onChangeMinText={jest.fn()}
        onChangeMaxText={jest.fn()}
        accessibilityLabel="Amount currency"
        minError={undefined}
        maxError={undefined}
        rangeError={undefined}
      />,
    );

    const slop = resolveFilterAmountCurrencyHitSlop(Dimensions.get('window').fontScale);
    for (const currency of [Currency.EGP, Currency.USD]) {
      expect(getByTestId(`currency-segment-${currency}`).props.hitSlop).toEqual(slop);
    }
  });
});

describe('FilterAmountAccordion', () => {
  it('labels the currency tabs with the label its sheet passes', async () => {
    const { getByLabelText } = await render(
      <FilterAmountAccordion
        amountCurrency={Currency.EGP}
        minValue=""
        maxValue=""
        summary={Strings.filterSummaryAmountEmpty}
        active={false}
        expanded
        onToggleSection={jest.fn()}
        onChangeCurrency={jest.fn()}
        onChangeMinText={jest.fn()}
        onChangeMaxText={jest.fn()}
        currencyAccessibilityLabel={Strings.commitmentFilterAmountCurrencyAccessibility}
        minError={undefined}
        maxError={undefined}
        rangeError={undefined}
      />,
    );

    expect(getByLabelText('Commitment amount currency')).toBeTruthy();
  });
});

describe('FilterAccountAccordion', () => {
  it('labels each account option through the label function its sheet passes', async () => {
    const { getByLabelText } = await render(
      <FilterAccountAccordion
        accounts={[makeTestAccount({ name: 'Cash' })]}
        selectedIds={[]}
        selectedCount={0}
        summary={Strings.filterSummaryAccountsEmpty}
        expanded
        onToggleSection={jest.fn()}
        onToggleId={jest.fn()}
        optionAccessibilityLabel={(name) => `${name}, x`}
      />,
    );

    expect(getByLabelText('Cash, x')).toBeTruthy();
  });
});

describe('FilterCategoryAccordion', () => {
  it('labels each category option through the label function its sheet passes', async () => {
    const category = makeTestCategory({ name: 'Groceries' });
    const { getByLabelText } = await render(
      <FilterCategoryAccordion
        categories={[category]}
        selectedIds={[]}
        selectedCount={0}
        summary={Strings.filterSummaryCategoriesEmpty}
        expanded
        onToggleSection={jest.fn()}
        onToggleId={jest.fn()}
        optionAccessibilityLabel={(name) => `${name}, x`}
      />,
    );

    expect(getByLabelText(`${category.name}, x`)).toBeTruthy();
  });

  it('MA-353: draws a selected category glyph in its tone stepped to clear the pill fills', async () => {
    const tone = CategoryColors[0];
    expect(resolveAccountGlyphColor(tone)).not.toBe(tone);
    const category = makeTestCategory({ name: 'Groceries', icon: 'cart', color: tone });
    const { getByLabelText, getByTestId } = await render(
      <FilterCategoryAccordion
        categories={[category]}
        selectedIds={[category.id]}
        selectedCount={1}
        summary={category.name}
        expanded
        onToggleSection={jest.fn()}
        onToggleId={jest.fn()}
        optionAccessibilityLabel={(name) => `${name}, x`}
      />,
    );

    expect(getByLabelText('Groceries, x')).toBeSelected();
    expect(getByTestId('icon-cart')).toHaveStyle({ color: resolveAccountGlyphColor(tone) });
  });
});

import { useCallback, useEffect, useMemo } from 'react';
import type { Insets, LayoutChangeEvent } from 'react-native';

import { Strings } from '@/constants/strings';
import { formatMonthYear, formatShortMonthYear } from '@/utils/format_date';
import {
  MONTHS_SHORT,
  monthNumberFromYearMonth,
  shiftYearMonth,
  toYearMonth,
  yearFromYearMonth,
} from '@/utils/year_month';

import {
  type MonthRowHitSlop,
  type MonthStepSide,
  resolveMonthYearStepHitSlop,
} from './month_filter.geometry';
import { useMonthFilterState } from './month_filter.state';

export interface MonthFilterProps {
  selectedMonth: string;
  onSelectedMonthChange: (month: string) => void;
  showStepButtons?: boolean;
  /** Opt-in touch area past the top and bottom edges of the pill and both step buttons. */
  rowHitSlop?: MonthRowHitSlop;
  labelFormat?: 'long' | 'short';
}

interface PickerMonth {
  key: string;
  label: string;
  accessibilityLabel: string;
  accessibilityState: { selected: boolean };
  buttonClassName: string;
  labelClassName: string;
  onPress: () => void;
}

const selectedMonthClassName = 'bg-accent items-center rounded-xl py-2.5';
const unselectedMonthClassName = 'bg-default/60 items-center rounded-xl py-2.5';
const selectedLabelClassName = 'font-inter-bold text-accent-foreground text-[12px]';
const unselectedLabelClassName = 'font-inter-semibold text-foreground text-[12px]';

export function useMonthFilter({
  selectedMonth,
  onSelectedMonthChange,
  labelFormat = 'long',
}: MonthFilterProps) {
  const selectedLabel =
    labelFormat === 'short' ? formatShortMonthYear(selectedMonth) : formatMonthYear(selectedMonth);
  const selectedYear = yearFromYearMonth(selectedMonth);
  const selectedMonthNumber = monthNumberFromYearMonth(selectedMonth);
  const {
    state: monthFilterState,
    setPickerOpen,
    setPickerYear,
    shiftPickerYear,
    setYearRowHeight,
  } = useMonthFilterState(selectedYear);

  useEffect(() => {
    if (monthFilterState.isPickerOpen) setPickerYear(selectedYear);
  }, [monthFilterState.isPickerOpen, selectedYear, setPickerYear]);

  const onPreviousMonth = useCallback(() => {
    onSelectedMonthChange(shiftYearMonth(selectedMonth, -1));
  }, [onSelectedMonthChange, selectedMonth]);

  const onNextMonth = useCallback(() => {
    onSelectedMonthChange(shiftYearMonth(selectedMonth, 1));
  }, [onSelectedMonthChange, selectedMonth]);

  const onOpenPicker = useCallback(() => {
    setPickerYear(selectedYear);
    setPickerOpen(true);
  }, [selectedYear, setPickerOpen, setPickerYear]);

  const onPreviousPickerYear = useCallback(() => {
    shiftPickerYear(-1);
  }, [shiftPickerYear]);

  const onNextPickerYear = useCallback(() => {
    shiftPickerYear(1);
  }, [shiftPickerYear]);

  const onYearRowLayout = useCallback(
    (event: LayoutChangeEvent) => setYearRowHeight(event.nativeEvent.layout.height),
    [setYearRowHeight],
  );

  const yearStepHitSlop = useMemo<Record<MonthStepSide, Required<Insets>>>(
    () => ({
      previous: resolveMonthYearStepHitSlop(monthFilterState.yearRowHeight, 'previous'),
      next: resolveMonthYearStepHitSlop(monthFilterState.yearRowHeight, 'next'),
    }),
    [monthFilterState.yearRowHeight],
  );

  const selectMonth = useCallback(
    (monthNumber: number) => {
      onSelectedMonthChange(toYearMonth(monthFilterState.pickerYear, monthNumber));
      setPickerOpen(false);
    },
    [monthFilterState.pickerYear, onSelectedMonthChange, setPickerOpen],
  );

  const pickerMonths = useMemo<PickerMonth[]>(
    () =>
      MONTHS_SHORT.map((label, index) => {
        const monthNumber = index + 1;
        const selected =
          monthFilterState.pickerYear === selectedYear && monthNumber === selectedMonthNumber;

        return {
          key: label,
          label,
          accessibilityLabel: `${label} ${monthFilterState.pickerYear}`,
          accessibilityState: { selected },
          buttonClassName: selected ? selectedMonthClassName : unselectedMonthClassName,
          labelClassName: selected ? selectedLabelClassName : unselectedLabelClassName,
          onPress: () => selectMonth(monthNumber),
        };
      }),
    [monthFilterState.pickerYear, selectMonth, selectedMonthNumber, selectedYear],
  );

  return {
    state: {
      selectedLabel,
      openPickerAccessibilityLabel: Strings.monthFilterOpenA11y(selectedLabel),
      isPickerOpen: monthFilterState.isPickerOpen,
      pickerYear: monthFilterState.pickerYear,
      pickerMonths,
      yearStepHitSlop,
    },
    onPickerOpenChange: setPickerOpen,
    onOpenPicker,
    onPreviousMonth,
    onNextMonth,
    onPreviousPickerYear,
    onNextPickerYear,
    onYearRowLayout,
  };
}

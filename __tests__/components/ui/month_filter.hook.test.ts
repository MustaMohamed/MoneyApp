import { renderHook } from '@testing-library/react-native';

import { useMonthFilter } from '@/components/ui/month_filter.hook';
import { Strings } from '@/constants/strings';
import { formatMonthYear, formatShortMonthYear } from '@/utils/format_date';

const MONTH = '2026-11';

describe('useMonthFilter labelFormat', () => {
  it('shows the short month with labelFormat short and the long month without the prop', async () => {
    const short = await renderHook(() =>
      useMonthFilter({
        selectedMonth: MONTH,
        onSelectedMonthChange: jest.fn(),
        labelFormat: 'short',
      }),
    );
    const long = await renderHook(() =>
      useMonthFilter({ selectedMonth: MONTH, onSelectedMonthChange: jest.fn() }),
    );

    expect(short.result.current.state.selectedLabel).toBe(formatShortMonthYear(MONTH));
    expect(long.result.current.state.selectedLabel).toBe(formatMonthYear(MONTH));
    expect(short.result.current.state.selectedLabel).not.toBe(
      long.result.current.state.selectedLabel,
    );
  });

  it('names the picker button with the label it shows', async () => {
    const { result } = await renderHook(() =>
      useMonthFilter({
        selectedMonth: MONTH,
        onSelectedMonthChange: jest.fn(),
        labelFormat: 'short',
      }),
    );

    expect(result.current.state.openPickerAccessibilityLabel).toBe(
      Strings.monthFilterOpenA11y(formatShortMonthYear(MONTH)),
    );
  });
});

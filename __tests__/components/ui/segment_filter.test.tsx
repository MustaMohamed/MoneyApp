import { fireEvent, render } from '@testing-library/react-native';
import { Dimensions } from 'react-native';

import { SegmentFilter } from '@/components/ui/segment_filter';
import { resolveSegmentFilterWidth } from '@/components/ui/segment_filter.geometry';
import { Size } from '@/constants/theme';

jest.mock('@/components/ui/tabs', () => ({
  SegmentedTabs: ({
    segments,
    onValueChange,
    accessibilityLabel,
    segmentWidth,
    scrollAlign,
    density,
    triggerHitSlop,
  }: {
    segments: ReadonlyArray<{
      value: string;
      label: string;
      accessibilityLabel?: string;
      icon?: { name: string; color: string };
    }>;
    onValueChange: (value: string) => void;
    accessibilityLabel?: string;
    segmentWidth?: number;
    scrollAlign?: string;
    density?: string;
    triggerHitSlop?: { top: number; bottom: number };
  }) => {
    const { Pressable, Text, View } =
      jest.requireActual<typeof import('react-native')>('react-native');
    return (
      <View
        accessibilityLabel={accessibilityLabel}
        testID="segment-filter-tabs"
        hitSlop={triggerHitSlop}
      >
        <Text testID={segmentWidth ? 'segment-filter-width-set' : 'segment-filter-width-missing'}>
          {String(segmentWidth)}
        </Text>
        <Text testID="segment-filter-scroll-align">{scrollAlign}</Text>
        <Text testID="segment-filter-density">{density}</Text>
        {segments.map((segment) => (
          <Pressable
            key={segment.value}
            accessibilityRole="tab"
            accessibilityLabel={segment.accessibilityLabel ?? segment.label}
            onPress={() => onValueChange(segment.value)}
          >
            {segment.icon ? (
              <Text testID={`segment-icon-${segment.value}`}>{segment.icon.name}</Text>
            ) : null}
            <Text>{segment.label}</Text>
          </Pressable>
        ))}
      </View>
    );
  },
}));

const filters = [
  { value: 'all', label: 'All' },
  {
    value: 'due',
    label: 'Due soon',
    accessibilityLabel: 'Due soon commitments',
    icon: { name: 'calendar-clock-outline', color: '#D4A44C' },
  },
  { value: 'paid', label: 'Paid' },
] as const;

const TRIGGER_HIT_SLOP = { top: 7, bottom: 10 };

describe('SegmentFilter', () => {
  it('renders every dynamic filter option', async () => {
    const { getByLabelText, getByText } = await render(
      <SegmentFilter
        selectedFilter="all"
        onSelectedFilterChange={jest.fn()}
        filters={filters}
        accessibilityLabel="Commitment status filter"
      />,
    );

    expect(getByLabelText('Commitment status filter')).toBeTruthy();
    expect(getByText('All')).toBeTruthy();
    expect(getByText('Due soon')).toBeTruthy();
    expect(getByText('Paid')).toBeTruthy();
  });

  it('forwards icon metadata and equal segment width to the shared tabs', async () => {
    const { getByTestId, getByText } = await render(
      <SegmentFilter
        selectedFilter="all"
        onSelectedFilterChange={jest.fn()}
        filters={filters}
        accessibilityLabel="Commitment status filter"
      />,
    );

    expect(getByTestId('segment-filter-width-set')).toBeTruthy();
    expect(Size.filterSegmentCompactWidth).toBeLessThan(Size.filterSegmentWidth);
    expect(getByTestId('segment-filter-width-set')).toHaveTextContent(
      String(resolveSegmentFilterWidth(Dimensions.get('window').fontScale)),
    );
    expect(getByTestId('segment-filter-density')).toHaveTextContent('compact');
    expect(getByText('calendar-clock-outline')).toBeTruthy();
  });

  it('MA-349: draws a fill rail at its fitted width before the first layout event', async () => {
    const phoneWindow = { width: 411.43, height: 914.29, scale: 2.625, fontScale: 2 };
    const getDimensions = jest.spyOn(Dimensions, 'get').mockReturnValue(phoneWindow);
    const listRailTrack = phoneWindow.width - 2 * 16;
    const { getByTestId } = await render(
      <SegmentFilter
        selectedFilter="all"
        onSelectedFilterChange={jest.fn()}
        filters={filters}
        accessibilityLabel="Budget lens"
        fill
      />,
    );
    const firstFrame = getByTestId('segment-filter-width-set').props.children;

    await fireEvent(getByTestId('segment-filter-tabs'), 'layout', {
      nativeEvent: { layout: { width: listRailTrack } },
    });
    getDimensions.mockRestore();

    expect(firstFrame).toBe(
      String(resolveSegmentFilterWidth(2, filters.length, listRailTrack, true)),
    );
    expect(Number(firstFrame)).toBeLessThan(resolveSegmentFilterWidth(2));
    expect(getByTestId('segment-filter-width-set')).toHaveTextContent(firstFrame);
  });

  it('requests minimum scrolling to keep the selected filter visible', async () => {
    const { getByText } = await render(
      <SegmentFilter
        selectedFilter="paid"
        onSelectedFilterChange={jest.fn()}
        filters={filters}
        accessibilityLabel="Commitment status filter"
      />,
    );

    expect(getByText('visible')).toBeTruthy();
  });

  it('selects a dynamic filter by value', async () => {
    const onSelectedFilterChange = jest.fn();
    const { getByLabelText } = await render(
      <SegmentFilter
        selectedFilter="all"
        onSelectedFilterChange={onSelectedFilterChange}
        filters={filters}
        accessibilityLabel="Commitment status filter"
      />,
    );

    await fireEvent.press(getByLabelText('Due soon commitments'));
    expect(onSelectedFilterChange).toHaveBeenCalledWith('due');
  });

  it('MA-109: hands the shared tabs a trigger hit slop only when its caller sets one', async () => {
    const { getByTestId, rerender } = await render(
      <SegmentFilter
        selectedFilter="all"
        onSelectedFilterChange={jest.fn()}
        filters={filters}
        accessibilityLabel="Commitment status filter"
      />,
    );

    expect(getByTestId('segment-filter-tabs').props.hitSlop).toBeUndefined();

    await rerender(
      <SegmentFilter
        selectedFilter="all"
        onSelectedFilterChange={jest.fn()}
        filters={filters}
        accessibilityLabel="Commitment status filter"
        corners="form"
        triggerHitSlop={TRIGGER_HIT_SLOP}
      />,
    );

    expect(getByTestId('segment-filter-tabs').props.hitSlop).toBe(TRIGGER_HIT_SLOP);
  });
});

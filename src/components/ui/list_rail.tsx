import type React from 'react';
import { View } from 'react-native';

import {
  LIST_RAIL,
  LIST_RAIL_STYLE,
  LIST_RAIL_TABS_STYLE,
} from '@/components/ui/list_rail.geometry';
import { MonthFilter } from '@/components/ui/month_filter';
import { SegmentFilter, type SegmentFilterOption } from '@/components/ui/segment_filter';
import { Strings } from '@/constants/strings';
import { Colors } from '@/constants/theme';

export const LIST_RAIL_ALL_OPTION: SegmentFilterOption<'all'> = {
  value: 'all',
  label: Strings.filterAll,
  icon: { name: 'view-grid', color: Colors.dark.text2 },
};

interface ListRailSegmentRow<T extends string> {
  selectedFilter: T;
  onSelectedFilterChange: (filter: T) => void;
  filters: ReadonlyArray<SegmentFilterOption<T>>;
  accessibilityLabel: string;
  fill?: boolean;
}

export type ListRailProps<T extends string> = {
  testID: string;
  selectedMonth: string;
  onSelectedMonthChange: (month: string) => void;
} & (ListRailSegmentRow<T> | { filters?: undefined });

/** The list tabs' month row over their segment rail, the month row alone without one; no HeroUI primitive stacks the two. */
export function ListRail<T extends string>(props: ListRailProps<T>): React.ReactElement {
  return (
    <View testID={props.testID} className="px-4" style={LIST_RAIL_STYLE}>
      <MonthFilter
        selectedMonth={props.selectedMonth}
        onSelectedMonthChange={props.onSelectedMonthChange}
        rowHitSlop={LIST_RAIL.monthRowHitSlop}
      />
      {props.filters === undefined ? null : (
        <View style={LIST_RAIL_TABS_STYLE}>
          <SegmentFilter
            selectedFilter={props.selectedFilter}
            onSelectedFilterChange={props.onSelectedFilterChange}
            filters={props.filters}
            accessibilityLabel={props.accessibilityLabel}
            fill={props.fill}
            corners="form"
            triggerHitSlop={LIST_RAIL.tabsHitSlop}
          />
        </View>
      )}
    </View>
  );
}

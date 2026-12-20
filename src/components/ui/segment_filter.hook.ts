import { useCallback, useMemo, useState } from 'react';
import { Dimensions, type LayoutChangeEvent } from 'react-native';

import type { TabSegment, TabSegmentIcon } from './tabs';
import type { TabsTriggerHitSlop } from './tabs.geometry';

export interface SegmentFilterOption<T extends string = string> {
  value: T;
  label: string;
  accessibilityLabel?: string;
  icon?: TabSegmentIcon;
}

interface SegmentFilterBaseProps<T extends string = string> {
  selectedFilter: T;
  onSelectedFilterChange: (filter: T) => void;
  filters: ReadonlyArray<SegmentFilterOption<T>>;
  accessibilityLabel: string;
  /** Stretches the segments across the track whenever each fits at the compact width. */
  fill?: boolean;
}

/** The slop's grown scroll box follows the track's outline under form corners only, so the union stops a pill row naming it. */
export type SegmentFilterProps<T extends string = string> = SegmentFilterBaseProps<T> &
  (
    | {
        corners: 'form';
        /** Opt-in touch area past each tab's top and bottom edge. */
        triggerHitSlop?: TabsTriggerHitSlop;
      }
    | { corners?: 'pill'; triggerHitSlop?: never }
  );

export function useSegmentFilter<T extends string>({ filters }: SegmentFilterProps<T>) {
  const segments = useMemo<TabSegment<T>[]>(
    () =>
      filters.map((filter) => ({
        value: filter.value,
        label: filter.label,
        accessibilityLabel: filter.accessibilityLabel,
        icon: filter.icon,
      })),
    [filters],
  );
  const [trackWidth, setTrackWidth] = useState(() => Dimensions.get('window').width - 32); // ListRail's px-4 is 16 raw dp a side; onLayout replaces the estimate
  const onTrackLayout = useCallback((event: LayoutChangeEvent) => {
    const nextWidth = event.nativeEvent.layout.width;
    setTrackWidth((width) => (width === nextWidth ? width : nextWidth));
  }, []);

  return { segments, trackWidth, onTrackLayout };
}

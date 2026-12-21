import { useWindowDimensions, View } from 'react-native';

import { resolveSegmentFilterWidth } from './segment_filter.geometry';
import { type SegmentFilterProps, useSegmentFilter } from './segment_filter.hook';
import { SegmentedTabs } from './tabs';

export function SegmentFilter<T extends string>(props: SegmentFilterProps<T>) {
  const segmentFilter = useSegmentFilter(props);
  const segmentWidth = resolveSegmentFilterWidth(
    useWindowDimensions().fontScale,
    props.filters.length,
    segmentFilter.trackWidth,
    props.fill,
  );

  const tabs = (
    <SegmentedTabs
      segments={segmentFilter.segments}
      value={props.selectedFilter}
      onValueChange={props.onSelectedFilterChange}
      variant="solid-gold"
      layout="scrollable"
      scrollAlign="visible"
      // Two literals, never a composed string: Uniwind scans class names at build time.
      listClassName={
        props.corners === 'form'
          ? 'self-stretch bg-default/60'
          : 'self-stretch rounded-full bg-default/60'
      }
      segmentWidth={segmentWidth}
      density="compact"
      corners={props.corners}
      triggerHitSlop={props.triggerHitSlop}
      accessibilityLabel={props.accessibilityLabel}
    />
  );
  return (
    <View style={{ alignSelf: 'stretch' }} onLayout={segmentFilter.onTrackLayout}>
      {tabs}
    </View>
  );
}

export type { SegmentFilterOption, SegmentFilterProps } from './segment_filter.hook';

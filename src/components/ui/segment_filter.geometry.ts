import { Size } from '@/constants/theme';

import { TABS_LIST_PADDING } from './tabs.geometry';

export function resolveSegmentFilterWidth(
  fontScale: number,
  segmentCount?: number,
  trackWidth?: number,
): number {
  const scaled = Size.filterSegmentCompactWidth * Math.max(fontScale, 1);
  if (segmentCount === undefined || trackWidth === undefined || segmentCount < 1) return scaled;
  const fitted = Math.floor((trackWidth - 2 * TABS_LIST_PADDING) / segmentCount);
  return fitted >= Size.filterSegmentCompactWidth ? Math.min(scaled, fitted) : scaled;
}

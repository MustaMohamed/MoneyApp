import {
  SECTION_HEADER_MARGIN_TOP,
  sectionHeaderGroupedLinkHeight,
  sectionHeaderLinkRoomBelow,
} from '@/components/ui/section_header.geometry';
import { type TouchFloorHitSlop, touchFloorHitSlopWithin } from '@/constants/theme';

/** The toggle shows only over four or more rows, so it is always the grouped link with rows below it. */
export function resolvePlanSpendingToggleHitSlop(fontScale: number): TouchFloorHitSlop {
  return touchFloorHitSlopWithin(sectionHeaderGroupedLinkHeight(fontScale), {
    top: SECTION_HEADER_MARGIN_TOP,
    bottom: sectionHeaderLinkRoomBelow('rows'),
  });
}

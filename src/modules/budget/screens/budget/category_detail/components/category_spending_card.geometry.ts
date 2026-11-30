import {
  SECTION_HEADER_MARGIN_TOP,
  sectionHeaderGroupedLinkHeight,
  sectionHeaderLinkRoomBelow,
} from '@/components/ui/section_header.geometry';
import { type TouchFloorHitSlop, touchFloorHitSlopWithin } from '@/constants/theme';
import type { CategorySpendingCardBody } from '@/modules/budget/screens/budget/category_detail/category_detail.helpers';

/** Frame S05's skeleton rows while the month's spending loads. */
export const CATEGORY_SPENDING_SKELETON_ROWS = 3;

/** Above, the header's top margin: wherever See all lands, on the title's line or under it, at least that much lies between it and the card above. */
export function resolveCategorySpendingSeeAllHitSlop(
  fontScale: number,
  body: Extract<CategorySpendingCardBody, 'rows' | 'error'>,
): TouchFloorHitSlop {
  return touchFloorHitSlopWithin(sectionHeaderGroupedLinkHeight(fontScale), {
    top: SECTION_HEADER_MARGIN_TOP,
    bottom: sectionHeaderLinkRoomBelow(body),
  });
}

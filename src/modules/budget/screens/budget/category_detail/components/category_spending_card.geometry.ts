import {
  SECTION_HEADER_MARGIN_TOP,
  sectionHeaderLinkRoomBelow,
} from '@/components/ui/section_header.geometry';
import { resolveRowStacking, scaledTextStyle } from '@/components/ui/text_scale.geometry';
import { Spacing, type TouchFloorHitSlop, Type, touchFloorHitSlopWithin } from '@/constants/theme';
import type { CategorySpendingCardBody } from '@/modules/budget/screens/budget/category_detail/category_detail.helpers';

/** Frame S05's skeleton rows while the month's spending loads. */
export const CATEGORY_SPENDING_SKELETON_ROWS = 3;

/** Above, the whole margin over the header on one row, half of `Spacing.xs` once stacked, to the title or to a total See all wraps under. */
export function resolveCategorySpendingSeeAllHitSlop(
  fontScale: number,
  body: Extract<CategorySpendingCardBody, 'rows' | 'error'>,
): TouchFloorHitSlop {
  return touchFloorHitSlopWithin(scaledTextStyle(Type.caption, fontScale).lineHeight, {
    top: resolveRowStacking(fontScale) === 'stacked' ? Spacing.xs / 2 : SECTION_HEADER_MARGIN_TOP,
    bottom: sectionHeaderLinkRoomBelow(body),
  });
}

import { DETAIL_ROWS_CARD_MARGIN_TOP } from '@/components/ui/detail_rows_card.geometry';
import {
  SECTION_HEADER_MARGIN_BOTTOM,
  SECTION_HEADER_MARGIN_TOP,
} from '@/components/ui/section_header.geometry';
import { resolveRowStacking, scaledTextStyle } from '@/components/ui/text_scale.geometry';
import { Spacing, type TouchFloorHitSlop, Type, touchFloorHitSlopWithin } from '@/constants/theme';

/** Frame S05's skeleton rows while the month's spending loads. */
export const CATEGORY_SPENDING_SKELETON_ROWS = 3;

/** Above, the whole margin over the header on one row, half of `Spacing.xs` to the title once stacked; below, half the gap to the first row, or the whole gap to the load error's alert, which takes no touch. */
export function resolveCategorySpendingSeeAllHitSlop(
  fontScale: number,
  body: 'rows' | 'error',
): TouchFloorHitSlop {
  const gapBelow = SECTION_HEADER_MARGIN_BOTTOM + DETAIL_ROWS_CARD_MARGIN_TOP;
  return touchFloorHitSlopWithin(scaledTextStyle(Type.caption, fontScale).lineHeight, {
    top: resolveRowStacking(fontScale) === 'stacked' ? Spacing.xs / 2 : SECTION_HEADER_MARGIN_TOP,
    bottom: body === 'rows' ? gapBelow / 2 : gapBelow,
  });
}

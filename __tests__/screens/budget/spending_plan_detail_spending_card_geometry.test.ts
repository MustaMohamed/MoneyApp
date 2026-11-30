import { DETAIL_ROWS_CARD_MARGIN_TOP } from '@/components/ui/detail_rows_card.geometry';
import {
  SECTION_HEADER_MARGIN_BOTTOM,
  SECTION_HEADER_MARGIN_TOP,
  sectionHeaderGroupedLinkHeight,
} from '@/components/ui/section_header.geometry';
import { TouchSize } from '@/constants/theme';
import { resolvePlanSpendingToggleHitSlop } from '@/modules/budget/screens/budget/spending_plan_detail/components/spending_plan_detail_spending_card.geometry';

const ANDROID_FONT_SCALES = [0.85, 1, 1.15, 1.3, 1.5, 1.8, 2];
const GAP_TO_CARD = SECTION_HEADER_MARGIN_BOTTOM + DETAIL_ROWS_CARD_MARGIN_TOP;

describe('resolvePlanSpendingToggleHitSlop (MA-336)', () => {
  it.each(ANDROID_FONT_SCALES)(
    'at font scale %p See all and Show less reach the 44 dp floor',
    (fontScale) => {
      const slop = resolvePlanSpendingToggleHitSlop(fontScale);
      const total = sectionHeaderGroupedLinkHeight(fontScale) + slop.top + slop.bottom;

      expect(total).toBeGreaterThanOrEqual(TouchSize.min);
    },
  );

  it.each(ANDROID_FONT_SCALES)(
    'at font scale %p the bottom slop stays within half the gap to the first row',
    (fontScale) => {
      const slop = resolvePlanSpendingToggleHitSlop(fontScale);

      expect(slop.bottom).toBeLessThanOrEqual(GAP_TO_CARD / 2);
    },
  );

  it.each(ANDROID_FONT_SCALES)(
    'at font scale %p the top slop stays within the header margin to the card above',
    (fontScale) => {
      const slop = resolvePlanSpendingToggleHitSlop(fontScale);

      expect(slop.top).toBeLessThanOrEqual(SECTION_HEADER_MARGIN_TOP);
    },
  );
});

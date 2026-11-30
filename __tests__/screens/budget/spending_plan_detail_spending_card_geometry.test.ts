import { DETAIL_ROWS_CARD_MARGIN_TOP } from '@/components/ui/detail_rows_card.geometry';
import {
  SECTION_HEADER_MARGIN_BOTTOM,
  SECTION_HEADER_MARGIN_TOP,
  sectionHeaderGroupedLinkHeight,
  sectionHeaderGroupedLinkHitSlop,
} from '@/components/ui/section_header.geometry';
import { TouchSize } from '@/constants/theme';

const ANDROID_FONT_SCALES = [0.85, 1, 1.15, 1.3, 1.5, 1.8, 2];
const GAP_TO_CARD = SECTION_HEADER_MARGIN_BOTTOM + DETAIL_ROWS_CARD_MARGIN_TOP;

describe('sectionHeaderGroupedLinkHitSlop over plan detail rows (MA-336)', () => {
  it.each(ANDROID_FONT_SCALES)(
    'at font scale %p See all and Show less reach the 44 dp floor',
    (fontScale) => {
      const slop = sectionHeaderGroupedLinkHitSlop(fontScale, 'rows');
      const total = sectionHeaderGroupedLinkHeight(fontScale) + slop.top + slop.bottom;

      expect(total).toBeGreaterThanOrEqual(TouchSize.min);
    },
  );

  it.each(ANDROID_FONT_SCALES)(
    'at font scale %p the bottom slop stays within half the gap to the first row',
    (fontScale) => {
      const slop = sectionHeaderGroupedLinkHitSlop(fontScale, 'rows');

      expect(slop.bottom).toBeLessThanOrEqual(GAP_TO_CARD / 2);
    },
  );

  it.each(ANDROID_FONT_SCALES)(
    'at font scale %p the top slop stays within the header margin to the card above',
    (fontScale) => {
      const slop = sectionHeaderGroupedLinkHitSlop(fontScale, 'rows');

      expect(slop.top).toBeLessThanOrEqual(SECTION_HEADER_MARGIN_TOP);
    },
  );
});

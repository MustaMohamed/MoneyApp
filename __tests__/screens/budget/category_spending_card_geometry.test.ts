import { DETAIL_ROWS_CARD_MARGIN_TOP } from '@/components/ui/detail_rows_card.geometry';
import {
  SECTION_HEADER_MARGIN_BOTTOM,
  SECTION_HEADER_MARGIN_TOP,
  sectionHeaderGroupedLinkHeight,
} from '@/components/ui/section_header.geometry';
import { TouchSize } from '@/constants/theme';
import {
  CATEGORY_SPENDING_SKELETON_ROWS,
  resolveCategorySpendingSeeAllHitSlop,
} from '@/modules/budget/screens/budget/category_detail/components/category_spending_card.geometry';

const linkTotal = (fontScale: number, slop: { top: number; bottom: number }) =>
  sectionHeaderGroupedLinkHeight(fontScale) + slop.top + slop.bottom;
const ANDROID_FONT_SCALES = [0.85, 1, 1.15, 1.3, 1.5, 1.8, 2];
const GAP_TO_CARD = SECTION_HEADER_MARGIN_BOTTOM + DETAIL_ROWS_CARD_MARGIN_TOP;

describe('resolveCategorySpendingSeeAllHitSlop', () => {
  it.each(
    ANDROID_FONT_SCALES.flatMap((fontScale) => [
      [fontScale, 'rows'] as const,
      [fontScale, 'error'] as const,
    ]),
  )('at font scale %p over %s See all reaches the 44 dp floor', (fontScale, body) => {
    const slop = resolveCategorySpendingSeeAllHitSlop(fontScale, body);

    expect(linkTotal(fontScale, slop)).toBeGreaterThanOrEqual(TouchSize.min);
  });

  it.each(ANDROID_FONT_SCALES)(
    'at font scale %p over rows the bottom slop stays within half the gap to the first row',
    (fontScale) => {
      const slop = resolveCategorySpendingSeeAllHitSlop(fontScale, 'rows');

      expect(slop.bottom).toBeLessThanOrEqual(GAP_TO_CARD / 2);
    },
  );

  it.each(ANDROID_FONT_SCALES)(
    'at font scale %p over the load error the bottom slop stays within the whole gap to the alert',
    (fontScale) => {
      const slop = resolveCategorySpendingSeeAllHitSlop(fontScale, 'error');

      expect(slop.bottom).toBeLessThanOrEqual(GAP_TO_CARD);
    },
  );

  it.each(
    ANDROID_FONT_SCALES.flatMap((fontScale) => [
      [fontScale, 'rows'] as const,
      [fontScale, 'error'] as const,
    ]),
  )(
    'at font scale %p over %s the top slop stays within the header margin to the card above',
    (fontScale, body) => {
      const slop = resolveCategorySpendingSeeAllHitSlop(fontScale, body);

      expect(slop.top).toBeLessThanOrEqual(SECTION_HEADER_MARGIN_TOP);
    },
  );
});

describe('CATEGORY_SPENDING_SKELETON_ROWS', () => {
  it('draws three skeleton rows, as frame S05', () => {
    expect(CATEGORY_SPENDING_SKELETON_ROWS).toBe(3);
  });
});

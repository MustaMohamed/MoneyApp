import { DETAIL_ROWS_CARD_MARGIN_TOP } from '@/components/ui/detail_rows_card.geometry';
import { SECTION_HEADER_MARGIN_BOTTOM } from '@/components/ui/section_header.geometry';
import { scaledTextStyle } from '@/components/ui/text_scale.geometry';
import { TouchSize, Type } from '@/constants/theme';
import {
  CATEGORY_SPENDING_SKELETON_ROWS,
  resolveCategorySpendingSeeAllHitSlop,
} from '@/modules/budget/screens/budget/category_detail/components/category_spending_card.geometry';

const captionLine = (fontScale: number) => scaledTextStyle(Type.caption, fontScale).lineHeight;
const linkTotal = (fontScale: number, slop: { top: number; bottom: number }) =>
  captionLine(fontScale) + slop.top + slop.bottom;
const GAP_TO_CARD = SECTION_HEADER_MARGIN_BOTTOM + DETAIL_ROWS_CARD_MARGIN_TOP;

describe('resolveCategorySpendingSeeAllHitSlop', () => {
  it.each([
    [1, 'rows'],
    [1, 'error'],
    [2, 'rows'],
    [2, 'error'],
  ] as const)('at font scale %p over %s See all reaches the 44 dp floor', (fontScale, body) => {
    const slop = resolveCategorySpendingSeeAllHitSlop(fontScale, body);

    expect(linkTotal(fontScale, slop)).toBeGreaterThanOrEqual(TouchSize.min);
  });

  it.each([1, 2])(
    'at font scale %p over rows the bottom slop stays within half the gap to the first row',
    (fontScale) => {
      const slop = resolveCategorySpendingSeeAllHitSlop(fontScale, 'rows');

      expect(slop.bottom).toBeLessThanOrEqual(GAP_TO_CARD / 2);
    },
  );

  it.each([1, 2])(
    'at font scale %p over the load error the bottom slop stays within the whole gap to the alert',
    (fontScale) => {
      const slop = resolveCategorySpendingSeeAllHitSlop(fontScale, 'error');

      expect(slop.bottom).toBeLessThanOrEqual(GAP_TO_CARD);
    },
  );
});

describe('CATEGORY_SPENDING_SKELETON_ROWS', () => {
  it('draws three skeleton rows, as frame S05', () => {
    expect(CATEGORY_SPENDING_SKELETON_ROWS).toBe(3);
  });
});

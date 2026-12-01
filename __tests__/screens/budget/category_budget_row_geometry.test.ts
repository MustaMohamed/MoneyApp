import { DETAIL_ROWS_CARD_MARGIN_TOP } from '@/components/ui/detail_rows_card.geometry';
import {
  SECTION_HEADER_MARGIN_BOTTOM,
  SECTION_HEADER_MARGIN_TOP,
  sectionHeaderGroupedLinkHitSlop,
} from '@/components/ui/section_header.geometry';
import { scaledTextStyle } from '@/components/ui/text_scale.geometry';
import { TouchSize, Type } from '@/constants/theme';
import {
  CATEGORY_BUDGET_NESTED_ROW_STYLE,
  CATEGORY_BUDGET_ROW_STYLE,
  resolveCategoryBudgetsAddHitSlop,
} from '@/modules/budget/screens/budget/category_detail/components/category_budget_row.geometry';

const ANDROID_FONT_SCALES = [0.85, 1, 1.15, 1.3, 1.5, 1.8, 2];
const GAP_TO_CARD = SECTION_HEADER_MARGIN_BOTTOM + DETAIL_ROWS_CARD_MARGIN_TOP;
const captionLineHeight = (fontScale: number) =>
  scaledTextStyle(Type.caption, fontScale).lineHeight;

describe('resolveCategoryBudgetsAddHitSlop with no budget in the month (MA-344)', () => {
  it.each(ANDROID_FONT_SCALES)(
    'at font scale %p the lone Add budget line plus its slop reaches the 44 dp floor',
    (fontScale) => {
      const slop = resolveCategoryBudgetsAddHitSlop(fontScale, 0);

      expect(captionLineHeight(fontScale) + slop.top + slop.bottom).toBeGreaterThanOrEqual(
        TouchSize.min,
      );
    },
  );

  it.each(ANDROID_FONT_SCALES)(
    'at font scale %p the top slop stays within the header margin to the card above',
    (fontScale) => {
      expect(resolveCategoryBudgetsAddHitSlop(fontScale, 0).top).toBeLessThanOrEqual(
        SECTION_HEADER_MARGIN_TOP,
      );
    },
  );

  it.each(ANDROID_FONT_SCALES)(
    'at font scale %p the bottom slop stays within the whole gap to the empty line',
    (fontScale) => {
      expect(resolveCategoryBudgetsAddHitSlop(fontScale, 0).bottom).toBeLessThanOrEqual(
        GAP_TO_CARD,
      );
    },
  );
});

describe('resolveCategoryBudgetsAddHitSlop beside a budget count (MA-344)', () => {
  it.each(
    ANDROID_FONT_SCALES.flatMap((fontScale) => [[fontScale, 1] as const, [fontScale, 2] as const]),
  )(
    'at font scale %p and count %p it is the grouped header link slop over rows',
    (fontScale, count) => {
      expect(resolveCategoryBudgetsAddHitSlop(fontScale, count)).toEqual(
        sectionHeaderGroupedLinkHitSlop(fontScale, 'rows'),
      );
    },
  );
});

describe('CATEGORY_BUDGET_NESTED_ROW_STYLE (MA-299)', () => {
  it('keeps a nested ring row at the 44 dp touch floor and below a top-level row', () => {
    const nested = CATEGORY_BUDGET_NESTED_ROW_STYLE.minHeight;
    const topLevel = CATEGORY_BUDGET_ROW_STYLE.minHeight;
    if (typeof nested !== 'number' || typeof topLevel !== 'number') {
      throw new Error('expected numeric row min heights');
    }

    expect(nested).toBeGreaterThanOrEqual(TouchSize.min);
    expect(nested).toBeLessThan(topLevel);
  });
});

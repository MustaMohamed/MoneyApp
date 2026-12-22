import {
  PILL_BORDER_WIDTH,
  SELECTABLE_PILL_ADORNED_PADDING_BLOCK,
  SELECTABLE_PILL_LABEL_FONT_SIZE,
  resolveSelectablePillHeight,
} from '@/components/ui/chip.geometry';
import {
  FILTER_ACCORDION_CARD_BORDER,
  FILTER_ACCORDION_CARD_MARGIN_BOTTOM,
  FILTER_ACCORDION_CONTENT_PADDING_BOTTOM,
  FILTER_AMOUNT_ERROR_SLOT_HEIGHT,
  FILTER_AMOUNT_FIELD_SLOT_HEIGHT,
  FILTER_AMOUNT_TABS_MARGIN_BOTTOM,
  FILTER_OPTION_PILL_GAP,
  resolveFilterAmountCurrencyHitSlop,
  resolveFilterAmountSlotStyle,
  resolveFilterOptionListSpacing,
} from '@/components/ui/filter_accordion.geometry';
import { TABS_LIST_PADDING, resolveDrawnDefaultTriggerHeight } from '@/components/ui/tabs.geometry';
import { resolveGridItemHitSlop } from '@/components/ui/touch_floor.geometry';
import { TouchSize, Type, lineHeightFor } from '@/constants/theme';
import { ms } from '@/utils/responsive';

// The pill Android draws at font scale 2 on the 411 dp emulator, shorter than its linear line height.
const DRAWN_PILL_HEIGHT_AT_TWO = 41.14;
// The dp Android draws for 14 and 18 sp (SDK 34 `FontScaleConverterFactory.java`); 1.6 lies a third of the way from its 1.5 table to its 1.8 one.
const ANDROID_DP_OF_14_AND_18_SP = new Map<number, [number, number]>([
  [1.3, [18.8, 21.6]],
  [1.5, [22, 24]],
  [1.6, [22.8, 25.2]],
  [1.8, [24.4, 27.6]],
]);
const FONT_SCALES = [0.85, 1, ...ANDROID_DP_OF_14_AND_18_SP.keys(), 2];
const PIXEL_DENSITIES = [2.625, 3];

function resolveOptionHeight(fontScale: number): number {
  if (fontScale === 2) return DRAWN_PILL_HEIGHT_AT_TWO;
  const drawn = ANDROID_DP_OF_14_AND_18_SP.get(fontScale);
  if (drawn === undefined) {
    return resolveSelectablePillHeight(fontScale, SELECTABLE_PILL_ADORNED_PADDING_BLOCK);
  }
  const [at14, at18] = drawn;
  const line = at14 + ((lineHeightFor(SELECTABLE_PILL_LABEL_FONT_SIZE) - 14) / 4) * (at18 - at14);
  return line + 2 * SELECTABLE_PILL_ADORNED_PADDING_BLOCK + 2 * PILL_BORDER_WIDTH;
}

function resolveOptionSlops(fontScale: number) {
  const { gap, paddingTop, edge } = resolveFilterOptionListSpacing(fontScale);
  const height = resolveOptionHeight(fontScale);
  const rowTop = (row: number) => paddingTop + row * (height + gap.rowGap);
  const slopOf = (row: number, lastRow: number) =>
    resolveGridItemHitSlop(
      { y: rowTop(row), height },
      { minY: rowTop(0), maxY: rowTop(lastRow) },
      gap,
      edge,
    );
  return { top: slopOf(0, 2), middle: slopOf(1, 2), bottom: slopOf(2, 2), only: slopOf(0, 0) };
}

/** Android truncates a slop to whole pixels. */
function cutToPixels(slop: number, density: number): number {
  return Math.floor(slop * density) / density;
}

describe('resolveFilterOptionListSpacing', () => {
  it.each(FONT_SCALES)(
    'MA-360: at font scale %p an option in any row reaches the floor after Android cuts its slops to pixels',
    (fontScale) => {
      const height = resolveOptionHeight(fontScale);

      for (const slop of Object.values(resolveOptionSlops(fontScale))) {
        for (const density of PIXEL_DENSITIES) {
          expect(
            height + cutToPixels(slop.top, density) + cutToPixels(slop.bottom, density),
          ).toBeGreaterThanOrEqual(TouchSize.min);
        }
      }
    },
  );

  it('MA-360: at font scale 1 a tap 21 dp above or below the centre of an option in any row lands on it', () => {
    const halfHeight = resolveOptionHeight(1) / 2;

    for (const slop of Object.values(resolveOptionSlops(1))) {
      for (const density of PIXEL_DENSITIES) {
        expect(halfHeight + cutToPixels(slop.top, density)).toBeGreaterThan(21);
        expect(halfHeight + cutToPixels(slop.bottom, density)).toBeGreaterThan(21);
      }
    }
  });

  it.each(FONT_SCALES)(
    'MA-360: at font scale %p no slop leaves the list padding above or the content padding below, and two rows split their gap',
    (fontScale) => {
      const { gap, paddingTop } = resolveFilterOptionListSpacing(fontScale);
      const slops = resolveOptionSlops(fontScale);

      for (const slop of [slops.top, slops.only]) {
        expect(slop.top).toBeLessThanOrEqual(paddingTop);
      }
      for (const slop of [slops.bottom, slops.only]) {
        expect(slop.bottom).toBeLessThanOrEqual(FILTER_ACCORDION_CONTENT_PADDING_BOTTOM);
      }
      expect(slops.top.bottom + slops.middle.top).toBeCloseTo(gap.rowGap, 5);
      expect(slops.middle.bottom + slops.bottom.top).toBeCloseTo(gap.rowGap, 5);
    },
  );

  it.each([1, 2])(
    'MA-360: at font scale %p pills on one row keep their gap and rows are never closer than it',
    (fontScale) => {
      const { gap } = resolveFilterOptionListSpacing(fontScale);

      expect(gap.columnGap).toBe(FILTER_OPTION_PILL_GAP);
      expect(gap.rowGap).toBeGreaterThanOrEqual(FILTER_OPTION_PILL_GAP);
    },
  );
});

describe('filter accordion card constants', () => {
  // The literals, not the tokens: these replace `pb-3.5`, `border` and `mb-2` at the same values, so nothing the sheet draws moves.
  it('MA-236: the card keeps its 14 dp content padding, 1 dp border and 8 dp margin', () => {
    expect(FILTER_ACCORDION_CONTENT_PADDING_BOTTOM).toBe(14);
    expect(FILTER_ACCORDION_CARD_BORDER).toBe(1);
    expect(FILTER_ACCORDION_CARD_MARGIN_BOTTOM).toBe(8);
  });
});

describe('filter amount slot constants', () => {
  it('keeps the field slot at 76 and the range slot at 16', () => {
    expect(FILTER_AMOUNT_FIELD_SLOT_HEIGHT).toBe(ms(76));
    expect(FILTER_AMOUNT_ERROR_SLOT_HEIGHT).toBe(ms(16));
  });
});

describe('resolveFilterAmountSlotStyle', () => {
  it.each([1, 0.85])(
    'at font scale %s fixes both slots at their heights, as today',
    (fontScale) => {
      expect(resolveFilterAmountSlotStyle(fontScale)).toStrictEqual({
        field: { height: FILTER_AMOUNT_FIELD_SLOT_HEIGHT },
        range: { height: FILTER_AMOUNT_ERROR_SLOT_HEIGHT },
      });
    },
  );

  it('at font scale 2 floors each slot and fixes neither, so a slot grows with its message', () => {
    const { field, range } = resolveFilterAmountSlotStyle(2);

    expect(field).toStrictEqual({ minHeight: FILTER_AMOUNT_FIELD_SLOT_HEIGHT });
    expect(range).toStrictEqual({ minHeight: lineHeightFor(2 * Type.micro) });
    expect(field).not.toHaveProperty('height');
    expect(range).not.toHaveProperty('height');
  });
});

describe('resolveFilterAmountCurrencyHitSlop', () => {
  it.each([1, 2])(
    'MA-242: at font scale %p each Amount currency segment reaches the floor inside the list padding above and the gap to the Min label below',
    (fontScale) => {
      const slop = resolveFilterAmountCurrencyHitSlop(fontScale);

      expect(slop.top).toBeLessThanOrEqual(TABS_LIST_PADDING);
      expect(slop.bottom).toBeLessThanOrEqual(TABS_LIST_PADDING + FILTER_AMOUNT_TABS_MARGIN_BOTTOM);
      expect(
        resolveDrawnDefaultTriggerHeight(fontScale) + slop.top + slop.bottom,
      ).toBeGreaterThanOrEqual(TouchSize.min);
    },
  );
});

import type { ViewStyle } from 'react-native';

import {
  SELECTABLE_PILL_ADORNED_PADDING_BLOCK,
  resolveSelectablePillHeight,
} from '@/components/ui/chip.geometry';
import {
  TABS_LIST_PADDING,
  type TabsTriggerHitSlop,
  resolveDrawnDefaultTriggerHeight,
} from '@/components/ui/tabs.geometry';
import { scaledLineHeight } from '@/components/ui/text_scale.geometry';
import type { GridGap } from '@/components/ui/touch_floor.geometry';
import {
  TOUCH_SLOP_PIXEL_MARGIN,
  type TouchFloorRoom,
  Type,
  touchFloorHitSlop,
  touchFloorHitSlopWithin,
} from '@/constants/theme';
import { ms } from '@/utils/responsive';

// The filter card's `border`, `mb-2` and content `pb-3.5`, unscaled CSS px.
export const FILTER_ACCORDION_CARD_BORDER = 1;
export const FILTER_ACCORDION_CARD_MARGIN_BOTTOM = 8;
export const FILTER_ACCORDION_CONTENT_PADDING_BOTTOM = 14;

// The space between two pills on one row, unscaled CSS px (frame B1FilterSheet `.facc .pl`).
export const FILTER_OPTION_PILL_GAP = 6;

export interface FilterOptionListSpacing {
  gap: GridGap;
  paddingTop: number;
  edge: TouchFloorRoom;
}

/** Half the row gap lifts a one-line pill to the touch floor, with a second pixel margin above scale 1, where Android can draw the pill shorter than `pillHeight`; the top row's half is the list's own padding, since the trigger draws over the content above it. */
export function resolveFilterOptionListSpacing(fontScale: number): FilterOptionListSpacing {
  const pillHeight = resolveSelectablePillHeight(fontScale, SELECTABLE_PILL_ADORNED_PADDING_BLOCK);
  const nonlinearMargin = fontScale > 1 ? TOUCH_SLOP_PIXEL_MARGIN : 0;
  const rowGap = Math.max(
    FILTER_OPTION_PILL_GAP,
    2 * (touchFloorHitSlop(pillHeight).top + nonlinearMargin),
  );
  const paddingTop = rowGap / 2;
  return {
    gap: { rowGap, columnGap: FILTER_OPTION_PILL_GAP },
    paddingTop,
    edge: {
      top: paddingTop,
      bottom:
        (FILTER_ACCORDION_CONTENT_PADDING_BOTTOM +
          2 * FILTER_ACCORDION_CARD_BORDER +
          FILTER_ACCORDION_CARD_MARGIN_BOTTOM) /
        2,
    },
  };
}

// The Amount currency tabs' `mb-3`, unscaled CSS px.
export const FILTER_AMOUNT_TABS_MARGIN_BOTTOM = 12;

/** The list padding above, where the trigger draws over the content's clipped edge, and the whole gap to the Min label below. */
export function resolveFilterAmountCurrencyHitSlop(fontScale: number): TabsTriggerHitSlop {
  return touchFloorHitSlopWithin(resolveDrawnDefaultTriggerHeight(fontScale), {
    top: TABS_LIST_PADDING,
    bottom: TABS_LIST_PADDING + FILTER_AMOUNT_TABS_MARGIN_BOTTOM,
  });
}

export const FILTER_AMOUNT_FIELD_SLOT_HEIGHT = ms(76);
export const FILTER_AMOUNT_ERROR_SLOT_HEIGHT = ms(16);

/** At or below scale 1 the two slots are fixed; above it each height is a floor, so a slot is as tall as the message it holds. */
export function resolveFilterAmountSlotStyle(fontScale: number): {
  field: ViewStyle;
  range: ViewStyle;
} {
  if (fontScale <= 1) {
    return {
      field: { height: FILTER_AMOUNT_FIELD_SLOT_HEIGHT },
      range: { height: FILTER_AMOUNT_ERROR_SLOT_HEIGHT },
    };
  }
  return {
    field: { minHeight: FILTER_AMOUNT_FIELD_SLOT_HEIGHT },
    range: { minHeight: scaledLineHeight(Type.micro, fontScale) },
  };
}

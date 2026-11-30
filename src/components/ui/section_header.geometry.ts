import { scaledTextStyle } from '@/components/ui/text_scale.geometry';
import {
  type TouchFloorHitSlop,
  Type,
  lineHeightFor,
  touchFloorHitSlopWithin,
} from '@/constants/theme';

import { DETAIL_ROWS_CARD_MARGIN_TOP } from './detail_rows_card.geometry';

// SectionHeader's `mt-4` and `mb-2`, unscaled CSS px.
export const SECTION_HEADER_MARGIN_TOP = 16;
export const SECTION_HEADER_MARGIN_BOTTOM = 8;

/** A link beside a meta keeps its font scale 1 caption line as its least height, so below 1 its touch floor still fits between the header's margins. */
export const SECTION_HEADER_GROUPED_LINK_MIN_HEIGHT = lineHeightFor(Type.caption);

/** The box of a link beside a meta: its caption line, never under `SECTION_HEADER_GROUPED_LINK_MIN_HEIGHT`. */
export function sectionHeaderGroupedLinkHeight(fontScale: number): number {
  return Math.max(
    scaledTextStyle(Type.caption, fontScale).lineHeight,
    SECTION_HEADER_GROUPED_LINK_MIN_HEIGHT,
  );
}

/** Room under a header link over a `DetailRowsCard`: half the gap to the first row, or the whole gap to an alert, which takes no touch. */
export function sectionHeaderLinkRoomBelow(body: 'rows' | 'error'): number {
  const gap = SECTION_HEADER_MARGIN_BOTTOM + DETAIL_ROWS_CARD_MARGIN_TOP;
  return body === 'rows' ? gap / 2 : gap;
}

/** Above, the header's top margin: wherever the link lands, on the title's line or under it, at least that much lies between it and the card above. */
export function sectionHeaderGroupedLinkHitSlop(
  fontScale: number,
  body: 'rows' | 'error',
): TouchFloorHitSlop {
  return touchFloorHitSlopWithin(sectionHeaderGroupedLinkHeight(fontScale), {
    top: SECTION_HEADER_MARGIN_TOP,
    bottom: sectionHeaderLinkRoomBelow(body),
  });
}

import { DETAIL_ROWS_CARD_MARGIN_TOP } from './detail_rows_card.geometry';

// SectionHeader's `mt-4` and `mb-2`, unscaled CSS px.
export const SECTION_HEADER_MARGIN_TOP = 16;
export const SECTION_HEADER_MARGIN_BOTTOM = 8;

/** Room under a header link over a `DetailRowsCard`: half the gap to the first row, or the whole gap to an alert, which takes no touch. */
export function sectionHeaderLinkRoomBelow(body: 'rows' | 'error'): number {
  const gap = SECTION_HEADER_MARGIN_BOTTOM + DETAIL_ROWS_CARD_MARGIN_TOP;
  return body === 'rows' ? gap / 2 : gap;
}

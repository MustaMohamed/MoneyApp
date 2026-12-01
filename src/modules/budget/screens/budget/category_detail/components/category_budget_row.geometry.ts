import type { ViewStyle } from 'react-native';

import {
  SECTION_HEADER_MARGIN_TOP,
  sectionHeaderGroupedLinkHitSlop,
  sectionHeaderLinkRoomBelow,
} from '@/components/ui/section_header.geometry';
import { scaledTextStyle } from '@/components/ui/text_scale.geometry';
import {
  Size,
  Spacing,
  type TouchFloorHitSlop,
  Type,
  touchFloorHitSlopWithin,
} from '@/constants/theme';

// The row's `px-4 py-2.5`, unscaled CSS px, shared by the loaded row and its skeleton.
export const CATEGORY_BUDGET_ROW_STYLE: Readonly<ViewStyle> = Object.freeze({
  flexDirection: 'row',
  alignItems: 'center',
  gap: Spacing.sm,
  minHeight: Size.budgetDetailRowMinHeight,
  paddingHorizontal: 16,
  paddingVertical: 10,
});

// A1's `.rg-nest .bg-row`: a budget row opened inside the tab's category row.
export const CATEGORY_BUDGET_NESTED_ROW_STYLE: Readonly<ViewStyle> = Object.freeze({
  ...CATEGORY_BUDGET_ROW_STYLE,
  minHeight: Size.budgetNestedRowMinHeight,
  paddingVertical: 8,
  paddingLeft: 24,
  paddingRight: 16,
});

/** At count 0 the lone link has no grouped `minHeight` and the empty line below takes no touch, so it reaches the whole gap. */
export function resolveCategoryBudgetsAddHitSlop(
  fontScale: number,
  count: number,
): TouchFloorHitSlop {
  if (count > 0) return sectionHeaderGroupedLinkHitSlop(fontScale, 'rows');
  return touchFloorHitSlopWithin(scaledTextStyle(Type.caption, fontScale).lineHeight, {
    top: SECTION_HEADER_MARGIN_TOP,
    bottom: sectionHeaderLinkRoomBelow('error'),
  });
}

import { StyleSheet } from 'react-native';

import { resolveMonthPillGeometry } from '@/components/ui/month_filter.geometry';
import {
  STATUS_BADGE_XS_LABEL_FONT_SIZE,
  STATUS_BADGE_XS_PADDING_VERTICAL,
} from '@/components/ui/status_badge';
import { resolveRowStacking } from '@/components/ui/text_scale.geometry';
import { CURRENCY_CONFIG } from '@/constants/currency';
import { Currency } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import {
  Colors,
  Size,
  Spacing,
  type TouchFloorHitSlop,
  Type,
  lineHeightFor,
  touchFloorHitSlopWithin,
} from '@/constants/theme';
import { CoreTokens } from '@/constants/theme_tokens';
import { resolveBadgeColors } from '@/modules/accounts/constants/account_badge_color';
import type { BudgetCopyRowVM } from '@/modules/budget/screens/budget/budget.helpers';
import { resolveBudgetGroupRowValue } from '@/modules/budget/screens/budget/components/set_budget_sheet.helpers';
import { resolveCategoryTileColors } from '@/modules/budget/screens/budget/spending_plans.helpers';
import { sameBudgetName } from '@/modules/budget/utils/budget_name';
import { toIconName } from '@/utils/icon_name_guard';

// C3 `.bg-row.sm`: the height sum below and the sheet's row styles read these terms.
export const BUDGET_COPY_PREVIEW_ROW_PADDING_Y = Spacing.xs;
export const BUDGET_COPY_ROW_PADDING_X = Spacing.md;
export const BUDGET_COPY_PREVIEW_ROW_TITLE_FONT_SIZE = Type.bodyStrong;
export const BUDGET_COPY_PREVIEW_ROW_META_FONT_SIZE = Type.micro;
export const BUDGET_COPY_PREVIEW_ROW_META_MARGIN_TOP = Spacing.xxxs;
export const BUDGET_COPY_ROW_SEPARATOR_WIDTH = Size.hairline;
export const BUDGET_COPY_ROW_STACKED_TAG_GAP = Spacing.xxs;
export const BUDGET_COPY_PREVIEW_ROW_BORDER_WIDTH = StyleSheet.hairlineWidth;

// The source block's vertical rhythm; the two hit slops below take their room from it.
export const BUDGET_COPY_SOURCE_LABEL_GAP = Spacing.xs;
export const BUDGET_COPY_SOURCE_SELECTION_GAP = Spacing.sm;
export const BUDGET_COPY_SELECTION_CARD_GAP = Spacing.xs;
export const BUDGET_COPY_SELECTION_LINK_PADDING_Y = Spacing.xs;
export const BUDGET_COPY_SELECTION_LINK_FONT_SIZE = Type.micro;

export const BUDGET_COPY_SOURCE_HIT_SLOP: TouchFloorHitSlop = touchFloorHitSlopWithin(
  resolveMonthPillGeometry(1).height,
  { top: BUDGET_COPY_SOURCE_LABEL_GAP, bottom: BUDGET_COPY_SOURCE_SELECTION_GAP / 2 },
);

// Each side's whole room: a link needs more slop than the room holds, so the room binds.
export const BUDGET_COPY_SELECTION_HIT_SLOP: TouchFloorHitSlop = {
  top: BUDGET_COPY_SOURCE_SELECTION_GAP / 2,
  bottom: BUDGET_COPY_SELECTION_CARD_GAP,
};

// C3 `.stag.plain`, at the commitments Upcoming tag's fill share; one tone for New and Will replace.
const BUDGET_COPY_TAG_COLORS = resolveBadgeColors({
  tone: Colors.dark.text2,
  backdrop: CoreTokens.surface,
  fillShare: 0.18,
  inkShare: 1,
});

export interface BudgetCopyRowPresentation {
  caption: string;
  tag: { label: string; fill: string; foreground: string };
  tileFill: string;
  glyphColor: string;
  glyphName: string;
  amountCode: string;
}

export function resolveBudgetCopyRowPresentation(row: BudgetCopyRowVM): BudgetCopyRowPresentation {
  const group = resolveBudgetGroupRowValue(row.group);
  return {
    caption: sameBudgetName(row.name, row.categoryName)
      ? group
      : Strings.budgetCopyRowCaption(row.categoryName, group),
    tag: {
      label:
        row.status === 'new' ? Strings.budgetCopyStatusNew : Strings.budgetCopyStatusWillReplace,
      ...BUDGET_COPY_TAG_COLORS,
    },
    ...resolveCategoryTileColors(row.color),
    glyphName: toIconName(row.icon, 'tag-outline'),
    amountCode: CURRENCY_CONFIG[Currency.EGP].code,
  };
}

/** A loaded row whose name and caption each fit one line; stacked, the xs tag and its gap sit under the name. */
export function resolveBudgetCopyPreviewRowGeometry(fontScale: number): { minHeight: number } {
  const lines =
    2 * BUDGET_COPY_PREVIEW_ROW_PADDING_Y +
    fontScale *
      (lineHeightFor(BUDGET_COPY_PREVIEW_ROW_TITLE_FONT_SIZE) +
        lineHeightFor(BUDGET_COPY_PREVIEW_ROW_META_FONT_SIZE)) +
    BUDGET_COPY_PREVIEW_ROW_META_MARGIN_TOP;
  const tag =
    resolveRowStacking(fontScale) === 'stacked'
      ? fontScale * lineHeightFor(STATUS_BADGE_XS_LABEL_FONT_SIZE) +
        2 * STATUS_BADGE_XS_PADDING_VERTICAL +
        BUDGET_COPY_ROW_STACKED_TAG_GAP
      : 0;
  return { minHeight: Math.max(Size.budgetCopyPreviewRowHeight, lines + tag) };
}

export interface BudgetCopySourceRowLayout {
  row: { flexDirection: 'row' | 'column'; alignItems: 'center' | 'stretch' };
  filter: { flex: 1 } | undefined;
}

/** Above scale 1 the target month drops under the pill, which then carries no `flex`: in a column it would size the pill from the column. */
export function resolveBudgetCopySourceRowLayout(fontScale: number): BudgetCopySourceRowLayout {
  return fontScale <= 1
    ? { row: { flexDirection: 'row', alignItems: 'center' }, filter: { flex: 1 } }
    : { row: { flexDirection: 'column', alignItems: 'stretch' }, filter: undefined };
}

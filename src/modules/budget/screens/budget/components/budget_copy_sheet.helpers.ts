import { resolveMonthPillGeometry } from '@/components/ui/month_filter.geometry';
import {
  STATUS_BADGE_XS_LABEL_FONT_SIZE,
  STATUS_BADGE_XS_PADDING_VERTICAL,
} from '@/components/ui/status_badge';
import {
  resolveRowStacking,
  scaledFontSize,
  scaledLineHeight,
} from '@/components/ui/text_scale.geometry';
import { Currency } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import {
  Colors,
  Size,
  Spacing,
  type TouchFloorHitSlop,
  Type,
  lineHeightFor,
  touchFloorHitSlop,
  touchFloorHitSlopWithin,
} from '@/constants/theme';
import { CoreTokens } from '@/constants/theme_tokens';
import { resolveBadgeColors } from '@/modules/accounts/constants/account_badge_color';
import type { BudgetCopyRowVM } from '@/modules/budget/screens/budget/budget.helpers';
import { resolveBudgetGroupRowValue } from '@/modules/budget/screens/budget/components/set_budget_sheet.helpers';
import { resolveCategoryTileColors } from '@/modules/budget/screens/budget/spending_plans.helpers';
import { sameBudgetName } from '@/modules/budget/utils/budget_name';
import { formatCurrencyParts } from '@/utils/format_amount';
import { toIconName } from '@/utils/icon_name_guard';

// C3 `.bg-row.sm`: the height sum below and the sheet's row styles read these terms.
export const BUDGET_COPY_PREVIEW_ROW_PADDING_Y = Spacing.xs;
export const BUDGET_COPY_ROW_PADDING_X = Spacing.md;
export const BUDGET_COPY_PREVIEW_ROW_TITLE_FONT_SIZE = Type.bodyStrong;
export const BUDGET_COPY_PREVIEW_ROW_META_FONT_SIZE = Type.micro;
export const BUDGET_COPY_PREVIEW_ROW_META_MARGIN_TOP = Spacing.xxxs;
export const BUDGET_COPY_ROW_SEPARATOR_WIDTH = Size.hairline;
export const BUDGET_COPY_ROW_STACKED_TAG_GAP = Spacing.xxs;

export const BUDGET_COPY_SOURCE_LABEL_GAP = Spacing.xs;
export const BUDGET_COPY_SELECTION_LINK_PADDING_Y = Spacing.xs;
export const BUDGET_COPY_SELECTION_LINK_FONT_SIZE = Type.micro;
export const BUDGET_COPY_SELECTION_LINK_HEIGHT =
  2 * BUDGET_COPY_SELECTION_LINK_PADDING_Y + lineHeightFor(BUDGET_COPY_SELECTION_LINK_FONT_SIZE);

// C3's gaps around the selection line grow when a link's floor slop needs more room; the pill above takes half the upper gap.
const SELECTION_LINK_FLOOR_SLOP = touchFloorHitSlop(BUDGET_COPY_SELECTION_LINK_HEIGHT).top;
export const BUDGET_COPY_SOURCE_SELECTION_GAP = Math.max(Spacing.sm, 2 * SELECTION_LINK_FLOOR_SLOP);
export const BUDGET_COPY_SELECTION_CARD_GAP = Math.max(Spacing.xs, SELECTION_LINK_FLOOR_SLOP);

export const BUDGET_COPY_SOURCE_HIT_SLOP: TouchFloorHitSlop = touchFloorHitSlopWithin(
  resolveMonthPillGeometry(1).height,
  { top: BUDGET_COPY_SOURCE_LABEL_GAP, bottom: BUDGET_COPY_SOURCE_SELECTION_GAP / 2 },
);

export const BUDGET_COPY_SELECTION_HIT_SLOP: TouchFloorHitSlop = touchFloorHitSlopWithin(
  BUDGET_COPY_SELECTION_LINK_HEIGHT,
  { top: BUDGET_COPY_SOURCE_SELECTION_GAP / 2, bottom: BUDGET_COPY_SELECTION_CARD_GAP },
);

// C3 `.stag.plain`, at the commitments Upcoming tag's fill share; one tone for New and Will replace.
const BUDGET_COPY_TAG_COLORS = resolveBadgeColors({
  tone: Colors.dark.text2,
  backdrop: CoreTokens.surface,
  fillShare: 0.18,
  inkShare: 1,
});

export interface BudgetCopyRowFace {
  tileFill: string;
  glyphColor: string;
  glyphName: ReturnType<typeof toIconName>;
  amountText: string;
  amountCode: string;
}

export interface BudgetCopyRowPresentation extends BudgetCopyRowFace {
  caption: string;
  tag: { label: string; fill: string; foreground: string };
}

/** The tile, glyph and amount a copy row draws; the empty-month preview draws the same. */
export function resolveBudgetCopyRowFace(
  row: Pick<BudgetCopyRowVM, 'amount' | 'color' | 'icon'>,
): BudgetCopyRowFace {
  const amount = formatCurrencyParts(row.amount, Currency.EGP);
  return {
    ...resolveCategoryTileColors(row.color),
    glyphName: toIconName(row.icon, 'tag-outline'),
    amountText: amount.value,
    amountCode: amount.code,
  };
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
    ...resolveBudgetCopyRowFace(row),
  };
}

/** The name and caption sizes for `allowFontScaling={false}`, so a capped line's `…` stays whole above scale 1 (ADR 2026-09-27-transactions-search-tally §7). */
export function resolveBudgetCopyRowTextSizes(fontScale: number): { title: number; meta: number } {
  return {
    title: scaledFontSize(BUDGET_COPY_PREVIEW_ROW_TITLE_FONT_SIZE, fontScale),
    meta: scaledFontSize(BUDGET_COPY_PREVIEW_ROW_META_FONT_SIZE, fontScale),
  };
}

/** A loaded row whose name and caption each fit one line; stacked, the xs tag and its gap sit under the name. */
export function resolveBudgetCopyPreviewRowGeometry(fontScale: number): { minHeight: number } {
  const lines =
    2 * BUDGET_COPY_PREVIEW_ROW_PADDING_Y +
    scaledLineHeight(BUDGET_COPY_PREVIEW_ROW_TITLE_FONT_SIZE, fontScale) +
    scaledLineHeight(BUDGET_COPY_PREVIEW_ROW_META_FONT_SIZE, fontScale) +
    BUDGET_COPY_PREVIEW_ROW_META_MARGIN_TOP;
  const tag =
    resolveRowStacking(fontScale) === 'stacked'
      ? fontScale * lineHeightFor(STATUS_BADGE_XS_LABEL_FONT_SIZE) +
        2 * STATUS_BADGE_XS_PADDING_VERTICAL +
        BUDGET_COPY_ROW_STACKED_TAG_GAP
      : 0;
  return { minHeight: Math.max(Size.budgetCopyPreviewRowHeight, lines + tag) };
}

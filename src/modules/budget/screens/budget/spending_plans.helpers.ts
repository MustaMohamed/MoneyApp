import type { DetailHeroBadge, DetailHeroModel, DetailHeroText } from '@/components/ui/detail_hero';
import { DETAIL_HERO_BADGE_COLORS } from '@/components/ui/hero_gradient_badge';
import { CURRENCY_CONFIG } from '@/constants/currency';
import { CategoryType, Currency } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import { Colors } from '@/constants/theme';
import { CoreTokens } from '@/constants/theme_tokens';
import { mixHex } from '@/modules/accounts/constants/account_badge_color';
import {
  contrastRatio,
  NON_TEXT_MIN_CONTRAST_RATIO,
} from '@/modules/accounts/constants/account_palette';
import { stepTowardText } from '@/modules/accounts/constants/account_tile_color';
import { normalizeNegativeZero } from '@/modules/accounts/domain/account_aggregation';
import { monthRange } from '@/modules/budget/database/spending_plans';
import type {
  SpendingPlanCategory,
  SpendingPlanWithCategories,
} from '@/modules/budget/entities/budget.entity';
import { formatPlanDailyAmount } from '@/modules/budget/screens/budget/spending_plan_sheet/spending_plan_sheet.helpers';
import {
  computePlanTiming,
  derivePlanStatus,
} from '@/modules/budget/screens/budget/spending_plan_timing.helpers';
import type {
  AllocationHelperVM,
  SpendingPlanAllocationRowVM,
  SpendingPlanCardChipVM,
  SpendingPlanCardVM,
  SpendingPlanCategoryChipVM,
  SpendingPlanDetailCategoryVM,
  SpendingPlanDetailLimitRowVM,
  SpendingPlanDetailUnlimitedRowVM,
  SpendingPlanDetailVM,
  SpendingPlanRowVM,
  SpendingPlanStatus,
  SpendingPlanTimingVM,
} from '@/modules/budget/screens/budget/spending_plans.types';
import {
  BUDGET_LIMIT_TAGS,
  budgetHeroBar,
  budgetHeroFigure,
  budgetLimitTag,
  budgetStatusHeroTag,
  heroStatusTag,
  type BudgetLimitTag,
} from '@/modules/budget/utils/budget_hero';
import { rankedBy } from '@/modules/budget/utils/budget_row_order';
import { BUDGET_WARNING_PERCENT, budgetBandColor } from '@/modules/budget/utils/budget_summary';
import type { Category } from '@/modules/categories/entities/category.entity';
import {
  formatAmount,
  formatCurrencyAmount,
  formatDisplayAmountParts,
} from '@/utils/format_amount';
import {
  formatDateTileParts,
  formatDayMonthRange,
  formatWeekdayDateRange,
} from '@/utils/format_date';
import {
  compareToPercent,
  exceedsToCent,
  ratioHeldAtTie,
  snapToZero,
  sumAllocations,
  wholePercent,
  wholePercentGap,
  wholePercentOf,
} from '@/utils/money';

import { remainingLabel } from './budget.helpers';

export type {
  AllocationHelperVM,
  SpendingPlanAllocationRowVM,
  SpendingPlanCardChipVM,
  SpendingPlanCardVM,
  SpendingPlanCategoryChipVM,
  SpendingPlanDetailCategoryRowVM,
  SpendingPlanDetailCategoryVM,
  SpendingPlanDetailVM,
  SpendingPlanLifecycle,
  SpendingPlanRowVM,
  SpendingPlansSummaryVM,
  SpendingPlanStatus,
  SpendingPlanTimingVM,
} from '@/modules/budget/screens/budget/spending_plans.types';

export { computePlanTiming } from '@/modules/budget/screens/budget/spending_plan_timing.helpers';

const PLAN_ROW_TAGS: Record<SpendingPlanStatus, BudgetLimitTag> = {
  upcoming: budgetLimitTag(Strings.budgetPlansStatusUpcoming, 'upcoming'),
  onTrack: budgetLimitTag(Strings.budgetPlansStatusOnTrack, 'onTrack'),
  watch: budgetLimitTag(Strings.budgetPlansStatusWatch, 'watch'),
  over: budgetLimitTag(Strings.budgetPlansStatusOver, 'over'),
};

const PLAN_WITHIN_LIMIT_ROW_TAG = budgetLimitTag(Strings.budgetPlansHeroWithinLimit, 'onTrack');

const PLAN_AMOUNT_META: Record<SpendingPlanTimingVM['lifecycle'], string> = {
  upcoming: Strings.budgetPlansPlannedMeta,
  active: Strings.budgetPlansSpentStatus,
  completed: Strings.budgetPlansActualMeta,
};

type LimitedCategory = SpendingPlanDetailCategoryVM &
  Record<'allocatedAmount' | 'left' | 'pct', number>;

// D2 `.cat-tile`: the category colour at alpha 0x26 over the card surface.
const CATEGORY_TILE_FILL_SHARE = 0x26 / 255;

// `bg-default/40` as it paints on the card surface.
const CARD_CHIP_FILL = mixHex(Colors.dark.surfaceEl, CoreTokens.surface, 0.4);
const CARD_CHIPS_MAX = 3;

/** `color` is a `#RRGGBB`; the glyph steps toward the text colour until it clears 3:1 on `fill`. */
function glyphColorOn(color: string, fill: string): string {
  return stepTowardText(color, (c) => contrastRatio(c, fill) >= NON_TEXT_MIN_CONTRAST_RATIO);
}

export function resolveCategoryTileColors(color: string): { tileFill: string; glyphColor: string } {
  const tileFill = mixHex(color, CoreTokens.surface, CATEGORY_TILE_FILL_SHARE);
  return { tileFill, glyphColor: glyphColorOn(color, tileFill) };
}

function planHeroTag(status: Exclude<SpendingPlanStatus, 'upcoming'>): DetailHeroBadge {
  return budgetStatusHeroTag(PLAN_ROW_TAGS[status].label, status);
}

const PLAN_HERO_TAGS: Record<SpendingPlanStatus, DetailHeroBadge> = {
  upcoming: heroStatusTag(Strings.budgetPlansStatusUpcoming, 'calendar-outline', Colors.dark.text2),
  onTrack: planHeroTag('onTrack'),
  watch: planHeroTag('watch'),
  over: planHeroTag('over'),
};

const PLAN_WITHIN_LIMIT_HERO_TAG = budgetStatusHeroTag(
  Strings.budgetPlansHeroWithinLimit,
  'onTrack',
);

const compareLimitRows = rankedBy((row: LimitedCategory) => [
  row.allocatedAmount,
  row.spent,
  row.categoryName,
  row.categoryId,
]);

function planLifecycleLabel(timing: SpendingPlanTimingVM): string {
  if (timing.lifecycle === 'upcoming') {
    return timing.daysValue === 1
      ? Strings.budgetPlansStartsTomorrow
      : Strings.budgetPlansStartsInDays(timing.daysValue);
  }
  if (timing.lifecycle === 'completed') {
    return timing.daysValue === 1
      ? Strings.budgetPlansEndedYesterday
      : Strings.budgetPlansEndedDaysAgo(timing.daysValue);
  }
  if (timing.daysValue === 0) return Strings.budgetPlansEndsToday;
  if (timing.daysValue === 1) return Strings.budgetPlansEndsTomorrow;
  return Strings.budgetPlansDaysLeft(timing.daysValue);
}

function planHeroPaceLine(pacePoints: number, timing: SpendingPlanTimingVM): DetailHeroText {
  const timingLabel = planLifecycleLabel(timing);
  if (pacePoints === 0) return Strings.budgetPlansHeroOnPace(timingLabel);
  return pacePoints > 0
    ? Strings.budgetPlansHeroPaceAhead(pacePoints, timingLabel)
    : Strings.budgetPlansHeroPaceUnder(Math.abs(pacePoints), timingLabel);
}

function buildSpendingPlanHero({
  name,
  startDate,
  endDate,
  totalAmount,
  spent,
  left,
  isOver,
  status,
  today,
  usedPercentage,
  pacePoints,
  timing,
  allocatedTotal,
  flexible,
}: {
  name: string;
  startDate: string;
  endDate: string;
  totalAmount: number;
  spent: number;
  left: number;
  isOver: boolean;
  status: SpendingPlanStatus;
  today: string;
  usedPercentage: number;
  pacePoints: number;
  timing: SpendingPlanTimingVM;
  allocatedTotal: number;
  flexible: number;
}): DetailHeroModel {
  const shared = {
    title: name,
    tileDate: { ...formatDateTileParts(startDate), ink: Colors.shared.midnightBlue },
    tileColor: Colors.dark.gold,
    badgeLabel: formatWeekdayDateRange(startDate, endDate, today),
    badgeIcon: 'calendar-outline',
    badgeFill: DETAIL_HERO_BADGE_COLORS.fill,
    badgeForeground: DETAIL_HERO_BADGE_COLORS.foreground,
    amountCode: CURRENCY_CONFIG[Currency.EGP].code,
    figures: [
      { label: Strings.budgetPlansDetailAssigned, value: formatAmount(allocatedTotal) },
      { label: Strings.budgetPlansDetailFlexible, value: formatAmount(flexible) },
      { label: Strings.budgetPlansSummarySpent, value: formatAmount(spent) },
    ],
  } satisfies Partial<DetailHeroModel>;
  const balance = {
    overline: isOver
      ? Strings.budgetPlansHeroOverBy
      : Strings.budgetPlansHeroLeftOf(formatDisplayAmountParts(totalAmount, Currency.EGP).text),
    ...budgetHeroFigure(remainingLabel(left).magnitude, isOver),
  };
  switch (timing.lifecycle) {
    case 'upcoming':
      return {
        ...shared,
        tag: PLAN_HERO_TAGS.upcoming,
        overline: Strings.budgetPlansHeroPlanned,
        ...budgetHeroFigure(totalAmount, false),
        bar: { share: 0, color: Colors.dark.text2 },
        caption: Strings.budgetPlansHeroUpcomingLine(timing.totalDays, planLifecycleLabel(timing)),
        captionEnd: Strings.budgetPlansHeroPerDay(
          formatPlanDailyAmount(totalAmount, timing.totalDays),
        ),
      };
    case 'completed':
      return {
        ...shared,
        ...balance,
        tag: isOver ? PLAN_HERO_TAGS.over : PLAN_WITHIN_LIMIT_HERO_TAG,
        bar: budgetHeroBar(spent, totalAmount, isOver),
        caption: Strings.budgetPlansHeroEndedUsedLine(usedPercentage, timing.totalDays),
        captionEnd:
          timing.daysValue === 1
            ? Strings.budgetPlansHeroEndedYesterday
            : Strings.budgetPlansHeroEndedDaysAgo(timing.daysValue),
      };
    case 'active':
      return {
        ...shared,
        ...balance,
        tag: PLAN_HERO_TAGS[status],
        bar: {
          ...budgetHeroBar(spent, totalAmount, isOver),
          tickShare: timing.elapsedDays / timing.totalDays,
        },
        caption: Strings.budgetPlansHeroUsedLine(
          usedPercentage,
          timing.elapsedDays,
          timing.totalDays,
        ),
        captionEnd: planHeroPaceLine(pacePoints, timing),
      };
    default: {
      const unreachable: never = timing.lifecycle;
      throw new Error(`Unknown plan lifecycle: ${String(unreachable)}`);
    }
  }
}

/** Over is decided once, to the cent; an allocation of 0 has ratio 1 when over, else 0. */
function allocationRatio(spent: number, allocated: number): { isOver: boolean; pct: number } {
  const isOver = exceedsToCent(spent, allocated);
  if (allocated > 0) return { isOver, pct: ratioHeldAtTie(spent, allocated) };
  return { isOver, pct: isOver ? 1 : 0 };
}

function buildSpendingPlanCard({
  name,
  startDate,
  endDate,
  today,
  totalAmount,
  spent,
  left,
  elapsedPercentage,
  isOver,
  timing,
  status,
  chips,
}: {
  name: string;
  startDate: string;
  endDate: string;
  today: string;
  totalAmount: number;
  spent: number;
  left: number;
  elapsedPercentage: number;
  isOver: boolean;
  timing: SpendingPlanTimingVM;
  status: SpendingPlanStatus;
  chips: SpendingPlanCardChipVM[];
}): SpendingPlanCardVM {
  const upcoming = timing.lifecycle === 'upcoming';
  const active = timing.lifecycle === 'active';
  const dimmed = timing.lifecycle === 'completed';
  const tag = dimmed && !isOver ? PLAN_WITHIN_LIMIT_ROW_TAG : PLAN_ROW_TAGS[status];
  const tileTag = active ? PLAN_ROW_TAGS.watch : PLAN_ROW_TAGS.upcoming;
  const totalLabel = formatAmount(totalAmount);
  const balanceLabel = formatAmount(remainingLabel(left).magnitude);
  const overOrLeft = isOver
    ? Strings.budgetPlansOverTotal(balanceLabel, totalLabel)
    : Strings.budgetPlansLeftOfTotal(balanceLabel, totalLabel);
  const caption = Strings.budgetPlansDateWithLifecycle(
    upcoming ? formatDayMonthRange(startDate, endDate, today) : overOrLeft,
    planLifecycleLabel(timing),
  );
  const amountLabel = upcoming ? totalLabel : formatAmount(spent);
  const amountCode = CURRENCY_CONFIG[Currency.EGP].code;
  const amountMeta = PLAN_AMOUNT_META[timing.lifecycle];

  return {
    accessibilityLabel: Strings.budgetPlansDetailCategoryA11y(
      name,
      caption,
      Strings.budgetPlansDetailBalance(
        amountLabel,
        Strings.budgetPlansCardBalanceMeta(amountCode, amountMeta),
      ),
      tag.label,
    ),
    dateTile: { ...formatDateTileParts(startDate), fill: tileTag.fill, ink: tileTag.foreground },
    tag,
    caption,
    ...(upcoming
      ? {}
      : {
          bar: {
            ...budgetHeroBar(spent, totalAmount, isOver),
            ...(active ? { tickPercentage: elapsedPercentage } : {}),
          },
        }),
    amountLabel,
    amountCode,
    amountMeta,
    amountMetaColor: isOver && !upcoming ? Colors.dark.negative : Colors.dark.text2,
    dimmed,
    chips,
  };
}

function buildUnlimitedRow(row: SpendingPlanDetailCategoryVM): SpendingPlanDetailUnlimitedRowVM {
  const spentLabel = formatAmount(row.spent);
  return {
    kind: 'unallocated',
    categoryId: row.categoryId,
    categoryName: row.categoryName,
    icon: row.icon,
    amountLabel: spentLabel,
    amountCode: CURRENCY_CONFIG[Currency.EGP].code,
    supportingLabel: Strings.budgetPlansDetailNoCategoryLimit,
    balanceLabel: Strings.budgetPlansSpentStatus,
    balanceColor: Colors.dark.text2,
    ...resolveCategoryTileColors(row.color),
    accessibilityLabel: Strings.budgetPlansDetailUnallocatedA11y(row.categoryName, spentLabel),
  };
}

const compareUnlimitedRows = rankedBy((row: SpendingPlanDetailCategoryVM) => [
  row.spent,
  0,
  row.categoryName,
  row.categoryId,
]);

function buildFlexibleCard(
  flexible: number,
  unlimited: SpendingPlanDetailCategoryVM[],
  lifecycle: SpendingPlanTimingVM['lifecycle'],
): SpendingPlanDetailVM['flexibleCard'] {
  if (unlimited.length === 0 && flexible <= 0) return undefined;
  const rows = [...unlimited].sort(compareUnlimitedRows).map(buildUnlimitedRow);
  const card = { amountLabel: formatCurrencyAmount(flexible, Currency.EGP), rows };
  if (lifecycle === 'upcoming' && unlimited.length > 0) return card;
  const unlimitedSpent = unlimited.reduce((total, row) => total + row.spent, 0);
  const over = exceedsToCent(unlimitedSpent, flexible);
  return {
    ...card,
    footer: {
      label: over ? Strings.budgetPlansDetailFlexibleOver : Strings.budgetPlansDetailFlexibleLeft,
      amountLabel: formatAmount(remainingLabel(flexible - unlimitedSpent).magnitude),
      amountColor: over ? Colors.dark.negative : CoreTokens.text1,
    },
  };
}

function buildDetailCategoryRow(
  row: LimitedCategory,
  active: boolean,
): SpendingPlanDetailLimitRowVM {
  const supportingLabel = Strings.budgetPlansDetailLimitSpentOf(
    formatAmount(row.spent),
    formatAmount(row.allocatedAmount),
  );
  const balance = remainingLabel(row.left);
  const amountLabel = formatAmount(balance.magnitude);
  const balanceLabel =
    balance.label === 'over' ? Strings.budgetPlansOverStatus : Strings.budgetPlansLeftStatus;
  const tag = row.isOver
    ? BUDGET_LIMIT_TAGS.over
    : row.isWarning && active
      ? BUDGET_LIMIT_TAGS.watch
      : undefined;
  return {
    kind: 'allocated',
    categoryId: row.categoryId,
    categoryName: row.categoryName,
    icon: row.icon,
    pct: row.pct,
    amountLabel,
    amountCode: CURRENCY_CONFIG[Currency.EGP].code,
    supportingLabel,
    balanceLabel,
    balanceColor: row.isOver ? Colors.dark.negative : Colors.dark.text2,
    progressColor: row.isOver
      ? Colors.dark.budgetOver
      : budgetBandColor(row.spent, row.allocatedAmount),
    ...resolveCategoryTileColors(row.color),
    ...(tag === undefined ? {} : { tag }),
    accessibilityLabel: Strings.budgetPlansDetailCategoryA11y(
      row.categoryName,
      supportingLabel,
      Strings.budgetPlansDetailBalance(amountLabel, balanceLabel),
      tag?.label,
    ),
  };
}

const hasLimit = (row: SpendingPlanDetailCategoryVM): row is LimitedCategory =>
  row.allocatedAmount !== undefined && row.left !== undefined && row.pct !== undefined;

function buildSpendingPlanDetail({
  hero,
  card,
  timing,
  allocatedTotal,
  flexible,
  detailCategoryRows,
}: {
  hero: DetailHeroModel;
  card: SpendingPlanCardVM;
  timing: SpendingPlanTimingVM;
  allocatedTotal: number;
  flexible: number;
  detailCategoryRows: SpendingPlanDetailCategoryVM[];
}): SpendingPlanDetailVM {
  const limitRows = detailCategoryRows
    .filter(hasLimit)
    .sort(compareLimitRows)
    .map((row) => buildDetailCategoryRow(row, timing.lifecycle === 'active'));
  const flexibleCard = buildFlexibleCard(
    flexible,
    detailCategoryRows.filter((row) => !hasLimit(row)),
    timing.lifecycle,
  );

  return {
    hero,
    ...(limitRows.length === 0
      ? {}
      : {
          limitsCard: {
            assignedLabel: Strings.budgetPlansDetailLimitsAssigned(formatAmount(allocatedTotal)),
            ...(card.bar?.tickPercentage !== undefined
              ? { tickPercentage: card.bar.tickPercentage }
              : {}),
            rows: limitRows,
          },
        }),
    ...(flexibleCard === undefined ? {} : { flexibleCard }),
  };
}

export function planIntersectsMonth(
  plan: Pick<SpendingPlanWithCategories, 'start_date' | 'end_date'>,
  yearMonth: string,
): boolean {
  const range = monthRange(yearMonth);
  return plan.start_date < range.endExclusive && plan.end_date >= range.start;
}

/** Takes plain amounts, not a per-category record, so a deselected category cannot count. */
export function computeAllocationHelper(
  totalAmount: number | undefined,
  amounts: readonly (number | undefined)[],
): AllocationHelperVM {
  const { allocated, buffer, isOver, hasCents } = sumAllocations(amounts, totalAmount);
  return {
    allocated,
    // Normalise here: the formatter leaves an exact -0 on screen rather than laundering it.
    buffer: buffer === undefined ? undefined : normalizeNegativeZero(buffer),
    isOver,
    hasCents,
  };
}

export function buildSpendingPlanCardChips({
  allocationRows,
  categoryChips,
}: {
  allocationRows: SpendingPlanAllocationRowVM[];
  categoryChips: SpendingPlanCategoryChipVM[];
}): SpendingPlanCardChipVM[] {
  const limitedIds = new Set(allocationRows.map((allocation) => allocation.categoryId));
  const ordered = [
    ...allocationRows.map((row) => ({ ...row, id: row.categoryId, name: row.categoryName })),
    ...categoryChips.filter((category) => !limitedIds.has(category.id)),
  ];
  const shown = ordered.length > CARD_CHIPS_MAX ? ordered.slice(0, CARD_CHIPS_MAX - 1) : ordered;
  const hiddenCount = ordered.length - shown.length;
  const chips: SpendingPlanCardChipVM[] = shown.map(({ id, name, icon, color }) => ({
    id,
    label: name,
    accessibilityLabel: name,
    glyph: { icon, color: glyphColorOn(color, CARD_CHIP_FILL) },
  }));
  if (hiddenCount > 0) {
    chips.push({
      id: 'more',
      label: Strings.budgetPlanMoreCategoriesCount(hiddenCount),
      accessibilityLabel: Strings.budgetPlansMoreCategoriesA11y(hiddenCount),
    });
  }
  return chips;
}

export function buildSpendingPlanRows({
  plans,
  categories,
  spendByPlanId,
  selectedMonth,
  today,
}: {
  plans: SpendingPlanWithCategories[];
  categories: Category[];
  spendByPlanId: Record<string, Record<string, number>>;
  selectedMonth: string;
  today: string;
}): SpendingPlanRowVM[] {
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  return plans
    .filter((plan) => planIntersectsMonth(plan, selectedMonth))
    .map((plan): SpendingPlanRowVM => {
      const spend = spendByPlanId[plan.id] ?? {};
      const categoryChips = plan.categories
        .map((row) => categoryById.get(row.category_id))
        .filter(
          (category): category is Category =>
            category !== undefined && category.type === CategoryType.Expense,
        )
        .map((category) => ({
          id: category.id,
          name: category.name,
          icon: category.icon,
          color: category.color,
          spent: spend[category.id] ?? 0,
        }));
      const spent = plan.categories.reduce(
        (total, row) => total + (spend[row.category_id] ?? 0),
        0,
      );
      const allocationRows = plan.categories
        // Type predicate, not a bare filter: `?? 0` below is then unreachable, not load-bearing.
        .filter(
          (row): row is SpendingPlanCategory & { allocated_amount: number } =>
            row.allocated_amount !== null,
        )
        .map((row) => {
          const category = categoryById.get(row.category_id);
          const allocatedAmount = row.allocated_amount;
          const categorySpent = spend[row.category_id] ?? 0;
          const { isOver, pct } = allocationRatio(categorySpent, allocatedAmount);
          return {
            categoryId: row.category_id,
            categoryName: category?.name ?? row.category_id,
            icon: category?.icon ?? 'tag',
            color: category?.color ?? Colors.dark.text1,
            allocatedAmount,
            spent: categorySpent,
            left: allocatedAmount - categorySpent,
            pct,
            isOver,
          };
        });
      const allocatedTotal = plan.categories.reduce(
        (total, row) => total + (row.allocated_amount ?? 0),
        0,
      );
      const detailCategoryRows: SpendingPlanDetailCategoryVM[] = plan.categories.map((row) => {
        const category = categoryById.get(row.category_id);
        const categorySpent = spend[row.category_id] ?? 0;
        const shared = {
          categoryId: row.category_id,
          categoryName: category?.name ?? row.category_id,
          icon: category?.icon ?? 'tag',
          color: category?.color ?? Colors.dark.text1,
          spent: categorySpent,
        };

        if (row.allocated_amount === null) {
          return { ...shared, isOver: false, isWarning: false };
        }

        const { isOver, pct } = allocationRatio(categorySpent, row.allocated_amount);
        return {
          ...shared,
          allocatedAmount: row.allocated_amount,
          left: row.allocated_amount - categorySpent,
          pct,
          isOver,
          isWarning:
            !isOver &&
            compareToPercent(categorySpent, row.allocated_amount, BUDGET_WARNING_PERCENT) >= 0,
        };
      });
      const allocatedDetailRows = detailCategoryRows.filter(
        (row): row is SpendingPlanDetailCategoryVM & { allocatedAmount: number; pct: number } =>
          row.allocatedAmount !== undefined && row.pct !== undefined,
      );
      const left = plan.total_amount - spent;
      const pct = plan.total_amount > 0 ? spent / plan.total_amount : 0;
      const isOver = exceedsToCent(spent, plan.total_amount);
      const timing = computePlanTiming(plan.start_date, plan.end_date, today);
      const usedPercentage = wholePercent(spent, plan.total_amount);
      const elapsedPercentage = Math.min(
        Math.max(wholePercentOf(timing.elapsedDays, timing.totalDays), 0),
        100,
      );
      const pacePoints = wholePercentGap({
        part: spent,
        whole: plan.total_amount,
        elapsed: timing.elapsedDays,
        span: timing.totalDays,
      });
      const status = derivePlanStatus({
        lifecycle: timing.lifecycle,
        isOver,
        spent,
        totalAmount: plan.total_amount,
        elapsedDays: timing.elapsedDays,
        totalDays: timing.totalDays,
        hasCategoryPressure: allocatedDetailRows.some((row) => row.isOver || row.isWarning),
      });
      const buffer = snapToZero(plan.total_amount - allocatedTotal);
      const flexible = Math.max(buffer, 0);
      const card = buildSpendingPlanCard({
        name: plan.name,
        startDate: plan.start_date,
        endDate: plan.end_date,
        today,
        totalAmount: plan.total_amount,
        spent,
        left,
        elapsedPercentage,
        isOver,
        timing,
        status,
        chips: buildSpendingPlanCardChips({ allocationRows, categoryChips }),
      });
      const hero = buildSpendingPlanHero({
        name: plan.name,
        startDate: plan.start_date,
        endDate: plan.end_date,
        totalAmount: plan.total_amount,
        spent,
        left,
        isOver,
        status,
        today,
        usedPercentage,
        pacePoints,
        timing,
        allocatedTotal,
        flexible,
      });
      const detail = buildSpendingPlanDetail({
        hero,
        card,
        timing,
        allocatedTotal,
        flexible,
        detailCategoryRows,
      });
      return {
        id: plan.id,
        name: plan.name,
        startDate: plan.start_date,
        endDate: plan.end_date,
        totalAmount: plan.total_amount,
        spent,
        left,
        pct,
        isOver,
        categoryCount: plan.categories.length,
        categoryChips,
        allocationRows,
        allocatedTotal,
        buffer,
        timing,
        status,
        detailCategoryRows,
        card,
        detail,
      };
    });
}

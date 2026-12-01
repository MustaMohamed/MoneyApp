import type { ListHeroCounterModel, ListHeroModel } from '@/components/ui/list_hero';
import { CURRENCY_CONFIG } from '@/constants/currency';
import { type BudgetGroup, CategoryType, Currency } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import { Colors } from '@/constants/theme';
import type { Budget, BudgetMonthGroupMap } from '@/modules/budget/entities/budget.entity';
import type {
  BudgetCategoriesSummaryVM,
  BudgetHealth,
  BudgetTabHeroVM,
  CategoryBudgetRowVM,
  NamedBudgetVM,
} from '@/modules/budget/screens/budget/budget_categories.types';
import { budgetHeroBar, budgetHeroFigure } from '@/modules/budget/utils/budget_hero';
import { sameBudgetName } from '@/modules/budget/utils/budget_name';
import { BUDGET_WARNING_PERCENT, budgetBandColor } from '@/modules/budget/utils/budget_summary';
import type { Category } from '@/modules/categories/entities/category.entity';
import { formatAmount } from '@/utils/format_amount';
import {
  compareToPercent,
  exceedsToCent,
  ratioHeldAtTie,
  snapToZero,
  wholePercent,
  wholePercentOf,
} from '@/utils/money';
import { daysLeftInMonth, fullMonthName, lastDayOfMonth, shortMonthName } from '@/utils/year_month';

export type BudgetStatus = 'under' | 'warning' | 'over';

export interface MonthResultVM {
  yearMonth: string;
  limit: number;
  spent: number;
  delta: number;
  status: BudgetStatus;
  isProvisional: boolean;
  lifecycle: 'completed' | 'provisional' | 'planned';
}

export function resolveMonthLifecycle(
  yearMonth: string,
  currentMonth: string,
): MonthResultVM['lifecycle'] {
  if (yearMonth < currentMonth) return 'completed';
  return yearMonth === currentMonth ? 'provisional' : 'planned';
}

export interface UnbudgetedMonthResultVM {
  yearMonth: string;
  spent: number;
  isProvisional: boolean;
  lifecycle: MonthResultVM['lifecycle'];
  limit: undefined;
  delta: undefined;
  status: undefined;
}

export type CategoryMonthVM = MonthResultVM | UnbudgetedMonthResultVM;

export const MONTHLY_RESULT_BAR_COUNT = 6;

export interface CategoryHistoryVM {
  /** `delta` and `spent` are snapped by `computeCategoryHistory`; a `MonthResultVM` from any other source is raw. */
  results: CategoryMonthVM[];
  avgPerMonth: number;
  monthsUnder: number;
  monthsTotal: number;
  monthsCompleted: number;
  netBanked: number;
}

export type BudgetCopyStatus = 'new' | 'will-replace';

export interface BudgetCopyRowVM {
  id: string;
  categoryId: string;
  categoryName: string;
  name: string;
  icon: string;
  color: string;
  amount: number;
  status: BudgetCopyStatus;
  group: BudgetGroup | undefined;
}

export type BudgetPresentation = 'coldLoading' | 'coldError' | 'content' | 'contentWithError';

export function resolveBudgetPresentation({
  hasMatchingSnapshot,
  loadError,
}: {
  hasMatchingSnapshot: boolean;
  loadError: boolean;
}): BudgetPresentation {
  if (!hasMatchingSnapshot) return loadError ? 'coldError' : 'coldLoading';
  return loadError ? 'contentWithError' : 'content';
}

export function getBudgetsForCategoryMonth(
  rows: Budget[],
  categoryId: string,
  yearMonth: string,
): Budget[] {
  return rows.filter((r) => r.category_id === categoryId && r.effective_from === yearMonth);
}

export function sumBudgetsForCategoryMonth(
  rows: Budget[],
  categoryId: string,
  yearMonth: string,
): number | null {
  const monthRows = getBudgetsForCategoryMonth(rows, categoryId, yearMonth);
  if (monthRows.length === 0) return null;
  return monthRows.reduce((total, row) => total + row.limit_amount, 0);
}

// Exact monthly total. null = no budget for that category/month.
export function resolveLimitForMonth(
  rows: Budget[],
  categoryId: string,
  yearMonth: string,
): number | null {
  return sumBudgetsForCategoryMonth(rows, categoryId, yearMonth);
}

export function remainingLabel(remaining: number): { magnitude: number; label: 'left' | 'over' } {
  const snapped = snapToZero(remaining);
  if (snapped >= 0) return { magnitude: snapped, label: 'left' };
  return { magnitude: Math.abs(snapped), label: 'over' };
}

export function computeStatus(spent: number, limit: number): BudgetStatus {
  if (limit <= 0) return 'under';
  if (exceedsToCent(spent, limit)) return 'over';
  if (compareToPercent(spent, limit, BUDGET_WARNING_PERCENT) >= 0) return 'warning';
  return 'under';
}

export function computeBudgetHealth(spent: number, planned: number): BudgetHealth {
  if (exceedsToCent(spent, planned)) return 'over';
  if (planned > 0 && compareToPercent(spent, planned, BUDGET_WARNING_PERCENT) >= 0) return 'watch';
  return 'on-track';
}

function healthLabel(health: BudgetHealth): string {
  if (health === 'over') return Strings.budgetCategoriesStatusOver;
  if (health === 'watch') return Strings.budgetCategoriesStatusWatch;
  return Strings.budgetCategoriesStatusOnTrack;
}

function healthColor(health: BudgetHealth): string {
  if (health === 'over') return Colors.dark.negative;
  if (health === 'watch') return Colors.dark.budgetWatch;
  return Colors.dark.positive;
}

export interface CategoryLedgerInput {
  categories: Category[];
  budgets: Budget[];
  spendByMonth: Record<string, Record<string, number>>;
  spendByBudgetId: Record<string, number>;
  yearMonth: string;
}

export function buildCategoryBudgetRows({
  categories,
  budgets,
  spendByMonth,
  spendByBudgetId,
  yearMonth,
}: CategoryLedgerInput): { rows: CategoryBudgetRowVM[]; unbudgetedSpend: number } {
  const rows: CategoryBudgetRowVM[] = [];
  let unbudgetedSpend = 0;

  for (const category of categories) {
    if (category.type !== CategoryType.Expense) continue;
    const categoryBudgets = getBudgetsForCategoryMonth(budgets, category.id, yearMonth);
    const categorySpend = spendByMonth[category.id]?.[yearMonth] ?? 0;
    if (categoryBudgets.length === 0) {
      unbudgetedSpend += categorySpend;
      continue;
    }

    const planned = categoryBudgets.reduce((total, budget) => total + budget.limit_amount, 0);
    const spent = categorySpend;
    const left = planned - spent;
    const usedPct = planned > 0 ? spent / planned : 0;
    const usedPercentage = wholePercent(spent, planned);
    const status = computeBudgetHealth(spent, planned);
    const balance = remainingLabel(left);

    const namedBudgets: NamedBudgetVM[] = categoryBudgets.map((budget): NamedBudgetVM => {
      const budgetSpent = spendByBudgetId[budget.id] ?? 0;
      const budgetLeft = budget.limit_amount - budgetSpent;
      const budgetUsedPct =
        budget.limit_amount > 0 ? ratioHeldAtTie(budgetSpent, budget.limit_amount) : undefined;
      const budgetUsedPercentage = wholePercent(budgetSpent, budget.limit_amount);
      const budgetBalance = remainingLabel(budgetLeft);
      const spentLabel = formatAmount(budgetSpent);
      const plannedLabel = formatAmount(budget.limit_amount);
      const balanceLabel = formatAmount(budgetBalance.magnitude);

      return {
        id: budget.id,
        name: budget.name,
        planned: budget.limit_amount,
        spent: budgetSpent,
        left: budgetLeft,
        usedPct: budgetUsedPct,
        usedLabel: `${budgetUsedPercentage}%`,
        shareLabel: Strings.budgetCategoriesShare(wholePercent(budget.limit_amount, planned)),
        spentPlannedLabel: Strings.budgetCategoriesSpentPlanned(spentLabel, plannedLabel),
        balanceAmountLabel: balanceLabel,
        balanceMetaLabel: Strings.budgetCategoriesBalanceMeta(budgetBalance.label),
        ringColor: budgetBandColor(budgetSpent, budget.limit_amount),
        accessibilityLabel: Strings.budgetCategoriesBudgetA11y(
          budget.name,
          spentLabel,
          plannedLabel,
          budgetUsedPercentage,
          balanceLabel,
          budgetBalance.label,
        ),
        menuAccessibilityLabel: Strings.budgetCategoriesBudgetMenuA11y(budget.name),
      };
    });

    const assignedSpend = namedBudgets.reduce((total, budget) => total + budget.spent, 0);
    const unassignedSpend = snapToZero(Math.max(spent - assignedSpend, 0));
    const spentLabel = formatAmount(spent);
    const plannedLabel = formatAmount(planned);
    const balanceLabel = formatAmount(balance.magnitude);

    rows.push({
      categoryId: category.id,
      name: category.name,
      icon: category.icon,
      color: category.color,
      planned,
      spent,
      left,
      usedPct,
      status,
      statusLabel: healthLabel(status),
      statusChipColor: status === 'over' ? 'danger' : 'default',
      spentPlannedUsedLabel: Strings.budgetCategoriesSpentPlannedUsed(
        spentLabel,
        plannedLabel,
        usedPercentage,
      ),
      balanceAmountLabel: balanceLabel,
      balanceMetaLabel: Strings.budgetCategoriesBalanceMeta(balance.label),
      ringColor: healthColor(status),
      unassignedSpend,
      unassignedSpendLabel: Strings.budgetCategoriesUnassignedAmount(formatAmount(unassignedSpend)),
      budgets: namedBudgets,
      accessibilityLabel: Strings.budgetCategoriesCategoryA11y(
        category.name,
        spentLabel,
        plannedLabel,
        usedPercentage,
        balanceLabel,
        balance.label,
        healthLabel(status),
      ),
    });
  }

  return { rows, unbudgetedSpend };
}

export interface BudgetCategoriesSummaryInput {
  rows: CategoryBudgetRowVM[];
  expectedIncome: number | null;
  unbudgetedSpend: number;
  selectedMonth: string;
  today: string;
}

function summaryLifecycle(selectedMonth: string, today: string): string {
  const currentMonth = today.slice(0, 7);
  if (selectedMonth > currentMonth) return Strings.budgetCategoriesLifecyclePlanned;
  if (selectedMonth < currentMonth) return Strings.budgetCategoriesLifecycleComplete;
  const [year, month] = selectedMonth.split('-').map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  return Strings.budgetCategoriesDaysLeft(Math.max(0, lastDay - Number(today.slice(8, 10))));
}

function incomeLeftValue(incomeLeft: number | undefined, incomeOver: boolean): string {
  if (incomeLeft === undefined) return Strings.budgetCategoriesSetIncome;
  return formatAmount(incomeOver ? Math.abs(incomeLeft) : Math.max(incomeLeft, 0));
}

type MonthLifecycle = MonthResultVM['lifecycle'];

type HeroCounterLook = Pick<ListHeroCounterModel, 'icon' | 'color'>;

const HERO_COUNTER_LOOK = {
  over: { icon: 'alert-circle', color: Colors.dark.negative },
  watch: { icon: 'trending-up', color: Colors.dark.budgetWatch },
  clear: { icon: 'check-circle', color: Colors.dark.positive },
} as const satisfies Record<string, HeroCounterLook>;

function heroCounter(count: number, status: string, look: HeroCounterLook): ListHeroCounterModel {
  const value = Strings.budgetCategoriesStatusCount(count, status.toLowerCase());
  return { ...look, value, accessibilityLabel: value };
}

interface HeroCounts {
  rows: number;
  over: number;
  watch: number;
  onTrack: number;
}

function heroCounters(lifecycle: MonthLifecycle, counts: HeroCounts): ListHeroCounterModel[] {
  const over = heroCounter(counts.over, Strings.budgetCategoriesStatusOver, HERO_COUNTER_LOOK.over);
  if (lifecycle === 'completed') {
    return [
      over,
      heroCounter(
        counts.rows - counts.over,
        Strings.budgetCategoryDetailStatusWithinLimit,
        HERO_COUNTER_LOOK.clear,
      ),
    ];
  }
  return [
    over,
    heroCounter(counts.watch, Strings.budgetCategoriesStatusWatch, HERO_COUNTER_LOOK.watch),
    heroCounter(counts.onTrack, Strings.budgetCategoriesStatusOnTrack, HERO_COUNTER_LOOK.clear),
  ];
}

interface HeroCalendar {
  tickPct: number | undefined;
  captionStart: string;
  captionEnd: string;
}

function heroCalendar(
  lifecycle: MonthLifecycle,
  used: number,
  selectedMonth: string,
  today: string,
): HeroCalendar {
  if (lifecycle === 'completed') {
    return {
      tickPct: undefined,
      captionStart: Strings.budgetHeroUsedMonthClosed(used),
      captionEnd: Strings.budgetHeroEnded(
        lastDayOfMonth(selectedMonth),
        shortMonthName(selectedMonth),
      ),
    };
  }
  if (lifecycle === 'planned') {
    return {
      tickPct: undefined,
      captionStart: Strings.budgetCategoriesSummaryUsed(used),
      captionEnd: Strings.budgetCategoriesLifecyclePlanned,
    };
  }
  const tickPct = wholePercentOf(Number(today.slice(8, 10)), lastDayOfMonth(selectedMonth));
  return {
    tickPct,
    captionStart: Strings.budgetHeroUsedMonthGone(used, tickPct),
    captionEnd: Strings.budgetCategoriesDaysLeft(daysLeftInMonth(selectedMonth, today) ?? 0),
  };
}

interface BudgetTabHeroInput {
  counts: HeroCounts;
  planned: number;
  spent: number;
  unbudgeted: number;
  incomeLeft: number | undefined;
  incomeOver: boolean;
  selectedMonth: string;
  today: string;
}

function buildBudgetTabHero({
  counts,
  planned,
  spent,
  unbudgeted,
  incomeLeft,
  incomeOver,
  selectedMonth,
  today,
}: BudgetTabHeroInput): BudgetTabHeroVM | undefined {
  if (counts.rows === 0) return undefined;
  const lifecycle = resolveMonthLifecycle(selectedMonth, today.slice(0, 7));
  const over = computeBudgetHealth(spent, planned) === 'over';
  const used = wholePercent(spent, planned);
  const figure = budgetHeroFigure(remainingLabel(planned - spent).magnitude, over);
  const bar = budgetHeroBar(spent, planned, over);
  const code = CURRENCY_CONFIG[Currency.EGP].code;
  const { tickPct, captionStart, captionEnd } = heroCalendar(lifecycle, used, selectedMonth, today);
  const setsIncome = incomeLeft === undefined;

  return {
    frame: {
      title: over
        ? ''
        : lifecycle === 'completed'
          ? Strings.budgetHeroLeftUnspent
          : Strings.budgetHeroLeftToSpend,
      monthLabel: fullMonthName(selectedMonth),
      amount: figure.amountValue,
      currencyCode: over ? Strings.budgetCategoryDetailHeroOverCode(code) : code,
      amountAccessibilityLabel: figure.amountAccessibilityLabel,
      amountColor: over ? Colors.dark.negative : undefined,
      rail: {
        pct: bar.share * 100,
        color: bar.color,
        accessibilityLabel: Strings.budgetCategoriesSummaryUsed(used),
        tickPct,
      },
      counters: heroCounters(lifecycle, counts),
    },
    columns: {
      budgeted: {
        label: Strings.budgetSummaryBudgeted,
        value: formatAmount(planned),
        align: 'left',
        polarity: 'neutral',
      },
      spent: {
        label: Strings.budgetSummarySpent,
        value: formatAmount(spent),
        align: 'center',
        polarity: 'neutral',
      },
      unbudgeted: {
        label: Strings.budgetHeroUnbudgeted,
        value: formatAmount(unbudgeted),
        align: 'center',
        polarity: 'neutral',
        valueColor: unbudgeted > 0 ? Colors.dark.budgetWatch : undefined,
      },
      incomeLeft: {
        label: incomeOver
          ? Strings.budgetCategoriesSummaryOverIncome
          : Strings.budgetCategoriesSummaryIncomeLeft,
        value: incomeLeftValue(incomeLeft, incomeOver),
        align: 'right',
        polarity: 'neutral',
        valueColor: incomeOver ? Colors.dark.negative : undefined,
        accessibilityLabel: setsIncome ? Strings.budgetCategoriesSetIncome : undefined,
      },
    },
    setsIncome,
    captionStart,
    captionEnd,
  };
}

export function buildBudgetHeroListModel(
  hero: BudgetTabHeroVM,
  onSetIncome: () => void,
): ListHeroModel {
  const { budgeted, spent, unbudgeted, incomeLeft } = hero.columns;
  return {
    ...hero.frame,
    mode: 'loaded',
    columns: [
      budgeted,
      spent,
      unbudgeted,
      hero.setsIncome ? { ...incomeLeft, onPress: onSetIncome } : incomeLeft,
    ],
  };
}

export function buildBudgetCategoriesSummary({
  rows,
  expectedIncome,
  unbudgetedSpend,
  selectedMonth,
  today,
}: BudgetCategoriesSummaryInput): BudgetCategoriesSummaryVM {
  const planned = rows.reduce((total, row) => total + row.planned, 0);
  const spent = rows.reduce((total, row) => total + row.spent, 0);
  const left = planned - spent;
  const balance = remainingLabel(left);
  const usedPct = planned > 0 ? ratioHeldAtTie(spent, planned) : undefined;
  const unbudgeted = snapToZero(unbudgetedSpend);
  const incomeLeft = expectedIncome === null ? undefined : snapToZero(expectedIncome - planned);
  const incomeOver = expectedIncome !== null && exceedsToCent(planned, expectedIncome);
  const onTrackCount = rows.filter((row) => row.status === 'on-track').length;
  const watchCount = rows.filter((row) => row.status === 'watch').length;
  const overCount = rows.filter((row) => row.status === 'over').length;
  const monthLabel = new Date(`${selectedMonth}-01T12:00:00`).toLocaleDateString('en-US', {
    month: 'long',
  });

  return {
    hasPlan: planned > 0,
    emptyLabel: planned > 0 ? undefined : Strings.budgetCategoriesNoBudgetSet,
    planned,
    spent,
    left,
    usedPct,
    incomeLeft,
    incomeOver,
    unbudgetedSpend: unbudgeted,
    eyebrowLabel: Strings.budgetCategoriesSummaryEyebrow(rows.length, monthLabel),
    categoryCountLabel: Strings.budgetCategoryCountLabel(rows.length),
    balanceAmountLabel: formatAmount(balance.magnitude),
    balanceMetaLabel: Strings.budgetCategoriesBalanceMeta(balance.label),
    balanceColor: balance.label === 'over' ? Colors.dark.negative : Colors.dark.positive,
    barColor: budgetBandColor(spent, planned),
    spentPlannedLabel: Strings.budgetCategoriesSummarySpentOf(
      formatAmount(spent),
      formatAmount(planned),
    ),
    usedLabel:
      usedPct === undefined
        ? undefined
        : Strings.budgetCategoriesSummaryUsed(wholePercent(spent, planned)),
    plannedLabel: formatAmount(planned),
    incomeLeftLabel: incomeOver
      ? Strings.budgetCategoriesSummaryOverIncome
      : Strings.budgetCategoriesSummaryIncomeLeft,
    incomeLeftValueLabel: incomeLeftValue(incomeLeft, incomeOver),
    unbudgetedSpendLabel: formatAmount(unbudgeted),
    lifecycleLabel: summaryLifecycle(selectedMonth, today),
    onTrackCount,
    watchCount,
    overCount,
    statusItems:
      planned > 0
        ? [
            {
              key: 'on-track',
              label: Strings.budgetCategoriesStatusCount(
                onTrackCount,
                Strings.budgetCategoriesStatusOnTrack.toLowerCase(),
              ),
              icon: 'check-circle-outline',
              color: Colors.dark.positive,
            },
            {
              key: 'watch',
              label: Strings.budgetCategoriesStatusCount(
                watchCount,
                Strings.budgetCategoriesStatusWatch.toLowerCase(),
              ),
              icon: 'alert-circle-outline',
              color: Colors.dark.budgetWatch,
            },
            {
              key: 'over',
              label: Strings.budgetCategoriesStatusCount(
                overCount,
                Strings.budgetCategoriesStatusOver.toLowerCase(),
              ),
              icon: 'alert-octagon-outline',
              color: Colors.dark.negative,
            },
          ]
        : [],
    hero: buildBudgetTabHero({
      counts: { rows: rows.length, over: overCount, watch: watchCount, onTrack: onTrackCount },
      planned,
      spent,
      unbudgeted,
      incomeLeft,
      incomeOver,
      selectedMonth,
      today,
    }),
  };
}

export function previousYearMonth(yearMonth: string): string {
  const [year, month] = yearMonth.split('-').map(Number);
  const previousMonth = month === 1 ? 12 : month - 1;
  const previousYear = month === 1 ? year - 1 : year;
  return `${previousYear}-${String(previousMonth).padStart(2, '0')}`;
}

export function nextYearMonth(yearMonth: string): string {
  const [year, month] = yearMonth.split('-').map(Number);
  const nextMonth = month === 12 ? 1 : month + 1;
  const nextYear = month === 12 ? year + 1 : year;
  return `${nextYear}-${String(nextMonth).padStart(2, '0')}`;
}

export function buildBudgetCopyRows({
  rows,
  categories,
  sourceMonth,
  targetMonth,
  sourceGroupByCategoryId,
  targetGroupByCategoryId,
}: {
  rows: Budget[];
  categories: Category[];
  sourceMonth: string;
  targetMonth: string;
  sourceGroupByCategoryId: BudgetMonthGroupMap;
  targetGroupByCategoryId: BudgetMonthGroupMap;
}): BudgetCopyRowVM[] {
  const out: BudgetCopyRowVM[] = [];

  for (const category of categories) {
    if (category.type !== CategoryType.Expense) continue;
    const sourceRows = rows.filter(
      (row) => row.category_id === category.id && row.effective_from === sourceMonth,
    );

    for (const sourceRow of sourceRows) {
      const hasExplicitTargetLimit = rows.some(
        (row) =>
          row.category_id === category.id &&
          row.effective_from === targetMonth &&
          sameBudgetName(row.name, sourceRow.name),
      );

      out.push({
        id: sourceRow.id,
        categoryId: category.id,
        categoryName: category.name,
        name: sourceRow.name,
        icon: category.icon,
        color: category.color,
        amount: sourceRow.limit_amount,
        status: hasExplicitTargetLimit ? 'will-replace' : 'new',
        group: sourceGroupByCategoryId[category.id] ?? targetGroupByCategoryId[category.id],
      });
    }
  }

  return out;
}

/** `results` is oldest first and ends at the selected month; see docs/adr/2026-11-24-category-history-completed-months.md. */
export function computeCategoryHistory(results: readonly CategoryMonthVM[]): CategoryHistoryVM {
  const bars = results.slice(-MONTHLY_RESULT_BAR_COUNT).map((result): CategoryMonthVM => {
    const spent = snapToZero(result.spent);
    return result.limit === undefined
      ? { ...result, spent }
      : { ...result, spent, delta: snapToZero(result.delta) };
  });
  let netBanked = 0;
  let completedSpent = 0;
  let monthsCompleted = 0;
  let monthsUnder = 0;
  let monthsTotal = 0;
  for (const r of bars) {
    if (r.lifecycle !== 'completed') continue;
    monthsCompleted += 1;
    completedSpent += r.spent;
    if (r.limit === undefined) continue;
    monthsTotal += 1;
    netBanked += r.delta;
    if (!exceedsToCent(r.spent, r.limit)) monthsUnder += 1;
  }
  return {
    results: bars,
    avgPerMonth: monthsCompleted > 0 ? completedSpent / monthsCompleted : 0,
    monthsUnder,
    monthsTotal,
    monthsCompleted,
    netBanked: snapToZero(netBanked),
  };
}

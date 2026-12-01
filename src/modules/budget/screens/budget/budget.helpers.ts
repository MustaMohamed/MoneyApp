import type { ListHeroCounterModel, ListHeroModel } from '@/components/ui/list_hero';
import { CURRENCY_CONFIG } from '@/constants/currency';
import { type BudgetGroup, CategoryType, Currency } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import { Colors } from '@/constants/theme';
import { AcctTokens } from '@/constants/theme_tokens';
import type { Budget, BudgetMonthGroupMap } from '@/modules/budget/entities/budget.entity';
import type {
  BudgetCategoriesSummaryVM,
  BudgetHealth,
  BudgetTabHeroVM,
  CategoryBudgetRingRowVM,
  CategoryBudgetRowVM,
  CategoryUnassignedRowVM,
  NamedBudgetVM,
} from '@/modules/budget/screens/budget/budget_categories.types';
import {
  BUDGET_HEALTH_ICONS,
  BUDGET_LIMIT_TAGS,
  type BudgetLimitTag,
  budgetHeroBar,
  budgetHeroFigure,
} from '@/modules/budget/utils/budget_hero';
import { sameBudgetName } from '@/modules/budget/utils/budget_name';
import { BUDGET_WARNING_PERCENT, budgetBandColor } from '@/modules/budget/utils/budget_summary';
import type { Category } from '@/modules/categories/entities/category.entity';
import { resolveCategoryGlyph } from '@/modules/transactions/components/transaction_row.helpers';
import { formatAmount, formatOwnedAmountParts } from '@/utils/format_amount';
import {
  compareToPercent,
  exceedsToCent,
  ratioHeldAtTie,
  snapToZero,
  wholePercent,
  wholePercentOf,
} from '@/utils/money';
import { fullMonthName, lastDayOfMonth, shortMonthName } from '@/utils/year_month';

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

export type MonthLifecycle = MonthResultVM['lifecycle'];

export function resolveMonthLifecycle(yearMonth: string, currentMonth: string): MonthLifecycle {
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

export function resolveBudgetRowTag(
  health: BudgetHealth,
  lifecycle: MonthLifecycle,
): BudgetLimitTag | undefined {
  if (health === 'over') return BUDGET_LIMIT_TAGS.over;
  if (health === 'watch' && lifecycle !== 'completed') return BUDGET_LIMIT_TAGS.watch;
  return undefined;
}

function amountWordFields(
  over: boolean,
): Pick<CategoryBudgetRingRowVM, 'amountCode' | 'amountWord' | 'amountWordColor'> {
  return {
    amountCode: CURRENCY_CONFIG[Currency.EGP].code,
    amountWord: over
      ? Strings.budgetCategoryDetailBudgetOver
      : Strings.budgetCategoryDetailBudgetLeft,
    amountWordColor: over ? Colors.dark.negative : Colors.dark.text2,
  };
}

export function buildBudgetRingRow(
  budget: NamedBudgetVM,
  tag: BudgetLimitTag | undefined,
): CategoryBudgetRingRowVM {
  const over = computeBudgetHealth(budget.spent, budget.planned) === 'over';
  return {
    id: budget.id,
    name: budget.name,
    ringShare: budget.usedPct ?? 0,
    ringColor: budget.ringColor,
    usedLabel: budget.usedLabel,
    caption: Strings.budgetCategoryDetailBudgetSpentOf(
      formatAmount(budget.spent),
      formatAmount(budget.planned),
    ),
    amountLabel: budget.balanceAmountLabel,
    ...amountWordFields(over),
    tag,
    accessibilityLabel: budget.accessibilityLabel,
  };
}

function buildUnassignedRow(category: Category, spend: number): CategoryUnassignedRowVM {
  const amountLabel = formatAmount(spend);
  return {
    name: Strings.budgetCategoriesUnassignedSpending,
    caption: Strings.budgetCategoriesUnassignedExplanation,
    glyphName: resolveCategoryGlyph(category).glyphName,
    glyphColor: AcctTokens.graphite.soft,
    amountLabel,
    amountCode: CURRENCY_CONFIG[Currency.EGP].code,
    amountWord: Strings.budgetPlansSpentStatus,
    amountWordColor: Colors.dark.text2,
    accessibilityLabel: Strings.budgetCategoryDetailUnassignedA11y(amountLabel),
  };
}

export interface CategoryLedgerInput {
  categories: Category[];
  budgets: Budget[];
  spendByMonth: Record<string, Record<string, number>>;
  spendByBudgetId: Record<string, number>;
  yearMonth: string;
  /** The local month, `YYYY-MM`. */
  currentMonth: string;
}

export function buildCategoryBudgetRows({
  categories,
  budgets,
  spendByMonth,
  spendByBudgetId,
  yearMonth,
  currentMonth,
}: CategoryLedgerInput): { rows: CategoryBudgetRowVM[]; unbudgetedSpend: number } {
  const rows: CategoryBudgetRowVM[] = [];
  const lifecycle = resolveMonthLifecycle(yearMonth, currentMonth);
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
        balanceAmountLabel: balanceLabel,
        ringColor: budgetBandColor(budgetSpent, budget.limit_amount),
        accessibilityLabel: Strings.budgetCategoriesBudgetA11y(
          budget.name,
          spentLabel,
          plannedLabel,
          budgetUsedPercentage,
          balanceLabel,
          budgetBalance.label,
        ),
      };
    });

    const assignedSpend = namedBudgets.reduce((total, budget) => total + budget.spent, 0);
    const unassignedSpend = snapToZero(Math.max(spent - assignedSpend, 0));
    const spentLabel = formatAmount(spent);
    const plannedLabel = formatAmount(planned);
    const balanceLabel = formatAmount(balance.magnitude);
    const tag = resolveBudgetRowTag(status, lifecycle);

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
      caption: Strings.budgetCategoriesSpentPlannedUsed(spentLabel, plannedLabel, usedPercentage),
      tag,
      balanceAmountLabel: balanceLabel,
      ...amountWordFields(status === 'over'),
      ringColor: budgetBandColor(spent, planned),
      unassignedSpend,
      budgets: namedBudgets,
      expands: namedBudgets.length >= 2,
      ringRows: namedBudgets.map((budget) => buildBudgetRingRow(budget, undefined)),
      unassigned: unassignedSpend > 0 ? buildUnassignedRow(category, unassignedSpend) : undefined,
      accessibilityLabel: Strings.budgetCategoriesCategoryA11y(
        category.name,
        spentLabel,
        plannedLabel,
        usedPercentage,
        balanceLabel,
        balance.label,
        tag?.label,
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

function incomeLeftValue(incomeLeft: number | undefined, incomeOver: boolean): string {
  if (incomeLeft === undefined) return Strings.budgetCategoriesSetIncome;
  return formatAmount(incomeOver ? Math.abs(incomeLeft) : Math.max(incomeLeft, 0));
}

type HeroCounterKey = BudgetHealth | 'withinLimit';

const HERO_COUNTER_STYLE = {
  over: {
    label: Strings.budgetCategoriesStatusOver,
    icon: BUDGET_HEALTH_ICONS.over,
    color: Colors.dark.negative,
  },
  watch: {
    label: Strings.budgetCategoriesStatusWatch,
    icon: BUDGET_HEALTH_ICONS.watch,
    color: Colors.dark.budgetWatch,
  },
  'on-track': {
    label: Strings.budgetCategoriesStatusOnTrack,
    icon: BUDGET_HEALTH_ICONS['on-track'],
    color: Colors.dark.positive,
  },
  withinLimit: {
    label: Strings.budgetCategoryDetailStatusWithinLimit,
    icon: BUDGET_HEALTH_ICONS['on-track'],
    color: Colors.dark.positive,
  },
} as const satisfies Record<
  HeroCounterKey,
  { label: string } & Pick<ListHeroCounterModel, 'icon' | 'color'>
>;

const HERO_COUNTER_ORDER: Record<MonthLifecycle, readonly HeroCounterKey[]> = {
  completed: ['over', 'withinLimit'],
  provisional: ['over', 'watch', 'on-track'],
  planned: ['over', 'watch', 'on-track'],
};

function heroCounters(
  lifecycle: MonthLifecycle,
  counts: Record<BudgetHealth, number>,
): ListHeroCounterModel[] {
  const countOf: Record<HeroCounterKey, number> = {
    ...counts,
    withinLimit: counts.watch + counts['on-track'],
  };
  return HERO_COUNTER_ORDER[lifecycle].map((key) => {
    const { label, icon, color } = HERO_COUNTER_STYLE[key];
    const value = Strings.budgetCategoriesStatusCount(countOf[key], label.toLowerCase());
    return { icon, color, value, accessibilityLabel: value };
  });
}

const HERO_TITLE: Record<MonthLifecycle, string> = {
  completed: Strings.budgetHeroLeftUnspent,
  provisional: Strings.budgetHeroLeftToSpend,
  planned: Strings.budgetHeroLeftToSpend,
};

const HERO_COLUMNS = {
  budgeted: { label: Strings.budgetSummaryBudgeted, align: 'left', polarity: 'neutral' },
  spent: { label: Strings.budgetSummarySpent, align: 'center', polarity: 'neutral' },
  unbudgeted: { label: Strings.budgetHeroUnbudgeted, align: 'center', polarity: 'neutral' },
  incomeLeft: {
    label: Strings.budgetCategoriesSummaryIncomeLeft,
    align: 'right',
    polarity: 'neutral',
  },
} as const;

interface HeroCalendarInput {
  used: number;
  selectedMonth: string;
  today: string;
}

interface HeroCalendar {
  tickPct: number | undefined;
  captionStart: string;
  captionEnd: string;
}

const HERO_CALENDAR: Record<MonthLifecycle, (input: HeroCalendarInput) => HeroCalendar> = {
  completed: ({ used, selectedMonth }) => ({
    tickPct: undefined,
    captionStart: Strings.budgetHeroUsedMonthClosed(used),
    captionEnd: Strings.budgetHeroEnded(
      lastDayOfMonth(selectedMonth),
      shortMonthName(selectedMonth),
    ),
  }),
  provisional: ({ used, selectedMonth, today }) => {
    const day = Number(today.slice(8, 10));
    const daysInMonth = lastDayOfMonth(selectedMonth);
    const tickPct = wholePercentOf(day, daysInMonth);
    return {
      tickPct,
      captionStart: Strings.budgetHeroUsedMonthGone(used, tickPct),
      captionEnd: Strings.budgetCategoriesDaysLeft(daysInMonth - day),
    };
  },
  planned: ({ used }) => ({
    tickPct: undefined,
    captionStart: Strings.budgetCategoriesSummaryUsed(used),
    captionEnd: Strings.budgetCategoriesLifecyclePlanned,
  }),
};

function heroColumnAmount(value: number): string {
  return formatOwnedAmountParts(value, Currency.EGP).value;
}

interface BudgetTabHeroInput {
  rowCount: number;
  counts: Record<BudgetHealth, number>;
  planned: number;
  spent: number;
  unbudgeted: number;
  incomeLeft: number | undefined;
  incomeOver: boolean;
  selectedMonth: string;
  today: string;
}

function buildBudgetTabHero({
  rowCount,
  counts,
  planned,
  spent,
  unbudgeted,
  incomeLeft,
  incomeOver,
  selectedMonth,
  today,
}: BudgetTabHeroInput): BudgetTabHeroVM | undefined {
  if (rowCount === 0) return undefined;
  const lifecycle = resolveMonthLifecycle(selectedMonth, today.slice(0, 7));
  const over = computeBudgetHealth(spent, planned) === 'over';
  const used = wholePercent(spent, planned);
  const figure = budgetHeroFigure(remainingLabel(planned - spent).magnitude, over);
  const bar = budgetHeroBar(spent, planned, over);
  const code = CURRENCY_CONFIG[Currency.EGP].code;
  const { tickPct, captionStart, captionEnd } = HERO_CALENDAR[lifecycle]({
    used,
    selectedMonth,
    today,
  });
  const setsIncome = incomeLeft === undefined;

  return {
    frame: {
      title: over ? '' : HERO_TITLE[lifecycle],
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
      budgeted: { ...HERO_COLUMNS.budgeted, value: heroColumnAmount(planned) },
      spent: { ...HERO_COLUMNS.spent, value: heroColumnAmount(spent) },
      unbudgeted: {
        ...HERO_COLUMNS.unbudgeted,
        value: heroColumnAmount(unbudgeted),
        valueColor: unbudgeted > 0 ? Colors.dark.budgetWatch : undefined,
      },
      incomeLeft: {
        ...HERO_COLUMNS.incomeLeft,
        label: incomeOver
          ? Strings.budgetCategoriesSummaryOverIncome
          : Strings.budgetCategoriesSummaryIncomeLeft,
        value: incomeLeftValue(incomeLeft, incomeOver),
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

export function buildBudgetHeroSkeletonModel(selectedMonth: string, today: string): ListHeroModel {
  const lifecycle = resolveMonthLifecycle(selectedMonth, today.slice(0, 7));
  return {
    mode: 'skeleton',
    title: '',
    monthLabel: '',
    amount: '',
    currencyCode: '',
    amountAccessibilityLabel: Strings.loadingBudgetA11y,
    columns: Object.values(HERO_COLUMNS).map((column) => ({ ...column, value: '' })),
    rail: { pct: 0, tone: 'gold', accessibilityLabel: Strings.loadingBudgetA11y },
    counters: HERO_COUNTER_ORDER[lifecycle].map((key) => ({
      icon: HERO_COUNTER_STYLE[key].icon,
      color: Colors.dark.text2,
      value: '',
      accessibilityLabel: Strings.loadingBudgetA11y,
    })),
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
  const unbudgeted = snapToZero(unbudgetedSpend);
  const incomeLeft = expectedIncome === null ? undefined : snapToZero(expectedIncome - planned);
  const incomeOver = expectedIncome !== null && exceedsToCent(planned, expectedIncome);
  const counts: Record<BudgetHealth, number> = { 'on-track': 0, watch: 0, over: 0 };
  for (const row of rows) counts[row.status] += 1;

  return {
    incomeLeft,
    incomeOver,
    categoryCountLabel: Strings.budgetCategoryCountLabel(rows.length),
    hero: buildBudgetTabHero({
      rowCount: rows.length,
      counts,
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

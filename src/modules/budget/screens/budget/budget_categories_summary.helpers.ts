import type {
  ListHeroColumnModel,
  ListHeroCounterModel,
  ListHeroModel,
} from '@/components/ui/list_hero';
import { CURRENCY_CONFIG } from '@/constants/currency';
import { Currency } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import { Colors } from '@/constants/theme';
import type {
  BudgetCategoriesSummaryVM,
  BudgetHealth,
  BudgetStateKey,
  BudgetTabHeroVM,
  CategoryBudgetRowVM,
} from '@/modules/budget/screens/budget/budget_categories.types';
import {
  BUDGET_HEALTH_ICONS,
  budgetHeroBar,
  budgetHeroFigure,
} from '@/modules/budget/utils/budget_hero';
import { formatAmount, formatOwnedAmountParts } from '@/utils/format_amount';
import { exceedsToCent, snapToZero, wholePercent, wholePercentOf } from '@/utils/money';
import { orderByRank } from '@/utils/rank_order';
import { fullMonthName, lastDayOfMonth, shortMonthName } from '@/utils/year_month';

import {
  computeBudgetHealth,
  type MonthLifecycle,
  remainingLabel,
  resolveMonthLifecycle,
} from './budget.helpers';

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

export const HERO_COUNTER_STYLE = {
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
  BudgetStateKey,
  { label: string } & Pick<ListHeroCounterModel, 'icon' | 'color'>
>;

export const HERO_COUNTER_ORDER: Record<MonthLifecycle, readonly BudgetStateKey[]> = {
  completed: ['over', 'withinLimit'],
  provisional: ['over', 'watch', 'on-track'],
  planned: ['over', 'watch', 'on-track'],
};

const BUDGET_STATE_MEMBERS = {
  over: ['over'],
  watch: ['watch'],
  'on-track': ['on-track'],
  withinLimit: ['watch', 'on-track'],
} as const satisfies Record<BudgetStateKey, readonly BudgetHealth[]>;

/** The row statuses a hero counter counts and its state chip shows. */
export function budgetStateMembers(key: BudgetStateKey): readonly BudgetHealth[] {
  return BUDGET_STATE_MEMBERS[key];
}

function heroCounters(
  lifecycle: MonthLifecycle,
  counts: Record<BudgetHealth, number>,
): ListHeroCounterModel[] {
  return HERO_COUNTER_ORDER[lifecycle].map((key) => {
    const { label, icon, color } = HERO_COUNTER_STYLE[key];
    const count = budgetStateMembers(key).reduce((sum, health) => sum + counts[health], 0);
    const value = Strings.budgetCategoriesStatusCount(count, label.toLowerCase());
    return { icon, color, value, accessibilityLabel: value };
  });
}

const HERO_TITLE: Record<MonthLifecycle, string> = {
  completed: Strings.budgetHeroLeftUnspent,
  provisional: Strings.budgetHeroLeftToSpend,
  planned: Strings.budgetHeroLeftToSpend,
};

type HeroColumnKey = keyof BudgetTabHeroVM['columns'];

const HERO_COLUMN_RANK = {
  budgeted: 0,
  spent: 1,
  unbudgeted: 2,
  incomeLeft: 3,
} satisfies Record<HeroColumnKey, number>;

// The loaded hero and its skeleton both lay their columns out in this order.
const HERO_COLUMN_KEYS: readonly HeroColumnKey[] = orderByRank(HERO_COLUMN_RANK);

const HERO_COLUMNS = {
  budgeted: { label: Strings.budgetSummaryBudgeted, align: 'left', polarity: 'neutral' },
  spent: { label: Strings.budgetSummarySpent, align: 'center', polarity: 'neutral' },
  unbudgeted: { label: Strings.budgetHeroUnbudgeted, align: 'center', polarity: 'neutral' },
  incomeLeft: {
    label: Strings.budgetCategoriesSummaryIncomeLeft,
    align: 'right',
    polarity: 'neutral',
  },
} as const satisfies Record<HeroColumnKey, Omit<ListHeroColumnModel, 'value'>>;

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
  return {
    ...hero.frame,
    mode: 'loaded',
    columns: HERO_COLUMN_KEYS.map((key) =>
      key === 'incomeLeft' && hero.setsIncome
        ? { ...hero.columns[key], onPress: onSetIncome }
        : hero.columns[key],
    ),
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
    columns: HERO_COLUMN_KEYS.map((key) => ({ ...HERO_COLUMNS[key], value: '' })),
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

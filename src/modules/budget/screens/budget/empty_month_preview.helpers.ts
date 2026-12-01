import { Currency } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import type { Budget } from '@/modules/budget/entities/budget.entity';
import {
  buildBudgetCopyRows,
  previousYearMonth,
} from '@/modules/budget/screens/budget/budget.helpers';
import { resolveCategoryTileColors } from '@/modules/budget/screens/budget/spending_plans.helpers';
import type { Category } from '@/modules/categories/entities/category.entity';
import { formatCurrencyAmount, formatCurrencyParts } from '@/utils/format_amount';
import { toIconName } from '@/utils/icon_name_guard';
import { fullMonthName } from '@/utils/year_month';

export const EMPTY_MONTH_PREVIEW_ROW_LIMIT = 6;

export interface EmptyMonthPreviewRowVM {
  id: string;
  name: string;
  amountText: string;
  amountCode: string;
  tileFill: string;
  glyphColor: string;
  glyphName: ReturnType<typeof toIconName>;
}

export interface EmptyMonthPreviewVM {
  title: string;
  body: string;
  cardTitle: string;
  totalLabel: string;
  count: number;
  rows: EmptyMonthPreviewRowVM[];
  overflowLabel: string | undefined;
}

export function buildEmptyMonthPreview({
  hasBudgets,
  budgets,
  categories,
  selectedMonth,
}: {
  hasBudgets: boolean;
  budgets: Budget[];
  categories: Category[];
  selectedMonth: string;
}): EmptyMonthPreviewVM | undefined {
  if (hasBudgets) return undefined;
  const previousMonth = previousYearMonth(selectedMonth);
  const sourceRows = buildBudgetCopyRows({
    rows: budgets,
    categories,
    sourceMonth: previousMonth,
    targetMonth: selectedMonth,
    sourceGroupByCategoryId: {},
    targetGroupByCategoryId: {},
  });
  if (sourceRows.length === 0) return undefined;

  const sorted = [...sourceRows].sort((a, b) => b.amount - a.amount);
  const shown = sorted.slice(0, EMPTY_MONTH_PREVIEW_ROW_LIMIT);
  const rest = sorted.slice(EMPTY_MONTH_PREVIEW_ROW_LIMIT);
  const previousMonthName = fullMonthName(previousMonth);

  return {
    title: Strings.budgetEmptyMonthTitle(fullMonthName(selectedMonth)),
    body: Strings.budgetEmptyMonthBody(previousMonthName),
    cardTitle: Strings.budgetEmptyMonthCardTitle(previousMonthName),
    totalLabel: formatCurrencyAmount(
      sourceRows.reduce((total, row) => total + row.amount, 0),
      Currency.EGP,
    ),
    count: sourceRows.length,
    rows: shown.map((row) => {
      const amount = formatCurrencyParts(row.amount, Currency.EGP);
      return {
        id: row.id,
        name: row.name,
        amountText: amount.value,
        amountCode: amount.code,
        ...resolveCategoryTileColors(row.color),
        glyphName: toIconName(row.icon, 'tag-outline'),
      };
    }),
    overflowLabel:
      rest.length > 0 ? Strings.budgetEmptyMonthMore(rest.map((row) => row.name)) : undefined,
  };
}

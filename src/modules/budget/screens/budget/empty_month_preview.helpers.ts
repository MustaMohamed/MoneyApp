import { Currency } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import type { Budget } from '@/modules/budget/entities/budget.entity';
import {
  buildBudgetCopyRows,
  previousYearMonth,
} from '@/modules/budget/screens/budget/budget.helpers';
import {
  type BudgetCopyRowFace,
  resolveBudgetCopyRowFace,
} from '@/modules/budget/screens/budget/components/budget_copy_sheet.helpers';
import type { Category } from '@/modules/categories/entities/category.entity';
import { formatCurrencyAmount } from '@/utils/format_amount';
import { fullMonthName } from '@/utils/year_month';

const EMPTY_MONTH_PREVIEW_ROW_LIMIT = 6;

export interface EmptyMonthPreviewRowVM extends BudgetCopyRowFace {
  id: string;
  name: string;
}

export interface EmptyMonthPreviewVM {
  title: string;
  body: string;
  cardTitle: string;
  totalLabel: string;
  count: number;
  rows: EmptyMonthPreviewRowVM[];
  overflowLabel: string | undefined;
  useTheseLabel: string;
  sourceMonth: string;
  budgetIds: string[];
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
    rows: shown.map((row) => ({ id: row.id, name: row.name, ...resolveBudgetCopyRowFace(row) })),
    overflowLabel:
      rest.length > 0 ? Strings.budgetEmptyMonthMore(rest.map((row) => row.name)) : undefined,
    useTheseLabel: Strings.budgetEmptyMonthUseThese(fullMonthName(selectedMonth)),
    sourceMonth: previousMonth,
    budgetIds: sourceRows.map((row) => row.id),
  };
}

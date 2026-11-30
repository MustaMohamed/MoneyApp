import { Currency } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import type { Budget } from '@/modules/budget/entities/budget.entity';
import {
  getBudgetsForCategoryMonth,
  resolveLimitForMonth,
} from '@/modules/budget/screens/budget/budget.helpers';
import type { Category } from '@/modules/categories/entities/category.entity';
import { formatCurrencyAmount, formatCurrencyParts } from '@/utils/format_amount';
import { snapToZero } from '@/utils/money';
import { fullMonthName } from '@/utils/year_month';

export interface RemoveBudgetTarget {
  budgetId: string;
  budgetName: string;
  body: string;
  lastInMonth: boolean;
}

export function possessiveOf(name: string): string {
  return /s$/i.test(name) ? `${name}'` : `${name}'s`;
}

export function buildRemoveBudgetTarget({
  category,
  budgets,
  spendByBudgetId,
  month,
  budgetId,
}: {
  category: Category;
  budgets: Budget[];
  spendByBudgetId: Record<string, number>;
  month: string;
  budgetId: string;
}): RemoveBudgetTarget | undefined {
  const budget = getBudgetsForCategoryMonth(budgets, category.id, month).find(
    (row) => row.id === budgetId,
  );
  const before = resolveLimitForMonth(budgets, category.id, month);
  if (budget === undefined || before === null) return undefined;
  const after = resolveLimitForMonth(
    budgets.filter((row) => row.id !== budgetId),
    category.id,
    month,
  );
  const monthName = fullMonthName(month);
  const lastInMonth = after === null;
  const sentences = [
    lastInMonth
      ? Strings.budgetRemoveBodyNoBudgetAfter(category.name, monthName)
      : Strings.budgetRemoveBodyLimitDrops(
          possessiveOf(category.name),
          monthName,
          formatCurrencyParts(before, Currency.EGP).value,
          formatCurrencyAmount(after, Currency.EGP),
        ),
  ];
  const spent = spendByBudgetId[budgetId] ?? 0;
  if (snapToZero(spent) > 0) {
    const spentWithCode = formatCurrencyAmount(spent, Currency.EGP);
    sentences.push(
      lastInMonth
        ? Strings.budgetRemoveBodySpendingUnbudgeted(spentWithCode)
        : Strings.budgetRemoveBodySpendingStays(spentWithCode, category.name),
    );
  }
  sentences.push(Strings.budgetRemoveBodyNoTransactionDeleted);

  return {
    budgetId,
    budgetName: budget.name,
    body: sentences.join(' '),
    lastInMonth,
  };
}

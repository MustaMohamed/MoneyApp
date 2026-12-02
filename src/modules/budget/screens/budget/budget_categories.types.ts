import type { ListHeroColumnModel, ListHeroModel } from '@/components/ui/list_hero';
import type { BudgetLimitTag } from '@/modules/budget/utils/budget_hero';
import type { RowGlyph } from '@/modules/transactions/components/transaction_row.helpers';

export type BudgetHealth = 'on-track' | 'watch' | 'over';

export type BudgetStateKey = BudgetHealth | 'withinLimit';

export interface NamedBudgetVM {
  id: string;
  name: string;
  planned: number;
  spent: number;
  left: number;
  usedPct: number | undefined;
  usedLabel: string;
  balanceAmountLabel: string;
  ringColor: string;
  accessibilityLabel: string;
}

export interface CategoryBudgetRingRowVM {
  id: string;
  name: string;
  ringShare: number;
  ringColor: string;
  usedLabel: string;
  caption: string;
  amountLabel: string;
  amountCode: string;
  amountWord: string;
  amountWordColor: string;
  tag?: BudgetLimitTag;
  accessibilityLabel: string;
}

export interface CategoryUnassignedRowVM {
  name: string;
  caption: string;
  glyphName: RowGlyph['glyphName'];
  glyphColor: string;
  amountLabel: string;
  amountCode: string;
  amountWord: string;
  amountWordColor: string;
  accessibilityLabel: string;
}

export interface CategoryBudgetRowVM {
  categoryId: string;
  name: string;
  icon: string;
  color: string;
  planned: number;
  spent: number;
  left: number;
  usedPct: number;
  status: BudgetHealth;
  balanceAmountLabel: string;
  caption: string;
  tag: BudgetLimitTag | undefined;
  amountCode: string;
  amountWord: string;
  amountWordColor: string;
  ringColor: string;
  unassignedSpend: number;
  budgets: NamedBudgetVM[];
  /** Two or more budgets in the month: the row opens in place. */
  expands: boolean;
  ringRows: CategoryBudgetRingRowVM[];
  unassigned: CategoryUnassignedRowVM | undefined;
  accessibilityLabel: string;
}

export interface BudgetCategoriesSummaryVM {
  incomeLeft: number | undefined;
  incomeOver: boolean;
  categoryCountLabel: string;
  /** `undefined` exactly when the month has no budget rows. */
  hero: BudgetTabHeroVM | undefined;
}

export interface BudgetTabHeroVM {
  frame: Omit<ListHeroModel, 'mode' | 'columns'>;
  columns: {
    budgeted: ListHeroColumnModel;
    spent: ListHeroColumnModel;
    unbudgeted: ListHeroColumnModel;
    incomeLeft: ListHeroColumnModel;
  };
  setsIncome: boolean;
  captionStart: string;
  captionEnd: string;
}

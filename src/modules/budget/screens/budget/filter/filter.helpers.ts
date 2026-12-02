import { buildChipRow, type ChipRowModel } from '@/components/ui/chip_row.helpers';
import { Currency } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import {
  type MonthLifecycle,
  remainingLabel,
} from '@/modules/budget/screens/budget/budget.helpers';
import type {
  BudgetHealth,
  BudgetStateKey,
  CategoryBudgetRowVM,
} from '@/modules/budget/screens/budget/budget_categories.types';
import {
  budgetStateMembers,
  HERO_COUNTER_ORDER,
  HERO_COUNTER_STYLE,
} from '@/modules/budget/screens/budget/budget_categories_summary.helpers';
import type { BudgetFilter } from '@/modules/budget/screens/budget/filter/filter.store';
import { formatDisplayAmount } from '@/utils/format_amount';

export interface BudgetSectionHeader {
  title: string;
  meta: string | undefined;
}

function stateKeyOf(id: string | undefined, lifecycle: MonthLifecycle): BudgetStateKey | undefined {
  return HERO_COUNTER_ORDER[lifecycle].find((key) => key === id);
}

export function buildBudgetStateChips(
  lifecycle: MonthLifecycle,
  stateChip: BudgetStateKey | undefined,
): ChipRowModel[] {
  const items = HERO_COUNTER_ORDER[lifecycle].map((key) => {
    const { label, color } = HERO_COUNTER_STYLE[key];
    return { id: key, label, accessibilityLabel: label, lead: { kind: 'dot' as const, color } };
  });
  return buildChipRow(Strings.filterAll, items, stateChip);
}

export function pruneBudgetStateChip(
  stateChip: BudgetStateKey | undefined,
  lifecycle: MonthLifecycle,
): BudgetStateKey | undefined {
  return stateKeyOf(stateChip, lifecycle);
}

/** A press on the lit chip, on All or on an id outside the month's set turns All on. */
export function toggleBudgetStateChip(
  current: BudgetStateKey | undefined,
  pressedId: string | undefined,
  lifecycle: MonthLifecycle,
): BudgetStateKey | undefined {
  if (pressedId === current) return undefined;
  return stateKeyOf(pressedId, lifecycle);
}

function matchesStateChip(
  row: CategoryBudgetRowVM,
  stateChip: BudgetStateKey | undefined,
): boolean {
  if (stateChip === undefined) return true;
  const members: readonly BudgetHealth[] = budgetStateMembers(stateChip);
  return members.includes(row.status);
}

function matchesSearch(row: CategoryBudgetRowVM, query: string): boolean {
  if (!query) return true;
  return [row.name, ...row.budgets.map((budget) => budget.name)].some((name) =>
    name.toLowerCase().includes(query),
  );
}

export function filterBudgetRows(
  rows: readonly CategoryBudgetRowVM[],
  filter: BudgetFilter,
): CategoryBudgetRowVM[] {
  const query = filter.searchQuery.trim().toLowerCase();
  return rows.filter((row) => matchesStateChip(row, filter.stateChip) && matchesSearch(row, query));
}

export function isBudgetFilterOn(filter: BudgetFilter): boolean {
  return filter.stateChip !== undefined || filter.searchQuery.trim() !== '';
}

export function buildBudgetSectionHeader(input: {
  unfilteredTitle: string;
  totalCount: number;
  shownRows: readonly CategoryBudgetRowVM[];
  filterOn: boolean;
}): BudgetSectionHeader {
  if (!input.filterOn) return { title: input.unfilteredTitle, meta: undefined };
  const left = input.shownRows.reduce((sum, row) => sum + row.left, 0);
  const { magnitude, label } = remainingLabel(left);
  const amount = formatDisplayAmount(magnitude, Currency.EGP);
  return {
    title: Strings.budgetFilteredCategoryCountLabel(input.shownRows.length, input.totalCount),
    meta:
      label === 'over'
        ? Strings.budgetFilteredSumOver(amount)
        : Strings.budgetFilteredSumLeft(amount),
  };
}

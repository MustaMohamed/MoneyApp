import { buildChipRow, type ChipRowModel } from '@/components/ui/chip_row.helpers';
import { Currency } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import type { BudgetMonthGroupMap } from '@/modules/budget/entities/budget.entity';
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
import { BUDGET_GROUP_OPTIONS } from '@/modules/budget/screens/budget/components/set_budget_sheet.helpers';
import {
  BUDGET_NOT_GROUPED,
  type BudgetFilter,
  type BudgetGroupFilter,
  type BudgetSheetFilters,
} from '@/modules/budget/screens/budget/filter/filter.store';
import type { Category } from '@/modules/categories/entities/category.entity';
import {
  formatSelectionSummary,
  sameStringSet,
} from '@/modules/transactions/utils/filter_selection';
import { formatDisplayAmount } from '@/utils/format_amount';

export interface BudgetSectionHeader {
  title: string;
  meta: string | undefined;
}

interface BudgetSheetMatch {
  filters: BudgetSheetFilters;
  groupByCategoryId: BudgetMonthGroupMap;
}

export const BUDGET_GROUP_FILTER_OPTIONS: readonly { value: BudgetGroupFilter; label: string }[] = [
  ...BUDGET_GROUP_OPTIONS.map(({ value, label }) => ({ value, label })),
  { value: BUDGET_NOT_GROUPED, label: Strings.budget5030NotGroupedMetric },
];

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

function matchesSheet(
  row: CategoryBudgetRowVM,
  { filters, groupByCategoryId }: BudgetSheetMatch,
): boolean {
  const { categoryIds, groups } = filters;
  const matches = {
    categoryIds: categoryIds.length === 0 || categoryIds.includes(row.categoryId),
    groups:
      groups.length === 0 ||
      groups.includes(groupByCategoryId[row.categoryId] ?? BUDGET_NOT_GROUPED),
  } satisfies Record<keyof BudgetSheetFilters, boolean>;
  return Object.values(matches).every(Boolean);
}

export function filterBudgetRows(
  rows: readonly CategoryBudgetRowVM[],
  filter: BudgetFilter,
  sheet: BudgetSheetMatch,
): CategoryBudgetRowVM[] {
  const query = filter.searchQuery.trim().toLowerCase();
  return rows.filter(
    (row) =>
      matchesStateChip(row, filter.stateChip) &&
      matchesSearch(row, query) &&
      matchesSheet(row, sheet),
  );
}

export function isBudgetFilterOn(filter: BudgetFilter): boolean {
  return filter.stateChip !== undefined || filter.searchQuery.trim() !== '';
}

export function countBudgetSheetFilters(filters: BudgetSheetFilters): number {
  const picked = {
    categoryIds: filters.categoryIds.length > 0,
    groups: filters.groups.length > 0,
  } satisfies Record<keyof BudgetSheetFilters, boolean>;
  return Object.values(picked).filter(Boolean).length;
}

export function budgetSheetFiltersEqual(a: BudgetSheetFilters, b: BudgetSheetFilters): boolean {
  const same = {
    categoryIds: sameStringSet(a.categoryIds, b.categoryIds),
    groups: sameStringSet(a.groups, b.groups),
  } satisfies Record<keyof BudgetSheetFilters, boolean>;
  return Object.values(same).every(Boolean);
}

export function formatBudgetGroupSummary(groups: readonly BudgetGroupFilter[]): string {
  return formatSelectionSummary(
    BUDGET_GROUP_FILTER_OPTIONS.filter((option) => groups.includes(option.value)).map(
      (option) => option.label,
    ),
    Strings.filterAllGroups,
  );
}

/** The categories the month's rows or the sheet's picks hold; a deleted one is absent from `categories`. */
export function listBudgetFilterCategories(
  categories: readonly Category[],
  rows: readonly CategoryBudgetRowVM[],
  heldIds: readonly string[],
): Category[] {
  const listedIds = new Set([...rows.map((row) => row.categoryId), ...heldIds]);
  return categories.filter((category) => listedIds.has(category.id));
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

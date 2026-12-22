import { BudgetGroup, CategoryType, Currency } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import type { Budget } from '@/modules/budget/entities/budget.entity';
import { buildCategoryBudgetRows } from '@/modules/budget/screens/budget/budget.helpers';
import type { CategoryBudgetRowVM } from '@/modules/budget/screens/budget/budget_categories.types';
import { buildBudgetCategoriesSummary } from '@/modules/budget/screens/budget/budget_categories_summary.helpers';
import {
  budgetSheetFiltersEqual,
  buildBudgetSectionHeader,
  buildBudgetStateChips,
  countBudgetSheetFilters,
  filterBudgetRows,
  formatBudgetGroupSummary,
  isBudgetFilterOn,
  listBudgetFilterCategories,
  pruneBudgetStateChip,
  toggleBudgetStateChip,
} from '@/modules/budget/screens/budget/filter/filter.helpers';
import {
  BUDGET_NOT_GROUPED,
  type BudgetGroupFilter,
  type BudgetSheetFilters,
} from '@/modules/budget/screens/budget/filter/filter.store';
import type { Category } from '@/modules/categories/entities/category.entity';
import { formatDisplayAmountParts } from '@/utils/format_amount';

const NOW = '2026-01-01T00:00:00.000Z';
const TODAY = '2026-11-14';
const MONTH = '2026-11';
const LIMIT = 1000;
const EMPTY_MATCH = { filters: { categoryIds: [], groups: [] }, groupByCategoryId: {} };

interface Entry {
  id: string;
  name: string;
  budget: string;
  spent: number;
}

// Limit 1,000: 799.99 is On track, 800 and 1,000 are Watch (and Within limit), 1,000.01 is Over.
const WORKED: Entry[] = [
  { id: 'food', name: 'Food & Dining', budget: 'Groceries', spent: 799.99 },
  { id: 'transport', name: 'Transport', budget: 'Fuel', spent: 800 },
  { id: 'health', name: 'Health', budget: 'Running Gear', spent: 1000 },
  { id: 'leisure', name: 'Leisure', budget: 'Outings', spent: 1000.01 },
];

function category(id: string, name: string): Category {
  return {
    id,
    name,
    type: CategoryType.Expense,
    icon: 'tag',
    color: '#caa445',
    is_default: 0,
    sort_order: 0,
    budget_group: null,
    created_at: NOW,
    updated_at: NOW,
  };
}

function budget(categoryId: string, name: string, month: string): Budget {
  return {
    id: `b-${categoryId}`,
    category_id: categoryId,
    name,
    limit_amount: LIMIT,
    effective_from: month,
    created_at: NOW,
    updated_at: NOW,
  };
}

function rowsFor(entries: Entry[], month = MONTH, today = TODAY): CategoryBudgetRowVM[] {
  const spendByMonth: Record<string, Record<string, number>> = {};
  const spendByBudgetId: Record<string, number> = {};
  for (const entry of entries) {
    spendByMonth[entry.id] = { [month]: entry.spent };
    spendByBudgetId[`b-${entry.id}`] = entry.spent;
  }
  return buildCategoryBudgetRows({
    categories: entries.map((entry) => category(entry.id, entry.name)),
    budgets: entries.map((entry) => budget(entry.id, entry.budget, month)),
    spendByMonth,
    spendByBudgetId,
    yearMonth: month,
    currentMonth: today.slice(0, 7),
  }).rows;
}

const ROWS = rowsFor(WORKED);
const idsOf = (rows: readonly CategoryBudgetRowVM[]) => rows.map((row) => row.categoryId);
const ALL_IDS = WORKED.map((entry) => entry.id);
const sheetOf = (picks: Partial<BudgetSheetFilters>): BudgetSheetFilters => ({
  categoryIds: [],
  groups: [],
  ...picks,
});

describe('buildBudgetStateChips (MA-302)', () => {
  const OPEN_LABELS = [
    Strings.filterAll,
    Strings.budgetCategoriesStatusOver,
    Strings.budgetCategoriesStatusWatch,
    Strings.budgetCategoriesStatusOnTrack,
  ];
  const PAST_LABELS = [
    Strings.filterAll,
    Strings.budgetCategoriesStatusOver,
    Strings.budgetCategoryDetailStatusWithinLimit,
  ];

  it.each([
    ['current', '2026-11', 'provisional', OPEN_LABELS, [undefined, 'over', 'watch', 'on-track']],
    ['future', '2026-12', 'planned', OPEN_LABELS, [undefined, 'over', 'watch', 'on-track']],
    ['past', '2026-10', 'completed', PAST_LABELS, [undefined, 'over', 'withinLimit']],
  ] as const)(
    'a %s month reads its chip set, each dot in the colour of the hero counter beside it',
    (_when, month, lifecycle, labels, ids) => {
      const chips = buildBudgetStateChips(lifecycle, undefined);
      const counters =
        buildBudgetCategoriesSummary({
          rows: rowsFor(WORKED, month),
          expectedIncome: null,
          unbudgetedSpend: 0,
          selectedMonth: month,
          today: TODAY,
        }).hero?.frame.counters ?? [];

      expect(chips.map((chip) => chip.id)).toEqual(ids);
      expect(chips.map((chip) => chip.label)).toEqual(labels);
      expect(chips.map((chip) => chip.accessibilityLabel)).toEqual(labels);
      expect(chips[0]).toMatchObject({ lead: undefined, selected: true });
      expect(counters).toHaveLength(ids.length - 1);
      expect(chips.slice(1).map((chip) => chip.lead)).toEqual(
        counters.map((counter) => ({ kind: 'dot', color: counter.color })),
      );
      expect(chips.slice(1).some((chip) => chip.selected)).toBe(false);
    },
  );

  it('lights the stored chip and leaves All off', () => {
    const chips = buildBudgetStateChips('provisional', 'watch');

    expect(chips.map((chip) => [chip.id, chip.selected])).toEqual([
      [undefined, false],
      ['over', false],
      ['watch', true],
      ['on-track', false],
    ]);
  });
});

describe('filterBudgetRows (MA-302)', () => {
  it('reads the worked statuses on limit 1,000', () => {
    expect(ROWS.map((row) => row.status)).toEqual(['on-track', 'watch', 'watch', 'over']);
  });

  it.each([
    [undefined, ALL_IDS],
    ['over', ['leisure']],
    ['watch', ['transport', 'health']],
    ['on-track', ['food']],
    ['withinLimit', ['food', 'transport', 'health']],
  ] as const)('the %s chip keeps exactly its rows, in input order', (stateChip, ids) => {
    expect(idsOf(filterBudgetRows(ROWS, { stateChip, searchQuery: '' }, EMPTY_MATCH))).toEqual(ids);
  });

  it.each([
    ['  GEAR ', ['health']],
    ['DINING', ['food']],
    ['   ', ALL_IDS],
    ['', ALL_IDS],
  ] as const)(
    'a search %j matches a category or budget name, ignoring case and outer spaces',
    (searchQuery, ids) => {
      expect(
        idsOf(filterBudgetRows(ROWS, { stateChip: undefined, searchQuery }, EMPTY_MATCH)),
      ).toEqual(ids);
    },
  );

  it.each([
    ['watch', 'gear', ['health']],
    ['watch', ' fuel', ['transport']],
    ['over', 'gear', []],
    ['withinLimit', 'out', []],
  ] as const)('the %s chip with search %j keeps only rows matching both', (stateChip, q, ids) => {
    expect(idsOf(filterBudgetRows(ROWS, { stateChip, searchQuery: q }, EMPTY_MATCH))).toEqual(ids);
  });
});

describe('isBudgetFilterOn (MA-302)', () => {
  it.each([
    [undefined, '', false],
    [undefined, '   ', false],
    ['over', '', true],
    [undefined, ' gear ', true],
  ] as const)('chip %s with search %j is on: %s', (stateChip, searchQuery, on) => {
    expect(isBudgetFilterOn({ stateChip, searchQuery })).toBe(on);
  });
});

describe('pruneBudgetStateChip (MA-302)', () => {
  it.each([
    ['watch', 'completed', undefined],
    ['on-track', 'completed', undefined],
    ['withinLimit', 'provisional', undefined],
    ['withinLimit', 'planned', undefined],
    ['over', 'completed', 'over'],
    ['withinLimit', 'completed', 'withinLimit'],
    ['watch', 'provisional', 'watch'],
    [undefined, 'provisional', undefined],
  ] as const)('%s on a %s month reads %s', (stateChip, lifecycle, expected) => {
    expect(pruneBudgetStateChip(stateChip, lifecycle)).toBe(expected);
  });
});

describe('toggleBudgetStateChip (MA-302)', () => {
  it.each([
    ['the lit chip again', 'over', 'over', 'provisional', undefined],
    ['All', 'over', undefined, 'provisional', undefined],
    ['Over with All lit', undefined, 'over', 'provisional', 'over'],
    ['Watch with Over lit', 'over', 'watch', 'provisional', 'watch'],
    ['Watch on a completed month', undefined, 'watch', 'completed', undefined],
    ['an id outside the set', undefined, 'unknown', 'provisional', undefined],
  ] as const)('pressing %s', (_press, current, pressedId, lifecycle, expected) => {
    expect(toggleBudgetStateChip(current, pressedId, lifecycle)).toBe(expected);
  });
});

describe('buildBudgetSectionHeader (MA-302)', () => {
  it('with no filter on, reads the given title and no sum', () => {
    const unfilteredTitle = Strings.budgetCategoryCountLabel(ROWS.length);

    expect(
      buildBudgetSectionHeader({
        unfilteredTitle,
        totalCount: ROWS.length,
        shownRows: ROWS,
        filterOn: false,
      }),
    ).toEqual({ title: unfilteredTitle, meta: undefined });
  });

  it('with a filter on, reads shown of total and the shown rows left', () => {
    const shownRows = ROWS.filter(
      (row) => row.categoryId === 'food' || row.categoryId === 'transport',
    );

    expect(
      buildBudgetSectionHeader({
        unfilteredTitle: Strings.budgetCategoryCountLabel(7),
        totalCount: 7,
        shownRows,
        filterOn: true,
      }),
    ).toEqual({
      title: Strings.budgetFilteredCategoryCountLabel(2, 7),
      meta: Strings.budgetFilteredSumLeft(formatDisplayAmountParts(400.01, Currency.EGP).withCode),
    });
  });

  it('with a filter on and the shown rows past their limits, reads the over sum', () => {
    const shownRows = rowsFor([
      { id: 'housing', name: 'Housing', budget: 'Rent', spent: 1300 },
      { id: 'transport', name: 'Transport', budget: 'Fuel', spent: 800 },
    ]);

    expect(
      buildBudgetSectionHeader({
        unfilteredTitle: Strings.budgetCategoryCountLabel(7),
        totalCount: 7,
        shownRows,
        filterOn: true,
      }),
    ).toEqual({
      title: Strings.budgetFilteredCategoryCountLabel(2, 7),
      meta: Strings.budgetFilteredSumOver(formatDisplayAmountParts(100, Currency.EGP).withCode),
    });
  });

  it('with a filter on and the shown rows under one pound over, reads the over sum at the hero precision', () => {
    const shownRows = rowsFor([{ id: 'housing', name: 'Housing', budget: 'Rent', spent: 1000.4 }]);

    expect(
      buildBudgetSectionHeader({
        unfilteredTitle: Strings.budgetCategoryCountLabel(1),
        totalCount: 1,
        shownRows,
        filterOn: true,
      }),
    ).toEqual({
      title: Strings.budgetFilteredCategoryCountLabel(1, 1),
      meta: Strings.budgetFilteredSumOver(formatDisplayAmountParts(0.4, Currency.EGP).withCode),
    });
  });

  it('reads one of one in the singular', () => {
    expect(Strings.budgetFilteredCategoryCountLabel(1, 1)).not.toBe(
      Strings.budgetFilteredCategoryCountLabel(1, 2),
    );
  });
});

describe("filterBudgetRows with the sheet's filters (MA-353)", () => {
  // Leisure has no group for the month.
  const GROUPS = {
    food: BudgetGroup.Need,
    transport: BudgetGroup.Want,
    health: BudgetGroup.Savings,
  };
  const NO_CHIP_OR_SEARCH = { stateChip: undefined, searchQuery: '' };
  const matchOf = (picks: Partial<BudgetSheetFilters>) => ({
    filters: sheetOf(picks),
    groupByCategoryId: GROUPS,
  });

  it.each<[string, Partial<BudgetSheetFilters>, string[]]>([
    ['two picked categories', { categoryIds: ['leisure', 'food'] }, ['food', 'leisure']],
    ['the Savings group', { groups: [BudgetGroup.Savings] }, ['health']],
    [
      'the Need group or no group',
      { groups: [BudgetGroup.Need, BUDGET_NOT_GROUPED] },
      ['food', 'leisure'],
    ],
    [
      'both a picked category and a picked group',
      { categoryIds: ['food', 'transport'], groups: [BudgetGroup.Want] },
      ['transport'],
    ],
    ['a picked category the month lacks', { categoryIds: ['gone'] }, []],
  ])('keeps only the rows matching %s, in input order', (_picked, picks, ids) => {
    expect(idsOf(filterBudgetRows(ROWS, NO_CHIP_OR_SEARCH, matchOf(picks)))).toEqual(ids);
  });

  it('keeps only the rows matching the sheet, the chip and the search together', () => {
    const match = matchOf({ groups: [BudgetGroup.Need, BudgetGroup.Savings, BUDGET_NOT_GROUPED] });
    const shown = (stateChip: 'withinLimit' | undefined, searchQuery: string) =>
      idsOf(filterBudgetRows(ROWS, { stateChip, searchQuery }, match));

    expect(shown('withinLimit', '')).toEqual(['food', 'health']);
    expect(shown(undefined, 'u')).toEqual(['health', 'leisure']);
    expect(shown('withinLimit', 'u')).toEqual(['health']);
  });

  it('narrows by a given sheet and keeps every row with the sheet empty', () => {
    const picked = matchOf({ categoryIds: ['food'] });

    expect(idsOf(filterBudgetRows(ROWS, NO_CHIP_OR_SEARCH, picked))).toEqual(['food']);
    expect(filterBudgetRows(ROWS, NO_CHIP_OR_SEARCH, matchOf({}))).toEqual(ROWS);
  });
});

describe('countBudgetSheetFilters (MA-353)', () => {
  it.each<[Partial<BudgetSheetFilters>, number]>([
    [{}, 0],
    [{ categoryIds: ['food', 'car'] }, 1],
    [{ groups: [BudgetGroup.Need] }, 1],
    [{ categoryIds: ['food'], groups: [BudgetGroup.Need, BudgetGroup.Want] }, 2],
  ])('counts the sections holding a pick in %j as %i', (picks, count) => {
    expect(countBudgetSheetFilters(sheetOf(picks))).toBe(count);
  });
});

describe('budgetSheetFiltersEqual (MA-353)', () => {
  const base = sheetOf({
    categoryIds: ['food', 'car'],
    groups: [BudgetGroup.Need, BudgetGroup.Want],
  });

  it('ignores the order of the picks in both sections', () => {
    const reordered = sheetOf({
      categoryIds: ['car', 'food'],
      groups: [BudgetGroup.Want, BudgetGroup.Need],
    });
    expect(budgetSheetFiltersEqual(base, reordered)).toBe(true);
  });

  it.each<[string, Partial<BudgetSheetFilters>]>([
    ['category', { categoryIds: ['food', 'health'] }],
    ['group', { groups: [BudgetGroup.Need] }],
  ])('reads one different %s pick as different', (_section, picks) => {
    expect(budgetSheetFiltersEqual(base, { ...base, ...picks })).toBe(false);
  });
});

describe('formatBudgetGroupSummary (MA-353)', () => {
  const NEED = Strings.budget5030GroupNeed;
  const WANT = Strings.budget5030GroupWant;

  it('reads no picks as the all-groups label', () => {
    expect(formatBudgetGroupSummary([])).toBe(Strings.filterAllGroups);
  });

  it.each<[BudgetGroupFilter, string]>([
    [BudgetGroup.Need, NEED],
    [BudgetGroup.Want, WANT],
    [BudgetGroup.Savings, Strings.budget5030GroupSavings],
    [BUDGET_NOT_GROUPED, Strings.budget5030NotGroupedMetric],
  ])('reads the one pick %s as its option label', (group, label) => {
    expect(formatBudgetGroupSummary([group])).toBe(label);
  });

  it('joins two picks in option order, whatever order they were picked in', () => {
    expect(formatBudgetGroupSummary([BudgetGroup.Want, BudgetGroup.Need])).toBe(`${NEED}, ${WANT}`);
  });

  it('shows the first two of three picks in option order and counts the third', () => {
    expect(formatBudgetGroupSummary([BUDGET_NOT_GROUPED, BudgetGroup.Want, BudgetGroup.Need])).toBe(
      `${NEED}, ${WANT} +1`,
    );
  });
});

describe('listBudgetFilterCategories (MA-353)', () => {
  const CATEGORIES = [
    category('food', 'Food & Dining'),
    category('gifts', 'Gifts'),
    category('transport', 'Transport'),
    category('leisure', 'Leisure'),
  ];
  const MONTH_ROWS = ROWS.filter((row) => ['leisure', 'food'].includes(row.categoryId));
  const listed = (heldIds: string[]) =>
    listBudgetFilterCategories(CATEGORIES, MONTH_ROWS, heldIds).map((item) => item.id);

  it("lists the month's budgeted categories in category order", () => {
    expect(listed([])).toEqual(['food', 'leisure']);
  });

  it("adds a held category the month's rows lack, once and in its place", () => {
    expect(listed(['transport', 'food', 'transport'])).toEqual(['food', 'transport', 'leisure']);
  });

  it('leaves out a held category that no longer exists', () => {
    expect(listed(['deleted'])).toEqual(['food', 'leisure']);
  });
});

import { CURRENCY_CONFIG } from '@/constants/currency';
import { BudgetGroup, CategoryType, Currency } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import { Colors } from '@/constants/theme';
import { BADGE_TEXT_MIN_CONTRAST } from '@/modules/accounts/constants/account_badge_color';
import { contrastRatio } from '@/modules/accounts/constants/account_palette';
import type { Budget } from '@/modules/budget/entities/budget.entity';
import {
  buildBudgetCopyRows,
  buildBudgetRingRow,
  buildCategoryBudgetRows,
  computeBudgetHealth,
  computeCategoryHistory,
  computeStatus,
  previousYearMonth,
  remainingLabel,
  resolveBudgetPresentation,
  resolveBudgetRowTag,
  resolveLimitForMonth,
  type MonthResultVM,
  type UnbudgetedMonthResultVM,
} from '@/modules/budget/screens/budget/budget.helpers';
import type {
  BudgetCategoriesSummaryVM,
  BudgetTabHeroVM,
} from '@/modules/budget/screens/budget/budget_categories.types';
import {
  buildBudgetCategoriesSummary,
  buildBudgetHeroListModel,
  buildBudgetHeroSkeletonModel,
} from '@/modules/budget/screens/budget/budget_categories_summary.helpers';
import {
  BUDGET_HEALTH_ICONS,
  BUDGET_LIMIT_TAGS,
  budgetLimitTag,
} from '@/modules/budget/utils/budget_hero';
import { BUDGET_WARNING_PERCENT, budgetBandColor } from '@/modules/budget/utils/budget_summary';
import type { Category } from '@/modules/categories/entities/category.entity';
import {
  formatAmount,
  formatDisplayAmountParts,
  formatOwnedAmountParts,
} from '@/utils/format_amount';
import { ratioHeldAtTie } from '@/utils/money';

const NOW = '2026-05-01T00:00:00.000Z';
function row(
  category_id: string,
  limit_amount: number,
  effective_from: string,
  name = 'Budget',
  id = `${category_id}-${name}-${effective_from}`,
): Budget {
  return {
    id,
    category_id,
    name,
    limit_amount,
    effective_from,
    created_at: NOW,
    updated_at: NOW,
  };
}

function category(id: string, name: string, type = CategoryType.Expense): Category {
  return {
    id,
    name,
    type,
    icon: 'food',
    color: '#caa445',
    is_default: 0,
    sort_order: 0,
    budget_group: null,
    created_at: NOW,
    updated_at: NOW,
  };
}

describe('resolveLimitForMonth', () => {
  const rows = [
    row('a', 3000, '2026-03', 'Monthly'),
    row('a', 3500, '2026-05', 'Monthly'),
    row('a', 1500, '2026-05', 'Trip'),
  ];
  it('returns null before the first effective_from', () => {
    expect(resolveLimitForMonth(rows, 'a', '2026-02')).toBeNull();
  });
  it('returns only the explicit total for the requested month', () => {
    expect(resolveLimitForMonth(rows, 'a', '2026-03')).toBe(3000);
    expect(resolveLimitForMonth(rows, 'a', '2026-04')).toBeNull();
    expect(resolveLimitForMonth(rows, 'a', '2026-05')).toBe(5000);
    expect(resolveLimitForMonth(rows, 'a', '2026-06')).toBeNull();
  });
  it('returns null for an unknown category', () => {
    expect(resolveLimitForMonth(rows, 'z', '2026-05')).toBeNull();
  });
});

describe('computeStatus', () => {
  it('over when spent > limit', () => expect(computeStatus(1650, 1500)).toBe('over'));
  it('warning at exactly the threshold', () =>
    expect(computeStatus(BUDGET_WARNING_PERCENT * 10, 1000)).toBe('warning'));
  it('warning when spent == limit (not over)', () =>
    expect(computeStatus(1000, 1000)).toBe('warning'));
  it('under below the threshold', () => expect(computeStatus(500, 1000)).toBe('under'));
  it('under (guarded) when limit <= 0', () => expect(computeStatus(100, 0)).toBe('under'));
});

describe('budget categories ledger view models', () => {
  it('builds parent and child values and reconciles unassigned spending', () => {
    const result = buildCategoryBudgetRows({
      categories: [category('food', 'Food & Dining')],
      budgets: [
        row('food', 2000, '2026-07', 'Monthly meals', 'meals'),
        row('food', 500, '2026-07', 'Dining out', 'dining'),
      ],
      spendByMonth: { food: { '2026-07': 1900 } },
      spendByBudgetId: { meals: 1400, dining: 300 },
      yearMonth: '2026-07',
      currentMonth: '2026-07',
    });

    expect(result.rows[0]).toEqual(
      expect.objectContaining({
        planned: 2500,
        spent: 1900,
        left: 600,
        usedPct: 0.76,
        status: 'on-track',
        unassignedSpend: 200,
      }),
    );
    expect(result.rows[0].budgets).toEqual([
      expect.objectContaining({
        planned: 2000,
        spent: 1400,
        left: 600,
      }),
      expect.objectContaining({
        planned: 500,
        spent: 300,
        left: 200,
      }),
    ]);
    for (const budget of result.rows[0].budgets) {
      expect(budget).not.toHaveProperty('categorySharePct');
    }
    expect(result.rows[0].accessibilityLabel).toContain('76% used');
    expect(result.rows[0].budgets[0]?.accessibilityLabel).toContain('70% used');
  });

  it('describes an empty month without usage or status claims', () => {
    const result = buildBudgetCategoriesSummary({
      rows: [],
      expectedIncome: null,
      unbudgetedSpend: 0,
      selectedMonth: '2026-08',
      today: '2026-07-14',
    });

    expect(result.hero).toBeUndefined();
  });

  it.each([
    [799, 1000, 'on-track'],
    [800, 1000, 'watch'],
    [1000, 1000, 'watch'],
    [1001, 1000, 'over'],
  ] as const)('maps %s of %s to %s', (spent, planned, expected) => {
    expect(computeBudgetHealth(spent, planned)).toBe(expected);
  });

  it('separates unbudgeted spend and absent expected income', () => {
    const ledger = buildCategoryBudgetRows({
      categories: [category('food', 'Food & Dining'), category('car', 'Car')],
      budgets: [row('food', 2500, '2026-07', 'Monthly meals', 'meals')],
      spendByMonth: {
        food: { '2026-07': 1900 },
        car: { '2026-07': 450 },
      },
      spendByBudgetId: { meals: 1900 },
      yearMonth: '2026-07',
      currentMonth: '2026-07',
    });
    const result = buildBudgetCategoriesSummary({
      rows: ledger.rows,
      expectedIncome: null,
      unbudgetedSpend: ledger.unbudgetedSpend,
      selectedMonth: '2026-07',
      today: '2026-07-14',
    });

    expect(result.incomeLeft).toBeUndefined();
    expect(result.hero?.frame.amount).toBe(formatAmount(600));
    expect(result.hero?.columns).toMatchObject({
      budgeted: { value: formatAmount(2500) },
      spent: { value: formatAmount(1900) },
      unbudgeted: { value: formatAmount(450) },
    });
  });
});

describe('previousYearMonth', () => {
  it('returns the previous month in the same year', () => {
    expect(previousYearMonth('2026-07')).toBe('2026-06');
  });

  it('wraps January to previous December', () => {
    expect(previousYearMonth('2026-01')).toBe('2025-12');
  });
});

describe('resolveBudgetPresentation', () => {
  it.each([
    [false, false, 'coldLoading'],
    [false, true, 'coldError'],
    [true, false, 'content'],
    [true, true, 'contentWithError'],
  ] as const)('maps matching=%s and error=%s to %s', (hasMatchingSnapshot, loadError, expected) => {
    expect(resolveBudgetPresentation({ hasMatchingSnapshot, loadError })).toBe(expected);
  });
});

describe('buildBudgetCopyRows', () => {
  const categories = [
    category('food', 'Food & Dining'),
    category('car', 'Car'),
    category('salary', 'Salary', CategoryType.Income),
    category('rent', 'Rent'),
  ];

  const rows = [
    row('food', 3000, '2026-05', 'Monthly Food', 'food-may'),
    row('food', 3500, '2026-06', 'Monthly Food', 'food-monthly-jun'),
    row('food', 1500, '2026-06', 'Alexandria Trip Food', 'food-trip-jun'),
    row('food', 4200, '2026-07', 'Monthly Food', 'food-monthly-jul'),
    row('car', 1200, '2026-06', 'Fuel', 'car-fuel-jun'),
    row('rent', 5000, '2026-05', 'Rent', 'rent-may'),
    row('salary', 10000, '2026-06', 'Salary', 'salary-jun'),
  ];

  it('builds copy rows from source-month expense budgets only', () => {
    const vm = buildBudgetCopyRows({
      rows,
      categories,
      sourceMonth: '2026-06',
      targetMonth: '2026-07',
      sourceGroupByCategoryId: {},
      targetGroupByCategoryId: {},
    });

    expect(vm).toEqual([
      {
        id: 'food-monthly-jun',
        categoryId: 'food',
        categoryName: 'Food & Dining',
        name: 'Monthly Food',
        icon: 'food',
        color: '#caa445',
        amount: 3500,
        status: 'will-replace',
      },
      {
        id: 'food-trip-jun',
        categoryId: 'food',
        categoryName: 'Food & Dining',
        name: 'Alexandria Trip Food',
        icon: 'food',
        color: '#caa445',
        amount: 1500,
        status: 'new',
      },
      {
        id: 'car-fuel-jun',
        categoryId: 'car',
        categoryName: 'Car',
        name: 'Fuel',
        icon: 'food',
        color: '#caa445',
        amount: 1200,
        status: 'new',
      },
    ]);
  });

  it('returns an empty checklist when the source month has no active budgets', () => {
    expect(
      buildBudgetCopyRows({
        rows: [row('food', 3000, '2026-05', 'Monthly Food')],
        categories: [category('food', 'Food & Dining')],
        sourceMonth: '2026-06',
        targetMonth: '2026-07',
        sourceGroupByCategoryId: {},
        targetGroupByCategoryId: {},
      }),
    ).toEqual([]);
  });

  it('copies only categories with explicit budgets in the source month', () => {
    const vm = buildBudgetCopyRows({
      rows,
      categories,
      sourceMonth: '2026-07',
      targetMonth: '2026-08',
      sourceGroupByCategoryId: {},
      targetGroupByCategoryId: {},
    });

    expect(vm).toEqual([
      {
        id: 'food-monthly-jul',
        categoryId: 'food',
        categoryName: 'Food & Dining',
        name: 'Monthly Food',
        icon: 'food',
        color: '#caa445',
        amount: 4200,
        status: 'new',
      },
    ]);
  });

  it("gives each row the source month's group, else the target month's, else undefined", () => {
    const vm = buildBudgetCopyRows({
      rows: [...rows, row('rent', 900, '2026-06', 'Rent', 'rent-jun')],
      categories,
      sourceMonth: '2026-06',
      targetMonth: '2026-07',
      sourceGroupByCategoryId: { food: BudgetGroup.Need },
      targetGroupByCategoryId: { food: BudgetGroup.Want, car: BudgetGroup.Want },
    });

    expect(vm.map((r) => [r.id, r.group])).toEqual([
      ['food-monthly-jun', BudgetGroup.Need],
      ['food-trip-jun', BudgetGroup.Need],
      ['car-fuel-jun', BudgetGroup.Want],
      ['rent-jun', undefined],
    ]);
    expect(vm.every((r) => Object.hasOwn(r, 'group'))).toBe(true);
  });

  it('tags will-replace when the target name differs only by case or edge spaces', () => {
    const vm = buildBudgetCopyRows({
      rows: [
        row('food', 3000, '2026-06', 'Monthly Food', 'food-monthly-jun'),
        row('food', 3200, '2026-07', '  monthly FOOD ', 'food-monthly-jul'),
        row('car', 1200, '2026-06', 'Fuel', 'car-fuel-jun'),
        row('car', 1300, '2026-07', 'fuel', 'car-fuel-jul'),
      ],
      categories,
      sourceMonth: '2026-06',
      targetMonth: '2026-07',
      sourceGroupByCategoryId: {},
      targetGroupByCategoryId: {},
    });

    expect(vm.map((r) => [r.id, r.status])).toEqual([
      ['food-monthly-jun', 'will-replace'],
      ['car-fuel-jun', 'will-replace'],
    ]);
  });
});

describe('computeCategoryHistory', () => {
  const results: MonthResultVM[] = [
    {
      yearMonth: '2026-02',
      limit: 3000,
      spent: 2400,
      delta: 600,
      status: 'warning',
      isProvisional: false,
      lifecycle: 'completed',
    },
    {
      yearMonth: '2026-03',
      limit: 3000,
      spent: 3200,
      delta: -200,
      status: 'over',
      isProvisional: false,
      lifecycle: 'completed',
    },
    {
      yearMonth: '2026-04',
      limit: 3000,
      spent: 2750,
      delta: 250,
      status: 'warning',
      isProvisional: false,
      lifecycle: 'completed',
    },
    {
      yearMonth: '2026-05',
      limit: 3000,
      spent: 2400,
      delta: 600,
      status: 'warning',
      isProvisional: true,
      lifecycle: 'provisional',
    },
    {
      yearMonth: '2026-06',
      limit: 3000,
      spent: 0,
      delta: 3000,
      status: 'under',
      isProvisional: false,
      lifecycle: 'planned',
    },
  ];
  it('keeps every bar and counts the figures over completed months only', () => {
    const h = computeCategoryHistory(results);
    expect(h.results.map((r) => r.yearMonth)).toEqual([
      '2026-02',
      '2026-03',
      '2026-04',
      '2026-05',
      '2026-06',
    ]);
    expect(h.monthsTotal).toBe(3);
    expect(h.monthsCompleted).toBe(3);
    expect(h.monthsUnder).toBe(2);
    expect(h.netBanked).toBe(650);
    expect(h.avgPerMonth).toBe((2400 + 3200 + 2750) / 3);
  });
  it('zero-safe with no months', () => {
    const h = computeCategoryHistory([]);
    expect(h).toEqual({
      results: [],
      netBanked: 0,
      avgPerMonth: 0,
      monthsUnder: 0,
      monthsTotal: 0,
      monthsCompleted: 0,
    });
  });
  it('keeps the last six of eight completed rows and counts the figures over those six', () => {
    const spends = [100, 200, 300, 400, 3500, 600, 700, 800];
    const rows: MonthResultVM[] = spends.map((spent, i) => ({
      yearMonth: `2026-0${i + 1}`,
      limit: 3000,
      spent,
      delta: 3000 - spent,
      status: spent > 3000 ? 'over' : 'under',
      isProvisional: false,
      lifecycle: 'completed',
    }));
    const h = computeCategoryHistory(rows);
    expect(h.results.map((r) => r.yearMonth)).toEqual([
      '2026-03',
      '2026-04',
      '2026-05',
      '2026-06',
      '2026-07',
      '2026-08',
    ]);
    expect(h.monthsTotal).toBe(6);
    expect(h.monthsCompleted).toBe(6);
    expect(h.monthsUnder).toBe(5);
    expect(h.avgPerMonth).toBe((300 + 400 + 3500 + 600 + 700 + 800) / 6);
    expect(h.netBanked).toBe(6 * 3000 - (300 + 400 + 3500 + 600 + 700 + 800));
  });
  it('draws the first budgeted month in progress alone (S24) with nothing counted', () => {
    const h = computeCategoryHistory([results[3]]);
    expect(h.results.map((r) => r.yearMonth)).toEqual(['2026-05']);
    expect(h.monthsTotal).toBe(0);
    expect(h.monthsCompleted).toBe(0);
    expect(h.monthsUnder).toBe(0);
    expect(h.netBanked).toBe(0);
    expect(h.avgPerMonth).toBe(0);
  });
  it('keeps a planned month alone as its bar', () => {
    const h = computeCategoryHistory([results[4]]);
    expect(h.results.map((r) => r.yearMonth)).toEqual(['2026-06']);
    expect(h.results[0].lifecycle).toBe('planned');
    expect(h.monthsTotal).toBe(0);
    expect(h.monthsCompleted).toBe(0);
  });
  it('counts a completed selected month with no budget in Avg / mo only', () => {
    const unbudgeted: UnbudgetedMonthResultVM = {
      yearMonth: '2026-05',
      spent: 1300,
      isProvisional: false,
      lifecycle: 'completed',
      limit: undefined,
      delta: undefined,
      status: undefined,
    };
    const h = computeCategoryHistory([results[0], results[1], unbudgeted]);
    expect(h.results.map((r) => r.yearMonth)).toEqual(['2026-02', '2026-03', '2026-05']);
    expect(h.results[2].limit).toBeUndefined();
    expect(h.monthsCompleted).toBe(3);
    expect(h.avgPerMonth).toBe((2400 + 3200 + 1300) / 3);
    expect(h.monthsTotal).toBe(2);
    expect(h.monthsUnder).toBe(1);
    expect(h.netBanked).toBe(400);
  });
});

describe('budgetBandColor', () => {
  it('0 and 49 of 100 → budgetUnder, 50 → budgetSteady (exactly 50%)', () => {
    expect(budgetBandColor(0, 100)).toBe(Colors.dark.budgetUnder);
    expect(budgetBandColor(49, 100)).toBe(Colors.dark.budgetUnder);
    expect(budgetBandColor(50, 100)).toBe(Colors.dark.budgetSteady);
  });
  it('79 of 100 → budgetSteady, 80 → budgetWatch (exactly 80%)', () => {
    expect(budgetBandColor(79, 100)).toBe(Colors.dark.budgetSteady);
    expect(budgetBandColor(80, 100)).toBe(Colors.dark.budgetWatch);
  });
  it('89 of 100 → budgetWatch, 90 → budgetNear (exactly 90%)', () => {
    expect(budgetBandColor(89, 100)).toBe(Colors.dark.budgetWatch);
    expect(budgetBandColor(90, 100)).toBe(Colors.dark.budgetNear);
  });
  it('100 of 100 → budgetNear (exactly 100% — boundary: near, NOT over), 101 and 500 → budgetOver', () => {
    expect(budgetBandColor(100, 100)).toBe(Colors.dark.budgetNear);
    expect(budgetBandColor(101, 100)).toBe(Colors.dark.budgetOver);
    expect(budgetBandColor(500, 100)).toBe(Colors.dark.budgetOver);
  });
});

// 2399.2 / 2999 is 0.7999999999999999 and 1110.6 / 1234 is 0.8999999999999999: one float step under the boundary.
describe('colour steps and the 80% warning change exactly on their boundary (MA-112)', () => {
  it.each([
    ['80%', 2399.2, 2399.19, 2999, Colors.dark.budgetWatch, Colors.dark.budgetSteady],
    ['90%', 1110.6, 1110.59, 1234, Colors.dark.budgetNear, Colors.dark.budgetWatch],
    ['50%', 500, 499.99, 1000, Colors.dark.budgetSteady, Colors.dark.budgetUnder],
  ] as const)(
    'budgetBandColor opens the %s step at %p and not at %p of %p',
    (_step, onBoundary, oneCentUnder, limit, opened, below) => {
      expect({
        onBoundary: budgetBandColor(onBoundary, limit),
        oneCentUnder: budgetBandColor(oneCentUnder, limit),
      }).toEqual({ onBoundary: opened, oneCentUnder: below });
    },
  );

  it('budgetBandColor reads a spend that ties its limit to the cent as near, and one cent past it as over', () => {
    expect({
      tie: budgetBandColor(1000, 1000),
      floatTie: budgetBandColor(0.1 + 0.2, 0.3),
      oneCentOver: budgetBandColor(1000.01, 1000),
    }).toEqual({
      tie: Colors.dark.budgetNear,
      floatTie: Colors.dark.budgetNear,
      oneCentOver: Colors.dark.budgetOver,
    });
  });

  it('budgetBandColor keeps budgetUnder with nothing to divide by', () => {
    expect(budgetBandColor(5, 0)).toBe(Colors.dark.budgetUnder);
  });

  it('computeStatus reads warning at 2,399.20 of 2,999 and under one cent below', () => {
    expect({
      onBoundary: computeStatus(2399.2, 2999),
      oneCentUnder: computeStatus(2399.19, 2999),
    }).toEqual({ onBoundary: 'warning', oneCentUnder: 'under' });
  });

  // 79.96 + 0.02 + 0.02 is 79.99999999999999, a sum that prints 80 and is 80 to the cent.
  it('computeBudgetHealth reads watch at 2,399.20 of 2,999 and at a float sum of 80 on 100, and on-track one cent below', () => {
    expect({
      onBoundary: computeBudgetHealth(2399.2, 2999),
      floatSum: computeBudgetHealth(79.96 + 0.02 + 0.02, 100),
      oneCentUnder: computeBudgetHealth(2399.19, 2999),
    }).toEqual({ onBoundary: 'watch', floatSum: 'watch', oneCentUnder: 'on-track' });
  });

  const summaryOf = (limit: number, spend: number) => {
    const { rows, unbudgetedSpend } = buildCategoryBudgetRows({
      categories: [category('food', 'Food & Dining')],
      budgets: [row('food', limit, '2026-07', 'Monthly meals', 'meals')],
      spendByMonth: { food: { '2026-07': spend } },
      spendByBudgetId: { meals: spend },
      yearMonth: '2026-07',
      currentMonth: '2026-07',
    });
    const { hero } = buildBudgetCategoriesSummary({
      rows,
      expectedIncome: null,
      unbudgetedSpend,
      selectedMonth: '2026-07',
      today: '2026-07-14',
    });
    return { usedLabel: hero?.frame.rail.accessibilityLabel, barColor: hero?.frame.rail.color };
  };

  it('the summary bar prints 80% used in the 80% colour from exactly 80%, and in the 50 to 79% colour from 79.5%', () => {
    const usedLabel = Strings.budgetCategoriesSummaryUsed(80);

    expect({
      at795Of1000: summaryOf(1000, 795),
      at800Of1000: summaryOf(1000, 800),
      onFloatBoundary: summaryOf(2999, 2399.2),
    }).toEqual({
      at795Of1000: { usedLabel, barColor: Colors.dark.budgetSteady },
      at800Of1000: { usedLabel, barColor: Colors.dark.budgetWatch },
      onFloatBoundary: { usedLabel, barColor: Colors.dark.budgetWatch },
    });
  });
});

// (145 / 1000) * 100 is 14.499999999999998: a half that a float quotient rounds down.
describe('the Categories lens prints whole percents with a half rounded up (MA-112)', () => {
  const ledger = (budgets: Budget[], spendByBudgetId: Record<string, number>, spend: number) => {
    const { rows, unbudgetedSpend } = buildCategoryBudgetRows({
      categories: [category('food', 'Food & Dining')],
      budgets,
      spendByMonth: { food: { '2026-07': spend } },
      spendByBudgetId,
      yearMonth: '2026-07',
      currentMonth: '2026-07',
    });
    const summary = buildBudgetCategoriesSummary({
      rows,
      expectedIncome: null,
      unbudgetedSpend,
      selectedMonth: '2026-07',
      today: '2026-07-14',
    });
    return { row: rows[0], summary };
  };

  it('a budget of 1,000 with 145 spent reads 15% on the named budget, on its category row and in both accessibility labels', () => {
    const { row: categoryRow } = ledger(
      [row('food', 1000, '2026-07', 'Monthly meals', 'meals')],
      { meals: 145 },
      145,
    );

    expect(categoryRow).toMatchObject({
      caption: Strings.budgetCategoriesSpentPlannedUsed('145', '1,000', 15),
      accessibilityLabel: Strings.budgetCategoriesCategoryA11y(
        'Food & Dining',
        '145',
        '1,000',
        15,
        '855',
        'left',
        undefined,
      ),
      budgets: [
        {
          usedLabel: '15%',
          accessibilityLabel: Strings.budgetCategoriesBudgetA11y(
            'Monthly meals',
            '145',
            '1,000',
            15,
            '855',
            'left',
          ),
        },
      ],
    });
  });

  it('a budget of 1,000 with 145 spent reads 15% used in the summary', () => {
    const { summary } = ledger(
      [row('food', 1000, '2026-07', 'Monthly meals', 'meals')],
      { meals: 145 },
      145,
    );

    expect(summary.hero?.frame.rail.accessibilityLabel).toBe(
      Strings.budgetCategoriesSummaryUsed(15),
    );
  });
});

describe('remainingLabel', () => {
  it('positive remaining → { magnitude, label: "left" }', () => {
    expect(remainingLabel(1800)).toEqual({ magnitude: 1800, label: 'left' });
  });
  it('zero remaining → { magnitude: 0, label: "left" }', () => {
    expect(remainingLabel(0)).toEqual({ magnitude: 0, label: 'left' });
  });
  it('negative remaining → { magnitude: 350, label: "over" }', () => {
    expect(remainingLabel(-350)).toEqual({ magnitude: 350, label: 'over' });
  });
  it('large negative → absolute magnitude', () => {
    expect(remainingLabel(-10000)).toEqual({ magnitude: 10000, label: 'over' });
  });
  it('under half a cent on either side of zero → { magnitude: 0, label: "left" }, and 0.3 over stays over', () => {
    expect(remainingLabel(-0.3)).toEqual({ magnitude: 0.3, label: 'over' });
    expect(remainingLabel(0.1 + 0.2 - 0.3)).toEqual({ magnitude: 0, label: 'left' });
    expect(remainingLabel(0.3 - (0.1 + 0.2))).toEqual({ magnitude: 0, label: 'left' });
  });
});

// 0.1 + 0.2 is 0.30000000000000004: a spend one float step past a limit of 0.3, a tie to the cent.
describe('figures under half a cent and spends that tie their limit to the cent (MA-158)', () => {
  it('computeStatus reads warning at the tie and over 0.01 past it', () => {
    expect(computeStatus(0.31, 0.3)).toBe('over');
    expect(computeStatus(0.1 + 0.2, 0.3)).toBe('warning');
  });

  it('computeBudgetHealth reads watch at the tie and over 0.01 past it', () => {
    expect(computeBudgetHealth(0.31, 0.3)).toBe('over');
    expect(computeBudgetHealth(0.1 + 0.2, 0.3)).toBe('watch');
  });

  const ledger = (spend: number) => {
    const { rows, unbudgetedSpend } = buildCategoryBudgetRows({
      categories: [category('food', 'Food & Dining')],
      budgets: [row('food', 0.3, '2026-07', 'Monthly meals', 'meals')],
      spendByMonth: { food: { '2026-07': spend } },
      spendByBudgetId: { meals: spend },
      yearMonth: '2026-07',
      currentMonth: '2026-07',
    });
    const summary = buildBudgetCategoriesSummary({
      rows,
      expectedIncome: null,
      unbudgetedSpend,
      selectedMonth: '2026-07',
      today: '2026-07-14',
    });
    return { row: rows[0], budget: rows[0]?.budgets[0], summary };
  };

  it('the category row, its named budget and the summary read left at the tie and over 0.01 past it', () => {
    const over = ledger(0.31);
    expect(over.row).toMatchObject({
      status: 'over',
      amountWord: Strings.budgetCategoryDetailBudgetOver,
    });
    expect(over.budget).toMatchObject({ ringColor: Colors.dark.budgetOver });
    expect(over.row.ringRows[0].amountWord).toBe(Strings.budgetCategoryDetailBudgetOver);
    expect(over.summary.hero?.frame).toMatchObject({
      currencyCode: Strings.budgetCategoryDetailHeroOverCode('EGP'),
      amountColor: Colors.dark.negative,
      rail: { color: Colors.dark.budgetOver },
    });
    expect(over.summary.hero?.frame.counters?.[0]?.value).toBe(
      Strings.budgetCategoriesStatusCount(1, Strings.budgetCategoriesStatusOver.toLowerCase()),
    );

    const tie = ledger(0.1 + 0.2);
    expect(tie.row).toMatchObject({
      status: 'watch',
      amountWord: Strings.budgetCategoryDetailBudgetLeft,
    });
    expect(tie.budget).toMatchObject({ ringColor: Colors.dark.budgetNear });
    expect(tie.row.ringRows[0].amountWord).toBe(Strings.budgetCategoryDetailBudgetLeft);
    expect(tie.summary.hero?.frame).toMatchObject({
      currencyCode: 'EGP',
      amountColor: undefined,
      rail: { color: Colors.dark.budgetNear },
    });
    expect(tie.summary.hero?.frame.counters?.[0]?.value).toBe(
      Strings.budgetCategoriesStatusCount(0, Strings.budgetCategoriesStatusOver.toLowerCase()),
    );
  });

  it('no unassigned spend shows for a leftover under half a cent, and 0.01 unassigned is kept', () => {
    const unassigned = (categorySpend: number): number | undefined =>
      buildCategoryBudgetRows({
        categories: [category('food', 'Food & Dining')],
        budgets: [row('food', 1, '2026-07', 'Monthly meals', 'meals')],
        spendByMonth: { food: { '2026-07': categorySpend } },
        spendByBudgetId: { meals: 0.3 },
        yearMonth: '2026-07',
        currentMonth: '2026-07',
      }).rows[0]?.unassignedSpend;

    expect(unassigned(0.31)).toBeCloseTo(0.01);
    expect(unassigned(0.1 + 0.2)).toBe(0);
  });

  it("the hero's Unbudgeted reads a spend under half a cent as 0, and 0.3 as 0.30 in the watch colour", () => {
    const unbudgeted = (unbudgetedSpend: number) =>
      buildBudgetCategoriesSummary({
        rows: buildCategoryBudgetRows({
          categories: [category('food', 'Food & Dining')],
          budgets: [row('food', 1000, '2026-07', 'Monthly meals', 'meals')],
          spendByMonth: {},
          spendByBudgetId: {},
          yearMonth: '2026-07',
          currentMonth: '2026-07',
        }).rows,
        expectedIncome: null,
        unbudgetedSpend,
        selectedMonth: '2026-07',
        today: '2026-07-14',
      }).hero?.columns.unbudgeted;

    expect(unbudgeted(0.3)).toMatchObject({
      value: formatOwnedAmountParts(0.3, Currency.EGP).value,
      valueColor: Colors.dark.budgetWatch,
    });
    expect(unbudgeted(0.1 + 0.2 - 0.3)).toMatchObject({
      value: formatAmount(0),
      valueColor: undefined,
    });
  });

  const historyMonth = (limit: number, spent: number, delta: number): MonthResultVM => ({
    yearMonth: '2026-02',
    limit,
    spent,
    delta,
    status: 'warning',
    isProvisional: false,
    lifecycle: 'completed',
  });

  it('computeCategoryHistory counts a month that ties its limit as under with a zero delta, and 0.01 past it as over', () => {
    const over = computeCategoryHistory([historyMonth(0.3, 0.31, 0.3 - 0.31)]);
    expect(over.monthsUnder).toBe(0);
    expect(over.results[0]?.delta).toBe(0.3 - 0.31);

    const tie = computeCategoryHistory([historyMonth(0.3, 0.1 + 0.2, 0.3 - (0.1 + 0.2))]);
    expect(tie.results[0]?.delta).toBe(0);
    expect(tie.monthsUnder).toBe(1);
    expect(tie.netBanked).toBe(0);
  });

  it('computeCategoryHistory reads positive zero where two named budgets sum one float step past the spend', () => {
    const history = computeCategoryHistory([historyMonth(0.1 + 0.2, 0.3, 0.1 + 0.2 - 0.3)]);
    expect(Object.is(history.results[0]?.delta, 0)).toBe(true);
    expect(Object.is(history.netBanked, 0)).toBe(true);
    expect(history.monthsUnder).toBe(1);
  });

  it('computeCategoryHistory banks 0 when deltas of 0.3, -0.1 and -0.2 leave a float leftover', () => {
    const history = computeCategoryHistory([
      historyMonth(1, 0.7, 0.3),
      historyMonth(1, 1.1, -0.1),
      historyMonth(1, 1.2, -0.2),
    ]);
    expect(history.netBanked).toBe(0);
  });

  it('computeCategoryHistory returns a spend under half a cent as 0', () => {
    expect(computeCategoryHistory([historyMonth(0.3, 5.5e-17, 0.3)]).results[0]?.spent).toBe(0);
  });
});

describe('Income left keeps its sign and reads Income left, Over income or Set income (MA-287)', () => {
  const summaryWith = (expectedIncome: number | null, budgeted: number) => {
    const { rows, unbudgetedSpend } = buildCategoryBudgetRows({
      categories: [category('food', 'Food & Dining')],
      budgets: [row('food', budgeted, '2026-11', 'Monthly meals', 'meals')],
      spendByMonth: {},
      spendByBudgetId: {},
      yearMonth: '2026-11',
      currentMonth: '2026-11',
    });
    return buildBudgetCategoriesSummary({
      rows,
      expectedIncome,
      unbudgetedSpend,
      selectedMonth: '2026-11',
      today: '2026-11-14',
    });
  };

  it('income 1,000 and budgets 600 leaves 400 under Income left', () => {
    const summary = summaryWith(1000, 600);

    expect(summary.incomeLeft).toBe(400);
    expect(summary.incomeOver).toBe(false);
    expect(summary.hero?.columns.incomeLeft.label).toBe(Strings.budgetCategoriesSummaryIncomeLeft);
    expect(summary.hero?.columns.incomeLeft.value).toBe(formatAmount(400));
  });

  it('budgets equal to income leave 0 under Income left', () => {
    const summary = summaryWith(1000, 1000);

    expect(summary.incomeLeft).toBe(0);
    expect(summary.incomeOver).toBe(false);
    expect(summary.hero?.columns.incomeLeft.label).toBe(Strings.budgetCategoriesSummaryIncomeLeft);
    expect(summary.hero?.columns.incomeLeft.value).toBe(formatAmount(0));
  });

  it('budgets a cent above income read Over income with the difference as a positive amount', () => {
    const summary = summaryWith(1000, 1000.01);

    expect(summary.incomeOver).toBe(true);
    expect(summary.incomeLeft).toBeLessThan(0);
    expect(summary.hero?.columns.incomeLeft.label).toBe(Strings.budgetCategoriesSummaryOverIncome);
    expect(summary.hero?.columns.incomeLeft.value).toBe(formatAmount(0.01));
  });

  it('budgets under a cent above income are not over and read 0', () => {
    const summary = summaryWith(1000, 1000.004);

    expect(summary.incomeOver).toBe(false);
    expect(summary.hero?.columns.incomeLeft.label).toBe(Strings.budgetCategoriesSummaryIncomeLeft);
    expect(summary.hero?.columns.incomeLeft.value).toBe(formatAmount(0));
  });

  it('no expected income leaves the figure undefined and reads Set income', () => {
    const summary = summaryWith(null, 600);

    expect(summary.incomeLeft).toBeUndefined();
    expect(summary.incomeOver).toBe(false);
    expect(summary.hero?.columns.incomeLeft.label).toBe(Strings.budgetCategoriesSummaryIncomeLeft);
    expect(summary.hero?.columns.incomeLeft.value).toBe(Strings.budgetCategoriesSetIncome);
  });
});

describe('the budget tab hero (MA-346)', () => {
  const EGP = CURRENCY_CONFIG[Currency.EGP].code;
  // Seven budgets summing 29,200; A1 spends 21,129 as 1 over, 2 watch and 4 on track.
  const LIMITS = [2000, 3000, 4000, 8000, 6000, 4000, 2200];
  const A1_SPENT = [2300, 2700, 3400, 5000, 4000, 2500, 1229];
  // S04 spends 27,950 as 2 over and 5 within limit.
  const S04_SPENT = [2300, 3200, 3900, 7500, 5800, 3600, 1650];
  // 29,500: the budgets passed by 300.
  const S34_SPENT = [2300, 2700, 3400, 13371, 4000, 2500, 1229];
  const NONE_SPENT = LIMITS.map(() => 0);

  function summaryFor({
    month,
    today,
    spent,
    limits = LIMITS,
    unbudgeted = 0,
    income = 40000,
  }: {
    month: string;
    today: string;
    spent: number[];
    limits?: number[];
    unbudgeted?: number;
    income?: number | null;
  }): BudgetCategoriesSummaryVM {
    const ids = limits.map((_, index) => `c${index}`);
    const spendByMonth: Record<string, Record<string, number>> = {
      taxi: { [month]: unbudgeted },
    };
    const spendByBudgetId: Record<string, number> = {};
    ids.forEach((id, index) => {
      spendByMonth[id] = { [month]: spent[index] };
      spendByBudgetId[`b-${id}`] = spent[index];
    });
    const ledger = buildCategoryBudgetRows({
      categories: [...ids.map((id) => category(id, id)), category('taxi', 'Taxi')],
      budgets: limits.map((limit, index) =>
        row(ids[index], limit, month, 'Monthly', `b-${ids[index]}`),
      ),
      spendByMonth,
      spendByBudgetId,
      yearMonth: month,
      currentMonth: today.slice(0, 7),
    });
    return buildBudgetCategoriesSummary({
      rows: ledger.rows,
      expectedIncome: income,
      unbudgetedSpend: ledger.unbudgetedSpend,
      selectedMonth: month,
      today,
    });
  }

  function heroOf(summary: BudgetCategoriesSummaryVM): BudgetTabHeroVM {
    expect(summary.hero).toBeDefined();
    return summary.hero!;
  }

  const counter = (value: string, icon: string, color: string) => ({
    icon,
    color,
    value,
    accessibilityLabel: value,
  });
  const overCounter = (n: number) =>
    counter(
      Strings.budgetCategoriesStatusCount(n, Strings.budgetCategoriesStatusOver.toLowerCase()),
      'alert-circle',
      Colors.dark.negative,
    );
  const watchCounter = (n: number) =>
    counter(
      Strings.budgetCategoriesStatusCount(n, Strings.budgetCategoriesStatusWatch.toLowerCase()),
      'trending-up',
      Colors.dark.budgetWatch,
    );
  const onTrackCounter = (n: number) =>
    counter(
      Strings.budgetCategoriesStatusCount(n, Strings.budgetCategoriesStatusOnTrack.toLowerCase()),
      'check-circle',
      Colors.dark.positive,
    );
  const withinLimitCounter = (n: number) =>
    counter(
      Strings.budgetCategoriesStatusCount(
        n,
        Strings.budgetCategoryDetailStatusWithinLimit.toLowerCase(),
      ),
      'check-circle',
      Colors.dark.positive,
    );

  it('A1, the current month, reads what is left to spend, the four figures, the month tick and three counts', () => {
    const hero = heroOf(
      summaryFor({ month: '2026-11', today: '2026-11-14', spent: A1_SPENT, unbudgeted: 1240 }),
    );

    expect(hero.frame.title).toBe(Strings.budgetHeroLeftToSpend);
    expect(hero.frame.monthLabel).toBe('November');
    expect(hero.frame.amount).toBe('8,071');
    expect(hero.frame.currencyCode).toBe(EGP);
    expect(hero.frame.amountColor).toBeUndefined();
    expect(hero.frame.rail).toEqual({
      pct: ratioHeldAtTie(21129, 29200) * 100,
      color: Colors.dark.budgetSteady,
      accessibilityLabel: Strings.budgetCategoriesSummaryUsed(72),
      tickPct: 47,
    });
    expect(hero.frame.counters).toEqual([overCounter(1), watchCounter(2), onTrackCounter(4)]);
    expect(hero.captionStart).toBe(Strings.budgetHeroUsedMonthGone(72, 47));
    expect(hero.captionEnd).toBe(Strings.budgetCategoriesDaysLeft(16));
    expect(hero.setsIncome).toBe(false);
    expect(hero.columns).toMatchObject({
      budgeted: {
        label: Strings.budgetSummaryBudgeted,
        value: '29,200',
        align: 'left',
        polarity: 'neutral',
      },
      spent: {
        label: Strings.budgetSummarySpent,
        value: '21,129',
        align: 'center',
        polarity: 'neutral',
      },
      unbudgeted: {
        label: Strings.budgetHeroUnbudgeted,
        value: '1,240',
        align: 'center',
        polarity: 'neutral',
        valueColor: Colors.dark.budgetWatch,
      },
      incomeLeft: {
        label: Strings.budgetCategoriesSummaryIncomeLeft,
        value: '10,800',
        align: 'right',
        polarity: 'neutral',
      },
    });
    expect(hero.columns.incomeLeft.valueColor).toBeUndefined();
    expect(hero.columns.incomeLeft.accessibilityLabel).toBeUndefined();
    for (const column of Object.values(hero.columns)) {
      expect(column.onPress).toBeUndefined();
    }
  });

  it('S04, a past month, reads Left unspent with no tick, counts Over and Within limit, and closes its info line', () => {
    const hero = heroOf(summaryFor({ month: '2026-10', today: '2026-11-14', spent: S04_SPENT }));

    expect(hero.frame.title).toBe(Strings.budgetHeroLeftUnspent);
    expect(hero.frame.monthLabel).toBe('October');
    expect(hero.frame.amount).toBe('1,250');
    expect(hero.frame.currencyCode).toBe(EGP);
    expect(hero.frame.rail.tickPct).toBeUndefined();
    expect(hero.frame.rail.color).toBe(Colors.dark.budgetNear);
    expect(hero.frame.counters).toEqual([overCounter(2), withinLimitCounter(5)]);
    expect(hero.captionStart).toBe(Strings.budgetHeroUsedMonthClosed(96));
    expect(hero.captionEnd).toBe(Strings.budgetHeroEnded(31, 'Oct'));
  });

  it('S34, spending 300 past the budgets, reads the month alone on top and 300 EGP over in the over red with a full over rail', () => {
    const hero = heroOf(summaryFor({ month: '2026-11', today: '2026-11-14', spent: S34_SPENT }));

    expect(hero.frame.title).toBe('');
    expect(hero.frame.monthLabel).toBe('November');
    expect(hero.frame.amount).toBe('300');
    expect(hero.frame.currencyCode).toBe(Strings.budgetCategoryDetailHeroOverCode(EGP));
    expect(hero.frame.amountColor).toBe(Colors.dark.negative);
    expect(hero.frame.amountAccessibilityLabel).toBe(
      Strings.budgetCategoryDetailHeroOverA11y(
        formatDisplayAmountParts(300, Currency.EGP).withCode,
      ),
    );
    expect(hero.frame.rail.pct).toBe(100);
    expect(hero.frame.rail.color).toBe(Colors.dark.budgetOver);
    expect(hero.captionStart).toBe(Strings.budgetHeroUsedMonthGone(101, 47));
  });

  it('a past month over its budgets reads the month alone on top and the over code in the over red', () => {
    const hero = heroOf(summaryFor({ month: '2026-10', today: '2026-11-14', spent: S34_SPENT }));

    expect(hero.frame.title).toBe('');
    expect(hero.frame.monthLabel).toBe('October');
    expect(hero.frame.amount).toBe('300');
    expect(hero.frame.currencyCode).toBe(Strings.budgetCategoryDetailHeroOverCode(EGP));
    expect(hero.frame.amountColor).toBe(Colors.dark.negative);
  });

  it('a future month reads Left to spend with no tick, the used percent alone, Planned and three counts', () => {
    const hero = heroOf(summaryFor({ month: '2026-12', today: '2026-11-14', spent: NONE_SPENT }));

    expect(hero.frame.title).toBe(Strings.budgetHeroLeftToSpend);
    expect(hero.frame.monthLabel).toBe('December');
    expect(hero.frame.rail.tickPct).toBeUndefined();
    expect(hero.captionStart).toBe(Strings.budgetCategoriesSummaryUsed(0));
    expect(hero.captionEnd).toBe(Strings.budgetCategoriesLifecyclePlanned);
    expect(hero.frame.counters).toEqual([
      overCounter(0),
      watchCounter(0),
      onTrackCounter(LIMITS.length),
    ]);
  });

  it('spending 0.004 past the budgets is not over, and 0.01 past them is', () => {
    const at = (spent: number) =>
      heroOf(summaryFor({ month: '2026-11', today: '2026-11-14', spent: [spent], limits: [1000] }));

    const tie = at(1000.004);
    expect(tie.frame.title).toBe(Strings.budgetHeroLeftToSpend);
    expect(tie.frame.currencyCode).toBe(EGP);
    expect(tie.frame.amountColor).toBeUndefined();

    const over = at(1000.01);
    expect(over.frame.title).toBe('');
    expect(over.frame.currencyCode).toBe(Strings.budgetCategoryDetailHeroOverCode(EGP));
    expect(over.frame.amountColor).toBe(Colors.dark.negative);
  });

  it('a month with no budgets carries the hero key as undefined', () => {
    const summary = buildBudgetCategoriesSummary({
      rows: [],
      expectedIncome: 40000,
      unbudgetedSpend: 1240,
      selectedMonth: '2026-11',
      today: '2026-11-14',
    });

    expect(summary).toHaveProperty('hero', undefined);
  });

  it('no expected income sets setsIncome and reads Set income in the income column', () => {
    const hero = heroOf(
      summaryFor({ month: '2026-11', today: '2026-11-14', spent: A1_SPENT, income: null }),
    );

    expect(hero.setsIncome).toBe(true);
    expect(hero.columns.incomeLeft.label).toBe(Strings.budgetCategoriesSummaryIncomeLeft);
    expect(hero.columns.incomeLeft.value).toBe(Strings.budgetCategoriesSetIncome);
    expect(hero.columns.incomeLeft.accessibilityLabel).toBe(Strings.budgetCategoriesSetIncome);
  });

  it('budgets above income read Over income with the magnitude in the over red', () => {
    const hero = heroOf(
      summaryFor({ month: '2026-11', today: '2026-11-14', spent: A1_SPENT, income: 27000 }),
    );

    expect(hero.setsIncome).toBe(false);
    expect(hero.columns.incomeLeft.label).toBe(Strings.budgetCategoriesSummaryOverIncome);
    expect(hero.columns.incomeLeft.value).toBe(formatAmount(2200));
    expect(hero.columns.incomeLeft.valueColor).toBe(Colors.dark.negative);
  });

  it('unbudgeted spending of 0 reads in the foreground, with no value colour', () => {
    const hero = heroOf(summaryFor({ month: '2026-11', today: '2026-11-14', spent: A1_SPENT }));

    expect(hero.columns.unbudgeted.value).toBe(formatAmount(0));
    expect(hero.columns.unbudgeted.valueColor).toBeUndefined();
  });

  it('unbudgeted spending of 0.30 prints its two decimals in the watch colour, and a whole Budgeted figure stays whole', () => {
    const hero = heroOf(
      summaryFor({ month: '2026-11', today: '2026-11-14', spent: A1_SPENT, unbudgeted: 0.3 }),
    );

    expect(hero.columns.unbudgeted.value).toBe(formatOwnedAmountParts(0.3, Currency.EGP).value);
    expect(hero.columns.unbudgeted.value).not.toBe(formatAmount(0.3));
    expect(hero.columns.unbudgeted.valueColor).toBe(Colors.dark.budgetWatch);
    expect(hero.columns.budgeted.value).toBe(formatAmount(29200));
  });

  it.each([
    ['2026-11', '2026-11-01', 3, 29],
    ['2026-11', '2026-11-30', 100, 0],
    ['2026-10', '2026-10-31', 100, 0],
    ['2028-02', '2028-02-15', 52, 14],
  ])('%s on %s ticks at %i%% of the month gone with %i days left', (month, today, tick, days) => {
    const hero = heroOf(summaryFor({ month, today, spent: A1_SPENT }));

    expect(hero.frame.rail.tickPct).toBe(tick);
    expect(hero.captionStart).toBe(Strings.budgetHeroUsedMonthGone(72, tick));
    expect(hero.captionEnd).toBe(Strings.budgetCategoriesDaysLeft(days));
  });

  describe('buildBudgetHeroListModel', () => {
    const column = (label: string, align: 'left' | 'center' | 'right') => ({
      label,
      value: label,
      align,
      polarity: 'neutral' as const,
    });
    const heroVM = (setsIncome: boolean): BudgetTabHeroVM => ({
      frame: {
        title: 'title',
        monthLabel: 'month',
        amount: '8,071',
        currencyCode: 'EGP',
        amountAccessibilityLabel: '8,071 EGP',
        rail: { pct: 72, color: Colors.dark.budgetSteady, accessibilityLabel: 'rail', tickPct: 47 },
        counters: [],
      },
      columns: {
        budgeted: column('budgeted', 'left'),
        spent: column('spent', 'center'),
        unbudgeted: column('unbudgeted', 'center'),
        incomeLeft: column('income', 'right'),
      },
      setsIncome,
      captionStart: 'start',
      captionEnd: 'end',
    });

    it('spreads the frame, reads loaded and lays the four columns out in order', () => {
      const hero = heroVM(false);
      const model = buildBudgetHeroListModel(hero, jest.fn());

      expect(model).toMatchObject(hero.frame);
      expect(model.mode).toBe('loaded');
      expect(model.columns).toEqual([
        hero.columns.budgeted,
        hero.columns.spent,
        hero.columns.unbudgeted,
        hero.columns.incomeLeft,
      ]);
    });

    it('gives the income column the set-income press only when the month sets income', () => {
      const onSetIncome = jest.fn();

      const sets = buildBudgetHeroListModel(heroVM(true), onSetIncome);
      expect(sets.columns[3]?.onPress).toBe(onSetIncome);
      expect(sets.columns.slice(0, 3).map((c) => c.onPress)).toEqual([
        undefined,
        undefined,
        undefined,
      ]);

      const keeps = buildBudgetHeroListModel(heroVM(false), onSetIncome);
      expect(keeps.columns[3]?.onPress).toBeUndefined();
    });
  });

  describe('buildBudgetHeroSkeletonModel', () => {
    const PAST_ICONS = [BUDGET_HEALTH_ICONS.over, BUDGET_HEALTH_ICONS['on-track']];
    const OPEN_ICONS = [
      BUDGET_HEALTH_ICONS.over,
      BUDGET_HEALTH_ICONS.watch,
      BUDGET_HEALTH_ICONS['on-track'],
    ];

    it.each([
      ['past', '2026-10', PAST_ICONS],
      ['current', '2026-11', OPEN_ICONS],
      ['future', '2026-12', OPEN_ICONS],
    ])(
      'draws the %s month %s as a skeleton with the four empty columns and its counter icons',
      (_when, month, icons) => {
        const model = buildBudgetHeroSkeletonModel(month, '2026-11-14');

        expect(model.mode).toBe('skeleton');
        expect(model.columns.map((column) => column.label)).toEqual([
          Strings.budgetSummaryBudgeted,
          Strings.budgetSummarySpent,
          Strings.budgetHeroUnbudgeted,
          Strings.budgetCategoriesSummaryIncomeLeft,
        ]);
        expect(model.columns.map((column) => column.value)).toEqual(['', '', '', '']);
        expect(model.counters?.map((counter) => counter.icon)).toEqual(icons);
      },
    );

    it('lays the loaded hero columns out in the skeleton order, both read from HERO_COLUMN_KEYS (MA-302)', () => {
      const hero = heroOf(
        summaryFor({ month: '2026-11', today: '2026-11-14', spent: [500], limits: [1000] }),
      );

      const loaded = buildBudgetHeroListModel(hero, jest.fn()).columns.map((c) => c.label);
      const skeleton = buildBudgetHeroSkeletonModel('2026-11', '2026-11-14').columns.map(
        (c) => c.label,
      );

      expect(loaded).toEqual(skeleton);
    });
  });
});

describe('resolveBudgetRowTag and buildBudgetRingRow (MA-299)', () => {
  const LIFECYCLES = ['completed', 'provisional', 'planned'] as const;

  it.each(LIFECYCLES)('an over budget reads the Over tag on a %s month', (lifecycle) => {
    expect(resolveBudgetRowTag('over', lifecycle)).toBe(BUDGET_LIMIT_TAGS.over);
  });

  it('a watch budget reads the Watch tag on a provisional or planned month and none on a completed one', () => {
    expect({
      provisional: resolveBudgetRowTag('watch', 'provisional'),
      planned: resolveBudgetRowTag('watch', 'planned'),
      completed: resolveBudgetRowTag('watch', 'completed'),
    }).toEqual({
      provisional: BUDGET_LIMIT_TAGS.watch,
      planned: BUDGET_LIMIT_TAGS.watch,
      completed: undefined,
    });
  });

  it.each(LIFECYCLES)('an on-track budget reads no tag on a %s month', (lifecycle) => {
    expect(resolveBudgetRowTag('on-track', lifecycle)).toBeUndefined();
  });

  it('a ring row built with no tag carries none, even for an over budget', () => {
    const [overBudget] = buildCategoryBudgetRows({
      categories: [category('food', 'Food & Dining')],
      budgets: [row('food', 1000, '2026-07', 'Monthly meals', 'meals')],
      spendByMonth: { food: { '2026-07': 1070 } },
      spendByBudgetId: { meals: 1070 },
      yearMonth: '2026-07',
      currentMonth: '2026-07',
    }).rows[0].budgets;

    expect(buildBudgetRingRow(overBudget, undefined).tag).toBeUndefined();
  });
});

describe('the budget tab ring card rows (MA-299)', () => {
  const LIMIT = 1000;

  function ringCardRow(spend: number, currentMonth = '2026-07') {
    return buildCategoryBudgetRows({
      categories: [category('food', 'Food & Dining')],
      budgets: [row('food', LIMIT, '2026-07', 'Monthly meals', 'meals')],
      spendByMonth: { food: { '2026-07': spend } },
      spendByBudgetId: { meals: spend },
      yearMonth: '2026-07',
      currentMonth,
    }).rows[0];
  }

  it('on the device month a row at 107% reads Over, at 82% Watch and at 67% no tag', () => {
    expect({
      over: ringCardRow(1070).tag,
      watch: ringCardRow(820).tag,
      onTrack: ringCardRow(670).tag,
    }).toEqual({
      over: BUDGET_LIMIT_TAGS.over,
      watch: BUDGET_LIMIT_TAGS.watch,
      onTrack: undefined,
    });
  });

  it('on a past month the 82% row reads no tag and the 107% row reads Over', () => {
    expect({
      watch: ringCardRow(820, '2026-08').tag,
      over: ringCardRow(1070, '2026-08').tag,
    }).toEqual({ watch: undefined, over: BUDGET_LIMIT_TAGS.over });
  });

  it('on a future month the 82% row reads Watch', () => {
    expect(ringCardRow(820, '2026-06').tag).toBe(BUDGET_LIMIT_TAGS.watch);
  });

  it('the ring takes the budget band colour at 67%, 82%, exactly 100% and 107%', () => {
    expect({
      at67: ringCardRow(670).ringColor,
      at82: ringCardRow(820).ringColor,
      at100: ringCardRow(1000).ringColor,
      at107: ringCardRow(1070).ringColor,
    }).toEqual({
      at67: budgetBandColor(670, LIMIT),
      at82: budgetBandColor(820, LIMIT),
      at100: budgetBandColor(1000, LIMIT),
      at107: budgetBandColor(1070, LIMIT),
    });
  });

  it('the label of a tagged row ends in its tag and an untagged row in no status', () => {
    const tagged = ringCardRow(820).accessibilityLabel;
    const untagged = ringCardRow(820, '2026-08').accessibilityLabel;

    expect(tagged.startsWith(untagged)).toBe(true);
    expect(tagged.endsWith(BUDGET_LIMIT_TAGS.watch.label)).toBe(true);
    expect(untagged.endsWith(BUDGET_LIMIT_TAGS.watch.label)).toBe(false);
    expect(untagged.endsWith(Strings.budgetCategoryDetailBudgetLeft)).toBe(true);
  });

  it('the row reads its caption, its EGP code and over in the negative colour at 107%, left in the secondary text colour at 67%', () => {
    const over = ringCardRow(1070);
    const left = ringCardRow(670);

    expect(over).toMatchObject({
      caption: Strings.budgetCategoriesSpentPlannedUsed(
        formatAmount(1070),
        formatAmount(LIMIT),
        107,
      ),
      amountCode: CURRENCY_CONFIG[Currency.EGP].code,
      amountWord: Strings.budgetCategoryDetailBudgetOver,
      amountWordColor: Colors.dark.negative,
    });
    expect(left).toMatchObject({
      caption: Strings.budgetCategoriesSpentPlannedUsed(formatAmount(670), formatAmount(LIMIT), 67),
      amountCode: CURRENCY_CONFIG[Currency.EGP].code,
      amountWord: Strings.budgetCategoryDetailBudgetLeft,
      amountWordColor: Colors.dark.text2,
    });
  });

  function twoBudgetRow(categorySpend: number) {
    return buildCategoryBudgetRows({
      categories: [category('food', 'Food & Dining')],
      budgets: [
        row('food', 2000, '2026-07', 'Monthly meals', 'meals'),
        row('food', 500, '2026-07', 'Dining out', 'dining'),
      ],
      spendByMonth: { food: { '2026-07': categorySpend } },
      spendByBudgetId: { meals: 900, dining: 600 },
      yearMonth: '2026-07',
      currentMonth: '2026-07',
    }).rows[0];
  }

  it('a row expands at two budgets and not at one', () => {
    expect({ one: ringCardRow(670).expands, two: twoBudgetRow(1500).expands }).toEqual({
      one: false,
      two: true,
    });
  });

  it("each nested ring row reads its spent of limit caption and no tag, an over budget's included", () => {
    const { ringRows } = twoBudgetRow(1500);

    expect(ringRows.map(({ id, caption, tag }) => ({ id, caption, tag }))).toEqual([
      {
        id: 'meals',
        caption: Strings.budgetCategoryDetailBudgetSpentOf(formatAmount(900), formatAmount(2000)),
        tag: undefined,
      },
      {
        id: 'dining',
        caption: Strings.budgetCategoryDetailBudgetSpentOf(formatAmount(600), formatAmount(500)),
        tag: undefined,
      },
    ]);
  });

  it('the unassigned row carries the spending linked to no budget, and is absent when the budgets hold it all', () => {
    expect(twoBudgetRow(1700).unassigned?.amountLabel).toBe(formatAmount(200));
    expect(twoBudgetRow(1500).unassigned).toBeUndefined();
  });
});

describe('budgetLimitTag (MA-357)', () => {
  it.each([
    { status: 'upcoming', icon: 'calendar-outline', label: Strings.budgetPlansStatusUpcoming },
    {
      status: 'onTrack',
      icon: BUDGET_HEALTH_ICONS['on-track'],
      label: Strings.budgetPlansStatusOnTrack,
    },
  ] as const)(
    'gives $status its icon and a foreground that clears 4.5:1 on its fill',
    ({ status, icon, label }) => {
      const tag = budgetLimitTag(label, status);

      expect(tag).toMatchObject({ label, icon });
      expect(contrastRatio(tag.foreground, tag.fill)).toBeGreaterThanOrEqual(
        BADGE_TEXT_MIN_CONTRAST,
      );
    },
  );
});

import { Currency } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import type { Budget } from '@/modules/budget/entities/budget.entity';
import {
  buildRemoveBudgetTarget,
  possessiveOf,
} from '@/modules/budget/screens/budget/category_detail/remove_budget_dialog.helpers';
import type { Category } from '@/modules/categories/entities/category.entity';
import { makeTestBudget, makeTestCategory } from '@/test_helpers/transaction';
import { formatAmount, formatCurrencyAmount } from '@/utils/format_amount';
import { fullMonthName } from '@/utils/year_month';

const MONTH = '2026-11';
const NOVEMBER = fullMonthName(MONTH);

const shopping = makeTestCategory({ id: 'cat_shopping', name: 'Shopping' });
const bills = makeTestCategory({ id: 'cat_bills', name: 'Bills' });

function budget(id: string, name: string, limit: number, overrides: Partial<Budget> = {}): Budget {
  return makeTestBudget({
    id,
    category_id: 'cat_shopping',
    name,
    limit_amount: limit,
    effective_from: MONTH,
    ...overrides,
  });
}

const clothes = budget('b_clothes', 'Clothes', 2000);
const gifts = budget('b_gifts', 'Gifts', 1000);

function build(
  overrides: Partial<{
    category: Category;
    budgets: Budget[];
    spendByBudgetId: Record<string, number>;
    month: string;
    budgetId: string;
  }> = {},
) {
  return buildRemoveBudgetTarget({
    category: shopping,
    budgets: [clothes, gifts],
    spendByBudgetId: { b_clothes: 900 },
    month: MONTH,
    budgetId: 'b_clothes',
    ...overrides,
  });
}

function limitDrops(possessive: string): string {
  return Strings.budgetRemoveBodyLimitDrops(
    possessive,
    NOVEMBER,
    formatAmount(3000),
    formatCurrencyAmount(1000, Currency.EGP),
  );
}

const otherBudgetsLeftBody = [
  limitDrops("Shopping's"),
  Strings.budgetRemoveBodySpendingStays(formatCurrencyAmount(900, Currency.EGP), 'Shopping'),
  Strings.budgetRemoveBodyNoTransactionDeleted,
].join(' ');

const lastBudgetBody = [
  Strings.budgetRemoveBodyNoBudgetAfter('Shopping', NOVEMBER),
  Strings.budgetRemoveBodySpendingUnbudgeted(formatCurrencyAmount(900, Currency.EGP)),
  Strings.budgetRemoveBodyNoTransactionDeleted,
].join(' ');

describe('buildRemoveBudgetTarget (MA-345)', () => {
  it("with other budgets left, the body states the category's limit before and after and the spending that stays", () => {
    const target = build();

    expect(target).toEqual({
      budgetId: 'b_clothes',
      budgetName: 'Clothes',
      body: otherBudgetsLeftBody,
      lastInMonth: false,
    });
    const body = target?.body ?? '';
    const before = body.indexOf(formatAmount(3000));
    const after = body.indexOf(formatCurrencyAmount(1000, Currency.EGP));
    expect(before).toBeGreaterThanOrEqual(0);
    expect(after).toBeGreaterThan(before);
    expect(body).toContain(formatCurrencyAmount(900, Currency.EGP));
    expect(body).toContain(NOVEMBER);
  });

  it("a category named Bills takes a bare apostrophe in the body's possessive", () => {
    const target = build({
      category: bills,
      budgets: [
        budget('b_power', 'Power', 2000, { category_id: 'cat_bills' }),
        budget('b_water', 'Water', 1000, { category_id: 'cat_bills' }),
      ],
      spendByBudgetId: { b_power: 900 },
      budgetId: 'b_power',
    });

    expect(target?.body).toBe(
      [
        limitDrops("Bills'"),
        Strings.budgetRemoveBodySpendingStays(formatCurrencyAmount(900, Currency.EGP), 'Bills'),
        Strings.budgetRemoveBodyNoTransactionDeleted,
      ].join(' '),
    );
  });

  it("the category's sole budget in the month gives the last-budget body", () => {
    const target = build({ budgets: [budget('b_clothes', 'Clothes', 3000)] });

    expect(target).toEqual({
      budgetId: 'b_clothes',
      budgetName: 'Clothes',
      body: lastBudgetBody,
      lastInMonth: true,
    });
  });

  it.each([
    ['no spend entry', {}],
    ['spending 0', { b_clothes: 0 }],
    ['spending -50', { b_clothes: -50 }],
    ['spending 0.004', { b_clothes: 0.004 }],
  ])('%s drops the spending sentence from both bodies', (_label, spendByBudgetId) => {
    const left = build({ spendByBudgetId });
    const last = build({ spendByBudgetId, budgets: [budget('b_clothes', 'Clothes', 3000)] });

    expect(left?.body).toBe(
      [limitDrops("Shopping's"), Strings.budgetRemoveBodyNoTransactionDeleted].join(' '),
    );
    expect(left?.lastInMonth).toBe(false);
    expect(last?.body).toBe(
      [
        Strings.budgetRemoveBodyNoBudgetAfter('Shopping', NOVEMBER),
        Strings.budgetRemoveBodyNoTransactionDeleted,
      ].join(' '),
    );
    expect(last?.lastInMonth).toBe(true);
  });

  it('spending 0.005 keeps the spending sentence in both bodies', () => {
    const spent = formatCurrencyAmount(0.005, Currency.EGP);
    const spendByBudgetId = { b_clothes: 0.005 };

    expect(build({ spendByBudgetId })?.body).toBe(
      [
        limitDrops("Shopping's"),
        Strings.budgetRemoveBodySpendingStays(spent, 'Shopping'),
        Strings.budgetRemoveBodyNoTransactionDeleted,
      ].join(' '),
    );
    expect(build({ spendByBudgetId, budgets: [budget('b_clothes', 'Clothes', 3000)] })?.body).toBe(
      [
        Strings.budgetRemoveBodyNoBudgetAfter('Shopping', NOVEMBER),
        Strings.budgetRemoveBodySpendingUnbudgeted(spent),
        Strings.budgetRemoveBodyNoTransactionDeleted,
      ].join(' '),
    );
  });

  it("another month's row and another category's row in the month leave the limit figures unchanged", () => {
    const october = budget('b_october', 'October gifts', 500, { effective_from: '2026-10' });
    const food = budget('b_food', 'Groceries', 700, { category_id: 'cat_food' });

    expect(build({ budgets: [clothes, gifts, october, food] })?.body).toBe(otherBudgetsLeftBody);
    expect(build({ budgets: [budget('b_clothes', 'Clothes', 3000), october, food] })).toMatchObject(
      { body: lastBudgetBody, lastInMonth: true },
    );
  });

  it.each([
    ["another month's budget in the category", 'b_october'],
    ["another category's budget in the month", 'b_food'],
    ['an id no budget carries', 'b_missing'],
  ])('is undefined for %s', (_label, budgetId) => {
    const budgets = [
      clothes,
      gifts,
      budget('b_october', 'October gifts', 500, { effective_from: '2026-10' }),
      budget('b_food', 'Groceries', 700, { category_id: 'cat_food' }),
    ];

    expect(build({ budgets })).toBeDefined();
    expect(build({ budgets, budgetId })).toBeUndefined();
  });
});

describe('possessiveOf (MA-345)', () => {
  it("adds 's to a name that does not end in s", () => {
    expect(possessiveOf('Shopping')).toBe("Shopping's");
  });

  it.each([
    ['Bills', "Bills'"],
    ['BILLS', "BILLS'"],
  ])('adds a bare apostrophe to %s', (name, expected) => {
    expect(possessiveOf(name)).toBe(expected);
  });
});

describe('the Remove dialog title (MA-345)', () => {
  it('names the budget whole, a name ending in budget included', () => {
    const plain = Strings.budgetRemoveConfirmTitle('Clothes');

    expect(plain).toContain('Clothes');
    expect(Strings.budgetRemoveConfirmTitle('Clothes budget')).toBe(
      plain.replace('Clothes', 'Clothes budget'),
    );
  });
});

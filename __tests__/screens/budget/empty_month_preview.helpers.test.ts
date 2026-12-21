import { CategoryType, Currency } from '@/constants/enums';
import { Strings } from '@/constants/strings';
import {
  contrastRatio,
  NON_TEXT_MIN_CONTRAST_RATIO,
} from '@/modules/accounts/constants/account_palette';
import type { Budget } from '@/modules/budget/entities/budget.entity';
import { buildEmptyMonthPreview } from '@/modules/budget/screens/budget/empty_month_preview.helpers';
import type { Category } from '@/modules/categories/entities/category.entity';
import { makeTestBudget, makeTestCategory } from '@/test_helpers/transaction';
import { formatCurrencyAmount, formatCurrencyParts } from '@/utils/format_amount';
import { toIconName } from '@/utils/icon_name_guard';
import { fullMonthName } from '@/utils/year_month';

const SELECTED = '2026-12';
const BEFORE = '2026-11';

function category(id: string, name: string, color: string, icon = 'tag'): Category {
  return makeTestCategory({ id, name, color, icon, type: CategoryType.Expense });
}

function budget(
  id: string,
  categoryId: string,
  name: string,
  amount: number,
  month = BEFORE,
): Budget {
  return makeTestBudget({
    id,
    category_id: categoryId,
    name,
    limit_amount: amount,
    effective_from: month,
  });
}

// Frame A2, in an order that is neither amount order nor the order the budgets arrive in.
const A2_CATEGORIES = [
  category('subscriptions', 'Subscriptions', '#4CAF82', 'play'),
  category('shopping', 'Shopping', '#A87AB5', 'shopping'),
  category('utilities', 'Utilities', '#E8A848', 'flash'),
  category('transport', 'Transport', '#4A88C4', 'car'),
  category('dining', 'Dining Out', '#E0A04A', 'food'),
  category('groceries', 'Groceries', '#5FB58C', 'cart'),
  category('housing', 'Housing', '#E08456', 'home'),
];

const A2_BUDGETS = [
  budget('b-utilities', 'utilities', 'Utilities', 1800),
  budget('b-home', 'shopping', 'Home', 1000),
  budget('b-groceries', 'groceries', 'Groceries', 6000),
  budget('b-subscriptions', 'subscriptions', 'Subscriptions', 900),
  budget('b-housing', 'housing', 'Housing', 12000),
  budget('b-transport', 'transport', 'Transport', 2500),
  budget('b-clothes', 'shopping', 'Clothes', 2000),
  budget('b-dining', 'dining', 'Dining Out', 3000),
];

const A2_TOP_SIX = ['Housing', 'Groceries', 'Dining Out', 'Transport', 'Clothes', 'Utilities'];

function preview(
  budgets: Budget[],
  categories: Category[] = A2_CATEGORIES,
  selectedMonth = SELECTED,
) {
  return buildEmptyMonthPreview({ hasBudgets: false, budgets, categories, selectedMonth });
}

describe('buildEmptyMonthPreview: when it shows', () => {
  it('returns undefined when the selected month has budgets', () => {
    expect(
      buildEmptyMonthPreview({
        hasBudgets: true,
        budgets: A2_BUDGETS,
        categories: A2_CATEGORIES,
        selectedMonth: SELECTED,
      }),
    ).toBeUndefined();
  });

  it('returns undefined when the month before holds no budget', () => {
    expect(preview([])).toBeUndefined();
  });

  it('returns undefined when the only budget of the month before sits on an Income category', () => {
    const salary = makeTestCategory({ id: 'salary', name: 'Salary', type: CategoryType.Income });

    expect(preview([budget('b-salary', 'salary', 'Salary', 5000)], [salary])).toBeUndefined();
  });

  it('returns undefined when the only budget of the month before names a category not loaded', () => {
    expect(preview([budget('b-ghost', 'ghost', 'Ghost', 5000)])).toBeUndefined();
  });

  it('does not count a budget two months back', () => {
    expect(preview([budget('b-oct', 'housing', 'Housing', 12000, '2026-10')])).toBeUndefined();

    const result = preview([
      budget('b-oct', 'housing', 'Housing', 12000, '2026-10'),
      budget('b-nov', 'groceries', 'Groceries', 6000),
    ]);
    expect(result?.count).toBe(1);
    expect(result?.rows.map((row) => row.name)).toEqual(['Groceries']);
  });

  it("previews December's budgets for January, across the year", () => {
    const result = preview(
      [
        budget('b-nov', 'housing', 'Housing', 12000, '2026-11'),
        budget('b-dec', 'groceries', 'Groceries', 6000, '2026-12'),
      ],
      A2_CATEGORIES,
      '2027-01',
    );

    expect(result?.count).toBe(1);
    expect(result?.rows.map((row) => row.id)).toEqual(['b-dec']);
    expect(result?.title).toBe(Strings.budgetEmptyMonthTitle(fullMonthName('2027-01')));
    expect(result?.body).toBe(Strings.budgetEmptyMonthBody(fullMonthName('2026-12')));
    expect(result?.cardTitle).toBe(Strings.budgetEmptyMonthCardTitle(fullMonthName('2026-12')));
  });
});

describe('buildEmptyMonthPreview: frame A2', () => {
  it('totals and counts all eight budgets and lists six, largest first', () => {
    const result = preview(A2_BUDGETS);

    expect(result?.count).toBe(8);
    expect(result?.totalLabel).toBe(formatCurrencyAmount(29200, Currency.EGP));
    expect(result?.rows).toHaveLength(6);
    expect(result?.rows.map((row) => row.name)).toEqual(A2_TOP_SIX);
    expect(result?.overflowLabel).toBe(Strings.budgetEmptyMonthMore(['Home', 'Subscriptions']));
  });

  it('gives each row its id, name, glyph and the amount as stored', () => {
    const housing = preview(A2_BUDGETS)?.rows[0];
    const amount = formatCurrencyParts(12000, Currency.EGP);

    expect(housing).toMatchObject({
      id: 'b-housing',
      name: 'Housing',
      amountText: amount.value,
      amountCode: amount.code,
      glyphName: toIconName('home', 'tag-outline'),
    });
  });

  it('names the one budget past six when there are seven', () => {
    const result = preview(A2_BUDGETS.filter((row) => row.id !== 'b-subscriptions'));

    expect(result?.count).toBe(7);
    expect(result?.rows.map((row) => row.name)).toEqual(A2_TOP_SIX);
    expect(result?.overflowLabel).toBe(Strings.budgetEmptyMonthMore(['Home']));
  });

  it('draws no overflow line at six budgets', () => {
    const result = preview(
      A2_BUDGETS.filter((row) => row.id !== 'b-subscriptions' && row.id !== 'b-home'),
    );

    expect(result?.count).toBe(6);
    expect(result?.rows.map((row) => row.name)).toEqual(A2_TOP_SIX);
    expect(result?.overflowLabel).toBeUndefined();
  });

  it('keeps category order between equal amounts', () => {
    const categories = [
      category('a', 'Alpha', '#E08456'),
      category('b', 'Bravo', '#5FB58C'),
      category('c', 'Charlie', '#4A88C4'),
    ];
    const result = preview(
      [
        budget('b-c', 'c', 'Charlie', 1000),
        budget('b-b', 'b', 'Bravo', 2000),
        budget('b-a', 'a', 'Alpha', 1000),
      ],
      categories,
    );

    expect(result?.rows.map((row) => row.name)).toEqual(['Bravo', 'Alpha', 'Charlie']);
  });
});

describe('buildEmptyMonthPreview: glyph contrast', () => {
  it.each(['#E08456', '#5FB58C', '#E0A04A', '#4A88C4', '#A87AB5', '#E8A848', '#4CAF82', '#5A2D55'])(
    'clears 3:1 for the glyph on its tile with category colour %s',
    (color) => {
      const rows =
        preview([budget('b-one', 'one', 'One', 1000)], [category('one', 'One', color)])?.rows ?? [];

      expect(rows).toHaveLength(1);
      for (const row of rows) {
        expect(contrastRatio(row.glyphColor, row.tileFill)).toBeGreaterThanOrEqual(
          NON_TEXT_MIN_CONTRAST_RATIO,
        );
      }
    },
  );
});

describe('buildEmptyMonthPreview: what Use these copies (MA-349)', () => {
  it('carries every budget id of the month before, the two past the six rows included', () => {
    const result = preview(A2_BUDGETS);

    expect(result?.rows.map((row) => row.id)).not.toContain('b-home');
    expect(result?.budgetIds).toHaveLength(A2_BUDGETS.length);
    expect([...(result?.budgetIds ?? [])].sort()).toEqual(A2_BUDGETS.map((b) => b.id).sort());
    expect(result?.budgetIds).toEqual(expect.arrayContaining(['b-home', 'b-subscriptions']));
  });

  it('copies from the month before, December of the year before for a January', () => {
    expect(preview(A2_BUDGETS)?.sourceMonth).toBe(BEFORE);

    const january = preview(
      [budget('b-dec', 'groceries', 'Groceries', 6000, '2026-12')],
      A2_CATEGORIES,
      '2027-01',
    );
    expect(january?.sourceMonth).toBe('2026-12');
    expect(january?.budgetIds).toEqual(['b-dec']);
  });

  it('labels the primary action with the selected month', () => {
    expect(preview(A2_BUDGETS)?.useTheseLabel).toBe(
      Strings.budgetEmptyMonthUseThese(fullMonthName(SELECTED)),
    );
    expect(
      preview(
        [budget('b-dec', 'groceries', 'Groceries', 6000, '2026-12')],
        A2_CATEGORIES,
        '2027-01',
      )?.useTheseLabel,
    ).toBe(Strings.budgetEmptyMonthUseThese(fullMonthName('2027-01')));
  });
});

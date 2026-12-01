import { HERO_GRADIENT_COLORS } from '@/components/ui/hero_gradient';
import { CURRENCY_CONFIG } from '@/constants/currency';
import {
  AccountType,
  BudgetGroup,
  CategoryType,
  Currency,
  TransactionType,
} from '@/constants/enums';
import { Strings } from '@/constants/strings';
import { Colors } from '@/constants/theme';
import { CoreTokens } from '@/constants/theme_tokens';
import { resolveBadgeColors } from '@/modules/accounts/constants/account_badge_color';
import {
  NON_TEXT_MIN_CONTRAST_RATIO,
  contrastRatio,
} from '@/modules/accounts/constants/account_palette';
import {
  buildCategoryBudgetRows,
  remainingLabel,
} from '@/modules/budget/screens/budget/budget.helpers';
import {
  BUDGET_CATEGORY_DETAIL_LOAD_ERROR_COPY,
  type CategoryDetailViewState,
  buildCategoryBudgetEditTarget,
  buildCategoryBudgetRowActions,
  buildCategoryBudgetsCard,
  buildCategoryDetailHero,
  buildCategorySpendingCard,
  type CategorySpendingRead,
  categoryDetailShowsBody,
  resolveCategoryDetailViewState,
} from '@/modules/budget/screens/budget/category_detail/category_detail.helpers';
import { BUDGET_GROUP_OPTIONS } from '@/modules/budget/screens/budget/components/set_budget_sheet.helpers';
import { BUDGET_LIMIT_TAGS, LIMIT_TAG_FILL_SHARE } from '@/modules/budget/utils/budget_hero';
import { budgetBandColor } from '@/modules/budget/utils/budget_summary';
import {
  TRANSACTION_ROW_CAPTION_SEPARATOR,
  buildTransactionRowPresentation,
  resolveCategoryGlyph,
} from '@/modules/transactions/components/transaction_row.helpers';
import type { Transaction } from '@/modules/transactions/entities/transaction.entity';
import {
  makeTestAccount,
  makeTestBudget,
  makeTestCategory,
  makeTestTransaction,
} from '@/test_helpers/transaction';
import {
  MINUS_SIGN,
  PLUS_SIGN,
  formatAmount,
  formatCurrencyAmount,
  formatDisplayAmountParts,
} from '@/utils/format_amount';
import { formatShortWeekdayDate } from '@/utils/format_date';
import { ratioHeldAtTie, wholePercent } from '@/utils/money';
import { fullMonthName } from '@/utils/year_month';

describe('resolveCategoryDetailViewState', () => {
  it.each([
    [{ hasLoaded: false, hasCategory: false, loadError: false }, 'loading'],
    [{ hasLoaded: false, hasCategory: true, loadError: false }, 'loading'],
    [{ hasLoaded: false, hasCategory: false, loadError: true }, 'firstLoadError'],
    [{ hasLoaded: false, hasCategory: true, loadError: true }, 'firstLoadError'],
    [{ hasLoaded: true, hasCategory: false, loadError: false }, 'notFound'],
    [{ hasLoaded: true, hasCategory: false, loadError: true }, 'firstLoadError'],
    [{ hasLoaded: true, hasCategory: true, loadError: true }, 'refreshErrorWithData'],
    [{ hasLoaded: true, hasCategory: true, loadError: false }, 'ready'],
  ] as const)('reads %o as %s', (input, expected) => {
    expect(resolveCategoryDetailViewState(input)).toBe(expected);
  });

  it('reads a failed account lookup as the refresh alert only over a loaded category', () => {
    const lookupFailed = { loadError: false, lookupError: true };

    expect(
      resolveCategoryDetailViewState({ ...lookupFailed, hasLoaded: false, hasCategory: true }),
    ).toBe('loading');
    expect(
      resolveCategoryDetailViewState({ ...lookupFailed, hasLoaded: false, hasCategory: false }),
    ).toBe('loading');
    expect(
      resolveCategoryDetailViewState({ ...lookupFailed, hasLoaded: true, hasCategory: false }),
    ).toBe('notFound');
    expect(
      resolveCategoryDetailViewState({ ...lookupFailed, hasLoaded: true, hasCategory: true }),
    ).toBe('refreshErrorWithData');
  });
});

describe('categoryDetailShowsBody', () => {
  it.each([
    ['loading', false],
    ['notFound', false],
    ['firstLoadError', false],
    ['refreshErrorWithData', true],
    ['ready', true],
  ] as const satisfies ReadonlyArray<readonly [CategoryDetailViewState, boolean]>)(
    'draws the body on %s: %s',
    (viewState, expected) => {
      expect(categoryDetailShowsBody(viewState)).toBe(expected);
    },
  );
});

describe('BUDGET_CATEGORY_DETAIL_LOAD_ERROR_COPY', () => {
  it('titles the first load with its own key, not the tab load string', () => {
    expect(BUDGET_CATEGORY_DETAIL_LOAD_ERROR_COPY.loadTitle).toEqual(expect.any(String));
    expect(BUDGET_CATEGORY_DETAIL_LOAD_ERROR_COPY.loadTitle).not.toBe(Strings.budgetLoadError);
    expect(BUDGET_CATEGORY_DETAIL_LOAD_ERROR_COPY.loadTitle).not.toBe(
      BUDGET_CATEGORY_DETAIL_LOAD_ERROR_COPY.refreshTitle,
    );
  });
});

describe('buildCategoryDetailHero', () => {
  const EGP = CURRENCY_CONFIG[Currency.EGP].code;
  const clothes = makeTestCategory({ id: 'cat-1', name: 'Clothes', color: '#6FA8DC' });
  const tagColors = (tone: string) =>
    resolveBadgeColors({
      tone,
      backdrop: HERO_GRADIENT_COLORS[1],
      fillShare: LIMIT_TAG_FILL_SHARE,
      inkShare: 1,
    });
  const groupLabel = (group: BudgetGroup) =>
    BUDGET_GROUP_OPTIONS.find((option) => option.value === group)?.label;

  function build(overrides: Partial<Parameters<typeof buildCategoryDetailHero>[0]> = {}) {
    return buildCategoryDetailHero({
      category: clothes,
      limit: 3000,
      spent: 1150,
      month: '2026-11',
      today: '2026-11-14',
      group: BudgetGroup.Want,
      ...overrides,
    });
  }

  it('draws frame B1 on the current month: left figure, On track, Want, bar, tick and days left', () => {
    const hero = build();
    const left = formatDisplayAmountParts(1850, Currency.EGP);

    expect(hero.title).toBe(clothes.name);
    expect(hero.amountValue).toBe(left.text);
    expect(hero.amountCode).toBe(EGP);
    expect(hero.amountColor).toBe(CoreTokens.text1);
    expect(hero.amountAccessibilityLabel).toBe(left.withCode);
    expect(hero.overline).toBe(Strings.budgetHeroLeftThisMonth);
    expect(hero.tag?.badgeLabel).toBe(Strings.budgetCategoriesStatusOnTrack);
    expect(hero.tag?.badgeIcon).toBe('check-circle');
    expect(hero.tag?.badgeFill).toBe(tagColors(Colors.dark.positive).fill);
    expect(hero.tag?.badgeForeground).toBe(tagColors(Colors.dark.positive).foreground);
    expect(hero.badgeLabel).toBe(groupLabel(BudgetGroup.Want));
    expect(hero.badgeIcon).toBeUndefined();
    expect(hero.bar?.share).toBe(1150 / 3000);
    expect(hero.bar?.color).toBe(Colors.dark.budgetUnder);
    expect(hero.bar?.tickShare).toBe(14 / 30);
    expect(hero.caption).toBe(
      Strings.budgetCategoryDetailHeroCaption(
        formatAmount(1150),
        formatAmount(3000),
        38,
        Strings.budgetCategoriesDaysLeft(16),
      ),
    );
  });

  it.each([
    ['the last day of a 30-day month', '2026-11', '2026-11-30', 1, 0],
    ['the last day of a 31-day month', '2026-12', '2026-12-31', 1, 0],
    ['a leap February on its last day', '2028-02', '2028-02-29', 1, 0],
    ['a leap February mid-month', '2028-02', '2028-02-14', 14 / 29, 15],
    ['a common February mid-month', '2027-02', '2027-02-14', 14 / 28, 14],
  ] as const)(
    'places the tick and days left on %s',
    (_label, month, today, tickShare, daysLeft) => {
      const hero = build({ month, today });

      expect(hero.bar?.tickShare).toBe(tickShare);
      expect(hero.caption).toBe(
        Strings.budgetCategoryDetailHeroCaption(
          formatAmount(1150),
          formatAmount(3000),
          38,
          Strings.budgetCategoriesDaysLeft(daysLeft),
        ),
      );
    },
  );

  it('reads a past month within its limit as Left unspent and Within limit, with no tick or days', () => {
    const hero = build({ month: '2026-10', spent: 2600 });

    expect(hero.overline).toBe(Strings.budgetHeroLeftUnspent);
    expect(hero.amountValue).toBe(formatDisplayAmountParts(400, Currency.EGP).text);
    expect(hero.tag?.badgeLabel).toBe(Strings.budgetCategoryDetailStatusWithinLimit);
    expect(hero.tag?.badgeIcon).toBe('check-circle');
    expect(hero.bar?.tickShare).toBeUndefined();
    expect(hero.caption).toBe(
      Strings.budgetCategoryDetailHeroCaption(formatAmount(2600), formatAmount(3000), 87),
    );
  });

  it('reads a past month over its limit as Over, with no label line', () => {
    const hero = build({ month: '2026-10', spent: 3300 });

    expect(hero.overline).toBe(false);
    expect(hero.amountValue).toBe(formatDisplayAmountParts(300, Currency.EGP).text);
    expect(hero.amountCode).toBe(Strings.budgetCategoryDetailHeroOverCode(EGP));
    expect(hero.amountColor).toBe(Colors.dark.negative);
    expect(hero.tag?.badgeLabel).toBe(Strings.budgetCategoriesStatusOver);
    expect(hero.tag?.badgeIcon).toBe('alert-circle');
    expect(hero.bar?.tickShare).toBeUndefined();
  });

  it.each([
    [
      'On track',
      1150,
      (): string => Strings.budgetCategoriesStatusOnTrack,
      'check-circle',
      Colors.dark.positive,
    ],
    [
      'Watch at exactly 80%',
      2400,
      (): string => Strings.budgetCategoriesStatusWatch,
      'trending-up',
      Colors.dark.gold,
    ],
    [
      'Over',
      3300,
      (): string => Strings.budgetCategoriesStatusOver,
      'alert-circle',
      Colors.dark.negative,
    ],
  ] as const)(
    'reads a future month %s with no tick and no days left',
    (_label, spent, label, icon, tone) => {
      const hero = build({ month: '2027-01', spent });

      expect(hero.tag?.badgeLabel).toBe(label());
      expect(hero.tag?.badgeIcon).toBe(icon);
      expect(hero.tag?.badgeFill).toBe(tagColors(tone).fill);
      expect(hero.bar?.tickShare).toBeUndefined();
      expect(hero.caption).toBe(
        Strings.budgetCategoryDetailHeroCaption(
          formatAmount(spent),
          formatAmount(3000),
          Math.round((spent / 3000) * 100),
        ),
      );
    },
  );

  it('reads a future month under its limit as Left to spend', () => {
    expect(build({ month: '2027-01' }).overline).toBe(Strings.budgetHeroLeftToSpend);
  });

  it('draws frame S07 over the limit: no label line, over colour, over code and label, over bar', () => {
    const hero = build({ limit: 6000, spent: 6420 });
    const over = formatDisplayAmountParts(420, Currency.EGP);

    expect(hero.overline).toBe(false);
    expect(hero.amountValue).toBe(over.text);
    expect(hero.amountColor).toBe(Colors.dark.negative);
    expect(hero.amountCode).toBe(Strings.budgetCategoryDetailHeroOverCode(EGP));
    expect(hero.amountAccessibilityLabel).toBe(
      Strings.budgetCategoryDetailHeroOverA11y(over.withCode),
    );
    expect(hero.tag?.badgeLabel).toBe(Strings.budgetCategoriesStatusOver);
    expect(hero.bar?.color).toBe(Colors.dark.budgetOver);
    expect(hero.bar?.tickShare).toBe(14 / 30);
    expect(hero.caption).toBe(
      Strings.budgetCategoryDetailHeroCaption(
        formatAmount(6420),
        formatAmount(6000),
        107,
        Strings.budgetCategoriesDaysLeft(16),
      ),
    );
  });

  it('holds a float tie at the limit: not over, Watch, a full bar in the near colour', () => {
    const hero = build({ limit: 0.3, spent: 0.1 + 0.2 });

    expect(hero.overline).toBe(Strings.budgetHeroLeftThisMonth);
    expect(hero.amountColor).toBe(CoreTokens.text1);
    expect(hero.tag?.badgeLabel).toBe(Strings.budgetCategoriesStatusWatch);
    expect(hero.bar?.share).toBe(1);
    expect(hero.bar?.color).toBe(Colors.dark.budgetNear);
  });

  it('fills the bar in the over colour for a zero-limit month with spending', () => {
    const hero = build({ limit: 0, spent: 50 });

    expect(hero.tag?.badgeLabel).toBe(Strings.budgetCategoriesStatusOver);
    expect(hero.bar?.share).toBe(1);
    expect(hero.bar?.color).toBe(Colors.dark.budgetOver);
  });

  it('does not read a spend over the limit by less than a cent as over', () => {
    const hero = build({ limit: 100, spent: 100.004 });

    expect(hero.overline).toBe(Strings.budgetHeroLeftThisMonth);
    expect(hero.amountCode).toBe(EGP);
    expect(hero.amountColor).toBe(CoreTokens.text1);
    expect(hero.tag?.badgeLabel).not.toBe(Strings.budgetCategoriesStatusOver);
  });

  it('reads no budget in the month as the figure line with the spent caption, keeping the badge', () => {
    const hero = build({ limit: undefined });

    expect(hero.amountValue).toBe(Strings.budgetCategoryDetailHeroNoBudget);
    expect(hero.amountCode).toBeUndefined();
    expect(hero.amountColor).toBe(CoreTokens.text1);
    expect(hero.amountAccessibilityLabel).toBe(Strings.budgetCategoryDetailHeroNoBudget);
    expect(hero.overline).toBe(false);
    expect(hero.tag).toBeUndefined();
    expect(hero.bar).toBeUndefined();
    expect(hero.caption).toBe(Strings.budgetCategoryDetailHeroSpent(formatAmount(1150)));
    expect(hero.badgeLabel).toBe(groupLabel(BudgetGroup.Want));
  });

  it('reads an ungrouped category as Not grouped', () => {
    expect(build({ group: undefined }).badgeLabel).toBe(Strings.budget5030NotGroupedTitle);
  });

  it.each([
    ['a light', '#F2D06B'],
    ['a dark', '#2E3A4D'],
  ])('clears 3:1 for the glyph on %s category colour', (_label, color) => {
    const hero = build({ category: { ...clothes, color } });

    expect(hero.tileColor).toBe(color);
    if (hero.tileGlyphColor === undefined) throw new Error('expected a glyph tile');
    expect(contrastRatio(hero.tileGlyphColor, hero.tileColor)).toBeGreaterThanOrEqual(
      NON_TEXT_MIN_CONTRAST_RATIO,
    );
  });
});

describe('buildCategoryBudgetsCard', () => {
  const EGP = CURRENCY_CONFIG[Currency.EGP].code;
  const MONTH = '2026-05';
  const clothesCategory = makeTestCategory({ id: 'cat-1', name: 'Clothes' });
  const limitTagColors = (tone: string) =>
    resolveBadgeColors({
      tone,
      backdrop: CoreTokens.surface,
      fillShare: LIMIT_TAG_FILL_SHARE,
      inkShare: 1,
    });
  const watchTag = () => ({
    label: Strings.budgetCategoriesStatusWatch,
    icon: 'trending-up',
    ...limitTagColors(Colors.dark.gold),
  });
  const overTag = () => ({
    label: Strings.budgetCategoriesStatusOver,
    icon: 'alert-circle',
    ...limitTagColors(Colors.dark.negative),
  });
  const lifecycles = [
    ['the current month', MONTH],
    ['a future month', '2026-04'],
    ['a completed month', '2026-06'],
  ] as const;

  function oneBudget(limit: number, spent: number, effectiveFrom = MONTH) {
    return {
      budgets: [
        makeTestBudget({
          id: 'b1',
          category_id: 'cat-1',
          name: 'Clothes',
          limit_amount: limit,
          effective_from: effectiveFrom,
        }),
      ],
      spendByMonth: { 'cat-1': { [effectiveFrom]: spent } },
      spendByBudgetId: { b1: spent },
    };
  }

  function build(overrides: Partial<Parameters<typeof buildCategoryBudgetsCard>[0]> = {}) {
    return buildCategoryBudgetsCard({
      category: clothesCategory,
      budgets: [],
      spendByMonth: {},
      spendByBudgetId: {},
      month: MONTH,
      currentMonth: MONTH,
      ...overrides,
    });
  }

  it("keeps the store's order, not a sort by name or id, and counts the rows", () => {
    const card = build({
      budgets: [
        makeTestBudget({ id: 'b2', category_id: 'cat-1', name: 'Home', effective_from: MONTH }),
        makeTestBudget({ id: 'b1', category_id: 'cat-1', name: 'Clothes', effective_from: MONTH }),
      ],
    });

    expect(card.rows.map((r) => r.id)).toEqual(['b2', 'b1']);
    expect(card.count).toBe(2);
    expect(card.emptyLine).toBeUndefined();
  });

  it('draws an on-track row with no tag, the band colour, the left word and the a11y label', () => {
    const [row] = build(oneBudget(2000, 900)).rows;

    expect(row.id).toBe('b1');
    expect(row.name).toBe('Clothes');
    expect(row.tag).toBeUndefined();
    expect(row.ringShare).toBe(ratioHeldAtTie(900, 2000));
    expect(row.ringColor).toBe(budgetBandColor(900, 2000));
    expect(row.usedLabel).toBe(`${wholePercent(900, 2000)}%`);
    expect(row.caption).toBe(
      Strings.budgetCategoryDetailBudgetSpentOf(formatAmount(900), formatAmount(2000)),
    );
    expect(row.amountLabel).toBe(formatAmount(1100));
    expect(row.amountCode).toBe(EGP);
    expect(row.amountWord).toBe(Strings.budgetCategoryDetailBudgetLeft);
    expect(row.amountWordColor).toBe(Colors.dark.text2);
    expect(row.accessibilityLabel).toBe(
      Strings.budgetCategoriesBudgetA11y(
        'Clothes',
        formatAmount(900),
        formatAmount(2000),
        wholePercent(900, 2000),
        formatAmount(1100),
        remainingLabel(1100).label,
      ),
    );
  });

  it.each([
    ['the current month', MONTH],
    ['a future month', '2026-04'],
  ] as const)('tags a row at 80%% and within its limit Watch in %s', (_name, currentMonth) => {
    const [row] = build({ ...oneBudget(5000, 4000), currentMonth }).rows;

    expect(row.tag).toEqual(watchTag());
    expect(row.amountWord).toBe(Strings.budgetCategoryDetailBudgetLeft);
  });

  it('gives a watch-level row no tag in a completed month', () => {
    const [row] = build({ ...oneBudget(5000, 4000), currentMonth: '2026-06' }).rows;

    expect(row.tag).toBeUndefined();
  });

  it.each(lifecycles)(
    'tags a row over its limit Over with a full ring and the real percent in %s',
    (_name, currentMonth) => {
      const [row] = build({ ...oneBudget(5000, 5200), currentMonth }).rows;

      expect(row.tag).toEqual(overTag());
      expect(row.ringShare).toBe(ratioHeldAtTie(5200, 5000));
      expect(row.ringColor).toBe(Colors.dark.budgetOver);
      expect(row.usedLabel).toBe(`${wholePercent(5200, 5000)}%`);
      expect(row.amountLabel).toBe(formatAmount(200));
      expect(row.amountWord).toBe(Strings.budgetCategoryDetailBudgetOver);
      expect(row.amountWordColor).toBe(Colors.dark.negative);
    },
  );

  it("a Watch or Over budget row's tag is the shared limit tag", () => {
    const [watch] = build(oneBudget(5000, 4000)).rows;
    const [over] = build(oneBudget(5000, 5200)).rows;

    expect(watch.tag).toBe(BUDGET_LIMIT_TAGS.watch);
    expect(over.tag).toBe(BUDGET_LIMIT_TAGS.over);
  });

  it('decides over to the cent: 0.1 + 0.2 against 0.3 is Watch, not over', () => {
    const [row] = build(oneBudget(0.3, 0.1 + 0.2)).rows;

    expect(row.tag).toEqual(watchTag());
    expect(row.amountWord).toBe(Strings.budgetCategoryDetailBudgetLeft);
    expect(row.amountWordColor).toBe(Colors.dark.text2);
  });

  function twoBudgets(categorySpend: number, clothesSpend: number, homeSpend: number) {
    return {
      budgets: [
        makeTestBudget({
          id: 'b1',
          category_id: 'cat-1',
          name: 'Clothes',
          limit_amount: 2000,
          effective_from: MONTH,
        }),
        makeTestBudget({
          id: 'b2',
          category_id: 'cat-1',
          name: 'Home',
          limit_amount: 1000,
          effective_from: MONTH,
        }),
      ],
      spendByMonth: { 'cat-1': { [MONTH]: categorySpend } },
      spendByBudgetId: { b1: clothesSpend, b2: homeSpend },
    };
  }

  it('draws the Unassigned spending row for spending no named budget holds, adding nothing to the count', () => {
    const card = build(twoBudgets(1150, 900, 150));

    expect(card.unassigned).toEqual(
      expect.objectContaining({
        name: Strings.budgetCategoriesUnassignedSpending,
        caption: Strings.budgetCategoriesUnassignedExplanation,
        amountLabel: formatAmount(100),
        amountCode: EGP,
        amountWord: Strings.budgetPlansSpentStatus,
        amountWordColor: Colors.dark.text2,
      }),
    );
    expect(card.unassigned?.accessibilityLabel).toBe(
      Strings.budgetCategoryDetailUnassignedA11y(formatAmount(100)),
    );
    expect(card.count).toBe(2);
    expect(card.rows).toHaveLength(2);
  });

  it("prints the tab's unassigned figure for the category and month", () => {
    const input = twoBudgets(1150, 900, 150);
    const card = build(input);
    const { rows } = buildCategoryBudgetRows({
      categories: [clothesCategory],
      budgets: input.budgets,
      spendByMonth: input.spendByMonth,
      spendByBudgetId: input.spendByBudgetId,
      yearMonth: MONTH,
      currentMonth: MONTH,
    });

    expect(rows[0].unassignedSpend).toBeGreaterThan(0);
    expect(card.unassigned?.amountLabel).toBe(formatAmount(rows[0].unassignedSpend));
  });

  it('hides the Unassigned spending row when every budget holds all the spending', () => {
    const card = build(twoBudgets(1050, 900, 150));

    expect(card).toHaveProperty('unassigned', undefined);
    expect(card.count).toBe(2);
  });

  it('hides the Unassigned spending row on a float tie: 0.1 + 0.2 spent, 0.3 linked', () => {
    const card = build({
      ...oneBudget(2000, 0.3),
      spendByMonth: { 'cat-1': { [MONTH]: 0.1 + 0.2 } },
    });

    expect(card).toHaveProperty('unassigned', undefined);
  });

  it("draws the category's own glyph in a colour that clears 3:1 on the card", () => {
    const card = build(twoBudgets(1150, 900, 150));

    expect(card.unassigned).toEqual(
      expect.objectContaining({ glyphName: resolveCategoryGlyph(clothesCategory).glyphName }),
    );
    expect(
      contrastRatio(card.unassigned?.glyphColor ?? CoreTokens.surface, CoreTokens.surface),
    ).toBeGreaterThanOrEqual(NON_TEXT_MIN_CONTRAST_RATIO);
  });

  it.each([
    [
      'budgets only in another month',
      () =>
        build({
          ...oneBudget(2000, 900, '2026-04'),
          spendByMonth: { 'cat-1': { '2026-04': 900, [MONTH]: 400 } },
        }),
    ],
    [
      'an income category with a budget row',
      () =>
        build({
          ...oneBudget(2000, 900),
          category: { ...clothesCategory, type: CategoryType.Income },
        }),
    ],
  ] as const)('gives the empty card for %s', (_name, make) => {
    const card = make();

    expect(card.count).toBe(0);
    expect(card.rows).toEqual([]);
    expect(card.emptyLine).toBe(Strings.budgetCategoryDetailNoBudgets(fullMonthName(MONTH)));
    expect(card).toHaveProperty('unassigned', undefined);
  });
});

describe('buildCategorySpendingCard', () => {
  const SPENDING_MONTH = '2026-11';
  const SPENDING_TODAY = '2026-11-29';
  const shopping = makeTestCategory({ id: 'cat_shop', name: 'Shopping', icon: 'shopping' });
  const charity = makeTestCategory({ id: 'cat_charity', name: 'Charity', icon: 'gift' });
  const wallet = makeTestAccount({ id: 'acc_wallet', name: 'Wallet' });
  const creditCard = makeTestAccount({
    id: 'acc_card',
    name: 'Visa',
    type: AccountType.CreditCard,
  });
  const usdBank = makeTestAccount({
    id: 'acc_usd',
    name: 'Dollars',
    type: AccountType.Bank,
    currency: Currency.USD,
  });
  const archived = makeTestAccount({ id: 'acc_archived', name: 'Old bank', is_archived: 1 });
  const deleted = makeTestAccount({ id: 'acc_deleted', name: 'Gone', is_deleted: 1 });
  const accounts = [wallet, creditCard, usdBank, archived, deleted];
  const accountsById = new Map(accounts.map((account) => [account.id, account]));
  const clothes = makeTestBudget({
    id: 'b_clothes',
    category_id: shopping.id,
    name: 'Clothes',
    effective_from: SPENDING_MONTH,
  });
  const lastMonthClothes = makeTestBudget({
    id: 'b_clothes_october',
    category_id: shopping.id,
    name: 'Clothes',
    effective_from: '2026-10',
  });
  const charityBudget = makeTestBudget({
    id: 'b_charity',
    category_id: charity.id,
    name: ' charity ',
    effective_from: SPENDING_MONTH,
  });
  const budgets = [clothes, lastMonthClothes, charityBudget];

  type SpendingInput = Parameters<typeof buildCategorySpendingCard>[0];

  function expense(overrides: Partial<Transaction> = {}): Transaction {
    return makeTestTransaction({
      account_id: wallet.id,
      category_id: shopping.id,
      transaction_date: '2026-11-12',
      ...overrides,
    });
  }

  function spendingCard(
    transactions: readonly Transaction[] | undefined,
    overrides: Partial<SpendingInput> = {},
  ) {
    const read: CategorySpendingRead =
      transactions === undefined
        ? { status: 'loading' }
        : { status: 'ready', transactions, count: transactions.length };
    return buildCategorySpendingCard({
      category: shopping,
      budgets,
      month: SPENDING_MONTH,
      spent: 1150,
      read,
      accountsById,
      today: SPENDING_TODAY,
      ...overrides,
    });
  }

  function onlyRow(transaction: Transaction, overrides: Partial<SpendingInput> = {}) {
    const { rows } = spendingCard([transaction], overrides);
    expect(rows).toHaveLength(1);
    return rows[0].presentation;
  }

  function shortDate(transaction: Transaction, today = SPENDING_TODAY): string {
    return formatShortWeekdayDate(transaction.transaction_date, today);
  }

  it("totals the header with the hero's spent figure, not a sum of its rows", () => {
    const card = spendingCard([
      expense({ id: 'tx_1', amount: 200, egp_amount: 200 }),
      expense({ id: 'tx_2', amount: 100, egp_amount: 100 }),
    ]);

    expect(card.totalLabel).toBe(formatCurrencyAmount(1150, Currency.EGP));
    expect(card.totalLabel).not.toBe(formatCurrencyAmount(300, Currency.EGP));
  });

  it('titles the header with the month it reads', () => {
    const november = spendingCard([]);
    const december = spendingCard([], { month: '2026-12' });

    expect(november.title).toBe(
      Strings.budgetCategoryDetailSpendingTitle(fullMonthName(SPENDING_MONTH)),
    );
    expect(december.title).toBe(
      Strings.budgetCategoryDetailSpendingTitle(fullMonthName('2026-12')),
    );
    expect(december.title).not.toBe(november.title);
  });

  it('gives the header alone while the rows are not this read: no rows, no empty line', () => {
    const card = spendingCard(undefined);

    expect(card.rows).toEqual([]);
    expect(card.emptyLine).toBeUndefined();
    expect(card.totalLabel).toBe(formatCurrencyAmount(1150, Currency.EGP));
    expect(card.title).toBe(
      Strings.budgetCategoryDetailSpendingTitle(fullMonthName(SPENDING_MONTH)),
    );
  });

  it("gives the month's empty line and the hero's 0 for a month with no spending", () => {
    const card = spendingCard([], { month: '2026-12', spent: 0 });

    expect(card.rows).toEqual([]);
    expect(card.emptyLine).toBe(
      Strings.budgetCategoryDetailSpendingEmpty(fullMonthName('2026-12')),
    );
    expect(card.emptyLine).not.toBe(
      Strings.budgetCategoryDetailSpendingEmpty(fullMonthName(SPENDING_MONTH)),
    );
    expect(card.totalLabel).toBe(formatCurrencyAmount(0, Currency.EGP));
  });

  const tenRows = Array.from({ length: 10 }, (_, index) =>
    expense({ id: `tx_${index}`, transaction_date: `2026-11-${String(index + 10)}` }),
  );

  it("gives the loading body while the read loads: no count, no See all, no rows, the hero's total", () => {
    const card = spendingCard(undefined, { read: { status: 'loading' } });

    expect(card.body).toBe('loading');
    expect(card.count).toBeUndefined();
    expect(card.showSeeAll).toBe(false);
    expect(card.rows).toEqual([]);
    expect(card.emptyLine).toBeUndefined();
    expect(card.totalLabel).toBe(formatCurrencyAmount(1150, Currency.EGP));
  });

  it("gives the error body after a failed read: no count, See all shown, no rows, the hero's total", () => {
    const card = spendingCard(undefined, { read: { status: 'error' } });

    expect(card.body).toBe('error');
    expect(card.count).toBeUndefined();
    expect(card.showSeeAll).toBe(true);
    expect(card.rows).toEqual([]);
    expect(card.emptyLine).toBeUndefined();
    expect(card.totalLabel).toBe(formatCurrencyAmount(1150, Currency.EGP));
  });

  it('gives the rows body with the uncapped count past the ten listed rows, and See all', () => {
    const card = spendingCard(undefined, {
      read: { status: 'ready', transactions: tenRows, count: 12 },
    });

    expect(card.body).toBe('rows');
    expect(card.count).toBe(12);
    expect(card.showSeeAll).toBe(true);
    expect(card.rows).toHaveLength(10);
    expect(card.emptyLine).toBeUndefined();
    expect(card.totalLabel).toBe(formatCurrencyAmount(1150, Currency.EGP));
  });

  it('gives the empty body with the empty line for a month with no spending: no count, no See all', () => {
    const card = spendingCard(undefined, {
      spent: 0,
      read: { status: 'ready', transactions: [], count: 0 },
    });

    expect(card.body).toBe('empty');
    expect(card.count).toBeUndefined();
    expect(card.showSeeAll).toBe(false);
    expect(card.rows).toEqual([]);
    expect(card.emptyLine).toBe(
      Strings.budgetCategoryDetailSpendingEmpty(fullMonthName(SPENDING_MONTH)),
    );
    expect(card.totalLabel).toBe(formatCurrencyAmount(0, Currency.EGP));
  });

  it('keeps the rows in the order the read returned them, with no empty line', () => {
    const card = spendingCard([
      expense({ id: 'tx_b', transaction_date: '2026-11-13' }),
      expense({ id: 'tx_c', transaction_date: '2026-11-30' }),
      expense({ id: 'tx_a', transaction_date: '2026-11-03' }),
    ]);

    expect(card.rows.map((row) => row.id)).toEqual(['tx_b', 'tx_c', 'tx_a']);
    expect(card.emptyLine).toBeUndefined();
  });

  it('captions a budget-linked row with its date and the budget name', () => {
    const linked = expense({ budget_id: clothes.id });

    const row = onlyRow(linked);

    expect(row.caption).toBe(
      `${shortDate(linked)}${TRANSACTION_ROW_CAPTION_SEPARATOR}${clothes.name}`,
    );
    expect(row.captionLead).toBe(shortDate(linked));
    expect(row.captionTime).toBe(clothes.name);
    expect(row.captionShrinks).toBe('trail');
  });

  it.each([
    ['no budget', null],
    ["another month's budget", lastMonthClothes.id],
    ["another category's budget", charityBudget.id],
    ['a budget the store does not hold', 'b_missing'],
  ])('captions a row holding %s as Unassigned', (_name, budgetId) => {
    const loose = expense({ budget_id: budgetId, transaction_date: '2026-11-03' });

    const row = onlyRow(loose);

    expect(row.captionLead).toBe(shortDate(loose));
    expect(row.captionTime).toBe(Strings.budgetCategoryDetailSpendingUnassigned);
    expect(row.caption).toBe(
      `${shortDate(loose)}${TRANSACTION_ROW_CAPTION_SEPARATOR}${Strings.budgetCategoryDetailSpendingUnassigned}`,
    );
    expect(row.captionShrinks).toBe('trail');
  });

  it("captions a row with the date alone when its budget carries the category's name", () => {
    const named = expense({
      category_id: charity.id,
      budget_id: charityBudget.id,
      transaction_date: '2026-11-13',
    });

    const row = onlyRow(named, { category: charity });

    expect(row.caption).toBe(shortDate(named));
    expect(row.caption).not.toContain(TRANSACTION_ROW_CAPTION_SEPARATOR.trim());
    expect(row.captionLead).toBeUndefined();
    expect(row.captionShrinks).toBeUndefined();
  });

  it('titles a row by its note, else by the category name', () => {
    const card = spendingCard([
      expense({ id: 'tx_note', note: 'Zara' }),
      expense({ id: 'tx_null', note: null }),
      expense({ id: 'tx_space', note: '   ' }),
    ]);

    expect(card.rows.map((row) => row.presentation.title)).toEqual([
      'Zara',
      shopping.name,
      shopping.name,
    ]);
  });

  it("draws a card credit's amount as the transactions list does, with the category's glyph", () => {
    const credit = expense({
      id: 'tx_credit',
      type: TransactionType.Income,
      account_id: creditCard.id,
      amount: 250,
      egp_amount: 250,
    });
    const listed = buildTransactionRowPresentation({
      tx: credit,
      account: creditCard,
      category: shopping,
    });

    const row = onlyRow(credit);

    expect(row.primaryAmount.startsWith(PLUS_SIGN)).toBe(true);
    expect(row.primaryAmount).toBe(listed.primaryAmount);
    expect(row.amountClassName).toBe(listed.amountClassName);
    expect(row.tiles).toEqual(listed.tiles);
    expect({ glyphName: row.glyphName, glyphColor: row.glyphColor }).toEqual(
      resolveCategoryGlyph(shopping),
    );
  });

  it.each([
    [
      'a USD expense',
      usdBank,
      { currency: Currency.USD, amount: 12.5, egp_amount: 600, exchange_rate: 48 },
    ],
    ['an archived account', archived, {}],
    ['a deleted account', deleted, {}],
  ] as const)(
    'draws the amount, secondary line and tile of %s as the list does',
    (_name, account, fields) => {
      const tx = expense({ account_id: account.id, ...fields });
      const listed = buildTransactionRowPresentation({ tx, account, category: shopping });

      const row = onlyRow(tx);

      expect(row.primaryAmount).toBe(listed.primaryAmount);
      expect(row.secondaryLine).toBe(listed.secondaryLine);
      expect(row.amountClassName).toBe(listed.amountClassName);
      expect(row.tiles).toEqual(listed.tiles);
    },
  );

  it('draws the unresolved tile for a row whose account the lookup does not hold', () => {
    const tx = expense({ account_id: 'acc_unknown' });
    const listed = buildTransactionRowPresentation({ tx, account: undefined, category: shopping });

    expect(onlyRow(tx).tiles).toEqual(listed.tiles);
  });

  it('drops the budget badge from a linked row and keeps the commitment badge', () => {
    const linked = expense({ id: 'tx_linked', budget_id: clothes.id });
    const owned = expense({
      id: 'tx_owned',
      budget_id: clothes.id,
      commitment_payment_id: 'payment_1',
    });
    const listedOwned = buildTransactionRowPresentation({
      tx: owned,
      account: wallet,
      category: shopping,
    });

    expect(onlyRow(linked).ownershipLabel).toBeUndefined();
    expect(listedOwned.ownershipLabel).toEqual(expect.any(String));
    expect(onlyRow(owned).ownershipLabel).toBe(listedOwned.ownershipLabel);
  });

  it.each([
    ['an expense', TransactionType.Expense, wallet],
    ['a card credit', TransactionType.Income, creditCard],
  ] as const)(
    'labels %s with its title, unsigned amount with code, date and budget',
    (_name, type, account) => {
      const tx = expense({
        type,
        account_id: account.id,
        budget_id: clothes.id,
        note: 'Zara',
        amount: 900,
        egp_amount: 900,
      });
      const amount = formatDisplayAmountParts(tx.amount, tx.currency).withCode;

      const label = onlyRow(tx).accessibilityLabel;

      expect(label).toBe(
        Strings.budgetCategoryDetailSpendingRowA11y('Zara', amount, shortDate(tx), clothes.name),
      );
      expect(label).toContain(amount);
      expect(label).toContain(clothes.name);
      expect(label).not.toContain(MINUS_SIGN);
      expect(label).not.toContain(PLUS_SIGN);
    },
  );

  it('labels an unassigned row with Unassigned as its budget', () => {
    const tx = expense({ note: 'Amazon', transaction_date: '2026-11-03' });
    const amount = formatDisplayAmountParts(tx.amount, tx.currency).withCode;

    expect(onlyRow(tx).accessibilityLabel).toBe(
      Strings.budgetCategoryDetailSpendingRowA11y(
        'Amazon',
        amount,
        shortDate(tx),
        Strings.budgetCategoryDetailSpendingUnassigned,
      ),
    );
  });

  it('labels a date-alone row without a budget', () => {
    const tx = expense({
      category_id: charity.id,
      budget_id: charityBudget.id,
      note: 'Zara',
      transaction_date: '2026-11-13',
    });
    const amount = formatDisplayAmountParts(tx.amount, tx.currency).withCode;

    const label = onlyRow(tx, { category: charity }).accessibilityLabel;

    expect(label).toBe(Strings.budgetCategoryDetailSpendingRowA11y('Zara', amount, shortDate(tx)));
    expect(label).not.toBe(
      Strings.budgetCategoryDetailSpendingRowA11y(
        'Zara',
        amount,
        shortDate(tx),
        charityBudget.name,
      ),
    );
    expect(label.endsWith(shortDate(tx))).toBe(true);
  });

  it('carries the year on a row dated in the year before today', () => {
    const today = '2026-01-02';
    const lastYear = expense({ transaction_date: '2025-12-31' });

    const row = onlyRow(lastYear, { month: '2025-12', today });

    expect(row.captionLead).toBe(shortDate(lastYear, today));
    expect(row.captionLead).toContain('2025');
    expect(row.accessibilityLabel).toContain(shortDate(lastYear, today));
  });
});

describe('buildCategoryBudgetEditTarget (MA-344)', () => {
  const MONTH = '2026-11';
  const food = makeTestCategory({ id: 'cat_food', name: 'Food', icon: 'food' });
  const budgets = [
    makeTestBudget({
      id: 'b_groceries',
      category_id: 'cat_food',
      name: 'Groceries',
      limit_amount: 1500,
      effective_from: MONTH,
    }),
    makeTestBudget({
      id: 'b_snacks',
      category_id: 'cat_food',
      name: 'Snacks',
      limit_amount: 300,
      effective_from: MONTH,
    }),
    makeTestBudget({
      id: 'b_rent',
      category_id: 'cat_home',
      name: 'Rent',
      limit_amount: 9000,
      effective_from: MONTH,
    }),
  ];
  const spendByMonth = { cat_food: { [MONTH]: 700 }, cat_home: { [MONTH]: 9000 } };
  const spendByBudgetId = { b_groceries: 400, b_snacks: 120, b_rent: 9000 };

  function build(
    overrides: Partial<Parameters<typeof buildCategoryBudgetEditTarget>[0]> = {},
  ): ReturnType<typeof buildCategoryBudgetEditTarget> {
    return buildCategoryBudgetEditTarget({
      category: food,
      budgets,
      spendByMonth,
      spendByBudgetId,
      month: MONTH,
      currentMonth: MONTH,
      budgetId: 'b_groceries',
      group: BudgetGroup.Savings,
      ...overrides,
    });
  }

  it("carries the budget's id, name, saved limit and spending with the category's id, name, glyph and the group passed", () => {
    const target = build();

    expect(target).toMatchObject({
      id: 'b_groceries',
      name: 'Groceries',
      planned: 1500,
      limit: 1500,
      spent: 400,
      categoryId: 'cat_food',
      categoryName: 'Food',
      categoryGroup: BudgetGroup.Savings,
      icon: food.icon,
      color: food.color,
    });
  });

  it("is the tab's named budget row for that month, with its limit, category and group", () => {
    const named = buildCategoryBudgetRows({
      categories: [food],
      budgets,
      spendByMonth,
      spendByBudgetId,
      yearMonth: MONTH,
      currentMonth: MONTH,
    }).rows[0].budgets.find((budget) => budget.id === 'b_snacks');

    expect(named).toBeDefined();
    expect(build({ budgetId: 'b_snacks', group: BudgetGroup.Want })).toEqual({
      ...named,
      limit: 300,
      categoryId: 'cat_food',
      categoryName: 'Food',
      categoryGroup: BudgetGroup.Want,
      icon: food.icon,
      color: food.color,
    });
  });

  it('reads the group as null when none is passed', () => {
    expect(build({ group: undefined })?.categoryGroup).toBeNull();
  });

  it.each([
    ['an undefined id', { budgetId: undefined }],
    ["another category's budget id", { budgetId: 'b_rent' }],
    ['the same budget id asked in another month', { month: '2026-12' }],
    ['an id no budget carries', { budgetId: 'b_missing' }],
  ] as const)('is undefined for %s', (_label, overrides) => {
    expect(build()).toBeDefined();
    expect(build(overrides)).toBeUndefined();
  });
});

describe('buildCategoryBudgetRowActions (MA-344, MA-345)', () => {
  it('draws the neutral Edit then the destructive Remove, each handing the budget id once to its own handler', () => {
    const onEdit = jest.fn();
    const onRemove = jest.fn();

    const actions = buildCategoryBudgetRowActions('b_groceries', onEdit, onRemove);

    expect(actions).toHaveLength(2);
    expect(actions[0]).toMatchObject({
      key: 'edit',
      label: Strings.swipeEdit,
      icon: 'pencil-outline',
      variant: 'neutral',
    });
    expect(actions[1]).toMatchObject({
      key: 'remove',
      label: Strings.swipeRemove,
      icon: 'trash-can-outline',
      variant: 'destructive',
    });
    expect(onEdit).not.toHaveBeenCalled();
    expect(onRemove).not.toHaveBeenCalled();

    actions[0].onPress();

    expect(onEdit).toHaveBeenCalledTimes(1);
    expect(onEdit).toHaveBeenCalledWith('b_groceries');
    expect(onRemove).not.toHaveBeenCalled();

    actions[1].onPress();

    expect(onRemove).toHaveBeenCalledTimes(1);
    expect(onRemove).toHaveBeenCalledWith('b_groceries');
    expect(onEdit).toHaveBeenCalledTimes(1);
  });
});

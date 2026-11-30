# ADR: the rows on category detail's spending card

- **Date:** 2026-11-29
- **Status:** accepted
- **Ticket:** MA-338 (part of #947), plan step 7; amended by MA-337 (#1017), plan step 7
- **Decided by:** the ticket's Acceptance, Rules, Copy and Decisions (2026-11-21, 2026-11-28,
  2026-11-29), and frame B1 `MixB1CategoryDetail`.
  Composes with `docs/adr/2026-11-28-category-month-transactions.md` §3 and
  `docs/adr/2026-11-26-plan-spending-card-rows.md` §3-4.
- **Applies to:** `buildCategorySpendingCard` in
  `src/modules/budget/screens/budget/category_detail/category_detail.helpers.ts`,
  `useCategoryDetail` in `category_detail.hook.ts`,
  `category_detail/components/category_spending_card.tsx`, and, from MA-337,
  `getCategoryMonthTransactionCount` in `src/modules/budget/database/budget_stats.ts`,
  `seedCategoryFilter` in `src/modules/transactions/store/transactions.store.ts` and `jumpToTab` in
  `src/modules/navigation/utils/jump_to_tab.ts`.

## 1. The header total

The header reads `<Month> spending` with the hero's spent figure,
`formatCurrencyAmount(spent, Currency.EGP)`. The hook reads `spendByMonth[id][month]` once and
passes the same value to the hero and to the card. The total is never a sum of the listed rows:
the read stops at ten rows, and a USD row's amount is not its EGP amount.

The header shows that total in every state of the list: while the read is in flight, after it
fails, and for a month with no spending, where it reads the hero's 0.

## 2. The caption

Each row's caption is its date, `formatShortWeekdayDate(tx.transaction_date, today)`, then the
budget that holds it.

- The named budget is the budget whose id is `tx.budget_id` among
  `getBudgetsForCategoryMonth(budgets, category.id, month)`. That is the match
  `getBudgetSpendByMonth` sums, so a row's caption and the Budgets card's figures agree.
- A row with no `budget_id`, or with one that names a budget of another month or category, reads
  `Unassigned`.
- A budget for which `sameBudgetName(budget.name, category.name)` holds gives the date alone. The
  category's name is already the screen's title, and frame S07 draws it so. `sameBudgetName` trims
  and compares without case, the house rule for two budget names. It lives in
  `src/modules/budget/utils/budget_name.ts`, which the repository and the builder both import.

The date-alone caption is passed as `{ lead: '', time: date }`, so no separator trails it.

## 3. The title and the glyph

The title is the transaction's note, trimmed, else the category's name. The glyph is the
category's, `resolveCategoryGlyph(category)`, on every row, a card credit included: on this screen
every row is in one category and the glyph says which, as plan detail's card decided
(`docs/adr/2026-11-26-plan-spending-card-rows.md` §4). A card credit keeps its `+` amount and its
colour from `buildTransactionRowPresentation`.

## 4. No `Budget assigned` badge

A budget-linked row carries no ownership badge. Frame B1 draws none, and the caption already names
the budget. A commitment-owned row, `tx.commitment_payment_id !== null`, keeps its badge.

## 5. The accessibility label

The label is `budgetCategoryDetailSpendingRowA11y(title, amount, date, budget)`:
`Zara, 900 EGP, Thu 12 Nov, Clothes`. The amount is
`formatDisplayAmountParts(tx.amount, tx.currency).withCode`, the magnitude with its code and no
sign, on every row, card credits included. The budget is left out on a date-alone row.

## 6. Rows only under their own key

The spending store holds one slot, keyed by category, month and the transaction store's
`mutationVersion` (`docs/adr/2026-11-28-category-month-transactions.md` §3). The hook shows the
store's rows only when its status is `ready` and its key is the key of the category and month the
hero shows. Under any other key, or while the read is `idle` or `loading`, the builder receives a
`loading` read and the card draws its skeleton rows; under its own key with status `error` it
receives an `error` read and draws the in-card load error (§9). So a category or a month opened
after another never shows the other's rows, and a return from an edit or a delete, which bumps
`mutationVersion`, shows the skeleton for the one read that follows.

The hook resets the store when it unmounts. Two category details stacked share the slot: closing
the top one clears the lower one's rows, and the lower one's focus reads them again.

## 7. The account lookup

The rows' account ids go to `loadAccountLookup`, which resolves archived and deleted accounts.
When the lookup fails and leaves a row's account unresolved, the view state turns from `ready` to
`refreshErrorWithData`: the floating alert shows over the loaded screen and its Try again runs the
lookup again. It never turns `loading` or `notFound` into a first-load error.

## 8. The count

The header's pill counts the month's rows the spent figure counts: the predicate of
`getCategoryMonthTransactions` without its `LIMIT`, read by `getCategoryMonthTransactionCount`
over the same module constant, so the two never drift. It is the ninth reader of
`REPORTING_SIGN_SQL`. The store reads the rows and the count together and publishes them in one
`set`; either read failing lands `error`. The pill shows only on the `rows` body, and can exceed the
ten rows listed. A bank or wallet income filed under the category is neither counted nor listed
(`docs/adr/2026-11-28-category-month-transactions.md` §1), while the Transactions tab with its type
filter at All lists it, so See all can land on more rows than the pill counts.

## 9. The four bodies

The builder gives one of four bodies. `loading`: three skeleton rows, the total, no pill, no See all.
`error`: the inline load error, "Couldn't load your spending." with "Try again", the total, no pill,
and See all, since the Transactions tab can still list the month. `empty`: the empty line, no pill,
no See all. `rows`: the rows, the pill and See all. The total is the hero's `spent` in every body
(§1). Try again re-runs the store's read for the shown key, which shows the skeleton, then the rows.

## 10. See all

See all seeds the Transactions screen's filters for the month the detail shows, not the device's:
one publication of a cleared search, the `All` type chip, the month, and `categoryIds` alone, which
replaces any account seed the account detail left. The Transactions screen's filters stay scoped to
that screen, and the last opener that seeds them owns them (invariant 9); how the tab reads and
resets them does not change. It then calls `jumpToTab`, which walks `getParent` from the category
detail's own navigator, the budget tab's Stack, up to the `(app)` Stack, the first whose state holds
`(tabs)`, so a detail pushed on the Transactions tab's Stack pops before the landing. When that
walk climbed and `(tabs)` shows another tab, `jumpToTab` calls `router.navigate` on the tab's href
before both `dismissTo` calls, since the tab navigator drops the `POP_TO` they dispatch from inside
another tab's own Stack.

The header carries the total, the pill and See all in one right-hand row, `Spacing.sm` apart, which
drops under the title as one piece at large font; a total too wide for that row wraps See all under
it, `Spacing.xs` down. See all's slop takes the whole margin above the
header on one row, half of `Spacing.xs` once stacked, the gap above a wrapped See all too, and below half the gap to the first row, or
the whole gap to the alert, which takes no touch, reaching 44 dp at font scale 1.0 and 2.0.

## Out of scope

The Budgets card's count beside Add budget (MA-294) and plan detail's See all (MA-336), which the
shared header now allows.

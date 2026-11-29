# ADR: the rows on category detail's spending card

- **Date:** 2026-11-29
- **Status:** accepted
- **Ticket:** MA-338 (part of #947), plan step 7
- **Decided by:** the ticket's Acceptance, Rules, Copy and Decisions (2026-11-21, 2026-11-28,
  2026-11-29), and frame B1 `MixB1CategoryDetail`.
  Composes with `docs/adr/2026-11-28-category-month-transactions.md` §3 and
  `docs/adr/2026-11-26-plan-spending-card-rows.md` §3-4.
- **Applies to:** `buildCategorySpendingCard` in
  `src/modules/budget/screens/budget/category_detail/category_detail.helpers.ts`,
  `useCategoryDetail` in `category_detail.hook.ts`, and
  `category_detail/components/category_spending_card.tsx`.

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
hero shows. Under any other key, or any other status, the builder receives `undefined` and the
card draws its header alone. So a category or a month opened after another never shows the other's
rows, and a return from an edit or a delete, which bumps `mutationVersion`, shows the header alone
for the one read that follows.

The hook resets the store when it unmounts. Two category details stacked share the slot: closing
the top one clears the lower one's rows, and the lower one's focus reads them again.

## 7. The account lookup

The rows' account ids go to `loadAccountLookup`, which resolves archived and deleted accounts.
When the lookup fails and leaves a row's account unresolved, the view state turns from `ready` to
`refreshErrorWithData`: the floating alert shows over the loaded screen and its Try again runs the
lookup again. It never turns `loading` or `notFound` into a first-load error.

## Out of scope

The header's count, See all, the card's loading skeleton and its in-card load error with Try
again are MA-337's.

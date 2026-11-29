# MA-338 — Category detail: spending card rows, taps and states
base: cce2ddab · verify: emulator · flags: money path, user copy · expected diff: ~305 lines

## Steps
### 1. The spending card's copy exists
- File: `src/constants/strings.ts` (beside `budgetCategoryDetailNoBudgets`, `:499`)
- Change: add `budgetCategoryDetailSpendingTitle(month: string): string` → `` `${month} spending` ``; `budgetCategoryDetailSpendingEmpty(month: string): string` → `` `No spending in ${month}.` ``; `budgetCategoryDetailSpendingUnassigned: 'Unassigned'`; `budgetCategoryDetailSpendingRowA11y(title: string, amount: string, date: string, budget?: string): string` → `` `${title}, ${amount}, ${date}` `` plus `` `, ${budget}` `` only when `budget` is not `undefined`.
- Test: `none` · copy mirrors are banned (`.claude/rules/tests.md`); step 2's cases compare against calls of these functions.

### 2. A pure builder turns the month's rows into the card's model
- File: `src/modules/budget/screens/budget/category_detail/category_detail.helpers.ts`; one-word export of `sameBudgetName` in `src/modules/budget/repositories/budget.repository.ts:156` (trim, then case-insensitive, the house rule for two budget names).
- Change: export `BUDGET_CATEGORY_DETAIL_SPENDING_CARD_TEST_ID = 'budget-category-detail-spending-card'`, `CategorySpendingRowVM { id: string; presentation: TransactionRowPresentation }`, `CategorySpendingCardVM { title: string; totalLabel: string; rows: CategorySpendingRowVM[]; emptyLine: string | undefined }` and `buildCategorySpendingCard(input: CategorySpendingCardInput): CategorySpendingCardVM`, input fields in order: `category: Category` (required, non-null), `budgets: Budget[]` (the store's `rows`), `month: string` (`YYYY-MM`), `spent: number` (the hero's figure), `transactions: readonly Transaction[] | undefined` (`undefined` when the read for this category and month has not landed or failed), `accountsById: ReadonlyMap<string, Account>`, `today: string` (`YYYY-MM-DD`). Invariants: `title` is `budgetCategoryDetailSpendingTitle(fullMonthName(month))`; `totalLabel` is `formatCurrencyAmount(spent, Currency.EGP)`, never a row sum (ticket Rules; `spending_plan_detail.helpers.ts:135-155` is the same rule); `transactions === undefined` gives `rows: []` and `emptyLine: undefined` (header alone); `[]` gives `emptyLine = budgetCategoryDetailSpendingEmpty(fullMonthName(month))`; rows keep the read's order. Each row is `planSpendingRow`'s shape (`spending_plan_detail.helpers.ts:87-112`): date `formatShortWeekdayDate(tx.transaction_date, today)`; the named budget is the budget whose id is `tx.budget_id` among `getBudgetsForCategoryMonth(budgets, category.id, month)` (`budget.helpers.ts:84`), else `Unassigned`, the same match `getBudgetSpendByMonth` sums (`budget_stats.ts:39-55`); a budget for which `sameBudgetName(budget.name, category.name)` holds gives the date alone, passed as caption override `{ lead: '', time: date }` so no separator trails (`transaction_row.helpers.ts:383-388`, `:116-125`), otherwise `{ lead: date, time: label }`; title `tx.note?.trim() || category.name`; glyph `resolveCategoryGlyph(category)`, a card credit included (`docs/adr/2026-11-26-plan-spending-card-rows.md` §4); `ownershipLabel` kept only when `tx.commitment_payment_id !== null`, since frame B1 draws no `Budget assigned` badge on its linked rows and the caption names the budget; `accessibilityLabel` = `budgetCategoryDetailSpendingRowA11y(title, formatDisplayAmountParts(tx.amount, tx.currency).withCode, date, label)` with `label` `undefined` on a date-alone row: the amount with its code and no sign on every row, card credits included (ticket `## Copy`, "Zara, 900 EGP, Thu 12 Nov, Clothes"; frame B1 draws the amounts unsigned; `format_amount.ts:113` formats the magnitude). Amount, colour, secondary line and tiles stay as `buildTransactionRowPresentation` builds them.
- Test: `first` · `__tests__/screens/budget/category_detail.helpers.test.ts`, new `describe('buildCategorySpendingCard')`: header total equals `formatCurrencyAmount(spent, EGP)` with rows whose amounts sum to another figure; `undefined` transactions give no rows and no empty line; `[]` gives the empty line for the month; caption `<date> · <budget name>` for a linked row; `Unassigned` for `budget_id: null` and for a `budget_id` naming another month's budget; date alone, no separator, for a budget named ` charity ` in category `Charity`; title falls back to the category name for `note: null` and for `'   '`; a card credit keeps the category glyph and its `+` amount; a budget-linked row has no `ownershipLabel`, a commitment-owned row keeps it; the label equals the step 1 call with `formatDisplayAmountParts(tx.amount, tx.currency).withCode`, with and without `budget`, for an expense and for a card credit, and holds neither `−` nor `+`; a date in the year before `today` carries its year.

### 3. A failed account lookup over loaded data reads as the refresh alert
- File: `src/modules/budget/screens/budget/category_detail/category_detail.helpers.ts` (`resolveCategoryDetailViewState`, `:45-60`)
- Change: add `lookupError?: boolean` (optional, `undefined` reads as `false`) to `CategoryDetailViewStateInput`; it turns `ready` into `refreshErrorWithData` only once `hasLoaded` and `hasCategory` hold, and never turns `loading` or `notFound` into `firstLoadError`. Current call sites compile unchanged.
- Test: `first` · same suite, rows added to the `resolveCategoryDetailViewState` `it.each` table: lookup error with data → `refreshErrorWithData`; with `hasLoaded: false` → `loading`; with no category → `notFound`.

### 4. The hook reads the month's rows for its own category and month and opens a row
- File: `src/modules/budget/screens/budget/category_detail/category_detail.hook.ts`
- Change: read `mutationVersion` reactively (`useTransactionStore.useState.mutationVersion()`, as `dashboard.hook.ts:56`); the existing focus callback (`category_detail.hook.ts:77-86`), the hook's one `useFocusEffect`, also calls `useCategorySpendingStore.getState().ensure({ categoryId: id, yearMonth: focusMonth, mutationVersion })`, its deps gaining `id` and `mutationVersion` (the store's same-key `ready` gate is the staleness gate and its `status` the error field, `category_detail.store.ts:55-97`); an unmount effect calls `reset()` (`account_detail.hook.ts:101-109`). Rows count as this screen's only when `status === 'ready'` and `requestedKey === categorySpendingKey({ categoryId: id, yearMonth: month, mutationVersion })`, the month the hero shows; otherwise `transactions: undefined` reaches the builder. Hoist the month's `spent` (`spendByMonth[category.id]?.[month] ?? 0`) into one value read by both the hero and the card. The rows' account ids feed `loadAccountLookup` in an effect and `lookupLeavesUnresolved` gives `lookupError` to the view state, as `spending_plan_detail.hook.ts:138-147`; `retry` also re-runs the lookup when it failed (`:175-178`). Return `state.spendingCard: CategorySpendingCardVM | undefined` (`undefined` until `hasLoaded` and the category resolve) and `openTransaction(transactionId: string): void` pushing `stackedTransactionDetailRoute(transactionId)` (`stacked_route.ts:59`).
- Test: `after`, the mock block `owned by implementer` · `__tests__/screens/budget/budget_month_rollover.hook.test.ts` drives `useCategoryDetail` through a mock keeping only the last focus callback (`:20-25`) and mocks `useShallow` as identity (`:14`), under which `useAccountsById` (`use_accounts_by_id.hook.ts:9-16`) returns a new object on every read and the suite's cases fail with `Maximum update depth exceeded`. `owned by implementer`, in step 4's commit: the `jest.mock` additions to that suite and the state they return, nothing else, for `@/modules/budget/screens/budget/category_detail/category_detail.store` (`useCategorySpendingStore` with `getState().ensure`, `reset` and an idle state), `@/modules/transactions/store/transaction.store` (`useTransactionStore.useState.mutationVersion`), `@/modules/accounts/store/account.store` and `@/modules/accounts/store/use_accounts_by_id.hook` (as `spending_plan_detail_hook.test.ts:54-57`); no case in the suite is added, edited or removed by the implementer, and its 32 cases pass at the commit. `after`, the test writer's: one case in that suite, a focus runs the budget load and the spending `ensure` with the category and focus month. New `__tests__/screens/budget/category_detail_hook.test.ts`, mocks after `spending_plan_detail_hook.test.ts:1-60`, the real spending store over a mocked `budgetRepository.getCategoryMonthTransactions`: focus ensures with the category, month and current `mutationVersion`; rows held for another category or month give no rows and no empty line; while loading and after a rejected read the card carries the hero's total and no rows; a version bump then refocus reads again and shows the new rows (edit or delete return); `openTransaction('t1')` pushes the stacked detail route; a failed lookup over a row's account gives `refreshErrorWithData` and `retry` asks the lookup again for the row ids; unmount resets the store.

### 5. The spending card draws under the Budgets card
- File: `src/modules/budget/screens/budget/category_detail/components/category_spending_card.tsx` (new); `src/modules/budget/screens/budget/category_detail/index.tsx`
- Change: `CategorySpendingCard({ card, onRowPress }: { card: CategorySpendingCardVM; onRowPress: (id: string) => void })`: `SectionHeader` with `title={card.title}`, `meta={card.totalLabel}`, no count or action (MA-337 adds them); with rows, a `DetailRowsCard` with `testID={BUDGET_CATEGORY_DETAIL_SPENDING_CARD_TEST_ID}` of `TransactionRowBody` rows, `showSeparator` on all but the last, one-line titles as frame B1 draws them (no `wrapsTitle`); with `emptyLine`, the same card holding the line in the Budgets card's empty-line style (`category_budgets_card.tsx:16`, `:37`); with neither, the header alone. `index.tsx` mounts it after `CategoryBudgetsCard` inside `ScreenScroll` when `state.spendingCard` is set, passing `openTransaction`.
- Test: `none` · a new `.tsx` suite is forbidden and no category detail render suite exists (`.claude/rules/tests.md` Render-suite policy); step 2 and step 4 cover the model and the tap's route, the emulator the pixels.

### 6. The features file names the spending card's states
- File: `.claude/skills/emulator-verify/features/budget_category_detail.md`
- Change: append the eight `new` states of § Screens below to the States table, each with frame, force and proof; extend `readable text, large font`'s proof with the spending card at 1.0 and 2.0 (text whole or a whole `…`, amounts whole, no box overlap past 1 dp); add a Gotchas line for the host-built seed the USD, card-credit, archived, deleted and more-than-ten states use, built on the MA-333 seed.
- Test: `none` · a recipe file; the render lens runs it.

### 7. The decision record
- File: `docs/adr/2026-11-29-category-spending-card-rows.md` (new)
- Change: records the header total, the caption rule (named budget, `Unassigned`, date alone by `sameBudgetName`), the title, the category glyph on a card credit, the dropped `Budget assigned` badge, the label's unsigned amount, and rows shown only under their own key; composes with `docs/adr/2026-11-28-category-month-transactions.md` §3 and `docs/adr/2026-11-26-plan-spending-card-rows.md` §3-4.
- Test: `none` · a document.

## Screens
- `emulator-verify/features/budget_category_detail.md` · spending card, B1 · new, step 6: MA-333 seed `cat_car` 2026-11, header `November spending` and `1,150 EGP`, rows `<date> · Clothes`, `<date> · Home`, `<date> · Unassigned` newest first; tap a row, the transaction detail, Back to the category detail; rows at least 44 dp; glyphs 3:1
- `emulator-verify/features/budget_category_detail.md` · spending card, more than ten · new, step 6: twelve rows in the month, ten listed, header total the hero's figure, not the ten summed
- `emulator-verify/features/budget_category_detail.md` · spending card, budget named as its category, S07 · new, step 6: `/budget/cat_charity?month=2026-09`, the `Charity` row's caption the date alone
- `emulator-verify/features/budget_category_detail.md` · spending card, USD, card credit and archived or deleted account rows · new, step 6: each row as the Transactions tab draws it
- `emulator-verify/features/budget_category_detail.md` · spending card, empty month · new, step 6: `/budget/cat_car?month=2026-12` on the MA-333 seed, header `December spending` with the hero's `0`, `No spending in December.`
- `emulator-verify/features/budget_category_detail.md` · spending card, header alone · new, step 6: source force, `getCategoryMonthTransactions` in `budget.repository.ts` rejects, reverted after with `git status` clean; the `<Month> spending` header with the hero's figure, no card under it, the hero and the Budgets card drawn
- `emulator-verify/features/budget_category_detail.md` · spending card after an edit or delete · new, step 6: edit a row's amount, Back, the row, the Budgets card and the hero changed; delete one, the row gone
- `emulator-verify/features/budget_category_detail.md` · refresh failure alert, account lookup · new, step 6: a row on a deleted account with `loadAccountLookup` forced to throw, the floating alert, Try again asks again; the hero, the Budgets card and the spending rows drawn under the alert; at 1.0 and 2.0 the `Alert proof` (README), and the `Button proof` (README) and the `Band proof` (README) on `Try again`, as the existing `refresh failure alert` row
- `emulator-verify/features/budget_category_detail.md` · readable text, large font · step 6 extends its proof with the spending card

## Decision record
- `docs/adr/2026-11-29-category-spending-card-rows.md`: the spending card's header total is the hero's spent and its rows name their budget by id within the category's month; step 7 adds the file.

## Non-goals
- The month's read and the store, MA-329; the Budgets card, MA-328 and MA-333; Add budget and swipe Edit and Remove, MA-294.
- The header count, See all and the Transactions category seed, the card's loading skeleton, its in-card load error and Try again, MA-337. No retry of the spending read from the floating alert.
- No change to `TransactionRowBody`, `buildTransactionRowPresentation` or the Transactions tab row.

## Untested inputs
- Font scale 2.0, overlap, 44 dp and 3:1 on the card: step 5, emulator only.
- The tap from a drawn row to `openTransaction`: step 5, emulator only (no render suite).

## Verification
- Per commit: `npm run format:check && npm run lint && npm run typecheck && npm test -- --ci`
- Once, before hand-off: `npm run ci:local`.

## Risks
- Card credit: the Acceptance's "draws as the Transactions tab's row does" could be read to keep `CARD_CREDIT_GLYPH`; the plan follows the plan detail's category glyph (ADR 2026-11-26 §4) and keeps the `+` amount and colour.
- Dropping the `Budget assigned` badge rests on frame B1 alone.
- A refocus after any transaction write shows the header alone for one read, since the key carries `mutationVersion`.
- MA-294 edits the same `index.tsx` and hook; whichever lands second rebases.
- `budget_category_detail.md` · spending card, B1: a new component in a rounded `DetailRowsCard`; the last row's separator or the corners may not clip.
- `budget_category_detail.md` · readable text, large font: a long caption `<date> · <budget>` at 2.0 must end in a whole `…`, the amount whole.
- `not probed: budget_category_detail.md · spending card, USD, card credit and archived or deleted account rows`
- `not probed: budget_category_detail.md · spending card, empty month`
- `not probed: budget_category_detail.md · spending card, header alone`
- `not probed: budget_category_detail.md · spending card after an edit or delete`
- `not probed: budget_category_detail.md · refresh failure alert, account lookup`
- `not probed: budget_category_detail.md · readable text, large font`
- `REBUILD: package.json, package-lock.json`

## Amendments
- 2026-11-29 · step 4 · the rollover suite's mock additions are `owned by implementer` and land in step 4's commit: the suite mocks `useShallow` as identity (`budget_month_rollover.hook.test.ts:14`), so `useAccountsById` loops and 26 of its 32 cases fail until the mocks exist, which an `after` dispatch writes too late; the one new rollover case and `category_detail_hook.test.ts` stay `after`

## Self-assessment
Step 4 is the least certain: the hook gains a second store read from its one focus callback, a reactive `mutationVersion`, a lookup effect and a reset on unmount, and the key gate must hide rows from another category or month without hiding the hero or the Budgets card; the global spending store reset on unmount also clears a second stacked detail's rows, which its own focus then reads again.

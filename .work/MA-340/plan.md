# MA-340 — Account lookup alert: a screen alerts only for its own failed lookup
base: 874a23f115309d2d1afef450a2fc8c34d6793eb7 · verify: emulator · flags: none · expected diff: ~60 lines

## Steps

### 1. A failed lookup is kept per account id, and the shared read counts only the ids a screen names
- File: `src/modules/accounts/store/account.store.ts` (`INITIAL_STATE`, `loadAccountLookup`, `reset`, `refreshDeletedLookup` comment at `:99`), `src/modules/accounts/store/account_lookup.helpers.ts` (`AccountsByIdRead`, `lookupLeavesUnresolved` at `:48`), `src/modules/accounts/store/use_accounts_by_id.hook.ts`
- Change: the store drops `accountLookupError` and the closure `failedLookupIds` set (`:57`) for published state `accountLookupFailedIds: Readonly<Record<string, true>>`, required, never `null`, starting at a new exported frozen `EMPTY_ACCOUNT_LOOKUP_FAILURES` (`{}`); `reset` restores it. `loadAccountLookup(ids)` keeps its signature and its early return when nothing is missing; when it queries, it first publishes the record without its `missing` ids (a new object only when one was marked), stamps each missing id with this call's ask number, taken from a closure counter `lookupAskCount` that only increments and that `reset` never rewinds, in a closure map `latestAskOf: Map<string, number>` (cleared on `reset`), and on a rejection under the same `lifecycleGeneration` publishes the record plus the missing ids whose latest ask is still this call, then rethrows as today; on either outcome it deletes an id's entry only while `latestAskOf.get(id) === thisAsk`, so an older call that settles first leaves a newer call's stamp in place, and a call left over from before a reset can neither match nor delete a stamp made after it. A success adds nothing to the record. `AccountsByIdRead` becomes `{ accountsById: ReadonlyMap<string, Account>; lookupFailedIds: Readonly<Record<string, true>> }`, both required, neither `null`; `lookupFailed` is gone. `lookupLeavesUnresolved(read, ids)` keeps its arguments and order and returns `true` only when some id in `ids` is absent from `read.accountsById` and `read.lookupFailedIds[id] === true`. `useAccountsById()` selects `accountLookupFailedIds` in place of `accountLookupError` and returns `{ accountsById, lookupFailedIds }`, memoised on both; `accountsById` stays memoised on the two lists and the cache alone.
- Test: `first` · `__tests__/account.store.test.ts`: every `accountLookupError` assertion becomes one on `accountLookupFailedIds` (`toBe(EMPTY_ACCOUNT_LOOKUP_FAILURES)` at start and after reset, `toEqual({ [id]: true })` after a failure); new cases: a lookup removes only its own ids from the record when it starts, synchronously, and a failure of `deleted-e` stays marked while a lookup of `deleted-b` runs; a retry's failure marks its id again; an older lookup of an id that rejects after a newer lookup of the same id started marks nothing; an older lookup of X that settles (one case resolving, one rejecting) after a newer lookup of X started, followed by the newer one rejecting, leaves `accountLookupFailedIds` holding X; `deleteAccount` whose follow-up lookup rejects leaves the id marked; a lookup pending across `reset` that rejects marks nothing. `__tests__/account_lookup.helpers.test.ts` `lookupLeavesUnresolved`: false with an empty record, false when the only marked id is outside `ids` while an id in `ids` is missing, false when the marked id resolves, true when an id in `ids` is both missing and marked, false for no ids. `__tests__/use_accounts_by_id.hook.test.ts`: `lookupFailedIds` is the store's record, and `accountsById` keeps its identity across a render where only the record changes. Fixtures move from `accountLookupError` / `lookupFailed` to the record in the same step, so every suite stays green: `__tests__/screens/budget/budget_month_rollover.hook.test.ts`, `__tests__/screens/budget/category_detail_hook.test.ts`, `__tests__/screens/budget/spending_plan_detail_hook.test.ts`, `__tests__/screens/commitments.hook.test.ts`, `__tests__/screens/commitments/commitment_form.helpers.test.ts` (`:1216` reads `lookupFailedIds`), `__tests__/screens/commitments_detail.hook.test.ts`, `__tests__/screens/commitments_form_body.hook.test.ts`, `__tests__/screens/transactions/detail/detail_hook.test.ts`, `__tests__/screens/transactions/transactions_hook.test.ts`; a fixture that marked the error keys the record on the screen's unresolved id. `__tests__/screens/transactions/transactions_presentation.test.ts` is not touched: its `accountLookupError` is the presentation input, not the store field.

### 2. Each of the seven screens ignores a failure marked on an id it does not show
- File: comments that name the removed field, rewritten to the record in one line each: `src/modules/budget/screens/budget/category_detail/category_detail.hook.ts:125`, `src/modules/budget/screens/budget/spending_plan_detail/spending_plan_detail.hook.ts:144`, `src/modules/commitments/screens/commitments/commitments.hook.ts:400`, `src/modules/commitments/screens/commitments/components/commitment_form_body.hook.ts:86`, `src/modules/accounts/screens/accounts/detail/account_detail.hook.ts:179`
- Change: comments only; each site's `lookupLeavesUnresolved(accountRead, <ids>)` call, effect and retry branch stay as they are, since the read's contract changed in the helper alone.
- Test: `first` · one case per suite, each with the record marked on an id outside the screen's rows while one of its own rows' accounts is missing: `category_detail_hook.test.ts` (`viewState` reads `ready`), `spending_plan_detail_hook.test.ts` (`viewState` is not `refreshErrorWithData`), `commitments.hook.test.ts` (`floatingAlert` is `undefined`), `commitments_detail.hook.test.ts` (`viewState` is not `refreshErrorWithData`), `commitments_form_body.hook.test.ts` (`useStripError(missingId)` is `undefined`), `transactions/detail/detail_hook.test.ts` (`refreshError` is `false`; the existing `a lookup error another screen left up…` case keys its record on another id), `transactions_hook.test.ts` (`loadErrorVariant` is `none`).

### 3. The ADR records the id-keyed failure
- File: `docs/adr/2026-09-15-account-lookup-keyed-by-id.md` (§3, after the MA-251 amendment at `:30`)
- Change: one `**Amended 2026-11-29, MA-340 (#1025).**` paragraph: `accountLookupFailedIds` replaces `accountLookupError` and the closure set; a load takes its queried ids out when it starts and marks the ones it fails on that no newer load of the same id has asked since; `lookupLeavesUnresolved` counts an id only while it is both marked and missing, so a failure left by another screen, the account detail's activity lookup or `refreshDeletedLookup` shows on each of the seven readers that shows that id unresolved and on no other; the readers keep their call; the earlier "cleared only when the load covers every outstanding failed id" rule is void.
- Test: `none` · a doc.

### 4. The features files carry the cross-screen state and the two new own-failure states
- File: `.claude/skills/emulator-verify/features/transactions.md`, `transaction_detail.md`, `commitments.md`, `commitment_detail.md`, `add_commitment.md`, `budget_category_detail.md`, `spending_plan_detail.md` (each § States table)
- Change: `transactions.md` gets `lookup failure left by another screen` (no frame, MA-340) holding the force and walk the other six cite: source force inside `loadAccountLookup`'s `try` before the repository read, `console.log('<tag>-fail')` and a throw when `missing` holds account X, `console.log('<tag>-slow')` and an awaited 8 s timeout when it holds account Y, with `LogBox.ignoreAllLogs(true)` (README § Source force), reverted with `git status` clean; X and Y soft-deleted after the seed (`archived_account.md` `after delete`), X's transaction dated last month, Y's in the shown month and on the screen under check; from a cold launch, `mqa open` the transaction detail of X's transaction (its own alert floats), then the screen under check. Proof: through the 8 s window `mqa ui` reads no alert node of the screen while Y's row reads `Unknown account` on the hollow graphite tile, and after it the row reads `Deleted Account` with still no alert; `mqa logs --info` holds one `<tag>-fail` and one `<tag>-slow`; at the base commit the same walk draws the alert inside the window; one shot inside the window, one after. The other six files take the same row naming their alert: `detail-load-error`, `commitments-account-lookup-error`, `commitment-detail-load-error`, the strip's danger ring and hint on `add_commitment.md`, `budget-category-detail-load-error`, `spending-plan-detail-load-error`, with Y on a commitment, a category row or a plan row as each screen needs. `spending_plan_detail.md` adds `refresh failure alert, account lookup` and `commitment_detail.md` adds `refresh error, account lookup`, each with the force and proof of `budget_category_detail.md` `refresh failure alert, account lookup` (`:45`) on a plan row, or a commitment, on a deleted account, the screen's own alert id and copy, and one `<tag>` per `Try again` tap.
- Test: `none` · emulator recipes.

## Screens
- `budget_category_detail.md`: lookup failure left by another screen (new, step 4)
- `budget_category_detail.md`: refresh failure alert, account lookup
- `spending_plan_detail.md`: lookup failure left by another screen (new, step 4)
- `spending_plan_detail.md`: refresh failure alert, account lookup (new, step 4)
- `commitments.md`: lookup failure left by another screen (new, step 4)
- `commitments.md`: account names load error
- `commitment_detail.md`: lookup failure left by another screen (new, step 4)
- `commitment_detail.md`: refresh error, account lookup (new, step 4)
- `add_commitment.md`: lookup failure left by another screen (new, step 4)
- `add_commitment.md`: account strip, lookup failed
- `transaction_detail.md`: lookup failure left by another screen (new, step 4)
- `transaction_detail.md`: refresh error
- `transactions.md`: lookup failure left by another screen (new, step 4)
- `transactions.md`: account names failed

## Non-goals
- The spending card's own load error and Try again (MA-337, #1017).
- A shared `use_account_lookup.hook.ts` over the seven sites: the read's contract changes in the helper alone, and the sites' effect and retry wiring differ (the commitment detail re-asks on `reloadKey` and logs, the list folds its retry into `retryFailedLoads`, the strip has no retry), so folding them is a refactor this outcome does not need.
- Any copy, `Strings` entry, or the `refreshError` / `loadErrorVariant` resolvers; `transactions.presentation.ts`'s `accountLookupError` input keeps its name.
- An alert on the account detail; its activity lookup only marks ids.
- Amending `docs/adr/2026-10-17-transfer-flow-cells.md`, whose `accountLookupError` lines are dated history.

## Untested inputs
- none

## Verification
- Per commit: `npm run format:check && npm run lint && npm run typecheck && npm test -- --ci`
- Once, before hand-off: the full CI parity chain from `CLAUDE.md`.

## Risks
- A mock store in a suite outside step 1's list that feeds one of the seven sites and omits `accountLookupFailedIds` makes `lookupLeavesUnresolved` index `undefined` once an id is missing; `npm test` names it, and the fix is the fixture, not a default in the hook.
- The emulator walk's 8 s window must outlast the navigation to the screen under check; a slower device needs a longer timeout in the force.
- not probed: `budget_category_detail.md` · refresh failure alert, account lookup, at a font scale above 1.0 (the probe's first Bash call was refused, no device call ran)
- not probed: `transaction_detail.md` · refresh error, at a font scale above 1.0 (same refusal)
- not probed: `transactions.md` · account names failed, at a font scale above 1.0 (same refusal)

## Self-assessment
Step 1's latest-ask map is the step I am least sure about: the ticket asks only that a lookup takes its ids out at start and puts back the ones it fails on, and without the map an older lookup that rejects after a Try again started would mark the id while the retry still runs, against the Acceptance line that hides the alert during Try again; the map is the smallest guard I found, and a reviewer may judge it outside the ticket. The ticket's `Size:` line names a new `use_account_lookup.hook.ts`, which this plan does not build (Non-goals).

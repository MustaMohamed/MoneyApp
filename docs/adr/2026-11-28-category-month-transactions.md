# ADR: the rows the category detail's month read returns

- **Date:** 2026-11-28
- **Status:** accepted
- **Ticket:** MA-329 (part of #935), plan step 4
- **Decided by:** the ticket's Acceptance and Rules.
  Composes with `docs/adr/2026-09-24-reporting-sign-fragment.md` and
  `docs/adr/2026-11-26-plan-spending-card-rows.md`.
- **Applies to:** `getCategoryMonthTransactions` in `src/modules/budget/database/budget_stats.ts`,
  `BudgetRepository.getCategoryMonthTransactions` and `CATEGORY_SPENDING_ROW_LIMIT` in
  `src/modules/budget/repositories/budget.repository.ts`, and
  `category_detail/category_detail.store.ts`.

A new record rather than an amendment to the 2026-11-26 record: that record applies to plan
detail's query, helper and card, and its §2 (no cap) and §4 (category-name caption) do not hold
for this read.

## 1. Which rows

The read returns the category's rows of type `expense` or `income`, dated in the month from its
first to its last calendar day inclusive, whose `REPORTING_SIGN_SQL.out` is not 0, over the same
`JOIN accounts` as `getCategorySpendByMonth`. The list and the category's spent figure agree on
which rows count: a card credit, an `income` row on a `credit_card` account, is listed; a bank or
wallet income filed under the category counts 0 and is not. Transfers never match the type
predicate. Rows on archived and soft-deleted accounts are listed, as the spent figure counts them.

The month is a range on the bare `transaction_date` column, `>=` its first day and `<=` its last,
where `getCategorySpendByMonth` matches `substr(transaction_date, 1, 7)`; on a date-only column
the two select the same rows. The `category_id` and `type` predicates carry a unary `+`, so the
read searches `idx_transactions_date` rather than the category index, as
`docs/adr/2026-09-24-transactions-month-aggregate.md` §1 does for the transactions list.

## 2. Order

Rows run newest first, in the transactions list's order: `transaction_date`, `transaction_time`,
`created_at`, then `id`, each descending, as the 2026-11-26 record's §2.

## 3. The cap

The read returns at most `CATEGORY_SPENDING_ROW_LIMIT` rows, 10, the newest. The list can hold
fewer rows than the month has, so nothing sums it: a total shown beside it comes from the spent
figure. The card's header total, captions and row anatomy are MA-338's to record.

## 4. The eighth consumer of the reporting sign

`getCategoryMonthTransactions` is the eighth query that reads `REPORTING_SIGN_SQL`. The case
"category month transactions" in `__tests__/reporting_sign.agreement.test.ts` ties it to the domain
classifier: its ids equal the folded rows in the category and month whose spending effect is not 0.

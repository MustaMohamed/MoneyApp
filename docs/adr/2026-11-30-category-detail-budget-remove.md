# ADR: a budget Remove from the category detail deletes one row, unlinks its transactions and reloads the detail's month

- **Date:** 2026-11-30
- **Status:** accepted
- **Ticket:** MA-345 (part of #948), plan step 8
- **Decided by:** the ticket's Rules (trigger 7, data-loss surface): the remove deletes a stored budget row and unlinks its transactions, and the write path stays as it is.
- **Applies to:** `confirmRemoveBudget` in `src/modules/budget/screens/budget/category_detail/category_detail.hook.ts`, through `removeBudget` in `src/modules/budget/store/budget.store.ts`, `BudgetRepository.removeBudget` in `src/modules/budget/repositories/budget.repository.ts` and `deleteBudgetRow` in `src/modules/budget/database/budgets.ts`; the dialog body from `buildRemoveBudgetTarget` in `src/modules/budget/screens/budget/category_detail/remove_budget_dialog.helpers.ts`.

## 1. What a Remove deletes

One `DELETE FROM budgets WHERE id = ?` (`deleteBudgetRow`, `src/modules/budget/database/budgets.ts:81-83`) removes the budget. Its transactions stay: `transactions.budget_id` is `REFERENCES budgets(id) ON DELETE SET NULL` (`src/database/migrations/015_add_budget_id_to_transactions.ts:5`), which holds because `src/database/client.ts:12` sets `PRAGMA foreign_keys = ON`, so the same statement sets their `budget_id` to null and their spending reads as the category's unassigned spending. A failed statement writes nothing, so the dialog's failure copy, "Nothing was changed.", is true. `__tests__/budgets.query.test.ts` deletes one of a category month's two budgets and reads the sibling row in place, the deleted budget's transaction with `budget_id` null and the sibling's transaction still linked.

## 2. No undo

The row is gone once the statement returns. The dialog is the only guard; the `Budget removed` toast offers no action.

## 3. Which month reloads

`removeBudget` reloads the month it is given, and the detail passes the month it shows, so a past month's detail reads that month after the remove, and the Budget tab under it reads the same month. Removing the category's last budget in that month returns to the tab with `router.dismissTo('/budget')`.

## 4. Money

The dialog's limit before is `resolveLimitForMonth` over the category's month rows, and its limit after is `resolveLimitForMonth` over the same rows without the removed one: the resolver the hero reads, so the dialog's after figure equals the hero's limit once the reload lands. A `null` after means the category has no budget left in the month and the body takes the last-budget copy. Before prints through `formatCurrencyParts` in EGP, its value without the code, and after through `formatCurrencyAmount` in EGP, so both take their decimals from `CURRENCY_CONFIG`; the budget's spending, `spendByBudgetId[id]`, the figure its Budgets card row shows, prints through `formatCurrencyAmount` in EGP. The spending sentence is dropped when `snapToZero` reads the spending as 0 or less, the half-cent gate of `docs/adr/2026-10-04-half-cent-zero-and-cent-ties.md` §1. No new rounding point is added.

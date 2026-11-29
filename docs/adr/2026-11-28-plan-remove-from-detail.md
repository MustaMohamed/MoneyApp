# ADR: a plan Remove deletes the plan and its limits in one statement and reloads the tab's month

- **Date:** 2026-11-28
- **Status:** accepted
- **Ticket:** MA-335 (part of #935), plan step 7
- **Decided by:** the ticket's Rules line of 2026-11-29, the user's answer to the trigger-7 question that wired plan detail's Remove to the delete.
- **Applies to:** `confirmRemove` in `src/modules/budget/screens/budget/spending_plan_detail/spending_plan_detail.hook.ts`, through `removeSpendingPlan` in `src/modules/budget/store/budget.store.ts` and `deleteSpendingPlan` in `src/modules/budget/database/spending_plans.ts`.

## 1. What a Remove deletes

One `DELETE FROM spending_plans WHERE id = ?` removes the plan. Its `spending_plan_categories` rows go in the same statement through `ON DELETE CASCADE` (`src/database/migrations/014_create_spending_plans.ts:16`), which holds because `src/database/client.ts:12` sets `PRAGMA foreign_keys = ON`. A failed statement writes nothing, so the dialog's failure copy, "Nothing was changed.", is true. `__tests__/spending_plans.query.test.ts` reads no category row for the plan after the delete.

## 2. No undo

The plan and its limits are gone once the statement returns. The dialog is the only guard; the toast names the plan and offers no action.

## 3. Which month reloads

The store reloads `useBudgetState.selectedMonth`, the month the Budget tab shows, not the device month, so the tab the user lands on reads the month it was left on.

## 4. Money

No figure is computed and no rounding point is added. The plan's spending stays on its transactions and in the month's category figures; only the plan's own envelope goes.

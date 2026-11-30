# ADR: a budget added or edited on the category detail is saved to the detail's month and its figures re-read the same resolver

- **Date:** 2026-11-30
- **Status:** accepted
- **Ticket:** MA-344 (part of #948), plan step 7
- **Decided by:** the ticket's Rules lines of 2026-11-30: the detail's month, the rounding ADRs, M9 for the group, and the suggested-amounts Rule that overrules frame S11.
- **Applies to:** the category detail's sheet mount in `src/modules/budget/screens/budget/category_detail/index.tsx`, its `month` option in `src/modules/budget/screens/budget/components/set_budget_sheet.hook.ts`, and `setBudget` in `src/modules/budget/store/budget.store.ts`.

## 1. Where the write lands

A budget added or edited from the category detail is written through the tab's `setBudget` (`budget.store.ts:260-265`). Its `yearMonth` is the detail's month, which the detail passes to its own sheet mount as `month` (`set_budget_sheet.hook.ts:224`), not the tab's `selectedMonth`. The store then reloads that month. The tab's mount passes no `month` and saves into `selectedMonth` as before.

## 2. What the figures read after the write

After the write, the hero's limit and the month's bar re-read `resolveLimitForMonth` (`budget.helpers.ts:103-109`) over the reloaded rows (`category_detail.hook.ts:167, 186`), formatted by the shared formatters. The sheet computes no figure and no rounding point is added.

## 3. Which month a group binds

A group chosen on the sheet writes `setBudgetMonthCategoryGroup` for the saved month only (`budget.repository.ts:354-355`, M9). Other months keep their own group.

## 4. Suggested amounts

Suggested amounts read the detail's month and show on the add sheet only (`set_budget_sheet.hook.ts:301-304`). Frame S11 draws the chips on an edit; the epic's suggested-amounts Rule overrules it.

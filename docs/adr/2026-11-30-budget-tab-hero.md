# ADR: the budget tab hero's month figures

- **Date:** 2026-11-30
- **Status:** accepted
- **Ticket:** MA-346 (part of #935), plan step 8
- **Decided by:** the ticket's Acceptance, Rules and Copy. Composes with
  `docs/adr/2026-11-24-category-detail-hero-figure.md` §2 and §3,
  `docs/adr/2026-11-21-budget-names-month-groups-income-left.md` §3 and
  `docs/adr/2026-08-22-money-rounding-layer.md`.
- **Applies to:** `buildBudgetCategoriesSummary` and `buildBudgetHeroListModel` in
  `src/modules/budget/screens/budget/budget_categories_summary.helpers.ts`, fed by `useBudget` in
  `budget.hook.ts`.

## 1. What the tab reuses

The figure, the over state and its `EGP over` code follow the category detail record's §2, and the
bar share, `budgetBandColor` and Within limit follow its §3, applied to the month's summed budgets
and the spending in budgeted categories. The Income left column is the income record's §3. Whole
percents come from the rounding layer.

## 2. Tick and month gone

The tick and `of the month gone` are `wholePercentOf(day, days in month)` on the current month, one
whole percent for both. The category detail keeps a raw share for its tick (that record's §4).

## 3. Counts, Unbudgeted and the empty month

The counts read the month's rows by `computeBudgetHealth`. A past month counts Over and Within limit,
Within limit being the rows minus Over. Budgeted, Spent and Unbudgeted print through
`formatOwnedAmountParts(value, Currency.EGP).value`, as the other list heroes do: a whole figure
stays whole and a figure under 1 escalates to 2dp. Unbudgeted takes the watch colour when its snapped
figure is above 0, so 0.30 prints `0.30` in that colour. A month with no budget rows draws no hero.

## 4. Today's date

The tab reads today through `useLocalToday`, so days left, the tick and which month reads as past
turn over at local midnight with the tab open. The `daysLeft` memo, keyed on the month alone and
read by no screen, is deleted. Those were the tab's two Invariant 11 sites.

## 5. Where the builders live

The summary, hero and hero skeleton builders sit in `budget_categories_summary.helpers.ts`, beside
`spending_plans_summary.helpers.ts`. They take `resolveMonthLifecycle`, `computeBudgetHealth` and
`remainingLabel` from `budget.helpers.ts`, which imports nothing from them (MA-347).

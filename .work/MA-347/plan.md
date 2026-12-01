# MA-347 — Budget tab summary and hero builders in their own helpers file
base: 6eb9e70b62ce2a233c5664d7d28ddd46ea3ed5c2 · verify: none · flags: money path · expected diff: ~313 lines

## Steps
### 1. The summary and hero builders live in their own helpers file, which reads the general helpers one way
- File: `src/modules/budget/screens/budget/budget_categories_summary.helpers.ts` (new); `src/modules/budget/screens/budget/budget.helpers.ts` (`BudgetCategoriesSummaryInput` :326 through `buildBudgetCategoriesSummary` :561-592, imports :1-37); `src/modules/budget/screens/budget/budget.hook.ts:14`; `src/modules/budget/screens/budget/components/budget_hero.tsx:8`; `src/modules/budget/screens/budget/components/budget_screen_skeleton.tsx:10`; `scripts/validate-money-rounding.js` (`PERMITTED`: `exceedsToCent` :42, `wholePercent` :56, `wholePercentOf` :67)
- Change: Cut `budget.helpers.ts:326-592` into the new file unchanged. The new file imports `computeBudgetHealth`, `type MonthLifecycle`, `remainingLabel` and `resolveMonthLifecycle` from `./budget.helpers`, as `spending_plans_summary.helpers.ts:10` does. `budget.helpers.ts` drops the imports only the span read (`list_hero`, `BudgetCategoriesSummaryVM`, `BudgetTabHeroVM`, `BUDGET_HEALTH_ICONS`, `budgetHeroBar`, `budgetHeroFigure`, `formatOwnedAmountParts`, `wholePercentOf`, `@/utils/year_month`), keeps `CURRENCY_CONFIG` and `Currency` (:168, :206), and imports nothing from the new file. Exports keep their signatures. `BudgetCategoriesSummaryInput { rows: CategoryBudgetRowVM[]; expectedIncome: number | null; unbudgetedSpend: number; selectedMonth: string; today: string }`: every field required, only `expectedIncome` nullable. `buildBudgetCategoriesSummary(input: BudgetCategoriesSummaryInput): BudgetCategoriesSummaryVM` never returns null, and its `hero` is `undefined` exactly when `rows` is empty. `buildBudgetHeroListModel(hero: BudgetTabHeroVM, onSetIncome: () => void): ListHeroModel` and `buildBudgetHeroSkeletonModel(selectedMonth: string, today: string): ListHeroModel` take required, non-null arguments in that order. The skeleton builder (:541-559, added by MA-300 after the ticket's span was counted) moves too: it reads `HERO_COLUMNS`, `HERO_COUNTER_ORDER` and `HERO_COUNTER_STYLE`, so leaving it behind breaks Acceptance 1 or 2. The three importers read the new file. In `PERMITTED`, add the new path under `exceedsToCent` and `wholePercent`, and replace `budget.helpers.ts` with it under `wholePercentOf`, in ASCII order (`budget.helpers.ts` < `budget_buckets` < `budget_categories_summary` < `category_detail/`).
- Test: first · `__tests__/budget.helpers.test.ts`: `buildBudgetCategoriesSummary` and `buildBudgetHeroListModel` import from the new file (:7, :9), and every existing case stays unchanged; they hold Acceptance 4 (current A1 :990, past S04 :1044, future :1086, no budgets :1116, no income :1128, over income :1139, under income A1 and :852, Set income press :1223). Adds an `it.each` for `buildBudgetHeroSkeletonModel` over `2026-10`, `2026-11` and `2026-12` with today `2026-11-14`: `mode` is `skeleton`; the column labels are `Strings.budgetSummaryBudgeted`, `budgetSummarySpent`, `budgetHeroUnbudgeted`, `budgetCategoriesSummaryIncomeLeft` in that order, each with value `''`; the counter icons are `BUDGET_HEALTH_ICONS.over` and `['on-track']` for the past month, and over, watch, on-track for the other two.

### 2. The hero ADR records where the builders live (decision record)
- File: `docs/adr/2026-11-30-budget-tab-hero.md` (Applies to :10-11; new § 5 after § 4)
- Change: Applies to names `src/modules/budget/screens/budget/budget_categories_summary.helpers.ts` for `buildBudgetCategoriesSummary` and `buildBudgetHeroListModel`. § 5, "Where the builders live", is one paragraph: the summary, hero and hero skeleton builders sit in that file beside `spending_plans_summary.helpers.ts`, and take `resolveMonthLifecycle`, `computeBudgetHealth` and `remainingLabel` from `budget.helpers.ts`, which imports nothing from them (MA-347). Amending an ADR in place follows 6eb9e70b on `2026-11-26-plan-spending-card-rows.md` and cf3e557e on `2026-10-18-transactions-pieces-leave-screen-folders.md`.
- Test: none · docs; `npm run lint` checks the file for banned phrases.

### 3. The other ADRs that name the summary builder or its percents point at its file
- File: `docs/adr/2026-11-21-budget-names-month-groups-income-left.md:6`; `docs/adr/2026-10-04-half-cent-zero-and-cent-ties.md:6`; `docs/adr/2026-10-06-whole-percent-from-two-amounts.md:6`
- Change: In the first, `budget.helpers.ts` before `(buildBudgetCategoriesSummary)` becomes `budget_categories_summary.helpers.ts`. The second names `buildBudgetCategoriesSummary` at :46 and :53, so its Applies to adds `src/modules/budget/screens/budget/budget_categories_summary.helpers.ts` after `budget.helpers.ts`, which keeps its own `snapToZero` and `exceedsToCent` sites (:137, :144, :150). The third names the summary's used as a `wholePercent` site (:43), which moves with the month tick's `wholePercentOf` (:473, :429), so its Applies to adds the same path after `budget.helpers.ts`, which keeps its row `wholePercent` sites (:248, :257).
- Test: none · docs.

## Decision record
- `docs/adr/2026-11-30-budget-tab-hero.md` § 5 (amended): the summary, hero and hero skeleton builders live in `budget_categories_summary.helpers.ts` and import lifecycle, health and left-or-over from `budget.helpers.ts` one way; step 2 amends it.

## Non-goals
- The ring card, named budgets in place and unassigned spending (MA-299).
- Any change to a moved body, a signature, a `Strings` key, or the hook's `useLocalToday` read (`budget.hook.ts:178`).
- A re-export of the moved builders from `budget.helpers.ts`.
- Moving the existing cases out of `__tests__/budget.helpers.test.ts`; `computeSpendingPlansSummary`'s cases sit in `__tests__/spending_plans.helpers.test.ts` the same way.
- A `scripts/validate-structural-guards.js` row for the import direction: ~5 lines the gate has no room for.
- ADRs that name `budget.helpers.ts` only for symbols that stay (2026-09-28, 2026-11-23, 2026-11-24, 2026-11-30-category-detail-budget-add-edit).

## Untested inputs
- Acceptance 2, the import direction (step 1): Verification's grep holds it at hand-off.
- Invariant 11, the local day turning over with the tab open (step 1 touches only the hook's import): the tick and days-left cases at `__tests__/budget.helpers.test.ts:1168-1179` cover the `today` argument, not the re-render.

## Verification
- Per commit: `npm run format:check && npm run lint && npm run typecheck && npm test -- --ci`
- Before `npm run lint` in step 1: `git add` the new file.
- After step 1: `grep -n 'budget_categories_summary' src/modules/budget/screens/budget/budget.helpers.ts` prints nothing.
- Once, before hand-off: `npm run ci:local`.

## Risks
- `scripts/validate-money-rounding.js` lists files through `git ls-files` (`scripts/lib/list-src-files.js:8`): with the new file unstaged, lint reports its `PERMITTED` entries as untracked and leaves its calls unscanned.
- The new file is ~294 of the ~313 lines (27 import lines plus the 267-line span); ×1.25 the plan reads ~391, so more than ~7 lines added past the move crosses the gate.
- LSP find-references on `buildBudgetHeroSkeletonModel` returned only its declaration; `budget_screen_skeleton.tsx:10,73` came from grep and goToDefinition. Repoint importers from `grep -rn`, not LSP.
- A #935 ticket that edits `budget.helpers.ts:326-592`, `budget.hook.ts` or `budget_screen_skeleton.tsx` before this merges conflicts with the move.

## Self-assessment
Step 2 is the one I am least sure of. It meets the money-path decision record by amending the hero ADR with a § 5 instead of adding a new file. A new ADR of ~15 lines would put the plan at ~409 after ×1.25, past the gate. The in-place amendments in 6eb9e70b and cf3e557e are the precedent, but a reviewer who reads "a step adds the file" literally will call it a finding. Moving `buildBudgetHeroSkeletonModel` and adding it to the plan rests on Acceptance 1 and 2, not on the ticket's span or its importer list. Both predate MA-300.

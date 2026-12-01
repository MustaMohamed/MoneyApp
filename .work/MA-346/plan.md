# MA-346 — Draw the budget tab hero
base: cf3e557e38367e9b167680409e10bf755e71dace · verify: emulator · flags: money path, user copy · expected diff: ~245 lines

## Steps
### 1. `resolveMonthLifecycle` lives in the tab's helpers, so the tab can read it without importing a sub-screen
- File: `src/modules/budget/screens/budget/budget.helpers.ts`, `src/modules/budget/screens/budget/category_detail/category_detail.helpers.ts` (`resolveMonthLifecycle`, `:111-114`), `src/modules/budget/screens/budget/category_detail/category_detail.hook.ts` (import at `:39`)
- Change: move `export function resolveMonthLifecycle(yearMonth: string, currentMonth: string): MonthResultVM['lifecycle']` unchanged into `budget.helpers.ts`; `category_detail.helpers.ts` imports it from there (it already imports `budget.helpers`, `:12-18`, so leaving it put and importing it into `budget.helpers.ts` would make a cycle) and keeps its local `MonthLifecycle` alias; `category_detail.hook.ts` imports it from `budget.helpers`.
- Test: none · signature and bodies unchanged; `__tests__/screens/budget/category_detail.helpers.test.ts` and `category_detail_hook.test.ts` exercise it, and no test imports it by path (`git grep resolveMonthLifecycle -- __tests__` is empty).

### 2. The hero's new copy exists
- File: `src/constants/strings.ts` (beside `budgetHeroLeftToSpend`, `:481`)
- Change: add `budgetHeroUnbudgeted: 'Unbudgeted'`; `budgetHeroUsedMonthGone: (used: number, gone: number) => \`${used}% used · ${gone}% of the month gone\``; `budgetHeroUsedMonthClosed: (used: number) => \`${used}% used · month closed\``; `budgetHeroEnded: (day: number, month: string) => \`Ended ${day} ${month}\``. The future month's `0% used` is `budgetCategoriesSummaryUsed` (`:527`), `Planned` is `budgetCategoriesLifecyclePlanned`, days left is `budgetCategoriesDaysLeft` (`:536`), counts are `budgetCategoriesStatusCount(n, <status>.toLowerCase())` (`:540`) over `budgetCategoriesStatusOver`/`Watch`/`OnTrack` and `budgetCategoryDetailStatusWithinLimit` (`:493`), all unchanged.
- Test: none · `.claude/rules/tests.md` bans copy mirrors; step 3's cases read these through `Strings` calls.

### 3. The summary builder returns the hero's view model, and a mapper turns it into `ListHero`'s model
- File: `src/modules/budget/screens/budget/budget_categories.types.ts`, `src/modules/budget/screens/budget/budget.helpers.ts` (`buildBudgetCategoriesSummary`, `:281-370`), `scripts/validate-money-rounding.js` (`PERMITTED.wholePercentOf`, `:67-74`)
- Change: add to the types file, importing the types `ListHeroColumnModel` and `ListHeroModel` from `@/components/ui/list_hero`:
  `BudgetTabHeroVM { frame: Omit<ListHeroModel, 'mode' | 'columns'>; columns: { budgeted: ListHeroColumnModel; spent: ListHeroColumnModel; unbudgeted: ListHeroColumnModel; incomeLeft: ListHeroColumnModel }; setsIncome: boolean; captionStart: string; captionEnd: string }`, no field nullable or optional except where `ListHeroModel` marks it; and `BudgetCategoriesSummaryVM.hero: BudgetTabHeroVM | undefined`, a required key, `undefined` exactly when `rows.length === 0`. `BudgetCategoriesSummaryInput` is unchanged (`rows`, `expectedIncome: number | null`, `unbudgetedSpend`, `selectedMonth`, `today`, all required). The old display fields stay until step 5.
  The hero, with `planned`, `spent`, `unbudgeted`, `incomeLeft`, `incomeOver` as the builder computes them today (`:288-295`), `lifecycle = resolveMonthLifecycle(selectedMonth, today.slice(0, 7))`, `over = computeBudgetHealth(spent, planned) === 'over'` (`exceedsToCent`), `used = wholePercent(spent, planned)`, `figure = budgetHeroFigure(remainingLabel(planned - spent).magnitude, over)` and `bar = budgetHeroBar(spent, planned, over)` (`src/modules/budget/utils/budget_hero.ts:70-91`, reused unchanged from the category detail hero):
  - `frame.title`: `''` when `over` (S34's top line is the month alone); else `budgetHeroLeftUnspent` on `completed`, `budgetHeroLeftToSpend` on `provisional` and `planned`. `frame.monthLabel`: `fullMonthName(selectedMonth)` (`src/utils/year_month.ts:57`), every month.
  - `frame.amount`: `figure.amountValue`; `frame.currencyCode`: `budgetCategoryDetailHeroOverCode(code)` when `over`, else `code`, `code = CURRENCY_CONFIG[Currency.EGP].code`; `frame.amountAccessibilityLabel`: `figure.amountAccessibilityLabel`; `frame.amountColor`: `Colors.dark.negative` when `over`, absent otherwise.
  - `frame.rail`: `{ pct: bar.share * 100, color: bar.color, accessibilityLabel: budgetCategoriesSummaryUsed(used), tickPct }`, `bar.color` being `budgetBandColor(spent, planned)` for every pair (`budget_summary.ts:18-25`); `tickPct = wholePercentOf(Number(today.slice(8, 10)), lastDayOfMonth(selectedMonth))` on `provisional`, absent otherwise.
  - `frame.counters`, each `{ icon, color, value, accessibilityLabel: value }`: on `completed`, `[over, withinLimit]` with `withinLimit = rows.length - overCount`; else `[over, watch, onTrack]`. Icons and colours from frames A1 and S04: over `alert-circle` `Colors.dark.negative`, watch `trending-up` `Colors.dark.budgetWatch`, on track and within limit `check-circle` `Colors.dark.positive`.
  - `columns`, each `polarity: 'neutral'`, aligned `left`, `center`, `center`, `right` as `buildCommitmentsListHeroModel` sets them (`commitments_hero.helpers.ts:214-239`): `budgeted` `{ label: budgetSummaryBudgeted, value: formatAmount(planned) }`; `spent` `{ label: budgetSummarySpent, value: formatAmount(spent) }`; `unbudgeted` `{ label: budgetHeroUnbudgeted, value: formatAmount(unbudgeted), valueColor: Colors.dark.budgetWatch when unbudgeted > 0, absent at 0 }`; `incomeLeft` `{ label: the existing incomeLeftLabel, value: incomeLeftValue(incomeLeft, incomeOver) (:276-279), valueColor: Colors.dark.negative when incomeOver, accessibilityLabel: budgetCategoriesSetIncome when setsIncome }`. No column carries `onPress`. `setsIncome = expectedIncome === null`.
  - `captionStart`: `budgetHeroUsedMonthGone(used, tickPct)` on `provisional`, `budgetHeroUsedMonthClosed(used)` on `completed`, `budgetCategoriesSummaryUsed(used)` on `planned`. `captionEnd`: `budgetCategoriesDaysLeft(daysLeftInMonth(selectedMonth, today))` on `provisional`, `budgetHeroEnded(lastDayOfMonth(selectedMonth), shortMonthName(selectedMonth))` on `completed`, `budgetCategoriesLifecyclePlanned` on `planned`.
  Add `export function buildBudgetHeroListModel(hero: BudgetTabHeroVM, onSetIncome: () => void): ListHeroModel`, arguments in that order, both required: `{ ...hero.frame, mode: 'loaded', columns: [budgeted, spent, unbudgeted, incomeLeft] }`, the income column given `onPress: onSetIncome` only when `hero.setsIncome`. Add `'src/modules/budget/screens/budget/budget.helpers.ts'` first under `wholePercentOf` in `validate-money-rounding.js`.
- Test: `first` · `__tests__/budget.helpers.test.ts`, a new describe `the budget tab hero (MA-346)`, expected text through `Strings` calls, never literals: A1 (`2026-11`, today `2026-11-14`, budgets 29,200, spent 21,129, rows 1 over, 2 watch, 4 on track, unbudgeted 1,240, income 40,000) reads `Left to spend`, `November`, `8,071`, `EGP`, no `amountColor`, rail colour `budgetSteady`, `tickPct` 47, `budgetHeroUsedMonthGone(72, 47)`, `budgetCategoriesDaysLeft(16)`, three counters, unbudgeted in `budgetWatch`, income `10,800`; S04 (`2026-10`, today `2026-11-14`, spent 27,950, 2 over of 7) reads `Left unspent`, `1,250`, no `tickPct`, rail `budgetNear`, `budgetHeroUsedMonthClosed(96)`, `budgetHeroEnded(31, 'Oct')`, counters `2 over`, `5 within limit`; S34 (spent 29,500) reads title `''`, `November`, `300`, `budgetCategoryDetailHeroOverCode('EGP')`, `amountColor` `Colors.dark.negative`, rail pct 100 in `budgetOver`, `budgetHeroUsedMonthGone(101, 47)`; S04 also reads `monthLabel` `October`, and A1's `rail.pct` equals `ratioHeldAtTie(21129, 29200) * 100`; a past month over (`2026-10`, today `2026-11-14`, spent past budgets by 300) reads title `''`, `October`, `budgetCategoryDetailHeroOverCode('EGP')`, `amountColor` `Colors.dark.negative`; future (`2026-12`, spent 0) reads `Left to spend`, no tick, `budgetCategoriesSummaryUsed(0)`, `budgetCategoriesLifecyclePlanned` and three counters, `0 over`, `0 watch`, `<rows> on track`; spent past budgets by 0.004 is not over and by 0.01 is; `rows: []` gives `hero: undefined`; income `null` gives `setsIncome` true and `Set income`, budgets over income give `Over income` in `negative`; unbudgeted 0 has no `valueColor`; ticks at `2026-11-01` (3, 29 days left), `2026-11-30` (100, 0 days left), `2026-10-31` on `2026-10` (100) and `2028-02-15` on `2028-02` (52, 14 days left); `buildBudgetHeroListModel` gives the income column `onPress === onSetIncome` with `setsIncome` and no `onPress` without it, `mode: 'loaded'`, four columns in order. Add `hero: undefined` to `baseState.categoriesSummary` in `__tests__/screens/budget/budget_screen.test.tsx` (`:391`) so it typechecks.

### 4. A budget hero component draws the view model through `ListHero`
- File: `src/modules/budget/screens/budget/components/budget_hero.tsx` (new)
- Change: `export function BudgetHero({ hero, onSetIncome }: { hero: BudgetTabHeroVM; onSetIncome: () => void }): React.ReactElement`, both props required, renders `<ListHero model={buildBudgetHeroListModel(hero, onSetIncome)} testID="budget-hero" renderCaption={…}>`, the caption `ListHeroCaptionFitLine` over `captionStart` then `ListHeroCaptionFixedLine` over `captionEnd`, as `commitments_hero.tsx:22-40` composes them. No `useState`, no hex, no literal copy.
- Test: none · `.claude/rules/tests.md` forbids a new `.tsx` test file; the mapping is step 3's `buildBudgetHeroListModel` case, the column press and tick are `ListHero`'s own suite, pixels are the emulator pass.

### 5. The Categories lens draws the hero in place of the summary card, and the card's leftovers go
- File: `src/modules/budget/screens/budget/index.tsx` (`:26`, `:168`), `src/modules/budget/screens/budget/components/summary_card.tsx` (deleted), `scripts/validate-structural-guards.js` (`:183`, `:221`), `src/modules/budget/screens/budget/budget_categories.types.ts`, `src/modules/budget/screens/budget/budget.helpers.ts`, `src/constants/strings.ts`
- Change: `index.tsx` renders `{state.categoriesSummary.hero !== undefined ? <BudgetHero hero={state.categoriesSummary.hero} onSetIncome={openIncomeSheet} /> : null}` where `SummaryCard` sat; `BudgetToolRail` stays under it. Delete `summary_card.tsx`; in the guards, the first list's `summary_card.tsx` entry becomes `components/budget_hero.tsx` and the second list (`shadow-none` on a Budget Card) drops it. `BudgetCategoriesSummaryVM` keeps `hasPlan` (the skeleton's `categorySummaryHasPlan`, `index.tsx:155`), `planned`, `spent`, `left`, `incomeLeft`, `incomeOver`, `unbudgetedSpend`, `categoryCountLabel` (`index.tsx:184`) and `hero`, and drops every field only `summary_card.tsx` read, with `summaryLifecycle` (`budget.helpers.ts:267-274`) and the inline month label (`:299-301`). Delete each `Strings` key this leaves with no reader under `src/` or `__tests__/` (candidates: `budgetCategoriesSummaryEyebrow`, `budgetCategoriesSummarySpentOf`, `budgetCategoriesSummaryPlanned`, `budgetCategoriesSummaryUnbudgetedSpend`, `budgetCategoriesNoBudgetSet`, `budgetCategoriesLifecycleComplete`; `git grep -n '<key>'` decides each).
- Test: `after` · `__tests__/scripts/validate_structural_guards.test.ts`: `SUMMARY_CARD` (`:19`) becomes `BUDGET_HERO`, `${BUDGET}/components/budget_hero.tsx`, and its seeds at `:265`, `:271`, `:665` and `:907` follow it, since `appendLine` reads the file before it writes (`:129-130`) and the deleted card would throw; the StyleSheet seeds still report through the first list's new entry. `__tests__/screens/budget/budget_screen.test.tsx`: the `summary_card` mock (`:146-151`) becomes a `budget_hero` mock that renders its props' `onSetIncome` as a pressable, the fixture (`:391-418`) takes the trimmed VM, the `summary-card` expectations (`:612`, `:659`, `:701`, `:723`, `:877`) read the hero, and one case: with a hero in state, pressing it calls `openIncomeSheet`; with `hero: undefined`, no hero renders on Categories. `__tests__/budget.helpers.test.ts`: the cases on dropped fields move to the hero (`:132-160` empty month to `hero: undefined`; the lifecycle table to `captionEnd`; `:582-607` to `frame.rail.accessibilityLabel` and `frame.rail.color`; `:745-770` to `frame.currencyCode`, `frame.amountColor`, `counters[0].value`; MA-287's `incomeLeftLabel`/`incomeLeftValueLabel` to `hero.columns.incomeLeft`).

### 6. The tab reads today through `useLocalToday`, so days left, the tick and the past month turn over at midnight
- File: `src/modules/budget/screens/budget/budget.hook.ts` (`:182`, `:350-356`, `:517`, import `:13`)
- Change: `const today = useLocalToday(toLocalDateString(new Date()), true);` at `:182`, as `category_detail.hook.ts:76` reads it; delete the `daysLeft` memo, `state.daysLeft` (no reader in `src/`) and the `currentYearMonth` import it alone used.
- Test: `first` · `__tests__/screens/budget/budget_spending_plans_hook.test.ts`, a new case with `@/utils/local_day_ticker` mocked to a listener set as `budget_month_rollover.hook.test.ts:53-57` does and a July budget seeded in the store mock: at system time 2026-07-13, `state.categoriesSummary.hero` has `tickPct` 42 and `captionEnd` `budgetCategoriesDaysLeft(18)`; after `setSystemTime` to 2026-07-14 and the listeners called with `'2026-07-14'` in `act`, 45 and 17; after 2026-08-01, the July hero reads `budgetHeroLeftUnspent`, no `tickPct`, `budgetHeroEnded(31, 'Jul')`. Drop `daysLeft: 12` from `baseState` in `budget_screen.test.tsx` (`:448`).

### 7. The budget features file carries the hero's states and its summary rows read the hero
- File: `.claude/skills/emulator-verify/features/budget.md`
- Change: the intro line says the Categories lens hero draws frames A1, S04 and S34 (MA-346); append the six `new` states named in Screens with their force and proof; rewrite the proof of each existing row Screens names so it reads the hero (`budget-hero`) where it read the summary card on `Categories`, leaving its `Plans` and `50/30/20` parts as they are.
- Test: none · documentation.

### 8. The decision record holds the hero's money rules
- File: `docs/adr/2026-11-30-budget-tab-hero.md` (new)
- Change: one record, composing with `2026-08-22-money-rounding-layer.md` and `2026-11-24-category-detail-hero-figure.md`: the figure through `budgetHeroFigure` (`formatDisplayAmountParts`, so a left of 0.40 reads `0.40` while the columns' `formatAmount` reads `0`); over by `exceedsToCent` and its `EGP over` code with no label; the rail through `budgetHeroBar`, `budgetBandColor` unchanged; the tick and `of the month gone` as `wholePercentOf(day, days in month)`; counts by row status, Within limit as not over on a past month; Unbudgeted's watch colour above 0 on the snapped figure; Income left as MA-287 computes it; the two Invariant 11 sites and the `useLocalToday` read.
- Test: none · documentation.

## Screens
- `emulator-verify/features/budget.md` · `hero, current month` (new, step 7, A1): a seed in the device's month with budgets on seven categories (1 over, 2 watch, 4 on track), unbudgeted spending and an income; `Categories`. `mqa read`: `Left to spend` and the month's full name on one line, the amount budgets minus spent, `Budgeted`, `Spent`, `Unbudgeted` in #E0B341, `Income left`; `id="budget-hero-rail-tick"` at the share `adb shell date` gives, rounded half up; `1 over`, `2 watch`, `4 on track`; `<used>% used · <gone>% of the month gone` and `<n> days left`; one shot against A1.
- `emulator-verify/features/budget.md` · `hero, past month` (new, step 7, S04): the seed's month before, through `Previous month`; `Left unspent`, `<n> over` and `<n> within limit`, no `budget-hero-rail-tick` node, `<used>% used · month closed` and `Ended <last day> <Mon>`; one shot against S04.
- `emulator-verify/features/budget.md` · `hero, future month` (new, step 7, no frame): a month after the device's with budgets and no spending; `Left to spend`, three counters, no tick, `0% used` and `Planned`.
- `emulator-verify/features/budget.md` · `hero, over budget` (new, step 7, S34): a month whose spending passes its budgets by 300; the top line the month name alone, no `Left to spend` or `Left unspent` node, `300` in #E05A42 beside `EGP over`, the rail full in #B23A28; on the device's month and on a past one; one shot against S34.
- `emulator-verify/features/budget.md` · `hero, across midnight` (new, step 7, no frame): the force of `budget_category_detail.md` · `day change while open`, `mqa open /budget`; with no tap between two shots, `<n> days left` drops by one and the tick moves right by one day's share; the month turn is step 6's hook case.
- `emulator-verify/features/budget.md` · `hero, month with no budgets` (new, step 7, no frame): a month with no budgets; `mqa bounds 'id="budget-hero"'` finds no node.
- `emulator-verify/features/budget.md` · `summary income left`: step 7 rewrites it for the hero's `Income left` column, `4,000` in `text-foreground`, inside the hero's rounded border.
- `emulator-verify/features/budget.md` · `summary over income`: step 7 rewrites it, `Over income` over `2,500` in #E05A42, inside the hero.
- `emulator-verify/features/budget.md` · `summary set income`: step 7 rewrites it, `Income left` over `Set income`, a tap opens the income sheet, and a tap inside the column's hit slop above its box opens it too (Invariant 5).
- `emulator-verify/features/budget.md` · `summary income figure, large font`: step 7 rewrites it for the hero column at 1.0 and 2.0.
- `emulator-verify/features/budget.md` · `readable text, large font`: step 7 swaps the summary card's days-left and metrics clause for the hero's texts, each whole or ending in a whole `…`.
- `emulator-verify/features/budget.md` · `summary and bucket lines, large font`: step 7 swaps the `Categories` eyebrow, spent line and `Compl…` clause for the hero's caption lines.
- `emulator-verify/features/budget.md` · `summary balance beside its chip, label or action, large font`: step 7 swaps the `Categories` balance for the hero amount whole beside its code and the month label whole on the top line.
- `emulator-verify/features/budget.md` · `lens walk, large font`: step 7 changes `crops of the summary card` to crops of the hero on `Categories`.
- `emulator-verify/features/budget.md` · `summary empty label, large font`: step 7 drops `Categories` (`No budget set` no longer draws, no hero) and keeps `50/30/20`.
- `emulator-verify/features/budget.md` · `empty-state button, large font`: unchanged; the empty month now has no card above the empty state.
- `emulator-verify/features/budget.md` · `add button clearance, empty`: unchanged.
- `emulator-verify/features/budget.md` · `summary cards, category rows, named budget rows and plan cards at a float tie, Categories and Plans lenses`: step 7 rewrites the `Categories` summary reading as the hero, `Left to spend` and `0` with `1 watch` and `0 over`, the rail in `Colors.dark.budgetNear`, `Unbudgeted` `0` in #E0B341.
- `emulator-verify/features/budget.md` · `summary card used bar`: step 7 rewrites it for the hero rail, `resolveListHeroGeometry(1).rail` ± 1 dp high, content-desc `<n>% used` once.

## Decision record
- `docs/adr/2026-11-30-budget-tab-hero.md`: the tab hero's figure, over state, rail, tick, counts, info line and Income left column, and its local-day read; step 8 adds the file.

## Non-goals
- The Income left computation (MA-287): `incomeLeft` and `incomeOver` keep their arithmetic.
- The ring card (MA-299); the header, month row, segment rail, skeleton, load and empty states (MA-300), so `BudgetScreenSkeleton` and its `categorySummaryHasPlan` prop stay, and the space above the hero stays `SegmentedTabs`' `mb-2`; the tool rail stays under the hero until MA-300.
- The empty-month preview (MA-301), state chips and search (MA-302), the Plans hero (MA-307), the 50/30/20 hero (MA-311), the income sheet (MA-314).
- No change to `ListHero`, `HeroShell`, `StatusCounter`, `BudgetBar` or `budget_summary_parts.tsx`; the frame's bold runs in the info line are not drawn, since `ListHero` captions carry plain text as built (`commitments_hero.tsx:24-37`).
- The category detail hero's tick stays a raw share (`category_detail.helpers.ts:179-182`).
- The dashboard budget card and `BudgetDashboardSummaryVM`.

## Untested inputs
- Spending below zero in budgeted categories (refunds past spend): a negative rail `pct`, step 3.
- Budgets summing to 0 in a month that has rows: `used` 0 and the under band colour, step 3.
- Spending in a future month (future-dated transactions): its counters and `used`, step 3.
- Font scale 2.0, overlap and the 44 dp floor: the emulator pass, steps 4 and 5.

## Verification
- Per commit: `npm run format:check && npm run lint && npm run typecheck && npm test -- --ci`
- Once, before hand-off: the full CI parity chain from `CLAUDE.md` (`npm run ci:local`).

## Risks
- `budget.md` · `readable text, large font`: three worded counters (`4 on track`) may not fit one row at 2.0 in `COUNTERS_ROW_STYLE` (`list_hero.tsx:77-81`), and `StatusCounter`'s text has no `numberOfLines` (`status_counter.tsx:35-45`), so a wrap would cut the row; the fix lands in the shared piece and its check names commitments and the dashboard, which is new scope.
- `budget.md` · `hero, across midnight`: the month turn only shows on a device at its month's last day; step 6's hook case carries it.
- `budget.md` · `summary cards, category rows, named budget rows and plan cards at a float tie, Categories and Plans lenses`: an unbudgeted 0.30 prints `0` in the watch colour, since the colour reads the snapped figure above 0 (Acceptance: watch above 0).
- Step 5's string deletions break typecheck where a test still reads a key; the grep covers `__tests__/`.
- Step 6's case depends on `budget_spending_plans_hook.test.ts`'s store mocks taking a budget row; if they cannot, the case moves to `budget_month_actions.hook.test.ts`.
- not probed: budget.md · hero, over budget
- not probed: budget.md · hero, across midnight
- not probed: budget.md · summary income left
- not probed: budget.md · summary over income
- not probed: budget.md · summary set income
- not probed: budget.md · summary income figure, large font
- not probed: budget.md · readable text, large font
- not probed: budget.md · summary and bucket lines, large font
- not probed: budget.md · summary balance beside its chip, label or action, large font
- not probed: budget.md · lens walk, large font
- not probed: budget.md · summary empty label, large font
- not probed: budget.md · empty-state button, large font
- not probed: budget.md · add button clearance, empty
- not probed: budget.md · summary cards, category rows, named budget rows and plan cards at a float tie, Categories and Plans lenses
- not probed: budget.md · summary card used bar

## Self-assessment
Step 3's counters row is the one I am least sure of: `ListHero`'s counters were built for bare numbers on commitments, and the budget hero puts words in them (`4 on track`, `5 within limit`). Nothing at this checkout measures their width at font scale 2.0, so whether the Acceptance line on font scale 2.0 holds without touching the shared `StatusCounter` is a question for the probe and the emulator, not the code.

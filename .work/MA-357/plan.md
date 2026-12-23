# MA-357 — Plans row without Remove
base: 2e219b1213364b14b620b5e3a7f2a7e1dfa41643 · verify: emulator · flags: money path, user copy · expected diff: ~355 lines

`B/` in the steps is `src/modules/budget/screens/budget/`.

## Size
355 × 1.10 = ~391 counted, 18 files under `src/`, 7 steps.

- `src/modules/budget/screens/budget/spending_plans.helpers.ts` ~105 changed · steps 5, 6
- `src/modules/budget/screens/budget/components/spending_plan_card.tsx` ~50 changed · steps 1, 6
- `src/modules/budget/screens/budget/components/spending_plan_category_chip.tsx` ~50 changed · step 6
- `src/modules/budget/screens/budget/components/budget_bar.tsx` ~38 changed · step 2
- `src/components/ui/date_tile.tsx` ~30 changed · step 3
- `src/utils/format_date.ts` ~24 changed · step 4
- `src/modules/budget/screens/budget/spending_plans.types.ts` ~16 changed · steps 5, 6
- `src/modules/budget/screens/budget/spending_plan_detail/components/spending_plan_detail_category_row.tsx` ~9 changed · step 2
- `src/modules/budget/components/budget_limit_row_body.tsx` ~9 changed · step 3
- `src/modules/budget/screens/budget/components/spending_plans_lens.tsx` ~8 changed · steps 1, 6
- `src/modules/budget/utils/budget_hero.ts` ~7 changed · step 4
- `src/constants/strings.ts` ~6 changed · steps 1, 5, 6
- `src/components/ui/chip.tsx` ~2 changed · step 6
- `src/constants/theme.ts` ~1 changed · step 6
- `src/modules/budget/screens/budget/index.tsx` ~0 changed · step 1
- `src/modules/budget/screens/budget/budget.hook.ts` ~0 changed · step 1
- `src/utils/use_confirm_action.hook.ts` ~0 changed · step 1, deleted
- `src/modules/budget/screens/budget/components/spending_plan_allocation_chip.tsx` ~0 changed · step 6, deleted
- `scripts/validate-structural-guards.js` not counted · steps 1, 6
- `docs/adr/2026-12-23-plans-row.md` not counted · step 7
- `docs/adr/2026-08-22-render-error-boundary-mount-point.md` not counted · step 7
- `docs/adr/2026-10-04-half-cent-zero-and-cent-ties.md` not counted · step 7
- `docs/adr/2026-10-06-whole-percent-from-two-amounts.md` not counted · step 7
- `.claude/skills/emulator-verify/features/budget.md` not counted · step 7

## Steps
### 1. The Plans tab has no way to remove a plan
- File: `B/components/spending_plan_card.tsx` (`SpendingPlanCard`, trash at `:165-176`), `B/components/spending_plans_lens.tsx` (`SpendingPlansLensProps`), `B/index.tsx` (`:35`, `:79`, `:117-125`, `:291`, `:345-354`), `B/budget.hook.ts` (`:122`, `:484-489`, `:616`, `:618`), `src/constants/strings.ts` (`budgetPlansRemoveA11y`, `:716`), `src/utils/use_confirm_action.hook.ts` (deleted), `scripts/validate-structural-guards.js` (`:261`)
- Change: Delete the trash pressable, the required `onDelete` prop of the card and the lens, the `useConfirmAction` block with its import, the `SpendingPlanDeleteConfirmSheet` mount with its import, `removeSpendingPlanForMonth`, the hook's `removeSpendingPlan` read, both return entries, and the string. `B/index.tsx:41` is the only import of `useConfirmAction` under `src/`, so delete the hook file and its name in the guard script's transactions ban. The tab's remove error path (`Strings.budgetPlanDeleteError`) goes with the mount. Plan detail keeps its own at `B/spending_plan_detail/index.tsx:107`. `spending_plan_delete_confirm_sheet.tsx` and the store action stay.
- Test: `none` new. Delete the case `confirms before removing a spending plan` in `__tests__/screens/budget/budget_screen.test.tsx`, the `delete plan` pressable and `onDelete` in its lens mock, its `SpendingPlanDeleteConfirmSheet` mock, `removeSpendingPlanForMonth` in its hook fixtures, and its `use_confirm_action.hook` mock (`:206`) with `mockPendingConfirmPayload`, since jest cannot mock a missing module. Delete `__tests__/use_confirm_action.hook.test.ts`. `removes a plan and reloads the selected month` in `__tests__/budget.store.spending_plans.test.ts` already asserts the reload that plan detail triggers.

### 2. `BudgetBar` draws today's tick, once for both screens
- File: `B/components/budget_bar.tsx` (`BudgetBar`, `:20`), `B/spending_plan_detail/components/spending_plan_detail_category_row.tsx` (`:18-34`, `:71-88`)
- Change: `BudgetBarProps` gains `tickPercentage?: number`, 0 to 100, never `null`. Omitted, the bar renders exactly today's tree, so `spending_plans_summary.tsx:66` and `monthly_rule_summary.tsx:56` do not change. Set, a wrapping `View` holds the track and the tick, because the track clips (`overflow-hidden`). Move `TICK_WIDTH`, `TICK_STYLE` and `tickAt` over unchanged except `bottom`, which reads the bar's own `height`: `(height - Size.spendingPlanLimitTick) / 2 - Size.hairline`. The tick stays hidden from accessibility with `pointerEvents="none"`. The detail row passes `tickPercentage` through and drops its own copy.
- Test: `none`. The tick is geometry only a render shows, and no `.tsx` suite renders either file. `spending_plan_detail.md · active plan, D2` and `Category limits card, D2` check it.

### 3. The date tile and the limit row body can draw a plan row
- File: `src/components/ui/date_tile.tsx` (`DateTile`, `:17`), `src/modules/budget/components/budget_limit_row_body.tsx` (`BudgetLimitRowBody`, `:30`)
- Change: `DateTileProps` gains `size?: 'sm' | 'lg'`, default `'lg'`, today's tile. `sm` is a `Size.spendingPlanLimitTile` (28) square with `Radius.sm`, month `Type.chipMeta` (7.5) and day `Type.caption` (12), each paired with `lineHeightFor`, 10 + 16 = 26 dp of text. `BudgetLimitRowBodyProps` gains `dimmed?: boolean` and `captionWraps?: boolean`, both default `false`. `dimmed` turns the name (`:59`) and the figure (`:81`) from `text-foreground` to `text-foreground/60`, the ink of `src/modules/commitments/screens/commitments/detail/components/payment_row.tsx:21`. `captionWraps` gives the caption (`:67-73`) `numberOfLines={undefined}` at every font scale. Without it the caption keeps one line at 1.0, so `category_budget_row.tsx` and `spending_plan_detail_category_row.tsx` do not change.
- Test: `none`. Both are render-only, and a new `.tsx` suite is forbidden (`.claude/rules/tests.md` § Render-suite policy).

### 4. Every plan status has a row tag, and a day range prints without weekdays
- File: `src/modules/budget/utils/budget_hero.ts` (`BudgetLimitTag`, `:28-33`; `BUDGET_STATUS_TAG_STYLE`, `:43`; `budgetLimitTag`, `:54`), `src/utils/format_date.ts` (`formatWeekdayDateRange`, `:54`)
- Change:
  - `BudgetLimitTag.icon` becomes `NonNullable<DetailHeroBadge['badgeIcon']>`, since `badgeIcon` is optional (`src/components/ui/detail_hero.tsx:60`) and a tag's icon stays required. Consumers `budget.helpers.ts:147,167`, `budget_categories.types.ts:33,61` and `StatusBadge` compile unchanged.
  - `BudgetTagStatus` and `BUDGET_STATUS_TAG_STYLE` gain `upcoming`: icon `calendar-outline`, tone `Colors.dark.text2`, as `PLAN_HERO_TAGS.upcoming` has it.
  - Export `budgetLimitTag(label: string, status: 'onTrack' | 'watch' | 'over' | 'upcoming'): BudgetLimitTag`. Its fill share is 0.18 for `upcoming` (frame D1 `.stag.up`, and `commitment_row.helpers.ts:101`), and `LIMIT_TAG_FILL_SHARE` otherwise.
  - Add `formatDayMonthRange(startDate: string, endDate: string, today: string): string`, all `YYYY-MM-DD`. It shares one private range function with `formatWeekdayDateRange`, which differs only in the text before the month. Dates in one month of one year print the month and year once, at the end. Otherwise each date carries its month, and its year when that is not `today`'s. The separator is ` – ` (U+2013).
- Test: `first` · `__tests__/format_date.test.ts`: `formatDayMonthRange` with today `2026-11-14` returns `16 – 22 Nov`, `28 Nov – 3 Dec`, `30 Dec – 2 Jan 2027`, `12 – 12 Nov`, and `5 – 9 Jan 2027` for a range wholly in 2027. The existing `formatWeekdayDateRange` cases stay as they are. `__tests__/budget.helpers.test.ts`: `budgetLimitTag` for `upcoming` and `onTrack` returns the icon above and a foreground at 4.5:1 or more on its fill.

### 5. The card model holds the row's tile, tag, caption, bar and amount
- File: `B/spending_plans.types.ts` (`SpendingPlanCardVM`, `:77`), `B/spending_plans.helpers.ts` (`PLAN_STATUS_PRESENTATION`, `:94`; `buildSpendingPlanCard`, `:357`; `buildSpendingPlanDetail`, `:574-576`), `src/constants/strings.ts`
- Change: `SpendingPlanCardVM` gains the fields below. No field is `null`, and only `bar` and `tickPercentage` may be absent. The old fields stay until step 6. `buildSpendingPlanCard` takes `today: string` as a new required argument.

  | Field | Type | Value |
  |---|---|---|
  | `accessibilityLabel` | `string` | `Strings.budgetPlansDetailCategoryA11y(name, caption, balance, tag.label)`, where `balance` is `Strings.budgetPlansDetailBalance(amountLabel, Strings.budgetPlansCardBalanceMeta(amountCode, amountMeta))` |
  | `dateTile` | `DateTileParts & { fill: string; ink: string }` | `formatDateTileParts(startDate)`; colours are the `watch` tag's fill and foreground on an active plan, and the `upcoming` tag's otherwise (frame D1 `.dtile` and `.dtile.off` share the `.stag.due` and `.stag.up` colours) |
  | `tag` | `BudgetLimitTag` | `completed` and not over: `budgetLimitTag(Strings.budgetPlansHeroWithinLimit, 'onTrack')`; otherwise the tag of `status` |
  | `caption` | `string` | `Strings.budgetPlansDateWithLifecycle(figures, planLifecycleLabel(timing))`; `figures` is `formatDayMonthRange(startDate, endDate, today)` on an upcoming plan, otherwise the over or left string with `formatAmount(remainingLabel(left).magnitude)` and `formatAmount(totalAmount)` |
  | `bar?` | `{ share: number; color: string; tickPercentage?: number }` | absent on an upcoming plan; `budgetHeroBar(spent, totalAmount, isOver)`, plus `tickPercentage: elapsedPercentage` on an active plan only |
  | `amountLabel` | `string` | `formatAmount` of `totalAmount` on an upcoming plan, of `spent` otherwise |
  | `amountCode` | `string` | `CURRENCY_CONFIG[Currency.EGP].code` |
  | `amountMeta` | `string` | by lifecycle: `planned`, `spent` (`Strings.budgetPlansSpentStatus`), `actual` |
  | `amountMetaColor` | `string` | `Colors.dark.negative` when `isOver` on an active or completed plan, `Colors.dark.text2` otherwise |
  | `dimmed` | `boolean` | `timing.lifecycle === 'completed'` |

  - Every over branch reads `isOver`, which `exceedsToCent` decides at `:741`. The card rounds nothing itself.
  - A `Record<SpendingPlanStatus, BudgetLimitTag>` replaces `PLAN_STATUS_PRESENTATION` in step 6. Until then both exist.
  - `buildSpendingPlanDetail` reads `card.bar?.tickPercentage` in place of `card.elapsedMarkerPercentage`.
  - New strings: `budgetPlansLeftOfTotal(left, total)`, `budgetPlansOverTotal(over, total)`, `budgetPlansPlannedMeta`, `budgetPlansActualMeta`.
- Test: `first` · `__tests__/spending_plans.helpers.test.ts`, all through `buildSpendingPlanRows`:
  - An active plan from 2026-11-01 to 2026-11-30 read on 2026-11-14, day 14 of 30, total 8,000, spent 7,100: every field above, the label `Home office setup, 900 left of 8,000 · 16 days left, 7,100 EGP spent, Watch`, and a tick at 47.
  - The tick rounds to the whole percent: day 23 of 40 is 58, the plan of `:1085`.
  - An active plan over its total: caption `<over> over <total> · …`, `bar` at share 1 in `Colors.dark.budgetOver`, meta in `negative`.
  - An upcoming plan: `planned`, the total as its figure, no `bar`, `dimmed` false, the caption with an en dash. An upcoming plan already over its total keeps its meta in `text2`.
  - An ended plan over and one within: tags Over and Within limit, `actual`, a `bar` with no `tickPercentage`, `dimmed` true.
  - Bar colour is `budgetBandColor(spent, total)` just under and at 50, 80 and 90%.
  - The tie block at `:893`: 0.1 + 0.2 of 0.3 reads left with meta in `text2`, and 0.31 reads over.
  - One plan built with `today` as its last day, then the next day: tag, caption timing and tick all change.

### 6. Each plan is a row in one `ListCard`, with glyph-and-name chips
- File: `B/components/spending_plan_card.tsx`, `B/components/spending_plan_category_chip.tsx`, `B/components/spending_plans_lens.tsx` (`:37-47`), `B/components/spending_plan_allocation_chip.tsx` (deleted), `B/spending_plans.helpers.ts` (`resolveCategoryTileColors`, `:111`; `buildSpendingPlanCardChips`, `:607`), `B/spending_plans.types.ts`, `src/components/ui/chip.tsx` (`:53`, `:58`), `src/constants/theme.ts` (`:212`), `src/constants/strings.ts`, `scripts/validate-structural-guards.js` (`:198`)
- Change:
  - **Chips.** `buildSpendingPlanCardChips({ allocationRows, categoryChips }): SpendingPlanCardChipVM[]`, where `SpendingPlanCardChipVM` is `{ id: string; label: string; accessibilityLabel: string; glyph?: { icon: string; color: string } }`. Limited categories come first, each list in plan order, as today. Up to three show, and from four the first two show, then `{ id: 'more' }` with no `glyph`, `Strings.budgetPlanMoreCategoriesCount(n)` and `Strings.budgetPlansMoreCategoriesA11y(n)`. A category chip's `accessibilityLabel` is its name. `card.chips` holds this list.
  - **Glyph colour.** Split the contrast step out of `resolveCategoryTileColors` into a private function of `(color, fill)`, and call it for the chip with fill `mixHex(Colors.dark.surfaceEl, CoreTokens.surface, 0.4)`, which is what `bg-default/40` paints on the card.
  - **String.** `budgetPlanMoreCategoriesCount` becomes `+<n> more`. `budgetPlanCategoriesValue` keeps `moreCount`.
  - **Chip view.** `SpendingPlanCategoryChip` takes `{ chip: SpendingPlanCardChipVM; dimmed: boolean }`. It stays a HeroUI `Chip` with the unselected classes of `SelectablePill`, exported from `chip.tsx`, and `SOLID_GOLD_SELECTED_RADIUS` from `src/components/ui/tabs.geometry.ts:16`. Set geometry through `style`, which beats the size variant: `minHeight: Size.spendingPlanChipHeight` (changed from `ms(25)`, unused today, to `ms(22)`), 2 dp vertical and 8 dp horizontal padding, 4 dp gap. The glyph is `Size.iconMicro`. The label is `Type.overline` with `lineHeightFor`, `flexShrink: 1`, and `numberOfLines={resolveLoneWordLines(label, resolveUncappedLinesAboveOne(1, fontScale), fontScale)}`. Label ink is `/70`, `/60` when `dimmed`, and `/55` on the overflow chip. Pass `focusable={false}`, as `src/components/ui/day_header.tsx:101` does: without it Android gives the chip a click listener, a pressable under 44 dp that takes a TalkBack double tap. Leave `accessible` at its default, so the `more` chip's label is still read.
  - **Row view.** `SpendingPlanCard` is one `PressableFeedback` around the head and the chips, as `category_budget_row.tsx:63` does it, with role `button` and `card.accessibilityLabel`. The head is a row, items centred, gap 12, padding 16 horizontal, 10 top, 6 bottom: `DateTile` at `size="sm"`, then `BudgetLimitRowBody` with `amountMinWidth={Size.budgetDetailAmountColumn}`, `captionWraps`, `dimmed`, and, when `card.bar` exists, `BudgetBar` at `Size.spendingPlanLimitTrack` as its child. The chips wrap with gap 6, left padding 56 (16 + 28 + 12), right 16, bottom 12. Their container takes `pointerEvents="none"`, because HeroUI's `Chip` root is a `Pressable` that would take the tap.
  - **List.** The rows sit in `<ListCard className="mx-4 mt-3">`, and each row after the first has `border-separator border-t`.
  - **Leaves.** Every `SpendingPlanCardVM` field that step 5's table and `chips` do not name, `SpendingPlanRowVM.cardChips`, `SpendingPlanStatusTone`, the four old chip types, `buildSpendingPlanCardDisplayChips` with its two throws, both card-chip builders, `allocationPercentage`, `activePlanPaceLabel`, `PLAN_STATUS_PRESENTATION`, and the strings `budgetPlansOpenDetailsA11y`, `budgetPlansDateRange`, `budgetPlansCardBalanceA11y`, `budgetPlansCardSpentOf`, `budgetPlansPaceAhead`, `budgetPlansPaceUnder`, `budgetPlansPaceEven`, `budgetPlansFinishedLeft`, `budgetPlansFinishedOver`, `budgetPlansCardAllocationFooter`, `budgetPlansAllocationChipA11y`, `budgetPlansCategoryChipA11y`. The guard script's list drops the deleted file. `budgetPlansSummaryUsed` and `budgetPlansCardBalanceMeta` stay for `spending_plans_summary.tsx:27,31`, and `onPace` for `strings.ts:756`. `allocationRows` and `categoryChips` stay on the row for `spending_plan_sheet.hook.ts:167-174`.
- Test: `first` · `__tests__/spending_plans.helpers.test.ts`: `buildSpendingPlanCardChips` with three categories returns three chips and no `more`. With four it returns two and `more` for 2, and with five `more` for 3. A limited category that is last in the plan comes first. No chip holds an amount. Each glyph reaches 3:1 on the fill above for a dark, a mid and a light category colour. Rewrite or delete the cases that read removed fields: `:176`, `:232`, `:304`, `:320`, `:583`, `:860`, `:912`, `:953`, the pace helper at `:1050`, the pace, `% used`, marker and allocation chip cases between `:1060` and `:1120`, and `budget_spending_plans_hook.test.ts:162-169`. Rewrite, never delete, `:1320-1321` to `card.bar?.tickPercentage`: that case proves plan detail's tick follows the day. The row tap and the chip's `pointerEvents` and `focusable` have no test, since `budget_screen.test.tsx` mocks the lens.

### 7. The decision and the emulator states are on record
- File: `docs/adr/2026-12-23-plans-row.md` (new), `docs/adr/2026-08-22-render-error-boundary-mount-point.md` (`:118`, `:143`), `docs/adr/2026-10-04-half-cent-zero-and-cent-ties.md` (`:50`, `:59`), `docs/adr/2026-10-06-whole-percent-from-two-amounts.md` (`:45`, `:46`, `:48`), `.claude/skills/emulator-verify/features/budget.md` (`:16-18`, `:27`, `:60`, `:89-91`, `:166`)
- Change:
  - Write the ADR in the shape of `docs/adr/2026-11-24-plan-limit-rows.md`.
  - Add one amendment line to each older ADR. 2026-08-22: the two chip lookup throws left with MA-357. 2026-10-04: the plan card's allocation footer and `allocationPercentage` left. 2026-10-06: the card's `<n>% used` and `allocationPercentage` left, and the elapsed percent now places the tick on the plan row and on plan detail's limit rows.
  - In `budget.md`, rewrite the force or proof of `plan card status chip`, `plan card 'more' chip`, `plan card allocation chip`, `plan card with one day left`, `plan removed toast, S21` (its force names a removed string), the Plans half of the float-tie row, and `plan delete confirm from the Plans tab`, whose proof becomes no Remove node and no dialog on the lens.
  - The `plan card 'more' chip` row also takes a `mqa tapxy` on the centre of `+2 more`, on a plan with four categories, that lands on `/budget/plans/<id>`.
  - In `lens walk, large font` (`:27`), the crops ask for each plan row's category chips in place of the allocation chips. Delete the gotcha at `:166`, whose stacked chip no longer draws.
  - Append `plan row, active over its total` (D1), `plan row, ended over` (D1), `plan row, ended within total` (S28), `plan row, long caption`, `plan row caption, large font` and `plan row across midnight` (no frame for these three). The long caption is an upcoming plan across years, `28 Dec 2027 – 3 Jan 2028 · starts in <n> days`. The midnight row takes the force of `hero, across midnight` (`:97`).
  - `spending_plan_detail.md` and `budget_category_detail.md` need no edit: every state listed under Screens is there, and none names a removed symbol.
- Test: `none`, Markdown only.

## Screens
- `budget.md`: plan card status chip · rewritten in step 7
- `budget.md`: plan row, active over its total · new, step 7
- `budget.md`: plan row, ended over · new, step 7
- `budget.md`: plan row, ended within total · new, step 7
- `budget.md`: plan row, long caption · new, step 7
- `budget.md`: plan row caption, large font · new, step 7
- `budget.md`: plan row across midnight · new, step 7
- `budget.md`: plan card 'more' chip · rewritten in step 7
- `budget.md`: plan card allocation chip · rewritten in step 7
- `budget.md`: plan card with one day left · rewritten in step 7
- `budget.md`: plan delete confirm from the Plans tab · rewritten in step 7
- `budget.md`: plan removed toast, S21 · rewritten in step 7
- `budget.md`: lens walk, large font · proof edited in step 7
- `budget.md`: summary cards, category rows, named budget rows and plan cards at a float tie, Budgets and Plans lenses · rewritten in step 7
- `budget.md`: ring card, current month
- `budget.md`: summary and bucket lines, large font
- `budget_category_detail.md`: budgets card, B1
- `spending_plan_detail.md`: Category limits card, D2
- `spending_plan_detail.md`: ended plan's limit rows
- `spending_plan_detail.md`: active plan, D2

## Decision record
- `docs/adr/2026-12-23-plans-row.md`: a plan row prints spent, planned or actual by lifecycle, decides over to the cent, takes `budgetOver` for an over bar and the band colour otherwise, and tags an ended plan Within limit or Over, never Watch; step 7 adds it.

## Non-goals
- Sections, section summaries and counts, and any new sort (MA-359). The rows keep today's order in one `ListCard`.
- The inline empty block (`spending_plans_lens.tsx:49-73`) and its copy (MA-358), and `SpendingPlansSummary` (MA-364).
- Removing `SpendingPlanRowVM` fields other than `cardChips`, or changing plan detail's hero or date badge.
- Uncapping the caption at font scale 1.0 for the category rows or the detail limit rows.
- Renaming `SpendingPlanCard` or its file.

## Untested inputs
- A tap that lands on a chip, step 6: only the `plan card 'more' chip` emulator row checks it.
- A limited category whose record is gone prints its id as its name, as today (`spending_plans.helpers.ts:694`), step 6.
- A plan with no category that resolves draws an empty chip row, step 6.

## Verification
- Per commit: `npm run format:check && npm run lint && npm run typecheck && npm test -- --ci`
- Once, before hand-off: the full CI parity chain from `CLAUDE.md`.

## Risks
- Frames D1 and S28 are not in `~/.ship/MoneyApp/canvas/budget/project/`. They were read from the Links artifact, as `project/MixD1Plans.dc.html` and `project/MixS28PlansEndedWithin.dc.html`; fetch both before the render check.
- The estimate leaves 8 added lines under `src/` before the gate: 363 × 1.10 = 399, and 364 crosses it. A renamed file or one more helper would use them.
- `REBUILD: package.json, package-lock.json`: 2e219b12 changed both after the emulator's APK was built. Probe 2 installed a rebuilt APK on emulator-5556.
- `budget.md · plan row caption, large font`: `BudgetLimitRowBody` stacks above 1.0, and the 28 dp tile centres against a tall body.
- `budget.md · plan card 'more' chip`: HeroUI's `sm` variant may hold the chip above 22 dp.
- `budget.md · plan card status chip`: the first and last row's press highlight must stay inside the `ListCard` corners.
- `spending_plan_detail.md · active plan, D2`: the tick must not move when `BudgetBar` takes it over.
- `not probed: budget.md · plan card status chip`
- `not probed: budget.md · plan row, active over its total`
- `not probed: budget.md · plan row, ended over`
- `not probed: budget.md · plan row, ended within total`
- `not probed: budget.md · plan row, long caption`
- `not probed: budget.md · plan row caption, large font`
- `not probed: budget.md · plan card 'more' chip`
- `not probed: budget.md · plan card with one day left`
- `not probed: budget.md · lens walk, large font`
- `not probed: budget.md · summary and bucket lines, large font`
- `not probed: spending_plan_detail.md · active plan, D2`

## Self-assessment
Step 6 is the least sure. It swaps the chip model, the row view and every removed field in one commit, because the old card reads the old chip union and neither compiles without the other. The nested `Chip` nodes also rest on Android keeping a labelled child inside a labelled pressable; the `more` chip's label needs a check in `mqa read`.

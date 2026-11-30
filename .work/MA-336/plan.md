# MA-336 — Plan detail: Spending card three-row cap, See all and Show less
base: 66ab1b8ab7a379f91c1008df8b839ac2ac5c6123 · verify: emulator · flags: none · expected diff: ~107 lines

MA-329's half of the header is already on `main`: since MA-337 (`0cdeb388`) `SectionHeaderProps` is one interface, and `count` with `meta` draws beside `action` (`section_header.tsx:25-30`, `:67-124`). Step 1 adds only the separate accessibility label.

## Steps
### 1. A header action can speak a label other than its visible text
- File: `src/components/ui/section_header.tsx` (`SectionHeaderProps.action`, `:29`; `LinkButton accessibilityLabel`, `:76`)
- Change: `action` becomes `{ label: string; onPress: () => void; hitSlop?: TouchFloorHitSlop; accessibilityLabel?: string }`; `accessibilityLabel` is optional, never `null`, and when absent the link speaks `label` as today. The four current action mounts (`account_activity_card.tsx:47`, `payment_history.tsx:24`, `category_spending_card.tsx:41`, and this card after step 5) pass nothing new, so they speak exactly what they speak on `main`.
- Test: `none` · no `SectionHeader` suite exists and `.claude/rules/tests.md` forbids a new `.tsx` file; the spoken label is read with `mqa ui` in the Screens entries below.

### 2. See all and Show less get a hit slop that reaches 44 dp at every font scale
- File: `src/modules/budget/screens/budget/spending_plan_detail/components/spending_plan_detail_spending_card.geometry.ts` (new)
- Change: export `resolvePlanSpendingToggleHitSlop(fontScale: number): TouchFloorHitSlop`, both fields non-null numbers, computed as `touchFloorHitSlopWithin(sectionHeaderGroupedLinkHeight(fontScale), { top: SECTION_HEADER_MARGIN_TOP, bottom: sectionHeaderLinkRoomBelow('rows') })`. The toggle only shows over four or more rows, so the header always has `meta` and `count` and the link is always the grouped link, and the body under it is always rows. Prior art: `resolveCategorySpendingSeeAllHitSlop`, `category_detail/components/category_spending_card.geometry.ts:13-21`; it is not imported across screen folders.
- Test: `first` · `__tests__/screens/budget/spending_plan_detail_spending_card_geometry.test.ts`, the shape of `__tests__/screens/budget/category_spending_card_geometry.test.ts` over `[0.85, 1, 1.15, 1.3, 1.5, 1.8, 2]`: link height plus top and bottom slop ≥ `TouchSize.min`; bottom ≤ half of `SECTION_HEADER_MARGIN_BOTTOM + DETAIL_ROWS_CARD_MARGIN_TOP`; top ≤ `SECTION_HEADER_MARGIN_TOP`.

### 3. The screen's view state holds the card's expanded flag per owner
- File: `src/modules/budget/screens/budget/spending_plan_detail/spending_plan_detail.state.ts`
- Change: `SpendingPlanDetailUiEntry` gains `spendingExpanded: boolean` (required, never `null`), `false` in `INITIAL_UI_ENTRY`. New action `toggleSpendingExpanded: (owner: string) => void` flips it through the existing released-owner guard (`patchRemove`, `:57-67`; rename it `patchEntry` and make its comment name both Remove and the expanded flag), so a toggle for a released owner creates no entry. `beginLoad` stays as is: it already spreads the prior entry for the same plan id (`:77`), which carries the flag across the focus reload that Back from a transaction detail triggers, and starts another plan collapsed. That is Invariant 9: the flag is keyed by the screen's `useId` owner.
- Test: `first` · `__tests__/screens/budget/spending_plan_detail_state.test.ts`, new `describe('useSpendingPlanDetailState spending expanded flag (MA-336)')`: a new entry starts collapsed; toggle twice reads `true` then `false`; a `beginLoad` for the same plan keeps `true`; a `beginLoad` for another plan resets to `false`; `resolve` and `failLoad` keep it; a toggle after `release` creates no entry; two owners' flags stay apart. The two whole-entry `toEqual` literals in `two owners loading two plans hold separate entries` (`:17-24`, `:25-32`) gain `spendingExpanded: false`, so the suite stays green after this step.

### 4. The card model caps at the three newest and names its header action
- File: `src/modules/budget/screens/budget/spending_plan_detail/spending_plan_detail.helpers.ts` (`PlanSpendingCardVM` `:71`, `PlanSpendingCardInput` `:79`, `buildPlanSpendingCard` `:133`), with `src/constants/strings.ts` (beside `budgetPlansDetailSpending`, `:792`) and the one caller, `spending_plan_detail.hook.ts:152-164`
- Change: export `PLAN_SPENDING_COLLAPSED_ROWS = 3`. `PlanSpendingCardInput` gains `expanded: boolean` (required). `PlanSpendingCardVM` gains `toggle?: { kind: 'seeAll' | 'showLess'; label: string; accessibilityLabel: string }`, optional, never `null`. With N rows in the read: `count` stays N and `totalLabel` stays the hero's `spent`, collapsed or expanded; when N ≤ 3, `rows` is all N and `toggle` is absent whatever `expanded` says; when N > 3, collapsed `rows` is the first three in the read's order (the read is newest first, ADR §2) with `toggle` `seeAll`, label `Strings.budgetPlansDetailSpendingSeeAll`, spoken `Strings.budgetPlansDetailSpendingSeeAllA11y(N)`; expanded `rows` is all N with `toggle` `showLess`, label `Strings.budgetPlansDetailSpendingShowLess`, spoken `Strings.budgetPlansDetailSpendingShowLessA11y(PLAN_SPENDING_COLLAPSED_ROWS)`. `emptyNote` is unchanged. New strings, from the ticket's Copy: `budgetPlansDetailSpendingSeeAll: 'See all'`, `budgetPlansDetailSpendingSeeAllA11y: (count: number) => \`See all ${count} transactions\``, `budgetPlansDetailSpendingShowLess: 'Show less'`, `budgetPlansDetailSpendingShowLessA11y: (count: number) => \`Show the ${count} newest transactions\``. The hook reads `spendingExpanded` from its existing `useSpendingPlanDetailState(useShallow(...))` destructure (`:52-53`), passes it as `expanded` and adds it to the memo's deps, and returns a flat `toggleSpending: () => void` that calls `useSpendingPlanDetailState.getState().toggleSpendingExpanded(owner)`.
- Test: `first` · `__tests__/screens/budget/spending_plan_detail_helpers.test.ts` under `describe('buildPlanSpendingCard')`: five rows collapsed list the first three in read order with `count` 5, the hero's total and `toggle.kind` `seeAll` spoken as `Strings.budgetPlansDetailSpendingSeeAllA11y(5)`; five rows expanded list all five with `showLess`; exactly three rows, collapsed and expanded, list three with no `toggle`; four rows collapsed show `seeAll` (the boundary); an empty card carries no `toggle`. Existing cases pass `expanded: false`. `__tests__/screens/budget/spending_plan_detail_hook.test.ts`: a five-row read shows three rows and `seeAll`, `toggleSpending` shows five and `showLess`, again shows three; expanded, a focus reload (`mockFocusEffect.mock.calls.at(-1)?.[0]()`) still shows five rows and `showLess`.

### 5. The card draws the capped rows and its See all or Show less
- File: `src/modules/budget/screens/budget/spending_plan_detail/components/spending_plan_detail_spending_card.tsx`, with `spending_plan_detail/index.tsx:90-95`
- Change: `Props` gains `onToggle: () => void` (required). The card reads `fontScale` from `useWindowDimensions` and passes `SectionHeader` `action={card.toggle ? { label: card.toggle.label, accessibilityLabel: card.toggle.accessibilityLabel, onPress: onToggle, hitSlop: resolvePlanSpendingToggleHitSlop(fontScale) } : undefined}` beside its existing `meta` and `count`. Rows render from `card.rows` as today, so the separator logic stays. `index.tsx` passes `onToggle={toggleSpending}` from the hook's return. No navigation, no animation.
- Test: `none` · render-only; the Render-suite policy in `.claude/rules/tests.md` allows no new `.tsx` suite and none exists for this card; the model is asserted in step 4, the pixels and the touch floor in the Screens entries.

### 6. The ADR records the cap, the toggle and what the count reads
- File: `docs/adr/2026-11-26-plan-spending-card-rows.md` (§2 `:25-29`, §3 `:31-36`, header `:5`)
- Change: header names MA-336 beside MA-305. §2: the card lists the three newest at rest; with more than three, See all expands it in place to every row and Show less collapses it to three; with three or fewer it lists all and shows neither; the expanded flag is the screen's own view state, keyed by owner, carried over a reload of the same plan and reset for another plan. §3: the count beside the total is every row the plan counts (§1), collapsed or expanded, as D2 draws `5` over three rows; it is no longer the number of rows listed.
- Test: `none` · a doc.

### 7. The features file carries the capped card's states
- File: `.claude/skills/emulator-verify/features/spending_plan_detail.md`
- Change: header paragraph names MA-336 for the cap and toggle. `Spending card at rest, D2`: proof reads three rows newest first under `SPENDING`, `3,900 EGP`, the pill `5` and `See all` (spoken `See all 5 transactions`), `See all`'s box height from `mqa bounds` plus step 2's top and bottom slop (`resolvePlanSpendingToggleHitSlop` at that scale) at least 44 dp, since `mqa bounds` reads the view box only (16 dp at 1.0), and drops the "lists all five" frame note (the signed amount note stays). New rows after it: `Spending card expanded` (D2's card, `See all` tapped: all five newest first, the header reading `3,900 EGP`, `5`, `Show less` spoken `Show the 3 newest transactions`, no route change, card corners whole) and `Spending card collapsed after Show less` (then `Show less`: the three newest, `See all` back, same total and pill). `Spending card, large font`: the seed's seven rows, at 1.0 and 2.0 collapsed and expanded, the header's total, pill and `See all` or `Show less` whole, no text box overlap past 1 dp, and the action's box height from `mqa bounds` plus step 2's top and bottom slop at that scale at least 44 dp. `row to transaction detail and Back`: walked expanded (tap a fourth or fifth row, Back: still expanded, same scroll) and collapsed (Back: still collapsed). `Spending card, long category name` and `lookup failure left by another screen` gain a `See all` tap before reaching a row past the third.
- Test: `none` · a doc.

## Screens
- `emulator-verify/features/spending_plan_detail.md`: Spending card at rest, D2 (proof rewritten in step 7)
- `emulator-verify/features/spending_plan_detail.md`: Spending card expanded, new, step 7 adds it, frame D2's card, expanded state undrawn
- `emulator-verify/features/spending_plan_detail.md`: Spending card collapsed after Show less, new, step 7 adds it, frame D2
- `emulator-verify/features/spending_plan_detail.md`: Spending card, large font (proof extended in step 7)
- `emulator-verify/features/spending_plan_detail.md`: row to transaction detail and Back (walk extended in step 7)
- `emulator-verify/features/account_detail.md`: activity see-all link, large font
- `emulator-verify/features/commitment_detail.md`: see all from the stacked detail
- `emulator-verify/features/budget_category_detail.md`: spending card header sharing the title's line, mid font (the third `SectionHeader` action mount, `category_spending_card.tsx:41`, state at `budget_category_detail.md:46`)

## Non-goals
- The card's rows, data read, empty notes and skeleton (MA-305); Remove on plan detail (MA-335).
- Any expand or collapse animation, scroll-to-card on toggle, or a See all that navigates to Transactions.
- Keeping the flag across a fresh mount of plan detail or across plans.
- Changing what the other `SectionHeader` action mounts show or speak.
- Paging or a cap on the expanded list.

## Untested inputs
- A reload that drops an expanded card to three rows or fewer, then a later reload past three, opens expanded again (step 3 keeps the flag; step 4 hides the toggle meanwhile).
- The 44 dp touch area on device at 1.0 and 2.0: step 2 asserts the arithmetic, the Screens entries the boxes.

## Verification
- Per commit: `npm run format:check && npm run lint && npm run typecheck && npm test -- --ci`
- Once, before hand-off: `npm run ci:local`.

## Risks
- `budget_category_detail.md` · spending card header sharing the title's line, mid font: `category_spending_card.tsx:41` mounts `SectionHeader` with an action since MA-337 and the ticket's Screen checks predate it; the ticket's Rules say the check names every module that mounts the shared piece, so Screens carries it.
- not probed: `spending_plan_detail.md` · Spending card, large font
- not probed: `account_detail.md` · activity see-all link, large font
- not probed: `budget_category_detail.md` · spending card header sharing the title's line, mid font
- not probed: `spending_plan_detail.md` · lookup failure left by another screen and Spending card, long category name
- `spending_plan_detail.md` · lookup failure left by another screen and Spending card, long category name: their seeds may place the row they read past the third; without step 7's `See all` tap the row is hidden and the walk reads nothing.
- `spending_plan_detail.md` · Spending card, large font: at 2.0 a wide total can push `See all` under it on its own line (`section_header.tsx:111-124`); the top slop then sits against the total, not the card above, so the box is read from `mqa bounds`, not assumed.
- `useShallow` over the UI entry already re-renders on any field change; the new field adds no subscription, but a missed memo dep in step 4 would freeze the card on its first `expanded`.

## Self-assessment
Step 4 is the one I am least sure about: it carries the strings, the helper and the hook call site together so the branch typechecks after it, which makes it the widest step; and the Show less label is written as a function of `PLAN_SPENDING_COLLAPSED_ROWS` rather than a fixed string, which keeps the copy exact today but ties the spoken number to the constant, a choice the copy review may prefer as a literal.

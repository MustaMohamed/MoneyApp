# MA-349 — Empty-month preview: Use these for <Month>
base: 1b15b2b0 · verify: emulator · flags: user copy · expected diff: ~352 lines

## Size
- `src/modules/budget/screens/budget/filter/filter.hook.ts` ~92 new · step 1 (the 92 lines at `2184214d`)
- `src/modules/budget/screens/budget/budget.hook.ts` ~28 changed · steps 1, 7 (2 imports, the filter call ~14 as oxfmt lays it out at `2184214d`, the focus cleanup block ~4, the preview call 1 and its 5 return fields)
- `src/components/ui/segment_filter.geometry.ts` ~12 changed · step 2
- `src/components/ui/segment_filter.hook.ts` ~12 changed · step 2
- `src/components/ui/segment_filter.tsx` ~13 changed · step 2 (the `SegmentedTabs` element's 19 lines unchanged; import 1, the width call wrapped to 5, `const tabs = (` 1, the new `return` 6)
- `src/modules/budget/store/budget.store.ts` ~1 changed · step 3
- `src/modules/budget/store/budget.state.ts` ~22 changed · step 4
- `src/components/ui/empty_state.tsx` ~42 changed · step 5 (the moved `Pressable`, `clearText` and `clearLine` count again at their new indent)
- `src/modules/budget/screens/budget/empty_month_preview.helpers.ts` ~7 changed · step 6
- `src/constants/strings.ts` ~2 changed · step 6
- `src/modules/budget/screens/budget/empty_month_preview.hook.ts` ~64 new · step 7 (imports 9, the input interface 5, the wrapped signature 4, the `useShallow` read 7, the flag effect 4, `copyPreviewBudgets` 18, `startEmpty` 5, the return 8)
- `src/modules/budget/screens/budget/components/empty_month_preview.tsx` ~45 changed · step 8
- `src/modules/budget/screens/budget/index.tsx` ~12 changed · step 8
- `.claude/skills/emulator-verify/features/budget.md` not counted · steps 2, 8
- `__tests__/screens/budget/budget_screen.test.tsx` not counted · steps 6, 7 (typed fixtures only)
- `__tests__/screens/budget/budget_month_actions.hook.test.ts`, `budget_spending_plans_hook.test.ts` not counted · step 7 (mock factories only)
- `__tests__/screens/budget/budget_month_rollover.hook.test.ts` not counted · step 7 (mock factory and one new case)
- Compiler pass (`EmptyMonthPreviewVM`, `BudgetStateShape`, `BudgetState`, the `EmptyMonthPreview` props, `resolveSegmentFilterWidth`): it reaches `empty_month_preview.helpers.ts`, `budget.state.ts` and `index.tsx` under `src/`, all named above, and `budget_screen.test.tsx`. No file added.
- Counted: 13 files under `src/`, 352 × 1.10 ≈ 387.

## Steps
### 1. The chip and search filter runs in `useBudgetFilter`, and `useBudget` calls it
- File: `src/modules/budget/screens/budget/filter/filter.hook.ts` (new), `src/modules/budget/screens/budget/budget.hook.ts` (`:246-283`)
- Change: create the file as it stands at `2184214d` (`git show 2184214d -- src/modules/budget/screens/budget/filter/filter.hook.ts`); every import it names exists at base. It exports `BudgetFilterInput { rows: CategoryBudgetRowVM[]; selectedMonth: string; today: string; unfilteredTitle: string }`, `BudgetFilterView { stateChips: ChipRowModel[]; searchQuery: string; shownRows: CategoryBudgetRowVM[]; sectionHeader: BudgetSectionHeader; toggleStateChip(id: string | undefined): void; setSearchQuery(query: string): void; resetFilters(): void }` and `useBudgetFilter(input: BudgetFilterInput): BudgetFilterView`. In `useBudget`, `:246-283` becomes one destructured call with `{ rows, selectedMonth, today, unfilteredTitle: categoriesSummary.categoryCountLabel }`, `today` still from `useLocalToday` (`:193`). Drop the imports that only the block used: the six filter helpers, `useBudgetFilterStore`, `useDebouncedSearch` and `resolveMonthLifecycle`. The returned fields (`:616-619`, `:649-651`) keep their names and values.
- Test: `first` · `__tests__/screens/budget/budget_filter.hook.test.ts` (new, `renderHook`), with rows from `buildCategoryBudgetRows`: (a) with the store's chip on Watch in a current month, a rerender with `today` in the next month returns `buildBudgetStateChips(resolveMonthLifecycle(month, nextMonth), undefined)` and leaves the store's `stateChip` `undefined`; (b) `toggleStateChip` sets the store's chip, `setSearchQuery` narrows `shownRows` after 300 ms on fake timers, and `sectionHeader` equals `buildBudgetSectionHeader` with `filterOn: true`; `resetFilters` restores all rows.

### 2. A segment rail that fits its track at scale 1 keeps fitting at every scale
- File: `src/components/ui/segment_filter.geometry.ts` (`resolveSegmentFilterWidth`), `src/components/ui/segment_filter.hook.ts` (`useSegmentFilter`), `src/components/ui/segment_filter.tsx`, `.claude/skills/emulator-verify/features/budget.md`
- Change: `resolveSegmentFilterWidth(fontScale: number, segmentCount?: number, trackWidth?: number): number`, where `trackWidth` is the list's outer width in dp. It returns `scaled = Size.filterSegmentCompactWidth * Math.max(fontScale, 1)` when either optional argument is `undefined` or `segmentCount < 1`. Otherwise it computes `fitted = Math.floor((trackWidth - 2 * TABS_LIST_PADDING) / segmentCount)` (`tabs.geometry.ts`) and returns `Math.min(scaled, fitted)` when `fitted >= Size.filterSegmentCompactWidth`, else `scaled`. The budget lens's three tabs fit at scale 1 and shrink to `fitted` at 2.0; the transactions, commitments and accounts rails already scroll at scale 1 (five and six tabs, `transactions.md:113`, `accounts_list.md:44`) and keep twice their width. `useSegmentFilter` adds `trackWidth: number | undefined` and `onTrackLayout(event: LayoutChangeEvent): void`, which sets the width only when it differs, as `tabs.hook.ts:43-58` does for its viewport. `SegmentFilter` passes `resolveSegmentFilterWidth(fontScale, props.filters.length, trackWidth)`, turns `return (` at `segment_filter.tsx:11` into `const tabs = (` so the `<SegmentedTabs …/>` element's 19 lines (`:12-30`) stay byte-identical at their indent, and then returns `tabs` inside a `View` with `style={{ alignSelf: 'stretch' }}` and `onLayout={onTrackLayout}`. Re-indenting the element would count its 19 lines as added. `tabs.tsx` stays as it is, so the label keeps MA-126's `numberOfLines={1}` and `flexShrink: 1`. In `budget.md`, rewrite `lens tabs, large font` (`:23`): at 2.0, at rest and with no tap, the three segments' clickable nodes sit inside the list node (`label` = `Strings.budgetLensAccessibility`), each `resolveSegmentFilterWidth(2, 3, <list width from mqa bounds>)` ± 1 wide, each label whole or ending in a whole `…`, and each touch area at least 44 dp high with `LIST_RAIL.tabsHitSlop`. Drop "a segment the scroll box cuts at rest is not read" there and in `lens walk, large font` (`:27`).
- Test: `first` · `__tests__/components/ui/segment_filter.geometry.test.ts`: (a) `(2, 3, 392.4)` returns `Math.floor((392.4 - 2 * TABS_LIST_PADDING) / 3)`, and three of it fit `392.4 - 2 * TABS_LIST_PADDING`; (b) `(1, 3, 392.4)` returns `Size.filterSegmentCompactWidth`; (c) a five-tab rail whose track is 1 dp short of five base widths plus the list padding returns `2 * Size.filterSegmentCompactWidth` at 2; (d) at 1.5 with three tabs on a track wider than three scaled widths it returns the scaled width. `segment_filter.test.tsx:105` keeps passing because Jest fires no layout event.

### 3. A copy reloads the month the tab asked for last
- File: `src/modules/budget/store/budget.store.ts` (`copyBudgetsToMonth`, `:301-305`)
- Change: after the write and `invalidateData()`, the action awaits `get().load(latestRequestedMonth ?? targetMonth)`, the rule `setExpectedIncome` already follows (`:322-328`). The write still targets `targetMonth`. `copyLimitsToMonth` stays as it is.
- Test: `first` · `__tests__/budget.store.test.ts`: with the repository's `copyBudgetsToMonth` on a `deferred` and `getMonthSnapshot` resolving each month with its own `loadedMonth`, `load('2026-08')`, then `copyBudgetsToMonth('2026-07', '2026-08', ['b1'])`, then `load('2026-09')`, then resolve the write: `loadedMonth` reads `'2026-09'`, `loaded` is true, and the repository got `('2026-07', '2026-08', ['b1'])`. A second case: with no other load, the copy publishes `'2026-08'`.

### 4. The budget UI state holds Start empty and the preview copy's busy and failure, apart from the copy sheet's
- File: `src/modules/budget/store/budget.state.ts`
- Change: `BudgetStateShape` adds `startEmptyMonths: string[]` (initial `[]`), `previewCopyBusy: boolean` (`false`) and `previewCopyFailedMonth: string | undefined` (`undefined`). Actions: `startEmpty(month: string): void` appends `month` when it is absent; `clearStartEmpty(): void` sets `[]`; `startPreviewCopy(): void` sets busy `true` and the failed month `undefined`; `finishPreviewCopy(failedMonth: string | undefined): void` sets busy `false` and the failed month to the argument. `setSelectedMonth` and `resetSelectedMonthToCurrent` also set `previewCopyFailedMonth: undefined`. `openCopy`, `closeCopy` and `resetCopy` touch none of the three.
- Test: `first` · `__tests__/budget.state.test.ts`: `startEmpty` twice on one month keeps one entry, a second month adds one, `clearStartEmpty` empties it, and `setSelectedMonth` keeps it; after `startEmpty('2026-12')`, `setLensTab('plans')`, `setLensTab('fiftythirty')` and `setLensTab('categories')` leave `startEmptyMonths` holding `'2026-12'`; `startPreviewCopy` then `finishPreviewCopy('2026-12')` reads busy `false` and failed `'2026-12'`; from that failed month, `startPreviewCopy()` (a second Use these tap) reads busy `true` and failed `undefined`, and `setSelectedMonth` or `resetSelectedMonthToCurrent` clears the failed month; with busy `true` and a failed month set, `openCopy()` and `resetCopy()` leave both, and `copyBusy`/`copyError` stay `false`.

### 5. The empty state's clear link is a shared piece that can be disabled
- File: `src/components/ui/empty_state.tsx` (`:204-205`, `:249-260`)
- Change: export `EmptyStateLink({ label: string; onPress?: () => void; isDisabled?: boolean; testID?: string })`. It holds the `Pressable` of `:249-260` and the `clearText`/`clearLine` of `:204-205`, moved whole, with `disabled={isDisabled}`, `accessibilityState={{ disabled: isDisabled }}`, and the label in the muted text token while disabled (the token `stepper.tsx:48` gives a disabled label), gold otherwise. `isDisabled` defaults to `false`. `EmptyState` renders `<EmptyStateLink label={copy.clearLabel} onPress={onAction} />` in its place, so the filtered and month-back links draw as before.
- Test: `none` · the link holds no logic, `empty_state_copy.test.ts` and `empty_state_placement.test.ts` keep the resolvers covered, and no `.tsx` suite renders `EmptyState`; the three `filtered empty clear link, large font` rows read it, and `transactions.md · empty month` (`transactions.md:87`) proves the slop it carries with its `tapxy` 3 dp below the bottom bound of the `Back to this month` pressable.

### 6. The preview's view model carries the copy's source and every id, and its button label
- File: `src/modules/budget/screens/budget/empty_month_preview.helpers.ts` (`EmptyMonthPreviewVM`, `buildEmptyMonthPreview`), `src/constants/strings.ts` (beside `budgetEmptyMonthMore`, `:843`), `__tests__/screens/budget/budget_screen.test.tsx` (`:570`)
- Change: `EmptyMonthPreviewVM` adds `useTheseLabel: string` (`Strings.budgetEmptyMonthUseThese(fullMonthName(selectedMonth))`), `sourceMonth: string` (the month before) and `budgetIds: string[]` (every `sourceRows` id in `sourceRows` order, overflow included). Strings: `budgetEmptyMonthUseThese: (month: string) => \`Use these for ${month}\`` and `budgetEmptyMonthStartEmpty: 'Start empty'`. The screen suite's typed fixture at `:570` gains the three fields.
- Test: `first` · `__tests__/screens/budget/empty_month_preview.helpers.test.ts`: on the A2 eight, `budgetIds` holds all eight ids, Home and Subscriptions included; `sourceMonth` is the month before, December of the year before for a January; `useTheseLabel` equals `Strings.budgetEmptyMonthUseThese(fullMonthName(selectedMonth))`.

### 7. `useEmptyMonthPreview` owns Start empty, the copy and the + button flag, and `useBudget` returns them
- File: `src/modules/budget/screens/budget/empty_month_preview.hook.ts` (new), `src/modules/budget/screens/budget/budget.hook.ts` (focus effect `:180-191`, after `:222-231`, return `:585-653`), the test files on the Size list
- Change: export `EmptyMonthPreviewInput { preview: EmptyMonthPreviewVM | undefined; selectedMonth: string }` and `useEmptyMonthPreview(input: EmptyMonthPreviewInput)`, with its return type inferred and no exported view type. It returns `{ preview: EmptyMonthPreviewVM | undefined; copyBusy: boolean; copyFailed: boolean; copyPreviewBudgets: () => Promise<void>; startEmpty: () => void }`, none optional. `preview` out is `undefined` when `startEmptyMonths` holds `selectedMonth`, else the input. An effect calls `setEmptyMonthPreviewShown(preview out !== undefined)`, which `resolveTabsFabAction` reads (`tabs.helpers.ts:49`). The hook calls no `useFocusEffect` and imports nothing from `expo-router`. `useBudget`'s focus cleanup (`budget.hook.ts:189`) becomes `return () => { task.cancel(); useBudgetState.getState().clearStartEmpty(); };`, so a stack push or a tab switch, both of which blur the screen, clears Start empty, and a lens switch, which does not, keeps it. `copyPreviewBudgets` returns at once when `preview` out is `undefined` or `getState().previewCopyBusy` is true. Otherwise it captures `selectedMonth`, calls `startPreviewCopy()` and awaits `useBudgetStore.getState().copyBudgetsToMonth(preview.sourceMonth, month, preview.budgetIds)`. On success it calls `finishPreviewCopy(undefined)` and then `toast.show({ label: Strings.budgetCopiedToast(preview.budgetIds.length), variant: 'success' })`; on a throw it calls `finishPreviewCopy(month)`. It never rejects. `startEmpty` does nothing while busy, else calls the state's `startEmpty(selectedMonth)`. `copyFailed` is `previewCopyFailedMonth === selectedMonth`. `useBudget` binds `const emptyMonth = useEmptyMonthPreview({ preview: emptyMonthPreview, selectedMonth });` and returns its fields by name, not destructured, since oxfmt lays a destructure out one field per line: `state.emptyMonthPreview` is `emptyMonth.preview`, `state.previewCopyBusy` is `emptyMonth.copyBusy`, `state.previewCopyFailed` is `emptyMonth.copyFailed`, and the actions `copyPreviewBudgets` and `startEmpty` are `emptyMonth`'s. Mock factories: the `useBudgetState` factories at `budget_month_actions.hook.test.ts:175`, `budget_month_rollover.hook.test.ts:198` and `budget_spending_plans_hook.test.ts:106` gain `startEmptyMonths: []`, `previewCopyBusy: false`, `previewCopyFailedMonth: undefined` and `setEmptyMonthPreviewShown: jest.fn()`. The rollover factory also gains `clearStartEmpty: clearStartEmptyMock`, a `let` declared beside `resetSelectedMonthToCurrentMock` and set to `jest.fn()` in `setupStores` (`:150`): the factory builds a new object on every `getState()` (`src/test_helpers/mock_zustand_selectors.ts:46`), so a bare `jest.fn()` in it could not be asserted, and the existing cleanup at `:327` needs the field. In `budget_screen.test.tsx`, `baseState` (`:437`) gains `previewCopyBusy: false, previewCopyFailed: false`, and the hook value (`:636-669`) gains `copyPreviewBudgets: jest.fn(), startEmpty: jest.fn()`. No existing assertion changes.
- Test: `first` · `__tests__/screens/budget/budget_month_rollover.hook.test.ts`, one new case: `capturedFocusCallback()` inside `act`, then its returned cleanup inside `act`, and `clearStartEmptyMock` was called once; no existing case changes. `__tests__/screens/budget/empty_month_preview.hook.test.ts` (new, `renderHook`, real `useBudgetState`, mocked `useBudgetStore` through `attachMockSelectorStore`, and toast): (a) a preview is returned and `emptyMonthPreviewShown` reads true; (b) `startEmpty` returns `undefined` and the flag reads false; a rerender on another month with its own preview returns it; back on the first month it returns `undefined`; `useBudgetState.getState().clearStartEmpty()` brings the preview back; (c) success calls `copyBudgetsToMonth(sourceMonth, selectedMonth, budgetIds)` once, shows `Strings.budgetCopiedToast(budgetIds.length)` with `variant: 'success'`, and ends with busy and failed false; (d) while the write is on a `deferred`, busy reads true, a second call and `startEmpty` do nothing, and `useBudgetState.getState().openCopy()` leaves busy true and `copyError` false; (e) a rejection reads failed true, busy false, no toast, and the preview still returned; `setSelectedMonth` to another month clears failed; (f) a month change while the write is pending, then a rejection, reads failed false on the new month, and the write targeted the start month.

### 8. The preview draws Use these, Start empty and the failure line, and the screen wires them
- File: `src/modules/budget/screens/budget/components/empty_month_preview.tsx` (`EmptyMonthPreview`), `src/modules/budget/screens/budget/index.tsx` (`:61-88`, `:262`), `.claude/skills/emulator-verify/features/budget.md`
- Change: props become `{ preview: EmptyMonthPreviewVM; copyBusy: boolean; copyFailed: boolean; onUseThese: () => void; onStartEmpty: () => void }`. Under the `ListCard`, a centred block with `Spacing.md` top and side padding (A2 `padding:16px 16px 0`) holds: a full-width `Button variant="primary" flat` with `label` and `accessibilityLabel` `preview.useTheseLabel`, `isLoading={copyBusy}`, `isDisabled={copyBusy}`, `testID="empty-month-use-these"`; then `EmptyStateLink` with `Strings.budgetEmptyMonthStartEmpty`, `isDisabled={copyBusy}`, `testID="empty-month-start-empty"`; then, when `copyFailed`, a full-width `StatusTrack testID="empty-month-copy-status" message={Strings.budgetCopyError}`. `index.tsx` destructures `copyPreviewBudgets` and `startEmpty` and passes `copyBusy={state.previewCopyBusy}`, `copyFailed={state.previewCopyFailed}`, `onUseThese={() => { void copyPreviewBudgets(); }}` and `onStartEmpty={startEmpty}`. After Start empty, `state.emptyMonthPreview` is `undefined` and `:263-266` draws the budget `EmptyState`. In `budget.md`, append the eight `new` rows of § Screens with their reads. Busy and month-changed use the source force `await new Promise((resolve) => setTimeout(resolve, 10000));` as the first line of the store's `copyBudgetsToMonth`; the failed rows use `throw new Error('forced')` there; each force is reverted after. The `copy busy` row also reads, during the force, `Copy budgets` (`Strings.budgetCopyBudgetsA11y`) opening the sheet with no `budget-copy-status`; after `Cancel`, `empty-month-use-these` still reads busy and both preview actions `enabled=false` until the write ends. The `copy failed` row also reads, after the preview's failure, `Copy budgets` opening the sheet with no `budget-copy-status`; then, after `Cancel` and a step a month away and back that clears the preview's line, `Copy budgets`, `Select all` and `Apply` fail the sheet, and after `Cancel` the preview shows no `empty-month-copy-status`. Rewrite `empty-month preview` (`:115`): no `fab-button` on `Budgets` while the preview shows, the two actions under the card, and a budget saved after Start empty ends the preview. Extend `empty-month preview, large font` (`:116`) to the two actions, each whole or ending in a whole `…`, each with a touch area at least 44 dp high.
- Test: `none` · the `isLoading`/`isDisabled` and press bindings are render-only, and `budget_screen.test.tsx` takes no new case under MA-352's "the screen and its tests do not change"; the `copy busy`, `copy failed`, `Use these` and `Start empty` rows read them.

## Screens
- `emulator-verify/features/budget.md`: empty-month preview, copy busy (new, step 8)
- `emulator-verify/features/budget.md`: empty-month preview, copy failed (new, step 8)
- `emulator-verify/features/budget.md`: empty-month preview, Use these (new, step 8)
- `emulator-verify/features/budget.md`: empty-month preview, month changed while copying (new, step 8)
- `emulator-verify/features/budget.md`: empty-month preview, copy failed then another month (new, step 8)
- `emulator-verify/features/budget.md`: empty-month preview, large font (step 8 extends it)
- `emulator-verify/features/budget.md`: empty-month preview, Start empty (new, step 8)
- `emulator-verify/features/budget.md`: empty-month preview, Start empty then another month (new, step 8)
- `emulator-verify/features/budget.md`: empty-month preview, Start empty across a segment switch and a detail screen (new, step 8)
- `emulator-verify/features/budget.md`: empty-month preview (step 8 rewrites it)
- `emulator-verify/features/budget.md`: FAB across segment switches, Budgets to Plans to 50/30/20 and back
- `emulator-verify/features/transactions.md`: filtered empty clear link, large font
- `emulator-verify/features/commitments.md`: filtered empty clear link, large font
- `emulator-verify/features/accounts_list.md`: filtered empty clear link, large font
- `emulator-verify/features/budget.md`: no results
- `emulator-verify/features/budget.md`: lens tabs, large font (step 2 rewrites it)
- `emulator-verify/features/transactions.md`: status rail, large font
- `emulator-verify/features/commitments.md`: status rail, large font
- `emulator-verify/features/accounts_list.md`: type rail, large font
- `emulator-verify/features/transactions.md`: empty month (regression read for step 5: its `tapxy` 3 dp below the bottom bound of the `Back to this month` pressable, `transactions.md:87`, proves the slop `EmptyStateLink` carries)

## Non-goals
- Out of scope per the ticket: the preview card and the + button's menu (MA-301), the copy sheet and its wording (MA-297), the + button resolver and the tab's state switch (MA-300, `tabs.helpers.ts` unchanged), the add budget sheet, chip and search behaviour, the Filters sheet (MA-353, MA-354), the rest of `useBudget` (audit M6), and the `openFilter`/`activeFilterCount` stubs, which stay in `useBudget`.
- The repository copy write (`buildBudgetCopyWrites`, `copyRowsInExclusiveTransaction`): what it replaces or keeps stays as it is (trigger 7).
- Persisting Start empty, or clearing it on a lens switch.
- Disabling the copy sheet's Apply while Use these runs.
- `tabs.tsx`, `SegmentedTabs` and their direct mounts (`FormTypeTabs`, the repeats sheet, `AmountRangeFilterContent`, `CurrencySelector`, category settings): unchanged.
- A new busy string: the button uses `Button`'s default `Strings.loading`.

## Untested inputs
- Font scale 2.0 on the lens rail and the measured track width: step 2, emulator only.
- The preview buttons' busy and disabled look and their press bindings: step 8, emulator only.
- A copy sheet Apply while Use these runs, two writes in turn: step 7.
- The toast's position over the + button after a copy: step 7, emulator only.

## Verification
- Per commit: `npm run format:check && npm run lint && npm run typecheck && npm test -- --ci`
- Once, before hand-off: `npm run ci:local`.

## Risks
- Several existing budget suites take mock and fixture additions in steps 6 and 7 with no assertion changes. That is how this plan reads "the existing budget suites pass unchanged", which MA-352 wrote before the folds added state that `useBudget` reads.
- `budget.md · lens tabs, large font`: the first frame draws the scaled width until `onLayout` reports the track, and `50/30/20` at about 124 dp may end in `…` rather than whole.
- `segment_filter.test.tsx` may query the root node that the wrapper `View` now owns.
- `budget.md · empty-month preview, copy busy`: the muted token on the disabled link must read as disabled beside HeroUI's disabled button.
- `budget.md · empty-month preview, month changed while copying`: the reload follows `latestRequestedMonth`, so any load started elsewhere during the write (the category detail shares the store's `load`) decides which month publishes.
- `budget.md · empty-month preview, Use these`: the toast clears the + button only if the flag effect has flipped before the toast lays out.
- The count sits 13 lines under the gate at × 1.10. A re-indented `SegmentedTabs` element (+19), a destructured `useEmptyMonthPreview` call (+7), or an exported view type (+8) puts the PR over it.
- `budget.md · empty-month preview, large font`: `Start empty`'s box is 35.1 dp high at 1.0 (probe-1), so its 44 dp floor rests on the `resolveEmptyStateLinkHitSlop` that step 5 moves into `EmptyStateLink`, and `mqa bounds` does not read slop.
- REBUILD: package-lock.json package.json
- not probed: budget.md · empty-month preview, Start empty
- not probed: budget.md · empty-month preview, Start empty then another month
- not probed: budget.md · empty-month preview
- not probed: transactions.md · filtered empty clear link, large font
- not probed: commitments.md · filtered empty clear link, large font
- not probed: accounts_list.md · filtered empty clear link, large font
- not probed: budget.md · lens tabs, large font
- not probed: transactions.md · status rail, large font
- not probed: commitments.md · status rail, large font
- not probed: accounts_list.md · type rail, large font
- not probed: budget.md · empty-month preview, month changed while copying
- not probed: budget.md · empty-month preview, Use these

## Self-assessment
Step 2 is the least certain. The fit rule depends on a measured track width, which the rail does not have on its first frame, and on the claim that only the three-tab budget rail fits at scale 1. That claim holds for the 411 dp emulator figures in the features files; on a wider device the transactions rail could fit at scale 1 too, so it would shrink at 2.0 instead of scrolling. Whether `50/30/20` reads whole at the fitted width can only be read on the device.

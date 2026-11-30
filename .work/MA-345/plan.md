# MA-345 — Category detail: Remove budget and the Remove dialog
base: 78e0a6eee1407b0fed8d96f04f5f558d81087a33 · verify: emulator · flags: money path, user copy · expected diff: ~252 lines

## Steps
### 1. The Remove copy exists and the failure line takes the house pattern
- File: `src/constants/strings.ts` (`// Swipe actions: shared labels` and `// Budget: swipe delete confirm`, `:1580-1592`)
- Change: add `swipeRemove: 'Remove'`; `budgetRemoveConfirmTitle: (name: string) => string` (`Remove the ${name} budget?`, name never deduplicated); `budgetRemoveConfirmBusy: 'Removing…'`; `budgetRemoveBodyLimitDrops: (categoryPossessive: string, month: string, before: string, afterWithCode: string) => string`; `budgetRemoveBodySpendingStays: (spentWithCode: string, category: string) => string`; `budgetRemoveBodyNoBudgetAfter: (category: string, month: string) => string`; `budgetRemoveBodySpendingUnbudgeted: (spentWithCode: string) => string`; `budgetRemoveBodyNoTransactionDeleted: 'No transaction is deleted.'`; `budgetRemovedToast: 'Budget removed'`; texts verbatim from the ticket's Copy, every argument required and non-null. `budgetDeleteError` becomes `"Couldn't remove this budget. Nothing was changed."`. `budgetDeleteConfirmTitle` stays until step 3.
- Test: `first` · `__tests__/screens/accounts/account_failure_copy.strings.test.ts`: drop `'budgetDeleteError'` from `UNREDESIGNED_OLD_VOICE_KEYS` (`:32`); its `exempts %s only while it still reads in the old voice` case fails on the new copy otherwise, and the no-old-voice case then covers the key.

### 2. A pure helper builds the Remove dialog's target from the store's rows
- File: `src/modules/budget/screens/budget/category_detail/remove_budget_dialog.helpers.ts` (new)
- Change: export `possessiveOf(name: string): string`, `name + "'"` when `name` ends in `s` (case-insensitive), else `name + "'s"`. Export `interface RemoveBudgetTarget { budgetId: string; budgetName: string; body: string; lastInMonth: boolean }`, none optional, none nullable. Export `buildRemoveBudgetTarget(input: { category: Category; budgets: Budget[]; spendByBudgetId: Record<string, number>; month: string; budgetId: string }): RemoveBudgetTarget | undefined`, every field required and non-null, `month` as `YYYY-MM`. It returns `undefined` when `budgetId` is not among `getBudgetsForCategoryMonth(budgets, category.id, month)` (`budget.helpers.ts:86`). Limit before is `resolveLimitForMonth(budgets, category.id, month)`; limit after is `resolveLimitForMonth` over `budgets` without `budgetId` (`budget.helpers.ts:103`), and `null` there sets `lastInMonth: true`. Spending is `spendByBudgetId[budgetId] ?? 0`, the figure `buildCategoryBudgetRows` reads (`budget.helpers.ts:180`); the spending sentence stays only when `snapToZero(spent) > 0` (`src/utils/money.ts:45`, the shared gate of `docs/adr/2026-10-04-half-cent-zero-and-cent-ties.md` §1), with no constant of its own. `body` joins with one space: last budget, `budgetRemoveBodyNoBudgetAfter(category.name, fullMonthName(month))`, the unbudgeted sentence, the no-delete sentence; otherwise `budgetRemoveBodyLimitDrops(possessiveOf(category.name), fullMonthName(month), formatAmount(before), formatCurrencyAmount(after, Currency.EGP))`, the stays sentence with `category.name`, the no-delete sentence. Spending prints through `formatCurrencyAmount(spent, Currency.EGP)`.
- Test: `first` · `__tests__/screens/budget/remove_budget_dialog.helpers.test.ts` (new): other budgets left gives the three sentences composed from the `Strings` calls with `formatAmount(3000)`, `formatCurrencyAmount(1000, EGP)` and `formatCurrencyAmount(900, EGP)`, `lastInMonth` false; a category named `Bills` with other budgets left gives a first sentence built with the literal `"Bills'"` as the possessive argument, not with `possessiveOf`; a sole month row gives the last-budget body, `lastInMonth` true; spending `0`, `-50` and `0.004` drop the spending sentence in both bodies and `0.005` keeps it; another month's row and another category's row in the month leave the limit figures unchanged; an id outside the category's month rows returns `undefined`; `possessiveOf('Shopping')` is `"Shopping's"`, `possessiveOf('Bills')` and `possessiveOf('BILLS')` end in a bare `'`.

### 3. The budget Remove confirm is the shared dialog with the trash icon, and the old sheet is gone
- File: `src/modules/budget/screens/budget/components/budget_delete_confirm_sheet.tsx`, `src/components/ui/confirm_sheet.tsx` (deleted), `src/constants/strings.ts`, `.claude/skills/emulator-verify/features/budget.md`
- Change: `BudgetDeleteConfirmSheet` keeps its six props in order and types (`isOpen: boolean`, `categoryName: string`, `busy: boolean`, `errorMessage?: string`, `onCancel`, `onConfirm`) and adds `body?: string`, optional, never `null`. It renders `ConfirmDialog` (`confirm_dialog.tsx:51`) with `trashIcon`, `destructive`, title `Strings.budgetRemoveConfirmTitle(categoryName)`, body `body ?? Strings.budgetDeleteConfirmBody(categoryName)` (today's body, the tab's), `confirmLoadingLabel={Strings.budgetRemoveConfirmBusy}`, today's confirm and cancel labels; the shape of `spending_plan_delete_confirm_sheet.tsx:24-37`. Delete `confirm_sheet.tsx` (its one importer is this file, `git grep ConfirmSheet` returns only these) and `Strings.budgetDeleteConfirmTitle`. The tab's mount at `src/modules/budget/screens/budget/index.tsx:279-288` stays as it is. `budget.md` gains the `remove from the tab's row menu` state: a budget row's menu `Delete` on the tab, then `Cancel`, then `Remove`, then once under each step 6 force: trash icon, the new title and today's body, `Removing…` under the never-settling busy force, the new failure line under the failure force.
- Test: `none` · the sheet maps props to `ConfirmDialog` with no logic; `__tests__/screens/budget/budget_screen.test.tsx:315` mocks it, and a new `.tsx` suite is forbidden. The emulator state above covers it.

### 4. The category detail's UI state holds one Remove slot
- File: `src/modules/budget/screens/budget/category_detail/category_detail.state.ts`
- Change: add `removeOpen: boolean`, `removeTarget: RemoveBudgetTarget | undefined`, `removeBusy: boolean`, `removeFailed: boolean` to the shape and `initialState()` (`false`, `undefined`, `false`, `false`). Actions: `openRemove(target: RemoveBudgetTarget): void`, a no-op while `removeBusy`, else sets the target, `removeOpen: true`, `removeFailed: false`; `cancelRemove(): void`, a no-op while `removeBusy`, else `removeOpen: false`, `removeFailed: false`; `beginRemove(): void` sets `removeBusy: true`, `removeFailed: false`; `failRemove(): void` sets `removeBusy: false`, `removeFailed: true`; `succeedRemove(): void` sets `removeBusy: false`, `removeOpen: false`. No close clears `removeTarget`, so the dialog keeps its title and body through its close animation. `reset()` stays `set(initialState())`. One slot, not keyed: no category detail stacks on another (ticket Rules, invariant 9).
- Test: `first` · `__tests__/screens/budget/category_detail_state.test.ts` (new): open sets the target and clears a failure; cancel while busy keeps the dialog open; begin, fail and succeed move the flags as stated; succeed and cancel keep the target; open while busy keeps the first target; reset returns every field to its initial value.

### 5. The category detail hook opens, cancels and confirms a Remove
- File: `src/modules/budget/screens/budget/category_detail/category_detail.hook.ts` (`useCategoryDetail`, `:62`)
- Change: return `openRemoveBudget(budgetId: string): void`, which builds `buildRemoveBudgetTarget({ category, budgets: budgetRows, spendByBudgetId, month, budgetId })` and calls `openRemove` with it, a no-op while `hasLoaded` is false, `category` is `undefined` or the builder returns `undefined`; `cancelRemoveBudget(): void` calls `cancelRemove`; `confirmRemoveBudget(): Promise<void>`, never rejecting. It returns when the slot is closed, busy or has no target, else `beginRemove()`, then `await useBudgetStore.getState().removeBudget(target.budgetId, month)` with the detail's month (`budget.store.ts:281`, which reloads that month). On a throw it logs and calls `failRemove()`. On success it returns without navigating or toasting when `removeBusy` is no longer true (the slot was reset at unmount); otherwise `succeedRemove()`, then `router.dismissTo('/budget')` when `target.lastInMonth` (as `spending_plan_detail.hook.ts:203`), then `toast.show({ label: Strings.budgetRemovedToast, variant: 'success' })` from `useToast` (`src/components/ui/toast.tsx`). Add `state.removeDialog: { isOpen: boolean; budgetName: string; body: string | undefined; busy: boolean; errorMessage: string | undefined }`: `budgetName` is `''` and `body` is `undefined` with no target, `errorMessage` is `Strings.budgetDeleteError` while `removeFailed`. The unmount effect at `:132` also calls `useCategoryDetailState.getState().reset()`.
- Test: `first` · `__tests__/screens/budget/category_detail_hook.test.ts`: add `dismissTo` to the `expo-router` mock (`:53-59`), a `@/components/ui/toast` mock as in `spending_plan_detail_hook.test.ts:40-41`, and `useCategoryDetailState.getState().reset()` in `afterEach`. Cases: open on `b_groceries` gives the helper's target body and the budget's name; an unknown id leaves the dialog closed; cancel closes it and calls no write; confirm with a second month row calls `removeBudget('b_groceries', MONTH)` once, closes the dialog, shows one toast and does not navigate; confirm on the sole row also calls `dismissTo('/budget')`; a `deferred` write holds `busy`, a second confirm adds no write and cancel leaves it open; a rejected write keeps it open with `Strings.budgetDeleteError`, no toast and no navigation; a write that settles after unmount neither navigates nor toasts; a later open clears the failure.

### 6. A swiped budget row shows Remove, and the detail mounts the dialog
- File: `src/modules/budget/screens/budget/category_detail/category_detail.helpers.ts` (`buildCategoryBudgetRowActions`, `:316`), `src/modules/budget/screens/budget/category_detail/components/category_budgets_card.tsx`, `src/modules/budget/screens/budget/category_detail/index.tsx`, `.claude/skills/emulator-verify/features/budget_category_detail.md`
- Change: `buildCategoryBudgetRowActions(budgetId: string, onEdit: (budgetId: string) => void, onRemove: (budgetId: string) => void): SwipeAction[]`, all required, returns Edit as today, then `{ key: 'remove', label: Strings.swipeRemove, icon: 'trash-can-outline', variant: 'destructive', onPress: () => onRemove(budgetId) }` (frame B2 Swipe draws the danger tile with the trash glyph). `CategoryBudgetsCardProps` adds required `onRemoveBudget: (budgetId: string) => void`, passed through; the Unassigned row stays unswipeable. `index.tsx` passes `openRemoveBudget` to the card and mounts `BudgetDeleteConfirmSheet` beside `SetBudgetSheet` (`:93`), outside the view-state branch, from `state.removeDialog` with `body`, `onCancel={cancelRemoveBudget}` and `onConfirm` calling `confirmRemoveBudget`. `budget_category_detail.md`: rewrite `budget row swiped, B2` (`:57`) to Edit and Remove, and add the ten states the Screens list marks step 6; busy is a never-settling promise before `repo.removeBudget` in `removeBudget` (`budget.store.ts:281`) and failed a throw there, each reverted with `git status` clean.
- Test: `first` · `__tests__/screens/budget/category_detail.helpers.test.ts` (`buildCategoryBudgetRowActions (MA-344)`, `:1104`): two actions, Edit then the destructive Remove with `trash-can-outline`, each press handing the id once to its own handler and never the other's. The card and screen wiring: `none`, no category detail render suite exists and a new `.tsx` is forbidden; the emulator states cover it.

### 7. A swipe tile's label stays whole at font scale 2.0
- File: `src/components/ui/swipeable_row.tsx` (`SwipeTiles`, `:77-113`), `.claude/skills/emulator-verify/features/transactions.md`
- Change: the tile label reads `fontScale` from `useWindowDimensions` and takes `resolveFitLineTextProps(Type.micro, fontScale)` (`text_scale.geometry.ts:161`): one line, `allowFontScaling={false}`, shrinking above 1.0 to a floor at its 1.0 size, its `fontFamily` and colour kept, `textAlign: 'center'`, with an explicit `width: ACTION_TILE_WIDTH - Spacing.xxs * 2` on the label; without that width the label does not shrink at 2.0 and `Remove` breaks to "Remov" (probe, Pixel_2_API_34: 75.4 dp box in a 75.4 dp tile; with it, `Edit` 68.6 dp and `Remove` 68.2 dp, whole). `transactions.md` gains `swipe tiles, large font`: the `Font scale` force (README) at 2.0, a row swiped open, `Edit` and `Delete` whole on a crop.
- Test: `none` · render-only; `__tests__/components/ui/text_scale.geometry.test.ts` covers the fit props, and the Transactions, Commitments and category detail states at 2.0 cover the tile.

### 8. The decision record states what a Remove deletes, and a query test backs it
- File: `docs/adr/2026-11-30-category-detail-budget-remove.md` (new)
- Change: the ADR in the shape of `docs/adr/2026-11-28-plan-remove-from-detail.md`: one `DELETE` through `deleteBudgetRow` (`budgets.ts:81-83`), linked transactions unlinked by `ON DELETE SET NULL` (`015_add_budget_id_to_transactions.ts:5`) under `PRAGMA foreign_keys = ON`, so "Nothing was changed." holds on a failure; no undo; the reload reads the detail's month; the limit after is `resolveLimitForMonth` over the remaining rows, as the hero reads it, formatted by `formatAmount` and `formatCurrencyAmount`; the spending sentence drops below half a cent.
- Test: `first` · `__tests__/budgets.query.test.ts`: `deleteBudgetRow` on one of two budgets in a category month removes that row alone; the transaction linked to it remains with `budget_id` null, and the one linked to the sibling keeps its link.

## Screens
- `budget_category_detail.md` · budget row swiped, B2 · B2 `MixB2Swipe` · step 6 rewrites the MA-344 row to Edit and Remove
- `budget_category_detail.md` · budget row swiped, large font · no frame · step 6
- `budget_category_detail.md` · remove dialog, other budgets left · B2 `MixB2Dialog`, its body overruled by the Approved copy · step 6
- `budget_category_detail.md` · remove dialog, last budget · S07 `MixS07DetailOver`'s single budget · step 6
- `budget_category_detail.md` · remove dialog, no spending · S25 `MixS25DialogNoSpend` · step 6
- `budget_category_detail.md` · remove busy, S12 · S12 `MixS12RemoveBusy` · step 6
- `budget_category_detail.md` · remove failed, S13 · S13 `MixS13RemoveFailed` · step 6
- `budget_category_detail.md` · remove dialog, large font · no frame · step 6
- `budget_category_detail.md` · after a remove, toast · no frame · step 6
- `budget_category_detail.md` · last budget removed, back on the tab · no frame · step 6
- `budget_category_detail.md` · spending card after a budget remove · no frame · step 6
- `budget.md` · remove from the tab's row menu · no frame · step 3
- `transactions.md` · swipe tiles, large font · no frame · step 7
- `commitments.md` · swipe tiles and toasts, large font

## Decision record
- `docs/adr/2026-11-30-category-detail-budget-remove.md`: a Remove from the category detail deletes one budget row, unlinks its transactions, reloads the detail's month and states the limit through the hero's resolver; step 8 adds the file.

## Non-goals
- Add budget and swipe Edit (MA-344); the Budgets card rows and header count (MA-328).
- The tab's mount and `useConfirmAction` at `src/modules/budget/screens/budget/index.tsx:77-84, 279-288`: unchanged, no toast added to the tab's Delete; MA-299 removes it.
- Any change to `removeBudget`, `BudgetRepository.removeBudget`, `deleteBudgetRow` or the schema (critical trigger 7).
- An undo action on the toast; a Remove on the Unassigned row; a change to `ConfirmDialog` itself.

## Untested inputs
- A budget name ending in "budget" in the title, step 3: `remove dialog, other budgets left` on the emulator.
- The Remove tile → `openRemoveBudget` binding and the dialog mount, step 6: emulator states.
- The label fit at 2.0 on Transactions, Commitments and the category detail, step 7: emulator states.
- `body` absent (the tab's mount) gives today's body under the trash icon and the new title, step 3: `budget.md` · remove from the tab's row menu.
- Dismissal while busy (back, overlay), step 3: `ConfirmDialog`'s guard, covered by `__tests__/components/ui/confirm_dialog.helpers.test.ts`.
- A local day change that moves the detail's month while the dialog is open, step 5: the target keeps the opened month's copy and the remove reloads the shown month.

## Verification
- Per commit: `npm run format:check && npm run lint && npm run typecheck && npm test -- --ci`
- Once, before hand-off: `npm run ci:local`.

## Risks
- `budget_category_detail.md` · after a remove, toast: `removeBudget` publishes the reloaded rows before `succeedRemove`, so the dialog holds its title and body through the close only because `removeTarget` outlives `removeOpen`.
- `transactions.md` · swipe tiles, large font: a linear JS scale draws `Edit` and `Delete` larger at 2.0 than Android 14's sub-linear OS scale did.
- `commitments.md` · swipe tiles and toasts, large font: the same change in size for `Pay` and `Skip`.
- `budget.md` · remove from the tab's row menu: the tab passes `pendingDelete?.name ?? ''`, so its title reads "Remove the  budget?" during the close animation; the tab's mount is outside this ticket.
- The last-budget return relies on `router.dismissTo('/budget')` from `(tabs)/budget/[id]`, as plan detail returns from `(tabs)/budget/plans/[id]`.
- not probed: `budget_category_detail.md` · remove dialog, last budget
- not probed: `budget_category_detail.md` · remove dialog, no spending
- not probed: `budget_category_detail.md` · remove busy, S12
- not probed: `budget_category_detail.md` · remove failed, S13
- not probed: `budget_category_detail.md` · remove dialog, large font
- not probed: `budget.md` · remove from the tab's row menu
- not probed: `transactions.md` · swipe tiles, large font
- not probed: `commitments.md` · swipe tiles and toasts, large font
- not probed: `budget_category_detail.md` · after a remove, toast

## Self-assessment
Step 5 is the step I am least sure of. It detects an unmount mid-write by reading `removeBusy` after the unmount `reset()`. That holds only while one category detail is mounted at a time, which the ticket's Rules assert. A second mount, or a reset from anywhere else, would let a late success navigate or toast. A keyed slot like plan detail's (`spending_plan_detail.state.ts`) would remove that dependency, at about 20 more lines.

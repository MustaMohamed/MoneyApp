# MA-335 — Plan detail: Remove
base: 677e1ca75c3cd7cc42dbe42a618774acc29f663f · verify: emulator · flags: money path · expected diff: ~163 lines

## Steps
### 1. The plan Remove copy reads in the house voice
- File: `src/constants/strings.ts` (`budgetPlanDeleteError`, `:676`)
- Change: `budgetPlanDeleteError` becomes `Couldn't remove this plan. Nothing was changed.`; add `budgetPlanDeleteConfirmBusy: 'Removing…'` beside `budgetPlanDeleteConfirmCancel` (`:675`) and `budgetPlanRemovedToast: (name: string) => \`${name} removed\`` (pattern: `commitmentsStoppedToast`, `:1335`); add the foot's own key `budgetPlansDetailRemove: 'Remove'` beside `budgetPlansDetailEditAccessibility` (`:759`), kept apart from the dialog's confirm key as `commitmentsDetailStop` is from `commitmentsStopConfirmConfirm` (`:1331`, `:1334`). Title, body, confirm and cancel keys stay as they are.
- Test: `first` · `__tests__/screens/accounts/account_failure_copy.strings.test.ts`: drop `'budgetPlanDeleteError'` from `UNREDESIGNED_OLD_VOICE_KEYS` (`:32`). Its "exempts only while old voice" case fails once the copy changes, and with the key out of the list the "no failure string on a redesigned module" case covers it.

### 2. The plan Remove confirm is the shared dialog with the trash icon
- File: `src/modules/budget/screens/budget/components/spending_plan_delete_confirm_sheet.tsx` (`SpendingPlanDeleteConfirmSheet`)
- Change: render `ConfirmDialog` (`src/components/ui/confirm_dialog.tsx`) in place of `ConfirmSheet`: `visible={isOpen}`, `busy`, `destructive`, `trashIcon`, `confirmLoadingLabel={Strings.budgetPlanDeleteConfirmBusy}`, `errorMessage`, and the same title, body, confirm and cancel strings, `onConfirm`, `onCancel`. Pattern: `StopConfirmDialog` (`src/modules/commitments/screens/commitments/components/stop_confirm_dialog.tsx:29-42`). The export name and the six props keep their names, types and optionality (`isOpen: boolean`, `planName: string`, `busy: boolean`, `errorMessage?: string`, `onCancel: () => void`, `onConfirm: () => void`), so the tab's mount at `src/modules/budget/screens/budget/index.tsx:288-297` compiles untouched. `ConfirmDialog` already refuses a dismiss while `busy` (`shouldDismissOnOpenChange`, `isCloseOnPress={!busy}`) and disables both buttons. Then run `grep -rlw ConfirmSheet src`, again after any rebase onto main: when it names only `src/components/ui/confirm_sheet.tsx` (MA-294 merged first), delete that file in this step.
- Test: `none` · a render of the dialog would be a new `.tsx` suite, which `.claude/rules/tests.md` forbids; `__tests__/screens/budget/budget_screen.test.tsx:318` mocks this component by its six props, which stay. The emulator rows in step 6 cover it.

### 3. Plan detail's view state holds the Remove dialog's open, busy and failed flags per owner
- File: `src/modules/budget/screens/budget/spending_plan_detail/spending_plan_detail.state.ts`
- Change: `SpendingPlanDetailUiEntry` gains `removeOpen: boolean`, `removeBusy: boolean`, `removeFailed: boolean`, all required and never `null`, `false` in `INITIAL_UI_ENTRY`. New actions, each `(owner: string) => void`, each a no-op that creates no entry when `owner` has none: `openRemove` (open true, failed false), `cancelRemove` (open false, failed false; a no-op while `removeBusy`), `beginRemove` (busy true, failed false), `failRemove` (busy false, failed true, open stays true), `succeedRemove` (busy false, open false). `beginLoad` keeps the three flags when the owner's entry already holds `planId` and starts them `false` otherwise, so a focus or `useLocalDayChange` reload (`spending_plan_detail.hook.ts:97`) leaves an open, busy or failed dialog as it was; prior art for keeping the entry: `src/modules/commitments/screens/commitments/detail/detail.state.ts:73`. `settleEntry` already spreads the entry, so `resolve` and `failLoad` keep the flags.
- Test: `first` · `__tests__/screens/budget/spending_plan_detail_state.test.ts`: the five existing `toEqual` entries gain the three `false` flags; new cases: open, begin, fail leaves the entry open and failed, not busy; cancel while busy changes nothing; succeed closes it; a `beginLoad` for the same plan with the dialog open and failed keeps both; a `beginLoad` for another plan clears them; two owners' flags stay apart; each action on a released owner leaves `entries` as `{}`.

### 4. Plan detail's hook removes the plan, then lands on the Plans tab with the toast
- File: `src/modules/budget/screens/budget/spending_plan_detail/spending_plan_detail.hook.ts` (`useSpendingPlanDetail`)
- Change: read the three flags in the existing `useShallow` selector (`:49-51`); add `const { toast } = useToast()` (`src/components/ui/toast.tsx:159`). Return `state.removeDialog: { isOpen: boolean; busy: boolean; errorMessage: string | undefined }`, each key required, `errorMessage` `Strings.budgetPlanDeleteError` when `removeFailed` and `undefined` otherwise. New flat actions: `openRemove(): void`, a no-op while `plan` is `undefined`; `cancelRemove(): void`; `confirmRemove(): Promise<void>`, which never rejects. `confirmRemove` returns at once when `plan` is `undefined` or `useSpendingPlanDetailState.getState().entries[owner]?.removeBusy` is `true` (read off the store, as `commitment_stop.hook.ts:26` does); captures `plan.id` and `plan.name`; `beginRemove(owner)`; awaits `useBudgetStore.getState().removeSpendingPlan(id, useBudgetState.getState().selectedMonth)` (`src/modules/budget/store/budget.store.ts:289-293`), so the tab's selected month reloads; on a throw, `console.error` and `failRemove(owner)` and return; if `owner` is no longer in the state's entries, return, since the write stands and another screen may be on top; else `succeedRemove(owner)`, `router.dismissTo('/budget')` (prior art `src/modules/commitments/screens/commitments/detail/detail.hook.ts:329`), then `toast.show({ label: Strings.budgetPlanRemovedToast(name), variant: 'success' })`. The toast's clearance above the FAB comes from `holdToastClearance` in `src/modules/navigation/screens/tabs/tabs.hook.ts:35`; this step adds none. Invariant 11's day read at `:61` stays where it is.
- Test: `first` · `__tests__/screens/budget/spending_plan_detail_hook.test.ts`: the `expo-router` mock gains `dismissTo`; mock `@/components/ui/toast` (as `__tests__/screens/commitments_detail.hook.test.ts:83` does) and `@/modules/budget/store/budget.store` (a `removeSpendingPlan` mock); the `useBudgetState` mock gains `selectedMonth: '2026-07'`. Cases: `openRemove` then `cancelRemove` leaves the dialog closed and calls no write; `confirmRemove` calls `removeSpendingPlan('plan_trip', '2026-07')`, then `dismissTo('/budget')` and one toast whose label equals `Strings.budgetPlanRemovedToast('Alex weekend')`; while a deferred write is pending, `busy` is `true` and a second `confirmRemove` adds no write; a rejected write leaves `isOpen` `true`, `busy` `false`, `errorMessage` equal to `Strings.budgetPlanDeleteError`, with no navigation and no toast; a later `openRemove` clears the error; a day-change reload (`mockOnDayChange`) during a pending write keeps the dialog open and busy; a write that settles after unmount neither navigates nor toasts.

### 5. Plan detail's foot shows Remove beside Edit, and Remove opens the dialog
- Files: `src/modules/budget/screens/budget/spending_plan_detail/components/spending_plan_detail_actions.tsx` (`SpendingPlanDetailActions`); `src/modules/budget/screens/budget/spending_plan_detail/index.tsx`
- Change: trigger 7, the Remove write: the run stops for the user before this step wires the write to the dialog. `Props` gains `onRemove: () => void`, required; the right cell (`:16-17`, the marker comment removed) holds `DetailDangerButton icon="trash-can-outline" label={Strings.budgetPlansDetailRemove}` (step 1), as `src/modules/commitments/screens/commitments/detail/components/detail_actions.tsx:19-21` does and D2 draws. `SpendingPlanDetailActions` has one consumer, `index.tsx:85`, which passes `onRemove={openRemove}` in the same step. Inside the body fragment beside `SpendingPlanSheet` (`index.tsx:88-93`), mount `SpendingPlanDeleteConfirmSheet` with `isOpen`, `busy` and `errorMessage` from `state.removeDialog`, `planName={plan.name}`, `onCancel={cancelRemove}` and `onConfirm={() => { void confirmRemove(); }}` (`confirmRemove` never rejects).
- Test: `none` · plan detail has no render suite and a new `.tsx` file is forbidden; the hook cases in step 4 hold the behaviour and the emulator rows in step 6 the binding.

### 6. The emulator files carry the Remove states
- Files: `.claude/skills/emulator-verify/features/spending_plan_detail.md`; `.claude/skills/emulator-verify/features/budget.md`
- Change: in `spending_plan_detail.md`, the intro names MA-335's Remove; the `edit from the foot and save` proof (`:28`) reads Remove in the right half, danger colour and trash glyph, in place of "stays empty until MA-305's Remove"; Outbound gains `foot Remove, confirmed` → `/budget`, the `Plans` lens, with the toast. New rows: `Remove dialog` (no frame; Remove tapped by its box inside `spending-plan-detail-actions`: the trash circle, `Remove plan?`, the body with the plan's name, `Cancel` and `Remove` each at least 44 dp, the card inside its rounded border; Cancel closes it with `mqa db` unchanged); `Remove dialog busy` (`MixS12RemoveBusy`; source force: `await new Promise((resolve) => setTimeout(resolve, 8000));` as the first line of `removeSpendingPlan` in `src/modules/budget/store/budget.store.ts`, reverted after: confirm reads `Removing…`, both buttons disabled in `mqa read`, a second tap writes nothing more, Back and an overlay tap leave it open); `Remove dialog failed` (`MixS13RemoveFailed`; source force: `throw new Error('forced');` at the same place: the dialog stays open with `Couldn't remove this plan. Nothing was changed.` centred under the body, the plan's row still in `mqa db`); `Remove dialog and foot, large font` (no frame; the `Font scale` force at 1.0 and 2.0 over the foot and the dialog at rest, busy and failed: every text whole, no text box overlapping another by more than 1 dp, Remove and both dialog buttons at least 44 dp). In `budget.md`, new rows: `plan removed toast, S21` (`MixS21ToastPlanRemoved`; Remove confirmed on plan detail: lands on the `Plans` lens without the plan's card, the toast `<name> removed` with its bottom above `fab-button`'s top in `mqa bounds`, `mqa db` with no `spending_plans` or `spending_plan_categories` row for the id; at font scale 2.0 the toast reads whole and overlaps no text box by more than 1 dp); `plan delete confirm from the Plans tab` (no frame; the card's trash, `Strings.budgetPlansRemoveA11y`: the same dialog with the trash icon, Cancel closes it, Remove takes the card off; under the step's failed force the dialog shows the new failure copy).
- Test: `none` · docs.

### 7. The decision record states what a plan Remove deletes and which month reloads
- File: `docs/adr/2026-11-28-plan-remove-from-detail.md` (new; shape of `docs/adr/2026-11-24-plan-limit-rows.md`)
- Change: one `DELETE FROM spending_plans` (`src/modules/budget/database/spending_plans.ts:74-76`) removes the plan, and `ON DELETE CASCADE` (`src/database/migrations/014_create_spending_plans.ts:16`, `foreign_keys = ON` at `src/database/client.ts:12`) removes its category limits in the same statement, so a failure writes nothing; no undo; the reload anchors on the budget tab's `selectedMonth`, not the device month; no money figure is computed and no rounding point is added; the plan's spending stays on its transactions and in the month's category figures.
- Test: `first` · `__tests__/spending_plans.query.test.ts`: beside the delete case (`:206`), a case that reads no `spending_plan_categories` row for `plan_trip` after `deleteSpendingPlan`. It passes at base and is the record's evidence.

## Screens
- `emulator-verify/features/spending_plan_detail.md`: edit from the foot and save (step 6 rewrites its proof)
- `emulator-verify/features/spending_plan_detail.md`: Remove dialog, new, no frame, step 6
- `emulator-verify/features/spending_plan_detail.md`: Remove dialog busy, new, `MixS12RemoveBusy`, step 6
- `emulator-verify/features/spending_plan_detail.md`: Remove dialog failed, new, `MixS13RemoveFailed`, step 6
- `emulator-verify/features/spending_plan_detail.md`: Remove dialog and foot, large font, new, no frame, step 6
- `emulator-verify/features/budget.md`: plan removed toast, S21, new, `MixS21ToastPlanRemoved`, step 6
- `emulator-verify/features/budget.md`: plan delete confirm from the Plans tab, new, no frame, step 6

## Decision record
- `docs/adr/2026-11-28-plan-remove-from-detail.md`: a plan Remove deletes the plan and its category limits in one statement, without undo, and reloads the tab's selected month; step 7 adds the file.

## Non-goals
- Dropping the row's trash button, the tab's `useConfirmAction` and the `SpendingPlanDeleteConfirmSheet` mount in `src/modules/budget/screens/budget/index.tsx` (MA-306); renaming the component file.
- A toast on the tab's own Remove path.
- The Spending card's cap, See all and Show less (MA-336); the hero, cards, Edit and load states (MA-304).
- Any change to `ConfirmDialog` itself (MA-289), to `budget_delete_confirm_sheet.tsx` (MA-294), or to `removeSpendingPlan` in the store or repository.
- Moving the day read at `spending_plan_detail.hook.ts:61`.
- Undo.

## Untested inputs
- The foot's Remove press and the dialog's Cancel and Remove bindings on plan detail: step 5, emulator only.
- The tab mount's props reaching the restyled dialog: step 2, `budget_screen.test.tsx` mocks the component; emulator row `plan delete confirm from the Plans tab`.
- Font scale 2.0, overlap and the 44 dp floor: steps 2 and 5, emulator only.

## Verification
- Per commit: `npm run format:check && npm run lint && npm run typecheck && npm test -- --ci`
- Once, before hand-off: the full CI parity chain from `CLAUDE.md`.

## Risks
- MA-294 merging first changes step 2: the grep then names only `confirm_sheet.tsx`, and this PR deletes it; re-run the grep after every rebase.
- `dismissTo('/budget')` lands on whatever `useBudgetState.lensTab` holds; plan detail is pushed only from the Plans lens (`budget.hook.ts:437-445`), so it reads `plans`.
- The toast fires from plan detail just before its copy unmounts; it relies on the root `AppToastProvider`, as commitments' stop toast does.
- `budget.md · plan removed toast, S21`: the toast sits above the FAB only while `shouldHideGlobalFab` lets `/budget` show it (`src/components/ui/fab_visibility.ts:7`) and the tabs layout holds its clearance.
- `spending_plan_detail.md · Remove dialog busy`: a busy shorter than the shot lets the dialog close first; the force's delay must outlast the shot.
- Trigger 7 stops the run before step 5; steps 1 to 4 must leave the branch green without the dialog wired.
- not probed: `emulator-verify/features/spending_plan_detail.md` · Remove dialog failed
- not probed: `emulator-verify/features/spending_plan_detail.md` · Remove dialog and foot, large font
- not probed: `emulator-verify/features/budget.md` · plan removed toast, S21
- not probed: `emulator-verify/features/budget.md` · plan delete confirm from the Plans tab

## Self-assessment
Step 3's `beginLoad` rule is the one I am least sure of. Keeping the flags only for the same `planId` covers a day-change reload under an open dialog. It assumes a mounted copy never changes route id while the dialog is open, which no path does today. If one did, the dialog would close and a busy write would finish without the busy flag, though `confirmRemove`'s own guard and its release check still keep it from writing twice or navigating the wrong screen.

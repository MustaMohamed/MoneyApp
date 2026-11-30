# MA-297 — Copy sheet
base: b574f7d57dc07ea53d72d44c4c4ab76c907eb74b · verify: emulator · flags: none · expected diff: ~298 lines

## Steps
### 1. MonthFilter can show the month short, opt-in
- File: `src/utils/format_date.ts` (beside `formatMonthYear`, `:66`); `src/components/ui/month_filter.hook.ts` (`MonthFilterProps` `:21-27`, `selectedLabel` `:45`)
- Change: add `formatShortMonthYear(yearMonth: string): string`. The argument is required and non-null, and the function returns `"Nov 2026"` from `MONTHS_SHORT`, which `format_date.ts:1` already imports. Add `labelFormat?: 'long' | 'short'` (optional, default `'long'`) to `MonthFilterProps`, and `useMonthFilter` uses `formatShortMonthYear` when it is `'short'`. `openPickerAccessibilityLabel` follows `selectedLabel`. With the prop absent, Transactions and Commitments (`list_rail.tsx:42`) render as they do now.
- Test: `first` · `__tests__/format_date.test.ts`: `formatShortMonthYear('2026-11')`, January and December. New `__tests__/components/ui/month_filter.hook.test.ts` (renderHook): with `labelFormat: 'short'`, `state.selectedLabel === formatShortMonthYear(month)`; with no prop it equals `formatMonthYear(month)`.

### 2. The copy strings follow the house pattern and the frames
- File: `src/constants/strings.ts` (`:826-830`); `src/modules/budget/screens/budget/components/budget_copy_sheet.tsx:240`
- Change:
  - `budgetCopyPreviewError` becomes "Couldn't load your budgets." and `budgetCopyError` becomes "Couldn't copy these budgets. Nothing was changed.".
  - `budgetCopyEmptyBody` becomes `(month: string) => \`${month} has no budgets.\``, and its one caller passes `fullMonthName(sourceMonth)` (`src/utils/year_month.ts:57`).
  - Add three functions. Every argument is required and non-null.
    - `budgetCopySelection(checked: number, total: number, source: string, target: string)` → `` `${checked} of ${total} selected · ${source} → ${target}` ``
    - `budgetCopyRowCaption(category: string, group: string)` → `` `${category} · ${group}` ``
    - `budgetCopiedToast(count: number)` → `"1 budget copied"` at 1, `` `${count} budgets copied` `` otherwise.
  - Add `budgetCopyActionSeparator: ' · '`, the separator between Select all and Clear, as `listHeroCaptionSeparator` (`strings.ts:1491`) keeps one (`.claude/rules/ui.md` § Strings).
- Test: `first` · `__tests__/screens/accounts/account_failure_copy.strings.test.ts`: remove `budgetCopyPreviewError` and `budgetCopyError` from `UNREDESIGNED_OLD_VOICE_KEYS` (`:32-33`). That puts them under the no-old-voice case, and it also drops the `exempts %s only while it still reads in the old voice` case, which would fail on the new text.

### 3. Copy rows carry the category's own group
- File: `src/modules/budget/screens/budget/budget.helpers.ts` (`BudgetCopyRowVM` `:60-69`, `buildBudgetCopyRows` `:384-425`); `src/modules/budget/screens/budget/budget.hook.ts` (`budgetableCategories` `:288-291`, `copyRows` `:306-315`)
- Change:
  - `BudgetCopyRowVM` gains `group: BudgetGroup | undefined`. The key is required, and its value is undefined when the category is not grouped.
  - `buildBudgetCopyRows` takes a new required input, `groupByCategoryId: BudgetMonthGroupMap` (`budget.entity.ts:28`), after `targetMonth`, and sets `group: groupByCategoryId[category.id]`.
  - The `will-replace` match moves from `toLowerCase()` (`:408`) to `sameBudgetName` (`src/modules/budget/utils/budget_name.ts:6`), the rule the write uses. This is a tag-only change: the written rows do not change.
  - In the hook, a new memo `copyGroupByCategoryId = resolveBudgetRuleGroups(budgetableCategories, EMPTY_BUDGET_GROUP_MAP, false)` (`budget_buckets.helpers.ts:181`, `EMPTY_BUDGET_GROUP_MAP` `budget.hook.ts:44`) gives each category its `categories.budget_group`, and `copyRows` passes it.
  - MA-343 later swaps this map for the source month's. `budget.helpers.ts` cannot import `budget_buckets.helpers.ts`, which imports it (`:6`).
- Test: `first`
  - `__tests__/budget.helpers.test.ts`: a row takes its category's map entry; a category missing from the map has `group` undefined; a target name that differs only by case or edge spaces reads `will-replace`. The existing calls at `:247,290,300` pass `groupByCategoryId: {}`.
  - `__tests__/screens/budget/budget_month_actions.hook.test.ts` (category fixture `budget_group` `:41`, preview matching at `:150-153`): a category seeded `BudgetGroup.Want` gives its copy row `group: BudgetGroup.Want`, and a category with `budget_group: null` gives undefined.
  - The typed `rows` fixture at `__tests__/screens/budget/budget_copy_sheet.test.tsx:107-128` gains `group` on each row, so the step's commit typechecks.
  - The `copyRows` entry at `__tests__/screens/budget/budget_screen.test.tsx:681-691`, typed through `mockUseBudget(state: Partial<BudgetScreenState>)` (`:549`), gains `group: undefined` for the same reason. The `:784` entry goes through the untyped `jest.Mock` (`:507`) and needs nothing.

### 4. Close runs through both callbacks; a successful copy shows the toast
- File: `src/modules/budget/screens/budget/budget.state.ts` (type `:47-48`, `closeCopy` `:154-161`); `src/modules/budget/screens/budget/budget.hook.ts` (`:152`, `copySelectedBudgets` `:386-409`, return `:536-537`); `src/modules/budget/screens/budget/index.tsx` (`:46-47`, `<BudgetCopySheet>` `:244-265`); `budget_copy_sheet.tsx` (props `:39-56`, `<Sheet>` `:87-95`)
- Change:
  - State:
    - `closeCopy(): void` sets only `copySheetVisible: false`.
    - New `resetCopy(): void`. It clears `copySelectedBudgetIds`, resets `copySourceMonth` to `previousYearMonth(selectedMonth)`, and sets `copyBusy` and `copyError` to false.
    - `resetCopy` does nothing while `copySheetVisible` is true, so a reopen before the close settles keeps its state.
  - The hook reads `resetCopy` the way it reads `closeCopy` (`:152`) and returns it.
  - The sheet takes a required `onCloseComplete: () => void` and passes it to `Sheet` (`src/components/ui/sheet.tsx:43`). `index.tsx` passes `resetCopy`.
  - On success, after `closeCopy()`, `copySelectedBudgets` calls `toast.show({ label: Strings.budgetCopiedToast(budgetIds.length), variant: 'success' })` from `useToast` (`src/components/ui/toast.tsx:159`), as `transaction_delete.hook.ts:74` does. The catch path shows no toast.
  - The tab's clearance (`src/modules/navigation/screens/tabs/tabs.hook.ts:35`) already holds toasts above the FAB.
- Test: `first`
  - `__tests__/budget.state.test.ts`: `closeCopy` keeps the selection and the source month; `resetCopy` clears them once the sheet is closed and does nothing while it is open. The existing close case (`:94-100`) changes to match, and `stores and resets the copy source month` (`:66-73`) asserts the reset to `2026-07` after `closeCopy()` then `resetCopy()`.
  - The `BudgetHook` value in `__tests__/screens/budget/budget_screen.test.tsx` `mockUseBudget` (`:564-592`) gains `resetCopy: jest.fn()`, so the step's commit typechecks.
  - `__tests__/screens/budget/budget_month_actions.hook.test.ts`: on success, the jest.setup toast's `show` is called once with `label: Strings.budgetCopiedToast(1)` for one id and `Strings.budgetCopiedToast(2)` for two, and those two labels differ. The committed-copy case (`:440`) also shows the toast. The failure case (`:424`) asserts `show` not called.
  - Every `<BudgetCopySheet>` render in `__tests__/screens/budget/budget_copy_sheet.test.tsx` (`:138`, `:183`, `:215`, `:241`, `:270`, `:306`) passes `onCloseComplete={jest.fn()}`, so the step's commit typechecks.

### 5. Pure presentation for a copy row and the sheet's touch geometry
- File: `src/modules/budget/screens/budget/components/budget_copy_sheet.helpers.ts`; `src/constants/theme.ts` (`Size.budgetCopyPreviewRowHeight` `:246`)
- Change: add `resolveBudgetCopyRowPresentation(row: BudgetCopyRowVM): { caption: string; tag: { label: string; fill: string; foreground: string }; tileFill: string; glyphColor: string; glyphName: string; amountCode: string }`. Every field is required and non-null.
  - `caption` is `resolveBudgetGroupRowValue(row.group)` (`set_budget_sheet.helpers.ts:54`, with the "Not grouped" fallback). When `!sameBudgetName(row.name, row.categoryName)`, it becomes `Strings.budgetCopyRowCaption(row.categoryName, <that>)`.
  - `tag.label` is `budgetCopyStatusNew` or `budgetCopyStatusWillReplace`.
  - One plain tone covers both tags: `resolveBadgeColors({ tone: Colors.dark.text2, backdrop: CoreTokens.surface, fillShare: 0.18, inkShare: 1 })` (`src/modules/accounts/constants/account_badge_color.ts:48`). That is C3 `.stag.plain`, with the share of the commitments Upcoming tag (`commitment_row.helpers.ts`, `TAG_FILL_SHARE`). No frame draws Will replace.
  - `tileFill` and `glyphColor` come from `resolveCategoryTileColors(row.color)` (`spending_plans.helpers.ts:111`, C3 `.cat-tile`, glyph at least 3:1 on the tile).
  - `glyphName` is `toIconName(row.icon, 'tag-outline')`.
  - `amountCode` is `CURRENCY_CONFIG[Currency.EGP].code`, as `spending_plans.helpers.ts:215` does. C3 and S16 draw `12,000 EGP` on every row.
  - Row geometry constants follow C3 `.bg-row.sm`, 8 + 20 + 2 + 14 + 8 = 52 dp:
    - name: `Type.bodyStrong` in a line box pinned to `lineHeightFor(Type.bodyStrong)` (20 dp), with the xs badge centred inside it at `'row'` stacking
    - caption: `Type.micro`
    - padding: vertical `Spacing.xs`, horizontal `Spacing.md` (C3 pads 16 at the side; probe 1 measured `Spacing.sm` putting the checkbox 14 dp in)
    - margin `Spacing.xxxs`, separator `Size.hairline`
  - Every export the sheet imports today (`budget_copy_sheet.tsx:29-37`) keeps its name until step 6, so this step's commit typechecks. New names are added beside them.
  - `resolveBudgetCopyPreviewRowGeometry(fontScale: number): { minHeight: number }` keeps its signature.
    - Its floor `Size.budgetCopyPreviewRowHeight` drops from `ms(54)` to `ms(48)`, so it never lifts a 52 dp row.
    - When `resolveRowStacking(fontScale) === 'stacked'` (`src/components/ui/text_scale.geometry.ts:103-105`), the tag drops under the name. The sum then adds `fontScale * lineHeightFor(STATUS_BADGE_XS_LABEL_FONT_SIZE) + 2 * STATUS_BADGE_XS_PADDING_VERTICAL` (`status_badge.tsx:31-32`) plus `Spacing.xxs`.
  - Add `BUDGET_COPY_SOURCE_HIT_SLOP` and `BUDGET_COPY_SELECTION_HIT_SLOP: TouchFloorHitSlop`, each from `touchFloorHitSlopWithin` (`theme.ts:361`) with the room its neighbours leave: half the gap toward a control, the whole gap toward text or a card.
    - With these the pill, Select all and Clear each reach 44 dp. `TouchFloorHitSlop` has the same shape as `MonthRowHitSlop` (`month_filter.geometry.ts:22`).
    - Select all and Clear measured 31.2 dp before slop, so `BUDGET_COPY_SELECTION_HIT_SLOP.top + .bottom` is at least 12.8.
- Test: `first`
  - New `__tests__/screens/budget/budget_copy_sheet.helpers.test.ts`:
    - the caption when the name equals the category, for a different name, for a case-only difference, and with `group` undefined
    - the tag label per status, and `amountCode` is `'EGP'`
    - `glyphColor` clears `NON_TEXT_MIN_CONTRAST_RATIO` on `tileFill` for a dark and a light category colour
    - each slop plus its control's height is at least `TouchSize.min`
  - `__tests__/screens/budget/budget_copy_sheet.geometry.test.ts`:
    - `resolveBudgetCopyPreviewRowGeometry(1).minHeight` equals the 52 dp sum
    - at 2 and 3 it adds the badge and gap terms to the scaled lines
    - the token-height cases at `:20-24` follow the lowered floor

### 6. The sheet draws C3, S15 and S16
- File: `src/modules/budget/screens/budget/components/budget_copy_sheet.tsx`; `budget_copy_sheet.helpers.ts`; `src/modules/budget/screens/budget/index.tsx:247` (and its now-unused `formatMonthYear` import `:28`)
- Change: the prop `targetMonthLabel` becomes `targetMonth: string` (`YYYY-MM`, required, non-null), and `index.tsx` passes `state.month`.
  - Remove `resolveBudgetCopySourceRowLayout`, `BudgetCopySourceRowLayout` and every old export the sheet no longer reads, because the target-month line goes.
  - Source block: the "Copy from" label over `MonthFilter` with `labelFormat="short"`, `showStepButtons={false}` and `rowHitSlop={BUDGET_COPY_SOURCE_HIT_SLOP}`. The pill fills the row.
  - Selection line, shown only when rows are loaded and there is no preview error:
    - the text is `Strings.budgetCopySelection(selected, rows.length, formatShortMonthYear(sourceMonth), formatShortMonthYear(targetMonth))`
    - one right-aligned group ends the line: Select all, a plain text of `Strings.budgetCopyActionSeparator` (step 2), then Clear, as C3 and S16 draw it. Only the two links press.
    - the row wraps above font scale 1, and the links take `BUDGET_COPY_SELECTION_HIT_SLOP`
  - Rows sit in one `ListCard` (`src/components/ui/list_card.tsx:17`) with hairline separators. Each row, from step 5's presentation:
    - the `Checkbox`
    - a tile of `Size.spendingPlanLimitTile`, `Radius.sm` and a `Size.iconXs` glyph, as `spending_plan_detail/components/spending_plan_detail_category_row.tsx:17,53-59` draws it
    - the name with a `StatusBadge size="xs"` tag, then the caption
    - the amount whole, never `numberOfLines`, with `amountCode` beside it on the baseline as `src/modules/budget/components/budget_limit_row_body.tsx:80-87` draws it
  - Text sizing follows `budget_limit_row_body.tsx:42-60` (`resolveRowStacking`, `resolveLoneWordLines`, `resolveUncappedLinesAboveOne`).
  - Skeleton rows go in the same card, at `resolveBudgetCopyPreviewRowGeometry`.
  - The copy error leaves the body. While `copyError`, the footer renders `StatusTrack` (`message={Strings.budgetCopyError}`, `testID="budget-copy-status"`) and `FORM_SHEET_STATUS_GAP` above Cancel and Apply, the order `form_sheet_footer.tsx:22-30` uses. `FormSheetFooter` holds one button and S16 draws two. Apply takes `flat`.
  - The `canApply`, busy, `isDismissable` and `pointerEvents` guards stay as they are, and every control stays disabled while `copyBusy`.
- Test: `after` · `__tests__/screens/budget/budget_copy_sheet.test.tsx`, an existing suite: under the Render-suite policy, the Acceptance lines name these render-to-handler bindings.
  - A row press calls `onToggleBudget(id)`, and Select all and Clear call their handlers.
  - Apply is disabled with none checked, while loading, after a preview error, and with no rows.
  - The selection line equals `Strings.budgetCopySelection(...)`, and it is absent on the empty and error states.
  - The copy error renders inside `budget-copy-status`, and `onCloseComplete` reaches `Sheet`.
  - The source pill's text equals `formatShortMonthYear(sourceMonth)`, which proves the sheet passes `labelFormat="short"`.
  - The empty case (`:239-263`) also finds `Strings.budgetCopyEmptyBody(fullMonthName(sourceMonth))`, a call against a call and not a mirror (`.claude/rules/tests.md`), so passing the target month fails it.
  - With `copyBusy`, each row, Select all, Clear and Cancel are disabled and Apply is loading. The suite's `Button` mock (`:13-30`) drops `isLoading` today, so it forwards it, for example as `accessibilityState={{ busy: isLoading }}`.
  - Skeleton and loaded rows share `resolveBudgetCopyPreviewRowGeometry(fontScale).minHeight`, and the code text renders beside each amount.
  - Update the cases that read the old `n/m` count, `<category> / <status>` and the target line. `budget_copy_sheet.geometry.test.ts` drops the `resolveBudgetCopySourceRowLayout` cases (`:34-54`).

### 7. The budget features file holds the new copy-sheet states
- File: `.claude/skills/emulator-verify/features/budget.md` (intro `:3`; States table; the copy rows at `:15,25,29,30,53,62`)
- Change: append five states, each with its frame, its force and its proof per the Acceptance lines:

  | state | frame |
  |---|---|
  | `copy sheet, populated` | C3 |
  | `copy sheet, nothing to copy` | S15 |
  | `copy sheet, copy failed` | S16 |
  | `copy sheet, copy running` | no frame, with a running force |
  | `budgets copied toast` | no frame, S14's toast pattern |

  - The intro's "not redesigned … drawn as it is today" no longer holds for the copy sheet.
  - The populated proof reads the caption as the category's own group, and `Select all · Clear` as one group with each link's touch box at least 44 dp.
  - Rewrite the proof of `copy sheet month row and preview skeleton, large font` (`:53`). The target-month line, `<category> / New` and the `57`/`87` heights go. The proof now reads:
    - the short pill spanning the content width
    - the selection line whole or wrapped
    - a skeleton row equal to a loaded row at `resolveBudgetCopyPreviewRowGeometry`, ± 1 dp: 52 at 1.0, where the name line box reads 20 dp and the checkbox sits 16 dp inside the card edge, and the stacked sum with the badge at 2.0
- Test: `none` · a recipe file; the render lens runs it.

## Screens
- `emulator-verify/features/budget.md`: copy sheet, populated (new, step 7, C3)
- `emulator-verify/features/budget.md`: copy sheet, nothing to copy (new, step 7, S15)
- `emulator-verify/features/budget.md`: copy sheet, copy failed (new, step 7, S16)
- `emulator-verify/features/budget.md`: copy sheet, copy running (new, step 7, no frame)
- `emulator-verify/features/budget.md`: budgets copied toast (new, step 7, no frame; S14 pattern)
- `emulator-verify/features/budget.md`: copy sheet month filter
- `emulator-verify/features/budget.md`: copy sheet month pill, large font
- `emulator-verify/features/budget.md`: copy sheet footer, large font
- `emulator-verify/features/budget.md`: copy sheet preview error, large font
- `emulator-verify/features/budget.md`: copy sheet month row and preview skeleton, large font (proof rewritten, step 7)
- `emulator-verify/features/budget.md`: budget copy sheet, close the sheet does not carry out
- `emulator-verify/features/transactions.md`: month filter pill
- `emulator-verify/features/commitments.md`: month row over status tabs

## Non-goals
- The Copy budgets action in the tab header and the tool rail's removal (MA-300).
- "Use these for <Month>" on the empty-month preview (MA-301).
- The caption's source-month group: no change to `getCopyPreview`, `budget.store.ts` or the hook's preview selection (MA-343, #1034).
- Any change to which rows `buildBudgetCopyWrites` writes or replaces, or to the group copy (`buildBudgetCopyWrites` `budget.repository.ts:157`, `copyBudgetMonthCategoryGroups` `:228`). Trigger 7 stops the run before such a change.
- A second button on the shared `FormSheetFooter`, an optional `amountWord` on `BudgetLimitRowBody`, and a short label on the Transactions or Commitments rail.
- Changing `copyBudgetsToMonth`'s return type to count rows written.

## Untested inputs
- A selected budget deleted between the preview and Apply: the toast counts the ids sent, not the rows written (step 4).
- The pill, links and rows at 44 dp on device, and the toast above the FAB: emulator only (steps 5, 6).
- Font scale 2.0 wholeness and the 1 dp overlap rule across the sheet: emulator only (step 6).

## Verification
- Per commit: `npm run format:check && npm run lint && npm run typecheck && npm test -- --ci`
- Once, before hand-off: `npm run ci:local`.

## Risks
- The caption shows `categories.budget_group` for every source month until MA-343 lands. A month whose own group differs from the category's shows the category's.
- `budget.hook.ts`, `budget.state.ts`, `budget.helpers.ts` and `budget/index.tsx` are same-file edges with MA-293, MA-300, MA-301 and MA-343. A sibling merged first moves the cited lines.
- `resolveCategoryTileColors` assumes a `#RRGGBB` colour, so a stored category colour in another form would mis-tint the tile.
- `budget_copy_sheet.helpers.ts` importing `spending_plans.helpers.ts` pulls `src/modules/budget/database/spending_plans` into the helper's graph. If that import cycles or bloats the helper test, lift `resolveCategoryTileColors` into a shared helper instead.
- The hook suites that mock `useBudgetState` (`budget_month_rollover.hook.test.ts:192`, `budget_spending_plans_hook.test.ts:84`, `budget_month_actions.hook.test.ts:163`) lack `resetCopy`. The hook only returns it, so a suite that calls it needs the field.
- `budget.md · copy sheet, populated`, a clipped or rounded container: the `ListCard` corner must not clip the first or last row's checkbox or amount.
- `budget.md · copy sheet, nothing to copy`, a clipped or rounded container: at 2.0 the S15 body rests under the footer (MA-163 owns that) and is reached by a drag.
- `budget.md · copy sheet, copy failed`, a clipped or rounded container: the footer status line grows the footer, and the last row must stay reachable above it.
- `budget.md · copy sheet, copy running`, a clipped or rounded container: busy must hold through the snapshot reload that `copyBudgetsToMonth` awaits (`budget.store.ts`).
- `budget.md · budgets copied toast`, a clipped or rounded container: the toast shows while the sheet animates closed.
- `budget.md · copy sheet month pill, large font`, a font scale above 1.0: the short label must stay whole at 2.0 in the pill's scaled height.
- `budget.md · copy sheet footer, large font`, a font scale above 1.0: the status line and two buttons at 2.0.
- `budget.md · copy sheet preview error, large font`, a font scale above 1.0: the string changes length.
- `budget.md · copy sheet month row and preview skeleton, large font`, a font scale above 1.0: the selection line wraps beside the links.
- `budget.md · budget copy sheet, close the sheet does not carry out`, a swipe or a drag: `resetCopy` runs only on close-complete, so an undone close must leave the selection intact.
- not probed: budget.md · copy sheet, copy running
- not probed: budget.md · budgets copied toast
- not probed: budget.md · copy sheet month pill, large font
- not probed: budget.md · copy sheet footer, large font
- not probed: budget.md · copy sheet preview error, large font
- not probed: budget.md · copy sheet month row and preview skeleton, large font
- not probed: budget.md · budget copy sheet, close the sheet does not carry out

## Self-assessment
I'm least sure about step 6. It carries about 165 of the ~298 lines. The 44 dp floor for Select all and Clear also has to fit between the pill and the list card at C3's tight spacing. If `touchFloorHitSlopWithin` cannot reach 44 dp inside that room, the selection row grows past C3's 8 dp, and the estimate does not count that padding. At ×1.25 the plan sits at ~373, so roughly 27 lines of slack remain before the gate.

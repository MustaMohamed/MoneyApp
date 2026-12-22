# MA-360 — Filtered empty states clear the + button
base: 4c277727 · verify: emulator · flags: none · expected diff: ~80 lines

## Size
- `src/components/ui/chip.geometry.ts` ~11 changed · step 1
- `src/components/ui/form_sheet.geometry.ts` ~3 changed · step 1
- `src/components/ui/touch_floor.geometry.ts` ~14 changed · step 2
- `src/components/ui/touch_floor.hook.ts` ~3 changed · step 2
- `src/components/ui/month_filter.geometry.ts` ~8 changed · step 2
- `src/components/ui/month_filter.tsx` ~3 changed · step 2
- `src/components/ui/filter_accordion.tsx` ~10 changed · steps 2, 3
- `src/components/ui/filter_accordion.geometry.ts` ~28 changed · step 3
- `.claude/skills/emulator-verify/features/transactions.md` not counted · step 4
- `.claude/skills/emulator-verify/features/commitments.md` not counted · step 4
- `.claude/skills/emulator-verify/features/budget.md` not counted · step 5

Counted: 80 × 1.10 = 88. The compiler pass on step 2's two signatures reports `filter_accordion.tsx`, `month_filter.tsx` and `touch_floor.geometry.ts`, all named above.

## Steps
### 1. One function gives a one-line pill's height, with or without an adornment
- File: `src/components/ui/chip.geometry.ts` (new exports beside `SELECTABLE_PILL_PADDING_BLOCK`, `:14`), `src/components/ui/form_sheet.geometry.ts` (`resolveAmountSuggestionChipGeometry`, `:115`)
- Change: Export `SELECTABLE_PILL_ADORNED_PADDING_BLOCK = 6`, the `py-1.5` of `chip.tsx:105`. Export `resolveSelectablePillHeight(fontScale: number, paddingBlock: number): number`, both arguments required, no `null`: `scaledLineHeight(SELECTABLE_PILL_LABEL_FONT_SIZE, fontScale) + 2 * paddingBlock + 2 * PILL_BORDER_WIDTH`. `form_sheet.geometry.ts:115` calls it with `SELECTABLE_PILL_PADDING_BLOCK` inside its existing `Math.max` and returns the same figures. `chip.tsx` does not change.
- Test: `first` · `__tests__/components/ui/chip.geometry.test.ts`: at font scales 1 and 2 the adorned padding gives a pill 4 dp taller than the bare padding, and the height at 2 is greater than at 1. `form_sheet.geometry.test.ts` stays green unedited.

### 2. The touch-floor grid takes its row gap and its column gap apart
- File: `src/components/ui/touch_floor.geometry.ts` (`resolveGridItemHitSlop`, `:38`), `src/components/ui/touch_floor.hook.ts` (`useTouchFloorGridHitSlop`, `:37`), `src/components/ui/month_filter.geometry.ts` (`:16`), `src/components/ui/month_filter.tsx` (`:59`), `src/components/ui/filter_accordion.tsx` (`:147`)
- Change: Export `interface GridGap { rowGap: number; columnGap: number }` from `touch_floor.geometry.ts`, both fields required, no `null`. `resolveGridItemHitSlop(box, rows, gap: GridGap, edge, minSlop?)` and `useTouchFloorGridHitSlop(gap: GridGap, edge, minSlop?, keys?)` keep their argument order, optionality and return types. `rowGap / 2` replaces the half gap on `top` and `bottom`, `columnGap / 2` on `left` and `right`, the unmeasured case included. The two callers are the month picker, which passes a new `MONTH_PICKER_GRID_GAP: GridGap` from `month_filter.geometry.ts` holding `MONTH_PICKER_CELL_GAP` in both fields, and `FilterOptionPillList`, which passes `FILTER_OPTION_PILL_GAP` in both fields until step 3. No slop changes in this step.
- Test: `first` · `__tests__/components/ui/touch_floor.geometry.test.ts` and `touch_floor.hook.test.ts`: every existing call passes a `GridGap` with equal fields and keeps its expected slop. One new geometry case with `rowGap` 17 and `columnGap` 6: an inner item and an unmeasured item each take 8.5 above and below and 3 on each side. `month_filter.test.tsx:155` stays green unedited.

### 3. Every filter option reaches 44 dp, from the list's own row gap and top padding
- File: `src/components/ui/filter_accordion.geometry.ts` (`FILTER_OPTION_LIST_EDGE`, `:21`), `src/components/ui/filter_accordion.tsx` (`FilterOptionPillList`, `:143`)
- Change: Replace `FILTER_OPTION_LIST_EDGE` with `resolveFilterOptionListSpacing(fontScale: number): FilterOptionListSpacing`, where `FilterOptionListSpacing` is `{ gap: GridGap; paddingTop: number; edge: TouchFloorRoom }`, every field required, no `null`. `gap.columnGap` is `FILTER_OPTION_PILL_GAP`. `gap.rowGap` is `Math.max(FILTER_OPTION_PILL_GAP, 2 * touchFloorHitSlop(resolveSelectablePillHeight(fontScale, SELECTABLE_PILL_ADORNED_PADDING_BLOCK)).top)`, so the house pixel margin (`theme.ts:338`) is in it. `paddingTop` and `edge.top` are both `gap.rowGap / 2`. `edge.bottom` keeps today's expression, 12. `FilterOptionPillList` reads `fontScale` from `useWindowDimensions`, passes `gap` and `edge` to the hook, and draws `rowGap`, `columnGap` and `paddingTop` on its own wrapping `View`. The padding sits on that `View` because Android drops a slop outside a clipping parent. `FilterAccordionShell` does not change, since the Amount section draws in it too. The code path has no error state.
- Test: `first` · `__tests__/components/ui/filter_accordion.geometry.test.ts`: a `resolveFilterOptionListSpacing` block replaces the first two `FILTER_OPTION_LIST_EDGE` cases, and the 14, 1 and 8 dp card literals case stays. Each case feeds the spacing to `resolveGridItemHitSlop` for the top, middle and bottom rows of a three-row list and for a one-row list.
  - The pill height plus its two vertical slops, each slop cut to whole pixels at densities 2.625 and 3, is at least `TouchSize.min`. Heights: `resolveSelectablePillHeight` at scales 0.85, 1, 1.3 and 1.5, and the drawn 41.14 at scale 2.
  - At scale 1, half the pill height plus either cut slop is more than 21.
  - No top slop exceeds `paddingTop`, no bottom slop exceeds `FILTER_ACCORDION_CONTENT_PADDING_BOTTOM`, and the two slops that meet between two rows sum to `rowGap`.
  - `columnGap` is `FILTER_OPTION_PILL_GAP` and `rowGap` is no smaller, at scales 1 and 2.
- Test: `first` · `__tests__/components/ui/filter_accordion.test.tsx:199`: rewrite the case's expected slops, and add no case. Before layout they are half of each gap from `resolveFilterOptionListSpacing(Dimensions.get('window').fontScale)`, as `:326` reads the scale. After layout they are what `resolveGridItemHitSlop` returns for the two boxes the case lays out. Assert too that the list's root `View`, a pill's `parent`, has the `rowGap`, `columnGap` and `paddingTop` of that same spacing.

### 4. The filter sheet hit area rows read the new bands
- File: `.claude/skills/emulator-verify/features/transactions.md` (`filter sheet hit areas`, `:116`), `.claude/skills/emulator-verify/features/commitments.md` (same state, `:79`)
- Change: Add MA-360 to both Frame cells. Replace the force's seed and section in both files, each read at 1.0 and 2.0:
  - Top, middle and bottom rows, both sheets: `Categories`, on any seed. Migration 003 inserts 27 categories.
  - One-row section, Transactions sheet: `Accounts`, on a seed with one short-named account.
  - One-row section, Commitments sheet: `Amount type`, on any seed. Its two options are `Fixed` and `Variable` (`src/modules/commitments/screens/commitments/filter/filter_options.ts:4`), and the walk confirms at 2.0 that they share a row. If they wrap, use `Accounts` on the one-account seed.
  - Wrapped pill read, Transactions sheet: `Accounts`, on a seed with the two long account names of `:116`.

  The `commitments.md` force stops asking for two or more rows of `Accounts` pills. Replace the expected results below with what the walk reads, and keep the 3 dp bands between two pills on one row, the wrapped pill heights and the `mqa bounds` rerun after a toggle.

  | Read | By the code at 1.0, 411 dp | By the code at 2.0 |
  |---|---|---|
  | drawn space between two rows | 17 dp, 8.5 to each row | 6 dp, 3 to each row |
  | room between the section header and the top row | 8.5 dp, the pill takes about 8.3 | 3 dp, the pill takes about 2.4 |
  | below the last row | about 8.3 dp | about 2.4 dp |
  | tap 1 dp above the top row | toggles the pill | toggles the pill |
  | tap 21 dp above and below an option's centre, in the top, middle and bottom rows and in the one-row section | toggles that option | not read |
  | option box height plus the bands its taps prove above and below, for a top, middle and bottom row and the one-row section, tapped 7.5 dp past the box at 1.0 and 1.5 dp past it at 2.0 | at least 44 dp | at least 44 dp |
  | tap each side of the middle of the space between two rows | the nearer option | the nearer option |
  | section header | box at least 44 dp high, and a tap 2 dp inside its bottom edge opens or closes the section and toggles no option | the same |

  The `commitments.md` proof cell stops naming the 3 dp row bands, the trigger directly above the top row and the 12 dp below the last row, and cites the `transactions.md` row for all of them.
- Test: `none` · a features file is a recipe for the emulator walk and has no Jest layer.

### 5. The budget tab's filtered empty state has an add button clearance row
- File: `.claude/skills/emulator-verify/features/budget.md` (States table, after `add button clearance, plans empty`, `:43`)
- Change: Add `add button clearance, filtered empty` · no frame, MA-360. Force: the `hero, current month` seed without its over budget, a tap on the `Over` chip; then, after a relaunch, the same seed with `zzz` typed into `Search budgets`, scrolled with the `adb` drag of § Gotchas (MA-302), since `mqa scroll` sends Back while the field holds focus; the `Font scale` force (README) at 1.0 and 2.0. Proof: the `Clearance proof` (README) on the block for both forces, naming `No results` and the `Clear Filters` pressable, with the boxes read at rest and at the list's end at each scale. At rest the + button may lie over the block. If a box at the list's end intersects `fab-button`'s, Acceptance fails and the finding goes to the conductor, since the Decisions line makes this part docs only.
- Test: `none` · the clearance is `Size.tabScreenBottomClearance` against the drawn FAB, which only the emulator lays out.

## Screens
- `emulator-verify/features/budget.md`: add button clearance, filtered empty (new, step 5)
- `emulator-verify/features/transactions.md`: filter sheet hit areas (rewritten, step 4)
- `emulator-verify/features/transactions.md`: filter sheet walk, large font
- `emulator-verify/features/commitments.md`: filter sheet hit areas (rewritten, step 4)
- `emulator-verify/features/commitments.md`: filter sheet walk, large font

## Non-goals
- The budget tab's Filters sheet and the category glyph colour in the shared Categories section, both MA-353.
- Any change to `EmptyState`, `clearsFab` or `src/modules/budget/`. No filtered state moves clear of the + button at rest.
- The month picker's spacing, the Amount section's spacing, the pill's own padding, the section header's padding.
- `resolveTileChipPaddingVertical` (`chip_row.geometry.ts:27`) keeps its own arithmetic: it solves for a padding, not a height.

## Untested inputs
- A pill whose label wraps, 68.19 dp at 2.0: step 3, read on the step 4 walk.
- Android's drawn pill height at a font scale between 1 and 2, where its curve is nonlinear: step 3. The tests use the code's linear height there.
- Screens 360 and 390 dp wide, since Jest fixes `ms()` at one width: step 3.

## Verification
- Per commit: `npm run format:check && npm run lint && npm run typecheck && npm test -- --ci`
- Once, before hand-off: the full CI parity chain from `CLAUDE.md`.

## Risks
- `transactions.md` · filter sheet hit areas: 17 dp is 44.6 px and each slop is cut to 22 px, so one pixel row midway between two rows may take no tap. Tap 1 dp each side of the middle, never the middle.
- `commitments.md` · filter sheet walk, large font: the taller sections move the lower options further under `sheet-footer` at the 45% snap, so drag the sheet to 92% first.
- not probed: `commitments.md` · filter sheet hit areas
- not probed: `commitments.md` · filter sheet walk, large font

## Self-assessment
Step 3 is the least certain. Its row gap comes from a linear font scale while Android scales the label nonlinearly, so the gap at 2.0 rests on the 6 dp minimum and on one measured height, 41.14 dp. The step 4 walk at 2.0 is the check that settles it.

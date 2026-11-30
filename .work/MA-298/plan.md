# MA-298 — Budget tab hero
base: 78e0a6eee1407b0fed8d96f04f5f558d81087a33 · verify: emulator · flags: money path, user copy · expected diff: ~110 lines

## Steps
### 1. Three style resolvers decide each opt-in style, leaving the key out when absent
- File: `src/components/ui/list_hero.helpers.ts` (new; precedent `resolveSheetClosedAtRestProps`, `src/components/ui/sheet.helpers.ts:136`)
- Change: three exports. None takes or returns `null`.
  - `resolveListHeroColorStyle(color: string | undefined): { color?: string }`. It returns `{}` when `color` is `undefined` and `{ color }` when it is set. It never returns a `color` key that holds `undefined`, because that key drops the Uniwind class colour (run-1 probe, `differs`).
  - `resolveListHeroRailFillStyle(pct: number, color: string | undefined, height: number): { height: number; width: \`${number}%\`; backgroundColor?: string }`. It returns today's fill style, `{ height, width: \`${pct}%\` }` (`list_hero.tsx:306`), and adds `backgroundColor: color` only when `color` is set.
  - `resolveListHeroRailTickStyle(tickPct: number | undefined, railHeight: number): ListHeroRailTickStyle | undefined`. It returns `undefined` when `tickPct` is `undefined`. Otherwise it returns `DetailHeroBarRow`'s tick style (`detail_hero.tsx:243-256`) at `share = resolveDetailHeroBarShare(tickPct / 100)` (`detail_hero.geometry.ts:137`):
    - `position: 'absolute'`, `left: \`${share * 100}%\``, `transform: [{ translateX: -DETAIL_HERO_BAR_TICK_WIDTH * share }]`
    - `top: -DETAIL_HERO_BAR_TICK_OVERHANG`, `width: DETAIL_HERO_BAR_TICK_WIDTH`, `height: railHeight + 2 * DETAIL_HERO_BAR_TICK_OVERHANG`, `borderRadius: DETAIL_HERO_BAR_TICK_RADIUS` (`detail_hero.geometry.ts:32-34`)
    - The exported `ListHeroRailTickStyle` types those seven fields, all required.
  - The file takes primitives and imports only from `detail_hero.geometry.ts`, nothing from `list_hero.tsx` or `heroui-native`. The `.ts` suite then loads no component, and no import cycle forms with step 2.
- Test: `first` · `__tests__/components/ui/list_hero.helpers.test.ts`, in the shape of `__tests__/components/ui/sheet_rest_props.test.ts`:
  - Colour: `undefined` gives `toStrictEqual({})`, and a hex gives `{ color: hex }`. Use `toStrictEqual`, not `toEqual`, which passes on `{ color: undefined }`.
  - Fill: with `color` `undefined`, `toStrictEqual({ height, width })` with no `backgroundColor` key; with a hex, the key holds it.
  - Tick: `undefined` gives `undefined`. At `tickPct` 0, 47, 100, 130 and `NaN`, `left` is `0%`, `47%`, `100%`, `100%`, `0%`, and `translateX` and `height` follow from the exported constants. `translateX` is compared with `toBeCloseTo`, since a share of 0 gives `-0`.
  - Assert on style objects only, never class strings (`.claude/rules/tests.md`, M35).

### 2. A ListHero column takes an opt-in value colour, press and label
- File: `src/components/ui/list_hero.tsx` (`ListHeroColumnModel` `:18`, `HeroColumn` `:75-108`)
- Change: `ListHeroColumnModel` adds three optional fields, none ever `null`: `valueColor?: string`, a hex; `onPress?: () => void`; `accessibilityLabel?: string`. The value `Typography` takes `...resolveListHeroColorStyle(column.valueColor)` (step 1) in its style. The column's label is `column.accessibilityLabel ?? \`${column.label} ${column.value}\``. With `onPress` absent the column is today's accessible `View`. With it set, the column is heroui-native `PressableFeedback` with `accessibilityRole="button"`, `onPress`, the same label, `hitSlop={touchFloorHitSlop(geometry.columns)}` (`src/constants/theme.ts:349`, as `form_sheet.geometry.ts:117`) and today's column style plus `HIT_SLOP_UNCLIPPED_STYLE` (`theme.ts:371-372`: HeroUI's pressable root clips, and on Android RNGH drops a slop outside a clipping view, MA-122; as `header_action_box.tsx:27-36`). Both branches render the same label and value `Typography`.
- Test: `none` · the colour branch is step 1's resolver, tested there. No suite renders `ListHero`: both screen suites mock the hero component (`__tests__/screens/transactions.screen.test.tsx:91-99`, `__tests__/screens/commitments.screen.test.tsx:151-159`), and `.claude/rules/tests.md` bars a new `.tsx` file. `__tests__/screens/transactions/transactions_helpers.test.ts:693,727` and `__tests__/screens/commitments/commitments_hero.helpers.test.ts:473` pass unchanged, because neither builder sets a new field.

### 3. The hero amount takes an opt-in colour
- File: `src/components/ui/list_hero.tsx` (`ListHeroModel` `:39`, amount row `:256-289`)
- Change: `ListHeroModel` adds `amountColor?: string`, a hex, optional, never `null`. The amount `Typography` alone takes `...resolveListHeroColorStyle(model.amountColor)` (step 1) in its style. The currency code `Typography` keeps its `text-foreground/70` class and takes no colour (`list_hero.tsx:278-288`). Frame S34 (`canvas/budget/project/MixS34TabOver.dc.html`) colours the amount span alone, and its `.hero .big .cur` rule leaves the code uncoloured. Decision 2026-11-21 settles what the hero reads, not its colour. Classes, sizes and the skeleton stay as they are.
- Test: `none` · the colour branch is step 1's resolver; same render reason as step 2.

### 4. The rail takes an opt-in hex fill and a month tick
- File: `src/components/ui/list_hero.tsx` (`ListHeroRailModel` `:25`, `RAIL_FILL_CLASS` `:69`, rail `:297-308`)
- Change:
  - `ListHeroRailModel` becomes a type: `{ pct: number; accessibilityLabel: string; tickPct?: number } & ({ tone: ListHeroRailTone; color?: undefined } | { color: string; tone?: undefined })`. `tickPct` is 0 to 100, optional, never `null`. `color` is a hex. The literals that `buildListHeroModel` (`transactions.helpers.ts:308-312`) and `buildCommitmentsListHeroModel` (`commitments_hero.helpers.ts:240-244`) build still compile.
  - Fill: with `color` absent, the class is `RAIL_FILL_CLASS[tone]`. With `color` set, the class is `rounded-full`. The style is `resolveListHeroRailFillStyle(model.rail.pct, model.rail.color, geometry.rail)` (step 1) in both cases.
  - Tick: `resolveListHeroRailTickStyle(model.rail.tickPct, geometry.rail)` (step 1). When it returns `undefined`, the progressbar `View` renders as today, with no wrapper. When it returns a style, a `View` of `height: geometry.rail` wraps the unchanged progressbar `View` and, after it, the tick: a `View` with `className="bg-foreground/80"`, that style, and `testID={\`${testID}-rail-tick\`}`.
  - The tick matches A1's `.pace .now` (top −3, 2 wide, 9 high, radius 1, foreground at .8, `Main.dc.html`). It overhangs into the body's `Spacing.sm` gaps. The skeleton and `resolveListHeroGeometry` are unchanged.
- Test: `none` · the fill and tick branches and the clamp are step 1's resolvers; same render reason as step 2.

### 5. The two ListHero screens' checks name this change
- Files: `.claude/skills/emulator-verify/features/transactions.md` (row `hero, current month`, `:31`), `.claude/skills/emulator-verify/features/commitments.md` (row `hero, populated`, `:15`)
- Change: each row's Frame adds `MA-298` and its Proof adds two reads: `mqa read` lists no `transactions-hero-rail-tick` (or `commitments-hero-rail-tick`) testID, and the one shot shows the amount and its code in the foreground colour. The cells stay pipe-free.
- Test: `none` · docs.

### 6. The decision record extends the shared-pieces ADR
- File: `docs/adr/2026-10-18-transactions-pieces-leave-screen-folders.md` (after the MA-214 paragraph, `:42`)
- Change: add `**Extended 2026-11-30 (#952, MA-298).**`, a paragraph in the form of the MA-257 and MA-258 extensions (`:38`, `:40`). It records:
  - The four opt-in fields, each absent drawing as before: column `valueColor`, `onPress` with `accessibilityLabel`, rail `color` in place of `tone` with `tickPct`, and model `amountColor`.
  - Each colour is a hex its caller picks under `docs/adr/2026-08-27-money-colour-vocabulary.md`. The resolvers in `src/components/ui/list_hero.helpers.ts` apply it and leave the key out when the field is absent, since `color: undefined` drops the class colour.
  - The tick is `DetailHero`'s geometry and clamp, drawn only when `tickPct` is set.
  - The pressed column holds the touch floor with the unclipped root.
  - The transactions and commitments heroes set none of the fields.
- Test: `none` · docs.

## Screens
- `.claude/skills/emulator-verify/features/transactions.md`: hero, current month. It draws as before, with step 5's added reads.
- `.claude/skills/emulator-verify/features/commitments.md`: hero, populated. It draws as before, with step 5's added reads.

## Decision record
- `docs/adr/2026-10-18-transactions-pieces-leave-screen-folders.md` (extended): ListHero takes four opt-in fields: column colour, press and label, a hex rail with a month tick, and an amount colour. A resolver leaves each key out when its field is absent, so absent draws as before. Step 6 adds the paragraph, following the ADR's ListHero extensions at `:38-42`.

## Non-goals
- Everything in Out of scope: the budget hero and its view model, copy, counts, captions, Income left and "Set income", the band colour, the midnight recompute, and `budget.md` (MA-346, #1041). Also MA-287, MA-299 to MA-302 and MA-314.
- No consumer sets a new field in this PR. `buildListHeroModel` and `buildCommitmentsListHeroModel` are unchanged.
- No change to `ListHero`'s skeleton, `resolveListHeroGeometry`, `HeroShell`, `PolaritySignal` or `ListHeroRailTone`'s members.
- `BudgetBar` and its five importers stay as built. No colour on the currency code, and no tick on the skeleton.

## Untested inputs
- A pressed column's 44 dp floor, its button role and its label: first read on MA-346's "Set income", where Invariant 5 sits (step 2).

## Verification
- Per commit: `npm run format:check && npm run lint && npm run typecheck && npm test -- --ci`
- Once, before hand-off: `npm run ci:local`.

## Risks
- Critical trigger 2 (ticket Rules): the run stops for the user before the first push of steps 1-4.
- `transactions.md · hero, current month`: a `color` or `backgroundColor` key holding `undefined` in any style object drops the Uniwind class colour, so In, Net and the amount render black (run-1 probe `differs`). Step 1's resolvers leave the key out, its suite asserts the key absent, and step 5's shot reads it.
- `commitments.md · hero, populated`: wrapping the rail only when `tickPct` is set keeps today's node tree. A wrapper drawn always would still flatten, but would move the rail's box if it took padding or a margin.
- No screen in this PR draws the four fields. The run-1 probe saw the conditional spread, a hex column colour (`#E0B341`) and the tick node draw on the budget hero (`probe-1.md:1-4`). The 44 dp slop through `PressableFeedback` waits for MA-346's reading.

## Self-assessment
Step 4 is the least certain. The rail type turns from an interface into an intersection with a union keyed on `color`. That relies on TypeScript narrowing `model.rail.tone` to `ListHeroRailTone` after `model.rail.color === undefined`, through a property-access chain. If it does not narrow under this repo's `strict` config, the implementer binds `const rail = model.rail` first, or falls back to `tone: ListHeroRailTone` required with `color?: string` overriding it. The fallback would force the budget consumer to pass a tone it never draws. The rest is mechanical and copies existing patterns: the resolver shape from `sheet.helpers.ts`, the pressable from `header_action_box.tsx`, the tick from `DetailHeroBarRow`.

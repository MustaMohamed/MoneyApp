# MA-339 — Spending row caption: a long name keeps the date whole
base: 874a23f115309d2d1afef450a2fc8c34d6793eb7 · verify: emulator · flags: none · expected diff: ~30 lines

## Steps
### 1. A caption override can name the trail as the part that shrinks, and the presentation carries it
- File: `src/modules/transactions/components/transaction_row.helpers.ts` (`TransactionRowCaption` :180, `TransactionRowPresentation` :185, `buildTransactionRowPresentation` :376, beside `resolveRowCaptionTrail` :116)
- Change: export `type RowCaptionShrink = 'lead' | 'trail'`. `TransactionRowCaption` gains `shrinks?: RowCaptionShrink` (optional, never `null`). `TransactionRowPresentation` gains `captionShrinks?: RowCaptionShrink` (optional, never `null`; `undefined` reads as `'lead'`), set to `captionOverride?.shrinks`; `caption`, `captionLead`, `captionTime` and `accessibilityLabel` are unchanged. Export `resolveRowCaptionShrink(input: { wraps: boolean; shrinks: RowCaptionShrink | undefined }): { lead: 0 | 1; trail: 0 | 1 }`, both input fields required, `shrinks` may be `undefined`: `wraps` true returns `{ lead: 0, trail: 0 }` (today's `'whole'` wrap); else `shrinks === 'trail'` returns `{ lead: 0, trail: 1 }`; else `{ lead: 1, trail: 0 }` (today's row).
- Test: `first` · `__tests__/screens/transactions/transaction_row.helpers.test.ts`: a new `describe('resolveRowCaptionShrink (MA-339)')` with the three branches, including `wraps: true` with `shrinks: 'trail'` returning `{ lead: 0, trail: 0 }`; in `describe('buildTransactionRowPresentation, the caption override')` a case that `{ lead, time, shrinks: 'trail' }` yields `captionShrinks: 'trail'` and the same `caption` and `accessibilityLabel` as without `shrinks`, and that the shipped presentation (no override) and `{ lead, time }` both yield `captionShrinks` `undefined`.

### 2. `RowCaption` lets the trail shrink when asked, and the row body passes the presentation's choice
- File: `src/modules/transactions/components/row_caption.tsx` (`RowCaption` :19, the two `flexShrink` at :49 and :58, the docblock at :18); `src/modules/transactions/components/transaction_row.tsx` (`TransactionRowBody` :127, the `<RowCaption>` at :208)
- Change: `RowCaption` props gain `shrinks?: RowCaptionShrink` (optional, after `fit`); the lead's and the trail's `flexShrink` come from `resolveRowCaptionShrink({ wraps, shrinks })`. The docblock stays one line and says the trail holds whole unless `shrinks` is `'trail'`. `TransactionRowBody` passes `shrinks={presentation.captionShrinks}`. `commitment_row.tsx:167` passes nothing and keeps `fit="whole"`, so it draws as today; the Transactions tab and the account detail's activity card get `undefined` from step 1 and draw as today.
- Test: `none` · the only new behaviour is a style literal passed through; Render-suite policy in `.claude/rules/tests.md` admits a `.tsx` case only for token-bound style assertions, and step 1 tests the resolution. The emulator pass covers the pixels (Screens).

### 3. Both spending cards ask for the name to shrink
- File: `src/modules/budget/screens/budget/category_detail/category_detail.helpers.ts` (`:387`, the `{ lead: date, time: label }` branch only); `src/modules/budget/screens/budget/spending_plan_detail/spending_plan_detail.helpers.ts` (`planSpendingRow`, `:102`)
- Change: add `shrinks: 'trail'` to the two `{ lead: date, time: … }` overrides. The category detail's `{ lead: '', time: date }` branch (date alone, no lead) stays as it is. Order and text of the caption do not change.
- Test: `first` · `__tests__/screens/budget/category_detail.helpers.test.ts`: in `captions a budget-linked row with its date and the budget name` and the `captions a row holding %s as Unassigned` table, `expect(row.captionShrinks).toBe('trail')`; in `captions a row with the date alone when its budget carries the category's name`, `expect(row.captionShrinks).toBeUndefined()`. `__tests__/screens/budget/spending_plan_detail_helpers.test.ts`: in `captions a row with its date, the caption separator and its category name`, `expect(row.captionShrinks).toBe('trail')`.

### 4. The two new screen states are in the features files
- File: `.claude/skills/emulator-verify/features/budget_category_detail.md` (States table, after `spending card, B1` at :38); `.claude/skills/emulator-verify/features/spending_plan_detail.md` (States table, after `Spending card, large font` at :44)
- Change: append `spending card, long budget name` (no frame, MA-339): force, a copy of the MA-338 seed (Gotchas :59) with `sqlite3 "<copy>" "UPDATE budgets SET name='<a name of about 60 characters>' WHERE id='b-clothes'"` under `PRAGMA journal_mode=DELETE`, pushed with `mqa up --seed`, then the `spending card, B1` route and scroll, the `Font scale` force (README) at 1.0 and 2.0; proof, the `Zara` row's date `Thu 12 Nov` whole and the budget name ending in a whole `…` (at 1.0 on the date's line after ` · `, at 2.0 on its own line under the date), `−900` and its code line whole, the `IKEA` and `Amazon` rows as in `spending card, B1`, from `mqa bounds` no text box in the card crossing another by more than 1 dp, one crop per scale. Append `Spending card, long category name` (no frame, MA-339): force, the `Spending card at rest, D2` seed with the Shopping category renamed through `UPDATE categories SET name=…` to a 50-character name (the category sheet's `maxLength={50}`, `add_edit_category_sheet.tsx:311`), the `Font scale` force at 1.0 and 2.0; proof, the `Bibliotheca gift shop` row's date whole and the category name ending in a whole `…`, `1,500` whole, the other four rows as in `Spending card at rest, D2`, the same `mqa bounds` read, one crop per scale.
- Test: `none` · a recipe file, read by the render lens.

## Screens
- `emulator-verify/features/budget_category_detail.md`: spending card, long budget name (new, step 4, no frame)
- `emulator-verify/features/spending_plan_detail.md`: Spending card, long category name (new, step 4, no frame)
- `emulator-verify/features/transactions.md`: row, long note

## Non-goals
- The spending card's count, See all, loading skeleton and load error (MA-337, #1017).
- A character cap on budget or category names, in the schema or the helpers.
- Any change to the caption on the Transactions tab, the account detail's activity card or the Commitments list; they keep the lead as the shrinking part.
- Reordering the caption, or changing its text, separator or accessibility label.

## Untested inputs
- The category detail's date-alone row (`{ lead: '', time: date }`) at a narrow width: no `shrinks`, so the date trail stays `flexShrink: 0` as today; step 3's undefined assertion covers the value, no test covers the pixels.
- A date long enough to fill the row by itself at 1.0 (a year-qualified date beside a long name): step 2, the lead is `flexShrink: 0` and the trail takes what is left; the emulator states use current-year dates.

## Verification
- Per commit: `npm run format:check && npm run lint && npm run typecheck && npm test -- --ci`
- Once, before hand-off: `npm run ci:local`.

## Risks
- Android lays a `numberOfLines={1}` `Text` with `flexShrink: 1` beside a `flexShrink: 0` one as an ellipsis only when the row's width is bounded; the lead's shrink proves it is today, but the trail carries the ` · ` prefix (`resolveRowCaptionTrail`), so a very long name can ellipsize down to ` · …`.
- `budget_category_detail.md · spending card, long budget name`: at 2.0 the name sits on its own line inside the card's rounded, clipped container; a trail that no longer takes `flexShrink: 0` must still end in a whole `…` and not be cut by the card's corner clip.
- `spending_plan_detail.md · Spending card, long category name`: the same at font scale 2.0 inside the clipped card.
- `transactions.md · row, long note`: `shrinks` is `undefined` there, so the note must still be the part that ends in `…` and the time stay whole.
- `row_caption.tsx:31` passes `adjustsFontSizeToFit` for `fit: 'whole'`; the spending rows use `'ellipsis'` through `TransactionRowBody`, so a trail shrink never meets the fit path, but a future `'whole'` caller with `shrinks: 'trail'` gets `{ 0, 0 }` by design.

## Self-assessment
Step 2 is the one I am least sure of: the fix rests on Android honouring `flexShrink: 1` on the second `Text` of a row whose first is `flexShrink: 0`, which no Jest test can observe, so the two new emulator states carry the whole proof; if the trail clips instead of ellipsizing, the implementer may need `minWidth: 0` on the trail as well.

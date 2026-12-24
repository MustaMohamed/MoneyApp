# ADR: Stored category colours move once to one brightness that clears 3:1

- **Date:** 2026-09-26
- **Status:** accepted
- **Ticket:** #564 (MA-103)
- **Applies to:** `src/database/migrations/021_recolour_category_palette.ts`, `src/constants/theme.ts` (`CategoryColors`), `src/components/ui/detail_hero.tsx`, `src/modules/dashboard/screens/dashboard/components/account_card.tsx`

Category glyphs are drawn in the stored category colour, and the old palette held background tones: `#1B2B4B` reads 1.06:1 on the dark chip. Migration 021 rewrites every stored category colour that is one of the 13 old hexes to its new tone, and the category form's swatch list moves to the same 12 tones.

## 1. One brightness for both themes

Each old hex keeps its hue and saturation and takes the lightness that puts its relative luminance at 0.215. The floor is WCAG 2.2 non-text contrast, 3:1, measured on the chip fill of each theme (dark `#243044`, light `#F0EBE3`), the dark screen, the light surface and the hero gradient's middle stop `#223060`. The band that clears all five is luminance 0.187 to 0.245, so the light theme needs no second migration when it ships.

Where a glyph sits on a box tinted in its own colour, the floor is measured on the untinted fill beneath the tint, never on the composite.

## 2. A migration, not a runtime resolver

Stored values stay the truth. No code maps a stored category colour to another at read time, in this ticket or later. The seeds in 003, 009 and 012 are shipped and stay as written; 021 rewrites them on first run, as 020 does for names.

**Amended 2026-12-21 (#1068, MA-353).** A filter sheet's category option glyph is the stored colour stepped toward the text colour by `resolveAccountGlyphColor` (`src/modules/accounts/constants/account_glyph_color.ts`) until it clears 3:1 on the sheet surface and on both pill fills. The migrated tones read 2.95 to 2.98:1 on the selected pill, gold at 15%. The stored value stays the truth. `resolveCategoryTileColors` (`src/modules/budget/screens/budget/spending_plans.helpers.ts`) would step it the same way below 3:1 on the budget category tiles, which every colour the category form offers already clears.

**Amended 2026-12-24 (#1072, MA-357).** `buildSpendingPlanCardChips` (`src/modules/budget/screens/budget/spending_plans.helpers.ts`) steps a plan row chip's glyph the same way below 3:1 on that chip's fill, `CHIP_UNSELECTED_FILL`, which every stock colour already clears.

## 3. The guard is the value

The `UPDATE` matches the 13 old hexes by exact, uppercase value, never by id or `is_default`: a user who picked a swatch chose a family, and the family survives the move. `#6B7F99` (Other, Other Income) already clears the floor and is not in the list. A colour outside the list is the user's own and is never written. Every writer stores uppercase (the seeds and `CategoryColors`), so a lowercase variant is treated as a user colour. The `SET` names `color` alone; `updated_at` does not move on any row.

## 4. The accounts palette is a separate list

`AcctTokens`, `ACCOUNT_PALETTE`, `DEFAULT_ACCOUNT_COLOR` and the account tile and badge resolvers do not move. The dashboard account card's fallback for a null account colour is `DEFAULT_ACCOUNT_COLOR`, not the first category swatch.

## 5. A money figure is never in a category colour

Label text painted in a category colour holds only the 3:1 glyph floor, so it is allowed only beside its glyph on a pill tinted in the same family: the transaction detail hero pill. The commitment detail hero amount is a money figure and renders in the foreground text colour (`docs/adr/2026-08-27-money-colour-vocabulary.md`).

**Amended 2026-10-14 (#721, MA-180).** The transaction detail hero has no pill, so no label on the detail is drawn in a category colour. The category colour fills the hero's 48 tile and tints its glow. The tile glyph is `CoreTokens.text1` where it clears 3:1 on the fill and `CoreTokens.bg` elsewhere (`resolveHeroTileGlyphColor`, `detail.helpers.ts`), which clears 3:1 on every fill.

**Amended 2026-10-24 (#861, MA-260).** The commitment detail hero is the shared `src/components/ui/detail_hero.tsx`, so it fills its 48 tile in the category colour with the contrast-picked glyph, as the transaction detail hero does. `resolveHeroTileGlyphColor` now sits in `src/modules/transactions/components/transaction_row.helpers.ts`.

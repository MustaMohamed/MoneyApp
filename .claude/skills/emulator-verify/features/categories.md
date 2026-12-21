# Categories

Route `/settings/categories`. Screen `src/modules/categories/screens/settings/categories/index.tsx`, row `components/category_row.tsx`, add and edit sheet `components/add_edit_category_sheet.tsx`. Not redesigned; drawn as it is today. This file carries the colour states MA-103 needs; add the rest when a ticket reaches them.

## Reach it

- User path: Settings, then the `Categories` row (`Strings.settingsCategoriesRow`).
- Deep link: `$MQA open /settings/categories`.
- The `Expense` and `Income` segments (`Strings.categoriesTabExpense`, `categoriesTabIncome`) switch the list; the screen mounts on `Expense`.

## States

| State | Frame | Force | Proof |
|---|---|---|---|
| upgraded from 020 | no frame, MA-103 | push the MA-103 seed at schema 020 (§ Seeding and forcing states) before launch, then cold launch | `mqa db "select count(*) from categories where color in ('#1B2B4B','#4A2545','#185FA5')"` reads 0, `where color = '#ABCDEF'` reads 1, `select max(version) from schema_migrations` reads 21 |
| list row, recoloured glyph | no frame, MA-103 | the `Expense` list as it mounts | one shot of the Housing and Subscriptions rows: the glyph in `#5C7FC4` and `#B264A7` on its tint box, readable on the dark screen |
| edit sheet, migrated swatch selected | no frame, MA-103 | `Edit category` on the user category seeded on `#185FA5` (`Walk Blue`); seeded rows are locked and carry no edit button | `mqa bounds '#2381DF'` reads `selected` and it is the only one of the 12 swatch labels that does; one shot of the sheet |
| edit sheet, off-list tone unselected | no frame, MA-103 | `Edit category` on the user category on `#ABCDEF` (`Walk Own`); the seed-only tones (`#3E8F6A`, `#6B7F99`) sit on locked seeded rows, so this is the reachable case of a tone no swatch offers | `mqa bounds` over the 12 swatch labels reads no `selected`; one shot of the sheet |
| add sheet, first swatch default | no frame, MA-103 | `Add Category` (`Strings.categoriesAddBtn`), then `scroll down` inside the sheet | `mqa bounds '#5C7FC4'` reads `selected` on open, and no other swatch does; one shot of the swatch row |
| add button, large font | no frame, MA-130 | the categories screen; the `Font scale` force (README) at 1.0 and 2.0 | the `Button proof` (README) on the add button; one crop at 2.0 |
| add and edit sheet, large font | no frame, MA-130 | the add button, then a category row; the `Font scale` force (README) at 1.0 and 2.0 | the `Button proof` (README) on the sheet's footer buttons on each; one crop per sheet at 2.0 |
| delete dialog, large font | no frame, MA-130 | delete on a custom category that no transaction, commitment or budget uses (the seeded database's custom categories all have a transaction, so add a category first, or seed an unused custom row; a spending plan alone still opens this dialog); its `Delete category` is the last match when that row sits last (Gotchas); the `Font scale` force (README) at 1.0 and 2.0 | the `Button proof` (README) on the dialog's two buttons; one crop at 2.0 |
| reassign sheet, large font | no frame, MA-130 | delete on a custom category that a transaction, a commitment or a budget uses; the `Font scale` force (README) at 1.0 and 2.0 | the `Button proof` (README) on the sheet's footer buttons; one crop at 2.0 |
| reassign sheet, what it moves | no frame, audit H5 and H9 | seed one custom category with a budget alone, and one with two transactions, a commitment, two budgets and a spending plan; delete on each | the line under the title counts only the kinds the category has, as `mqa bounds '~will be moved'` reads it; after `Move & Delete`, `mqa db` reads the same budgets, transactions and commitments on the target, and the budget, transactions and commitments screens show them with no restart; with an income on the month and a month group on the source alone, `50/30/20` lists the target under that group |
| reassign sheet, budget collision | no frame, audit H9 | seed two budgets in one month whose names differ only in letter case, one on the custom category and one on a target; delete, pick that target, `Move & Delete` | the sheet stays open and names the budget and its month; `mqa db` reads no row changed; another target then moves everything |
| load error retry, large font | no frame, MA-130 | source force: `throw new Error('forced')` as the first line of the `try` in `loadOwned` (`src/modules/categories/store/category.store.ts`) on a cold launch, so the screen mounts on `initialError`; reverted after; the `Font scale` force (README) at 1.0 and 2.0 | the `Alert proof` (README) and the `Button proof` (README) on the retry button; one crop at 2.0 |
| header back button tap band | no frame, MA-194 | the user path, Settings then the `Categories` row, at font scale 1.0; `mqa bounds 'label="Go back"'`, bounds in px as dp × 2.625 rounded; `tapxy` at the centre of its top and bottom edges 1 dp inside `HEADER_ACTION_HIT_SLOP.leading` (5 dp on `Pixel_2_API_34`, so 11 px outside the box) and 1 dp past it (16 px), one `tapxy` 3 px right of its right edge, `Categories` reopened between taps, then one `tapxy` 11 px left of its left edge | the box reads 36 by 36 ± 1 dp, its left edge 16 dp from the screen's, as on `main`; each of the two taps inside the slop lands on Settings, inside `NATIVE_HEADER_BACK_PADDING`, and each of the two past it stays on `Categories`; the right tap stays on `Categories`, since the side toward the title takes no slop (MA-236); the left tap stays on `Categories`, since the native header clips its left item at that item's edge (Decisions 2026-10-17); the 1.0 header crop matches `main` |
| add and edit category sheet, close the sheet does not carry out | no frame, MA-219 | the **Undone close** force (README); settings categories, then add, and once a category's edit; then the sheet's close: its close button, Back, or a drag down from `sheet-header` | the **Undone close** proof (README): the sheet reads closed at rest, the screen under it as read before the open, and `mqa db` counts unchanged; one shot after the close |
| reassign category sheet, close the sheet does not carry out | no frame, MA-219 | the **Undone close** force (README); settings categories, then a category with transactions, delete, and its reassign step; then the sheet's close: its close button, Back, or a drag down from `sheet-header` | the **Undone close** proof (README): the sheet reads closed at rest, the screen under it as read before the open, and `mqa db` counts unchanged; one shot after the close |

## Outbound

| Action | Lands on | Back lands on |
|---|---|---|
| `Edit category` on a row | the edit sheet over this screen | this screen |
| `Add Category` | the add sheet over this screen | this screen |
| `Delete category` on a custom row | the delete dialog, or the reassign sheet when a transaction, a commitment or a budget uses the category | this screen |
| Back | Settings | n/a |

## Gotchas

- Seeded rows (`is_default = 1`) show a lock and no edit or delete button; only custom rows open the edit sheet.
- Every custom row's buttons carry the same labels, `Edit category` and `Delete category`; take the match whose `y` sits on the row's name from `mqa bounds 'label="Edit category"'` and `tapxy` its centre. `bounds` prints dp and `tapxy` presses device pixels, so multiply by 2.625.
- Close a sheet with `$MQA tap 'id="sheet-close-btn"'`. The swatch row sits below the sheet's fold on the Pixel_2 until the sheet scrolls.
- `open /settings/categories` onto the screen already showing keeps its scroll position; wait on `Expense`, not on a row.
- Each swatch's accessibility label is its hex and its `selected` state is `selectedColor === c`, so `mqa bounds label="<hex>"` is the whole proof of the selection; the ring is only the look.
- A migrated category and a fresh install hold the same tones; the fresh-install side is `__tests__/category_colour_contrast.test.ts`, not a walk.

## Seeding and forcing states

The mechanics are `README.md` § Seeding and forcing states. The MA-103 seed below is the one every MA-103 state in the feature files names; build it on the host with `better-sqlite3` and push it before launch.

Two states need a schema-020 database: `upgraded from 020`, and `edit sheet, migrated swatch selected`, whose `Walk Blue` must still hold `#185FA5` when 021 runs so it lands on the `#2381DF` swatch; a seed built at schema 21 leaves it on `#185FA5` and no swatch reads `selected`. Schema 020 is every migration up to 20 and `schema_migrations` rows 1 to 20, so the seeded categories and `Walk Blue` still hold the old hexes and the launch runs 021 over them. Every other MA-103 state needs only a database holding the rows below, at any schema, because a fresh install holds the same tones.

- `app_settings`: `base_currency = EGP`, `onboarding_complete = true`, `usd_rate = 50`, `usd_rate_manual_override = false`, and `usd_rate_fetched_at` and `usd_rate_updated_at` set to one ISO timestamp. Without `onboarding_complete` the launch lands on N1.
- Account `acc_walk`, `Walk Bank`: a bank in EGP, opening balance 50,000, current balance 36,950 (the opening less the three expenses), colour `#1B2B4B`.
- Two custom expense categories, `is_default = 0`, icon `tag-outline`: `cat_walk_blue`, `Walk Blue`, on `#185FA5`, sort order 100; `cat_walk_own`, `Walk Own`, on `#ABCDEF`, sort order 101.
- Three EGP expenses on `acc_walk`, dated today, `egp_amount` equal to `amount`: `tx_housing` on `cat_housing`, 12,000, note `Rent`, 10:00; `tx_bills` on `cat_bills`, 800, note `Electricity`, 11:00; `tx_subs` on `cat_subscriptions`, 250, note `Netflix`, 12:00.
- Commitment `cmt_rent`, `Walk Rent`: fixed 12,000 EGP on `cat_housing`, every 1 month, starting on the 5th of an earlier month this year, account `acc_walk`. One payment, `cpay_rent_oct`, due the 5th of next month, amount due 12,000 EGP, on `acc_walk`, with no paid or skipped date, so it reads `Upcoming` from its dates (`domain/payment_state.ts`). The launch backfills a payment for every monthly due date from the start date that has none, up to 64 dates: each past month's reads `Overdue`, the current month's `Overdue` after the 5th, `Due` on it and `Upcoming` before it, and every later month's `Upcoming`.
- Budget `bud_housing` on `cat_housing`, named `Housing`, limit 15,000, `effective_from` the current month as `YYYY-MM`.

The ids open their screens by deep link: `/accounts/acc_walk`, `/transactions/detail/tx_housing`. The commitment detail opens from its list row (`commitment_detail.md` § Gotchas).

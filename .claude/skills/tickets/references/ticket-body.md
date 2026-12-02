# Ticket standard

Every task issue has this body. `/issue-review` rejects a body that skips a heading or leaves Acceptance empty. No section but Context holds code, technical design or a file path, because design is planning's job at delivery. Copy, Screen checks, Decisions and Context's `Consumes` and `Produces` apply from a ticket's next `/issue-review`. A body at Ready For Development or later may lack them, and no step adds them.

```markdown
Part of #378 · Depends on MA-014 (#380) · Verify emulator · Flags none · Reviewed none

## Task Definition
Two or three lines on what this task is about.

## Goal
One paragraph on what this task achieves and what it unlocks.

## Acceptance
- Short points on what must be true to accept the task.

## Rules
- Each bullet is a product rule: what the app does and never does, in behaviour and results. A rule shared with the parent is restated here in plain words.

## Copy
- One bullet per string the task adds or alters, verbatim, with where it shows, or `none`. A string that counts gives its singular, plural and zero forms.

## Screen checks
- One row per screen state the change alters, `<features file> · <state> · <risk>`, or `none`. The file is a name under `.claude/skills/emulator-verify/features/`, never a path. The state is a name from that file's States table, or a name followed by `new`. The row copies nothing else from that file. The risk names, in these words, each condition the state meets, or reads `none`: a new component, a height that is not a whole number of dp, a font scale above 1.0, a swipe or a drag, and a clipped or rounded container. The `device` lines of `.claude/skills/boundaries/references/invariants.md` take no row, since the invariant pass of `.claude/skills/emulator-verify/features/README.md` proves them on every screen the PR touches. A `large font` row still stays for the task's own states. A migration ticket has one row, for the upgraded database as it opens on the first screen. `/tickets` and `/boundaries` write `none`, and `/issue-review` writes the rows. A class ticket's rows follow Context's `Grep:` bullet and come from the family check at `/land` triage or from S3b's rewrite at review.

## Decisions
- One line per answer to a question on this task, or a line copied unchanged from the parent's Decisions, as `<yyyy-mm-dd> · <question> · <option chosen> · <who chose> · <step>`, or `none`. For a decision taken as built, `/land` writes `<yyyy-mm-dd> · <decision> · as built · <who> · /land`, per `.claude/skills/land/references/merge.md` § Write-back.

## Links
- Designs, attachments and the epic, or `none`.

## Out of scope
- Short points on what this task is not for, each with the owning task. Another site of this task's own defect, meaning the same check, resolver, slot or string, belongs in Acceptance and never here. A task that fixes a defect fixes it at every site that one `git grep` finds.

## Context
- What the code shows today, for whoever delivers this without the conversation: the screen or path, what happens now and what should happen, reproduction steps, the files and symbols involved, prior art, and the danger surfaces met. `/boundaries` fills it on a task.
- Grep: <command> · <count> sites. Only a class ticket has this bullet, and never in Acceptance. A class ticket also has one Acceptance line per site, in outcome words, and one Screen checks row per screen state a site changes, or `none` when no site changes what a screen shows.
- Consumes: the contract this task takes from a sibling ticket, and the ticket that ships it, or `none`.
- Produces: the contract this task hands a sibling ticket, and the ticket that reads it, or `none`.
- Reuse: the parent epic's Reuse row for each screen this task owns, copied with its screen, shared pieces, path and owner, or `none`.
- Size: <k> files under src/, ~<counted> lines (<raw> × <factor>), at <sha>: each path with `~<n> new`, `~<n> changed` or `not counted`. It is the last bullet of Context, per `splitting.md` § Size gate. No other section has a bullet starting `Size:`, since `board.sh` and `board_size.mjs` read the last one.
```

## Header line

| Field | Values |
|---|---|
| Part of | the parent issue number, or `none` for a task recorded on its own |
| Depends on | `MA-nnn (#N)` list, or `nothing`. Real dependencies only |
| Verify | `emulator` when the task changes what a screen shows, directly or through a shared component the screen mounts, else `none`. On a body with `Screen checks`, `emulator` if and only if that section has a row, binding from the first `/issue-review`. A repository test asserts a write |
| Flags | any of `data-loss migration`, `money path`, `native change`, `user copy`, `secure store`, else `none`, from CLAUDE.md's critical triggers. A change is a `money path` when it computes, converts, rounds, stores or parses a money figure, new or changed, as the `money-rules` skill scopes money code: a sum, a difference, a currency conversion, a percent, a sign that picks a label or a colour. An existing helper applied to new inputs or a new set of rows makes a new figure. Only a figure that existing code already produces from the same inputs, shown in a new place, needs no Flag |
| Reviewed | `none` when written. `/issue-review` writes the date on a split parent or a leaf whose body passes with no open ask. No step writes it while `bash scripts/board.sh questions <n>` lists an open question record on the issue, so a run ended on a deferred question leaves the issue at Defined. `board.sh promote` moves only a dated leaf under a dated parent. The date stays until a rewrite of the body by `/boundaries` or `/tickets` resets it to `none` |

The title is `MA-nnn — <title>`, with the number from `bash scripts/board.sh next-ma`.

## Writing an answer

A step that writes an answer into Acceptance or Rules writes, in the same edit:

- one Decisions line
- the Copy bullet, when the answer settles a string
- the Screen checks row, when the answer settles a screen state, except at `/boundaries`

A site `/land` adds to an open ticket's Acceptance brings its Copy bullet and Screen checks row the same way, with no Decisions line. Each line, bullet or row replaces its section's `none`, and Verify then follows the rows, per the header table. These writes apply to a task body that has these sections or gains them in the same edit. A body at Ready For Development or later without them gets none of them. On an epic, an answer writes its Rules line and nothing else, at `/issue-review` and at `/queue asks` alike. It writes no Decisions line and no section that `.claude/skills/epic/references/epic-body.md` lacks.

## Filled example, MA-015

This is the body after its first `/issue-review`.

```markdown
Part of #378 · Depends on MA-014 (#380) · Verify emulator · Flags none · Reviewed 2026-09-08

## Task Definition
An accounts list screen at `/accounts`, opened from a "see all" entry on the dashboard account carousel. Shows every active account; empty state included.

## Goal
Accounts get a home of their own. Today they are reachable only by scrolling the dashboard carousel; after this task one tap from the dashboard shows all of them in one place, ready for the reorder, archive and detail work that follows.

## Acceptance
- "See all" on the dashboard carousel opens `/accounts`.
- Every active account is listed, in carousel order, with balance and currency.
- With zero accounts the empty state shows, with an add-account action.
- Archived accounts do not appear.
- The tab bar is unchanged, five tabs.

## Rules
- Account names are unique; the list never shows two rows with one name.
- No new tab; the list is reached from the dashboard only.
- Screens follow the approved mockup states exactly: populated, empty.

## Copy
- Carousel entry: `See all`.
- Empty state title: `No accounts yet`.
- Empty state body: `Add your first account to get started.`
- Empty state action: `Add Account`.

## Screen checks
- accounts_list.md · populated, all five types · a new component
- accounts_list.md · no accounts at all · a new component

## Decisions
- 2026-09-08 · Which states does the list follow? · A, the approved mockup states exactly: populated, empty · the user · /issue-review

## Links
- Mockup (MA-014): pending
- Epic: #378

## Out of scope
- Drag-to-reorder, MA-016
- Archived section and unarchive, MA-017
- Account detail redesign, MA-018

## Context
- none
- Consumes: the populated and empty mockup states, MA-014 (#380).
- Produces: the `/accounts` route and its list rows, which MA-016, MA-017 and MA-018 build on.
- Size: 13 files under src/, ~284 lines (258 × 1.10), at `91d25998`: `src/app/(app)/accounts/index.tsx` ~1 new, `src/constants/strings.ts` ~12 changed, `src/constants/theme.ts` ~10 changed, `src/modules/accounts/constants/account_row_a11y_label.ts` ~18 new, `src/modules/accounts/screens/accounts/list/accounts_list.geometry.ts` ~30 new, `src/modules/accounts/screens/accounts/list/accounts_list.hook.ts` ~45 new, `src/modules/accounts/screens/accounts/list/components/account_list_row.tsx` ~60 new, `src/modules/accounts/screens/accounts/list/index.tsx` ~40 new, `src/modules/dashboard/screens/dashboard/components/total_balance_strip.tsx` ~8 changed, `src/modules/dashboard/screens/dashboard/dashboard.hook.ts` ~6 changed, `src/modules/dashboard/screens/dashboard/index.tsx` ~4 changed, `src/modules/onboarding/screens/onboarding/more_accounts/components/account_row.tsx` ~14 changed, `src/modules/onboarding/screens/onboarding/more_accounts/more_accounts.geometry.ts` ~10 changed
```

## Context on a defect, MA-013

```markdown
## Context
- Screen: the account-type grid in the add-account form, on both paths that render it, onboarding N2 and in-app add account. Tap a type tile; the lit tile reads like its neighbours.
- Today: `src/modules/accounts/components/account_form/account_type_tile.tsx` gives the selected and unselected states the same `backgroundColor`, lines 43 to 51; the only active fill is a `LinearGradient` in the hero navy palette from `src/components/ui/hero_gradient.ts` over a surface a few percent darker, plus a `HeroGlow` clipped by the box's `overflow: hidden`.
- Wanted: the lit tile per `docs/scopes/MA-onboarding-redesign/assets/mockup.html` lines 508 to 534, a gradient at 135 degrees with a 60% stop, corner glow, inset highlight and shadow.
- Prior art: #226 created the tile, #359 last changed its selected colours. The house pattern for a lit selectable is `bg-accent/15` plus a gold border, `src/modules/onboarding/screens/onboarding/welcome/components/currency_choice.tsx`.
- Danger: none of migrations, money, onboarding resume, routes or native config. `hero_gradient.ts` is shared by six screens; the fix stays in the tile's own constants. No test asserts the tile's selected background.
- Consumes: none; the tile reads the `theme.ts` tokens already on main.
- Produces: none; no sibling ticket reads the tile's selected fill.
- Size: 2 files under src/, ~40 lines (36 × 1.10), at `4ec43423`: `src/modules/accounts/components/account_form/account_type_tile.tsx` ~30 changed, `src/constants/theme.ts` ~6 changed
```

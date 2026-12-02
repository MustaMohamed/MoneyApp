# Splitting

## Three cuts, no preference order

| Cut | A task is | Fits when | Edges |
|---|---|---|---|
| delivery | a standalone part a user can use the day it merges | anything that stands alone | none, parallel |
| module | all of the parent's work inside one module, usable within that module | the parent spans modules and the contract between them is in Rules | none across modules once the contract is written |
| incremental | one step on top of the previous task's result | the work does not split into independent tasks | a chain, one depends-on per link, sequential |

## Limits on every cut

- A task has one outcome. Two outcomes are two tasks, which only the combine pass of § Combining joins.
- A task is one PR, per § Size gate.
- A chain's first link stands alone. A chain whose first link nobody can use is a layer cut, which `/issue-review` rejects.
- A prelude is the one allowed task a user cannot see. It names the task that consumes it, as MA-020 does, and it is either of these:
   - a migration or data layer a later task needs, isolated because it carries sign-off or data-loss risk
   - a shared piece one screen must change before another screen's task can take it, with the owner that its epic's Reuse row names

## Size gate

One ticket is one PR. A ticket fits when it has fewer than 400 counted lines and at most 8 plan steps. The number of files is not capped. No step and no ruling waives the gate, the user's included (#422, #575, #580 went around it at 154M to 176M tokens each, against ~86M for a ticket that fit). More scope than the gate holds is another ticket.

Every step that sizes a ticket counts it the same way, and each owns what happens over the gate:

- `/tickets` sizes each candidate at its step 1.
- `/issue-review`'s sizer sizes each leaf and recounts each bundle of § Combining, and P3 of `.claude/skills/issue-review/references/reviewer-charter.md` handles a leaf over the gate.
- `/prep`'s planner, reviewer and step 7 size the plan, and its step 4 trims a ticket over the gate.
- `/land` recounts scope added after the plan, per its hard rule 10.
- `board.sh promote` refuses a leaf whose `Size:` line is missing or over the gate.

### What counts

Only lines the diff adds under `src/` count. A modified line counts once and a deleted line counts nothing. Tests count nothing: `__tests__/`, `__mocks__/`, `src/test_helpers/` and `jest.setup.js`. Neither do Markdown anywhere, `scripts/`, `.claude/`, `docs/`, `.github/` and root files. `.claude/skills/land/scripts/pr_size.mjs` counts a merged PR the same way.

### Count

1. Build the file list from the body, not from its `Size:` line, which is the figure you are checking. List every file Context names as changing, and every file a Rule or an Acceptance line implies:
   - a shared constant: its file under `src/constants` and every consumer that reads it
   - a new component: its file and every file that mounts it
   - a new or changed string: `src/constants/strings.ts`
   - a lock, a resolver or a formatter: the helpers file that holds it
   - a hook, state or session file changed by one line: that file
   - `Verify emulator`: `.claude/skills/emulator-verify/features/<screen>.md`, not counted
2. Run the reuse scan. For each function, component, hook, resolver or constant the ticket adds, `git grep` `src/` for one that already does the job. When one exists, the ticket shares it, and every file the share touches joins the list.
3. At `/prep` only, add every file that the compiler pass of `.claude/skills/prep/references/planner-charter.md` reports.
4. Estimate the lines each file adds, from the code as it is today, and mark the file `new` or `changed`.
5. Sum the `src/` lines. Multiply the sum by the factor that `node /Users/musta/Code/projects/practice/MoneyApp/.claude/skills/land/scripts/estimate_ledger.mjs factor` prints, read from the script every time. The product is the counted figure.

The factor covers the files no estimate names, which steps 2 and 3 look for first (38 merged PRs: unnamed files added 1,635 of 10,982 lines). It is 1.10 until the ledger holds 20 merged tickets, and after that the median of merged lines over planned lines across the latest 30 tickets.

### The Size line

The count is the last bullet of the ticket's Context. It names every file on the list, counted or not, and `<k>` counts the `src/` files. A changed file outside `src/` is marked `not counted`. Test files stay off the line. The next skill that counts the ticket checks the file list, not the total.

```
- Size: <k> files under src/, ~<counted> lines (<raw> × <factor>), at `<sha>`: `<path>` ~<n> changed, `<path>` ~<n> new, `<path>` not counted
```

## Combining

Every ticket runs the full review battery, about 17M tokens before its first line, however small it is. Across 32 PRs under ~100 lines, those tickets took 25% of ship tokens for 8% of delivered lines. So `/tickets` cuts by outcome and bundles nothing, and the combine pass of `/issue-review` folds a small ticket, the guest, into another ticket, its host. A fold is a mechanical delta, never an `ask`, and step 8 of `/issue-review` is the only step that folds. A `folded into` answer to a question does nothing but name the one host that step tries for the guest. If that host does not fit, the guest stands alone.

A ticket's epic is its top ancestor, the issue you reach by following `parent` until an issue has none. Tier 4 below and `promote`'s hold both use it.

### When two tickets combine

A guest and a host combine when every line holds:

- The guest counts under 150 lines, so two tickets of 150 or more never combine.
- The two counted figures sum under 400, and a fresh sizer's recount of the bundle body returns `within`, which means under 400 lines and at most 8 plan steps. A host takes another guest while its recount stays `within`.
- Neither ticket gains a wait. With each removed from the other's Depends on, their open Depends on are the same set.
- The host has no plan yet. It is either another passing leaf under review in the same run, or an open leaf on the milestone with no open question record and no lease another run holds. That open leaf sits at Defined with a `Reviewed` date or at Ready For Development, and has a `Size:` line. A parent never hosts. A ticket that took a guest never folds itself, and a folded guest hosts nothing.

### Host order

Try hosts tier by tier, lowest MA first inside a tier. A host in tiers 1 to 3 can sit anywhere on the milestone:

1. The same screen, where both `Size:` lines name a path under one `src/modules/<m>/screens/<s>/`.
2. The same module, where both `Size:` lines name a path under one `src/modules/<m>/`.
3. One `src/` file on both `Size:` lines, or one defect family both bodies name.
4. Any host in the guest's epic.

### The fold

1. Add the guest's outcome to the host body under a bold lead-in that names the guest, with its own Acceptance lines, Rules, Copy bullets and Screen checks rows. On the header, set Verify to `emulator` when either ticket's Verify is, join both Flags lists, and set Depends on to the union of both, less each other. Write the recount's `Size:` line.
2. Comment `Cut: folded into MA-XXX (#<host>) under splitting.md § Combining; <why this host>` on the guest `<m>`, then close it and promote its parent:

   ```bash
   gh issue close <m> --reason completed --comment "MA-XXX (#<host>) carries the work"
   p=$(gh api repos/MustaMohamed/MoneyApp/issues/<m>/parent --jq .number) && bash scripts/board.sh promote "$p"
   ```

3. In every open ticket whose Depends on names the guest, on any milestone and in any column, replace the guest with the host. `promote` reads a closed guest as done, so a dependent that still named it would move early. This lists them:

   ```bash
   gh issue list --state open --limit 1000 --json number,body --jq '.[] | select(.body | split("\n")[0] | contains("(#<m>)")) | .number'
   ```

A host at Ready For Development stays there with its `Reviewed` date. The close is `--reason completed` because `promote` closes a parent only when every child closed as completed (`scripts/board.sh:185`). A fold closed as not planned holds its parent open, as #880 held #833 and #785 on 2026-10-28. The board's Item closed workflow moves the guest's row to Done. The reply names each fold and what its `promote` printed.

## Order

Tasks go in this order: dependencies first, then screens in navigation order, then interactions on those screens, and destructive flows last. Tasks with no dependencies go first. Two tasks in different epics of one milestone that touch the same module get an edge or a merge.

## The nine tickets on #378, as a worked check

- delivery: MA-013, MA-015 and MA-018
- prelude: MA-020, and MA-014 as a design prelude
- incremental: MA-016 and MA-017 build on MA-015, MA-019 builds on MA-018, and MA-021 builds on MA-017 and MA-020

MA-013, MA-015, MA-018 and MA-020 can run in parallel.

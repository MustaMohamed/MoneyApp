# Splitting

## Three cuts, no preference order

`/tickets` proposes every cut that fits, the recommendation first, and the user chooses.

| Cut | A task is | Fits when | Edges |
|---|---|---|---|
| delivery | a standalone part a user can use the day it merges | anything that stands alone | none, parallel |
| module | all of the parent's work inside one module, usable within that module | the parent spans modules and the contract between them is in Rules | none across modules once the contract is written |
| incremental | one step on top of the previous task's result | the work does not split into independent tasks | a chain, one depends-on per link, sequential |

## Limits on every cut

- A task has one outcome. Two outcomes are two tasks, except a bundle under § Floor.
- A task is one PR, per § Size gate. `/tickets` cuts a bigger one again. If the user chooses so at stop 1, it creates the task at Todo for its own `/tickets` run later instead. Keeping it whole is not a choice.
- A chain's first link stands alone. A chain whose first link nobody can use is a layer cut, and `/issue-review` rejects it.
- A prelude is the one allowed task a user cannot see. It is either of these:
   - a migration or data layer a later task needs, isolated because it carries sign-off or data-loss risk
   - a shared piece one screen must change before another screen's task can take it, with the owner that its epic's Reuse row names

  A prelude names the task that consumes it. MA-020 is one.

## Size gate

One ticket is one PR. Every step that sizes a ticket counts it the same way:

- `/tickets`, for each candidate
- `/issue-review`'s sizer, for each leaf
- `/prep`'s planner, reviewer and step 7, for the plan
- `/land`, when scope is added after the plan

A ticket fits when both hold:

- fewer than 400 counted lines
- at most 8 plan steps

The number of files is not capped.

### What counts

Only lines the diff adds under `src/` count. A modified line counts once and a deleted line counts nothing. Tests count nothing: `__tests__/`, `__mocks__/`, `src/test_helpers/` and `jest.setup.js`. Markdown anywhere, `scripts/`, `.claude/`, `docs/`, `.github/` and root files count nothing either. A file outside `src/` that the ticket changes still goes on the Size line, marked `not counted`. Test files stay off the line. `.claude/skills/land/scripts/pr_size.mjs` counts a merged PR the same way.

### Count

1. Build the file list from the body, not from its `Size:` line, which is the figure you are checking. List every file Context names as changing, and every file a Rule or an Acceptance line implies:
   - a shared constant: its file under `src/constants` and every consumer that reads it
   - a new component: its file and every file that mounts it
   - a new or changed string: `src/constants/strings.ts`
   - a lock, a resolver or a formatter: the helpers file that holds it
   - a hook, state or session file changed by one line: that file
   - `Verify emulator`: `.claude/skills/emulator-verify/features/<screen>.md`, not counted
2. Run the reuse scan. For each function, component, hook, resolver or constant the ticket adds, `git grep` `src/` for one that already does the job. When one exists, the ticket shares it. Every file the share touches joins the list.
3. At `/prep` only, run the compiler pass that `.claude/skills/prep/references/planner-charter.md` describes. Every file it reports joins the list.
4. Estimate the lines each file adds, from the code as it is today, and mark the file `new` or `changed`.
5. Sum the `src/` lines. Multiply the sum by the factor that `node /Users/musta/Code/projects/practice/MoneyApp/.claude/skills/land/scripts/estimate_ledger.mjs factor` prints. The product is the counted figure. Read the factor from the script every time, because it changes as the ledger grows.

The factor accounts for the files no estimate names. Over 38 merged PRs, the files a plan named delivered 1.05 times their estimate at the median. The files it never named added 1,635 of the 10,982 merged lines. Steps 2 and 3 find those files first. The factor is 1.10 until the ledger holds 20 merged tickets. After that, it is the median of merged lines over planned lines across the latest 30 tickets.

### The Size line

The count is the last bullet of the ticket's Context. Every file on the list appears, counted or not, and `<k>` counts the `src/` files:

```
- Size: <k> files under src/, ~<counted> lines (<raw> × <factor>), at `<sha>`: `<path>` ~<n> changed, `<path>` ~<n> new, `<path>` not counted
```

The next skill that counts the ticket checks the file list, not the total.

### The gate is hard

No step and no ruling waives the gate, including the user's. More scope than the gate holds is another ticket. Three PRs went around the gate: #422, #575 and #580. They were the three costliest `/land` runs of the 71 merged from 09-06 to 09-26. Each cost 154M to 176M tokens against ~86M for a ticket that fit, and the three spawned 8 follow-up tickets.

Each step handles a ticket over the gate this way:

- `/tickets` cuts again before it shows the split, or the user creates the task at Todo for its own run.
- `/issue-review` returns an `ask` that proposes the seam and leaves the ticket unmarked at Defined for `/tickets`. The answer is a seam or Todo, never the body kept whole.
- `board.sh promote` refuses a leaf whose `Size:` line is missing or over the gate.
- `/prep` trims the ticket at one seam, even when a ruling added the extra lines. It keeps the ticket at Ready For Development and opens the remainder as a sibling at Defined. When `/prep` finds a ticket over the gate, `/tickets` and `/issue-review` both missed it.
- `/land` recounts scope added during the PR together with the plan's figure. The scope can be a ruling, another ticket's Acceptance or a folded ticket. Over the gate, that scope leaves the PR as its own ticket.

## Floor

A task under ~100 lines outside tests runs the full review battery, about 17M tokens per PR before its first line. The 32 PRs under 100 lines took 25% of the ship tokens, 627M of 2,530M, for 8% of the delivered lines, 1,123 of 14,367.

Bundle a task that small with a sibling that changes the same screen or fixes the same defect family. The sibling is a task in this cut or an open ticket on the milestone. Bundle only while the bundle still fits the gate, recounted and written as one `Size:` line. Each outcome keeps its own Acceptance lines, under a bold lead-in that names it.

With no such sibling, the task stands alone. The bundle is the one exception to one outcome per task.

A ticket folded into an open host closes as completed, since the host carries the folded ticket's work. After the `Cut: folded into MA-XXX (#<host>) under splitting.md § Floor; …` comment on `#<m>`, run:

```bash
gh issue close <m> --reason completed --comment "MA-XXX (#<host>) carries the work"
p=$(gh api repos/MustaMohamed/MoneyApp/issues/<m>/parent --jq .number) && bash scripts/board.sh promote "$p"
```

The reply names what `promote` printed. `promote` closes a parent only when every child closed as completed (`scripts/board.sh:185`). A fold closed as not planned therefore holds its parent open. On 2026-10-28, #880 was the last open child of #833. It left #833 open, and #833's parent #785 with it, until #880 was reopened and closed as completed. The board's Item closed workflow moves the folded row to Done.

## Order

Tasks go in this order: dependencies first, then screens in navigation order, then interactions on those screens, and destructive flows last. Tasks with no dependencies go first, so the milestone shows progress on day one. Depends-on names only real dependencies. Two tasks with no edge may run in parallel, so an edge without a real dependency costs wall-clock time.

Two tasks in different epics of one milestone that touch the same module get an edge or a merge.

## The nine tickets on #378, as a worked check

| Ticket | Cut | Builds on |
|---|---|---|
| MA-013 | delivery | |
| MA-014 | prelude (design) | |
| MA-015 | delivery | |
| MA-016 | incremental | MA-015 |
| MA-017 | incremental | MA-015 |
| MA-018 | delivery | |
| MA-019 | incremental | MA-018 |
| MA-020 | prelude | |
| MA-021 | incremental | MA-017 and MA-020 |

All three cuts are in use. MA-013, MA-015, MA-018 and MA-020 can run in parallel.

# Splitting

## Three cuts, no preference order

`/tickets` proposes every cut that fits, recommendation first, and the user chooses.

| Cut | A task is | Fits when | Edges |
|---|---|---|---|
| delivery | a standalone part a user can use the day it merges | anything that stands alone | none; parallel |
| module | all of the parent's work inside one module, usable within that module | the parent spans modules and the contract between them is in Rules | none across modules once the contract is written |
| incremental | one step on top of the previous task's result | the work cannot be made independent | a chain, one depends-on per link, sequential |

## Limits on every cut

- One outcome per task. Two outcomes are two tasks, except a bundle under § Floor.
- A task is one PR, per § Size gate below. A bigger one is cut again here, or, the user's choice at stop 1, created at Todo for its own `/tickets` run later. Keeping it whole is not a choice.
- A chain's first link stands alone. A chain whose first link nobody can use is a layer cut and `/issue-review` rejects it.
- Preludes are the one allowed non-user-visible task: a migration or data layer a later task needs, isolated because it carries sign-off or data-loss risk, or a shared piece one screen must change before another screen's task can take it, the owner its epic's Reuse row names. A prelude names the task that consumes it. MA-020 is one.

## Size gate

One ticket is one PR. Every step that sizes a ticket counts it the same way: `/tickets` for each candidate, `/issue-review`'s sizer for each leaf, `/prep`'s planner, reviewer and step 7 for the plan, and `/land` when scope is added after the plan.

A ticket fits when both hold:

- fewer than 400 counted lines;
- at most 8 plan steps.

The number of files is not capped.

### What counts

Only lines the diff adds under `src/` count. A modified line counts once and a deleted line counts nothing. Tests count nothing: `__tests__/`, `__mocks__/`, `src/test_helpers/` and `jest.setup.js`. Markdown anywhere, `scripts/`, `.claude/`, `docs/`, `.github/` and root files count nothing either. A file outside `src/` that the ticket changes still goes on the Size line, marked `not counted`. Test files stay off the line. `.claude/skills/land/scripts/pr_size.mjs` counts a merged PR the same way.

### Count

1. Build the file list from the body, not from its `Size:` line, which is the figure you are checking. List every file Context names as changing, and every file a Rule or an Acceptance line implies:
   - a shared constant: its file under `src/constants` and every consumer that reads it;
   - a new component: its file and every file that mounts it;
   - a new or changed string: `src/constants/strings.ts`;
   - a lock, a resolver or a formatter: the helpers file that holds it;
   - a hook, state or session file changed by one line: that file;
   - `Verify emulator`: `.claude/skills/emulator-verify/features/<screen>.md`, not counted.
2. Run the reuse scan. For each function, component, hook, resolver or constant the ticket adds, `git grep` `src/` for one that already does the job. When one exists, the ticket shares it, and every file the share touches joins the list.
3. At `/prep` only, run the compiler pass that the planner charter describes. Every file it reports joins the list.
4. Estimate the lines each file adds, from the code as it is today, and mark the file `new` or `changed`.
5. Sum the `src/` lines and multiply the sum by the factor that `node /Users/musta/Code/projects/practice/MoneyApp/.claude/skills/land/scripts/estimate_ledger.mjs factor` prints. The product is the counted figure. Read the factor from the script every time, because it changes as the ledger grows.

The factor accounts for the files no estimate names. Over 38 merged PRs, the files a plan named delivered 1.05 times their estimate at the median, and files it never named added 1,635 of the 10,982 merged lines. Steps 2 and 3 find those files first. The factor is 1.10 until the ledger holds 20 merged tickets. After that, it is the median of merged lines over planned lines across the latest 30 tickets.

### The Size line

The count is the last bullet of the ticket's Context. Every file on the list appears, counted or not, and `<k>` counts the `src/` files:

```
- Size: <k> files under src/, ~<counted> lines (<raw> × <factor>), at `<sha>`: `<path>` ~<n> changed, `<path>` ~<n> new, `<path>` not counted
```

The next skill that counts the ticket checks the file list, not the total.

### The gate is hard

No step and no ruling waives the gate, the user's included. More scope than the gate holds is another ticket. `/prep` trims a plan past the gate at a seam, even when a ruling added the extra lines. `/land` recounts scope added during the PR, whether a ruling, another ticket's Acceptance or a folded ticket, together with the plan's figure. Over the gate, that scope leaves the PR as its own ticket.

The three PRs that went around the gate, #422, #575 and #580, were the three costliest `/land` runs of the 71 merged from 09-06 to 09-26. Each cost 154M to 176M tokens against ~86M for a ticket that fit, and the three spawned 8 follow-up tickets.

When a ticket is over the gate:

- `/tickets` cuts again before it shows the split, or the user creates the task at Todo for its own run.
- `/issue-review` returns an `ask` that proposes the seam and leaves the ticket unmarked at Defined for `/tickets`. The answer is a seam or Todo, never the body kept whole.
- `board.sh promote` refuses a leaf whose `Size:` line is missing or over the gate.
- `/prep` trims the ticket at one seam, keeps it at Ready For Development and opens the remainder as a sibling at Defined. When `/prep` finds a ticket over the gate, `/tickets` and `/issue-review` both missed it.
- `/land` makes the addition its own ticket.

## Floor

A task under ~100 lines outside tests pays the full review battery, about 17M per PR before its first line. The 32 PRs under 100 lines took 627M of 2,530M ship tokens (25%) for 1,123 of 14,367 delivered lines (8%). A task that small is bundled:

- with a sibling task in this cut, or an open ticket on the milestone, that changes the same screen or fixes the same defect family;
- only while the bundle still fits the gate, recounted and written as one `Size:` line;
- each outcome keeps its own Acceptance lines, under a bold lead-in that names it.

No such sibling: the task stands alone. The bundle is the one exception to one outcome per task.

A ticket folded into an open host closes as completed, since the host carries its work. After the `Cut: folded into MA-XXX (#<host>) under splitting.md § Floor; …` comment on `#<m>`:

```bash
gh issue close <m> --reason completed --comment "MA-XXX (#<host>) carries the work"
p=$(gh api repos/MustaMohamed/MoneyApp/issues/<m>/parent --jq .number) && bash scripts/board.sh promote "$p"
```

The reply names what `promote` printed. `promote` closes a parent only when every child closed as completed (`scripts/board.sh:185`), so a fold closed as not planned holds its parent open: on 2026-10-28 #880, the last open child of #833, left #833 open and its parent #785 with it, until #880 was reopened and closed as completed. The board's Item closed workflow moves the folded row to Done.

## Order

Dependencies first, then screens in navigation order, then interactions on those screens, destructive flows last. Tasks with no dependencies go first so the milestone shows progress on day one. Depends-on names real dependencies only; two tasks with no edge may run in parallel, so a lazy edge costs wall-clock.

Cross-epic: two tasks in different epics of one milestone that touch the same module get an edge or a merge.

## Recursion

The rules are the same at every level; only the parent changes. `/tickets <task>` cuts a task into sub-issues with the next MA numbers, at Defined, and leaves that task at Defined as a parent. The task is either one created at Todo for its own breakdown or a leaf at Defined that `/issue-review` counted over the gate; the leaf keeps its body and its children's Acceptance covers it line by line. A parent stays at Defined, is never planned, and closes when its last child closes.

## The nine tickets on #378, as a worked check

MA-013 delivery. MA-014 prelude (design). MA-015 delivery. MA-016 and MA-017 incremental on 015. MA-018 delivery. MA-019 incremental on 018. MA-020 prelude. MA-021 incremental on 017 and 020. All three cuts in use; MA-013, MA-015, MA-018 and MA-020 can run in parallel.

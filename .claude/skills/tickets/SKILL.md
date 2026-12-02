---
name: tickets
description: "Phase 3 of the define workflow: proposes how to cut a MoneyApp parent issue into tasks, drafts their bodies in the ticket standard, creates them as sub-issues, then hands to issue-review. The parent is a locked epic, a task marked for its own breakdown, or a leaf that turned out bigger than one PR. Use whenever a parent must be cut: '/tickets <parent>', 'break down epic N', 'create the tasks for N', 'split N further', or '/tickets N --rewrite' to bring existing children into the ticket standard. Not for brainstorming scope (boundaries) or reviewing the result (issue-review)."
argument-hint: "<parent issue number> [--rewrite]"
---

# Tickets

Cut a parent issue into tasks in the ticket standard. Each task becomes a sub-issue on the parent's milestone. The rules are the same at every level of the hierarchy. Only the parent changes.

The user decides twice: the split at stop 1 and the creation at stop 2. Write nothing to disk. Every body follows the `unslop` skill.

- Read [references/splitting.md](references/splitting.md) before step 1. It holds the cuts, their limits, the size gate, the floor and the order.
- Read [references/ticket-body.md](references/ticket-body.md), the ticket standard, before step 3.
- Check stop 1 against [question-visuals.md](../issue-review/references/question-visuals.md).

## Check the parent

Read the parent's column with `bash scripts/board.sh get <n>`. Count its sub-issues with `gh api repos/MustaMohamed/MoneyApp/issues/<n>/sub_issues --jq length`. The first row that matches decides.

| Column and body | What it is | Do |
|---|---|---|
| Defined, body starting `Scope locked`, no sub-issues | an epic | cut it |
| Todo, no sub-issues | a task created for its own breakdown | cut it. A task at Todo meant to stay one leaf goes to `/boundaries` instead |
| Defined, body in the ticket standard, no sub-issues | a leaf `/issue-review` counted over the size gate | cut it as it is, with no reset to Todo |
| Defined, Ready For Development or In Progress, with sub-issues | a parent already cut, in a column it mirrors from its children | `--rewrite` here, or `/issue-review <n>`. Never a second cut |
| Ready For Development | a leaf counted within the gate, which only `/prep` takes | reply `Next: /prep <n>` and stop |
| Planned or later | a ticket in delivery, with a branch | say so and stop |
| anything else | | say what you found and stop |

`--rewrite` needs existing children. List them with `gh api repos/MustaMohamed/MoneyApp/issues/<n>/sub_issues --jq '.[].number'`.

## Steps

1. **Read the parent and map the code.** Run `gh issue view <n>`. List the milestone's other open tickets with `gh issue list --milestone "<m>" --state open`. Send one read-only scout (`subagent_type: Explore`, `model: sonnet`) to map the modules the work touches, so the cuts follow real seams. The work is the Building list on an epic, and the Task Definition and Acceptance on a task.

   Draw the candidate cuts. Then send the same scout each candidate's tasks. It returns each task's file list, counted per [splitting.md § Size gate](references/splitting.md#size-gate). Before you show the table, cut a task at or over the gate again, or propose it at Todo for its own run. The gate is hard, so no candidate goes out over it. If a task is under ~100 lines and a same-screen or same-family sibling fits, bundle the two per [splitting.md § Floor](references/splitting.md#floor).
2. **Stop 1, the split.** For each cut in [splitting.md](references/splitting.md) that fits, build one candidate table. It shows:
   - the task titles and their edges
   - each task's files under `src/` and counted ~lines, from the scout's list
   - how many tasks run in parallel, and the longest chain
   - any task proposed for its own later breakdown

   Put the recommended option first, with the reason. For a cut that does not fit, write one line saying why. Send the candidates with their visual per [question-visuals.md](../issue-review/references/question-visuals.md). The visual draws each cut's tasks as boxes, with their edges and ~lines. Ask exactly: **"Which split?"** Wait for the answer.
3. **Draft the bodies** for the chosen cut per [ticket-body.md](references/ticket-body.md), one body per task:
   - Bring the parent's Rules over in plain words, so every ticket stands alone.
   - In Out of scope, name the owning task for each exclusion.
   - In Copy, write the strings that the parent's Rules name and the scout found for this task, verbatim. Write `none` when there are none.
   - Write `none` in Screen checks.
   - In Decisions, copy unchanged the lines of the parent's own `## Decisions` that bind this task, or write `none`. An epic has no such section.
   - In Context, write what the step-1 scout found for this task, or `none`. Follow it with `Consumes` and `Produces`, the contracts with the task's siblings in this cut. Then add `Reuse:`, the parent epic's Reuse row copied for each screen the task owns. End with the task's `Size:` line from the scout's list (§ Size gate). Every task has one.
   - Start the header line with `Part of #<n>`. Name real dependencies only in Depends on. Write `Verify emulator` when the task changes what a screen shows. Take the Flags from the header table. End with `Reviewed none`, always, because only `/issue-review` writes a date there.
   - Title each ticket `MA-nnn — <title>`. Number the tickets upward from `bash scripts/board.sh next-ma`, in order.

   When you split a leaf, make the children's Acceptance lines together cover every line of the parent's. Put each entry of the parent's Depends on in the header of the child that needs it. Leave the parent body as written. Its Acceptance now reads as the union of the children's.
4. **Stop 2, the gate.** Show the ordered table, then every body. The table gives each ticket's ID, title, depends-on, files and ~lines, and marks the tickets to be broken down later. Ask exactly: **"Create these N tickets?"** With `--rewrite`, ask exactly: **"Update these N tickets?"** On any answer but yes, revise and ask again. A rejected list costs nothing on GitHub.
5. **Create** each ticket in the order of [splitting.md § Order](references/splitting.md#order). The board's row order within a column is the priority, and nothing else records it.

   ```bash
   gh issue create --title "MA-nnn — <title>" --label "module:<x>" --milestone "<m>" --body "$BODY"   # prints the URL; the number is its last segment
   bash scripts/board.sh link <parent> <child>
   bash scripts/board.sh status <child> Defined        # created for its own breakdown: Todo
   ```

   With `--rewrite`, edit each child with `gh issue edit <child> --body "$BODY"` instead:
   - Keep the number, the title, and any existing Context, Copy, Screen checks and Decisions.
   - Where Context lacks `Consumes` and `Produces`, add them above its `Size:` line.
   - Draft Copy, Screen checks and Decisions per step 3, only where the body lacks each.
   - Write the header with `Reviewed none`.
   - Touch only a child at Todo or Defined. List a child at Ready For Development or past it as skipped, and leave it alone.

   After the last ticket, post the cut once with `gh issue comment <parent> --body "Cut: <delivery | module | incremental, or the mix named>"`. `/issue-review` checks the set against it.

   The cut leaves the parent at Defined, with `Reviewed none` on its header. A parent is never pulled or planned. It follows its first child to Ready For Development through `board.sh promote`, and it closes when its last child closes. `/issue-review` marks the parent before any child. Promote no child here, because Ready For Development is `/issue-review`'s to give.
6. **Reply** with the numbers created, each with its status, and `Next: /issue-review <parent>`, the step that makes them pullable.

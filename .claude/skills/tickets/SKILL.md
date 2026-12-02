---
name: tickets
description: "Phase 3 of the define workflow: proposes how to cut a MoneyApp parent issue into tasks, drafts their bodies in the ticket standard, creates them as sub-issues, then hands to issue-review. The parent is a locked epic, a task marked for its own breakdown, or a leaf that turned out bigger than one PR. Use whenever a parent must be cut: '/tickets <parent>', 'break down epic N', 'create the tasks for N', 'split N further', or '/tickets N --rewrite' to bring existing children into the ticket standard. Not for brainstorming scope (boundaries) or reviewing the result (issue-review)."
argument-hint: "<parent issue number> [--rewrite]"
---

# Tickets

Each task you cut is a sub-issue on the parent's milestone. The rules are the same at every level of the hierarchy. Write nothing to disk. Every body follows the `unslop` skill. Read [references/splitting.md](references/splitting.md) before step 1, and [references/ticket-body.md](references/ticket-body.md), the ticket standard, before step 3.

## Check the parent

Read the parent's column with `bash scripts/board.sh get <n>`. Count its sub-issues with `gh api repos/MustaMohamed/MoneyApp/issues/<n>/sub_issues --jq length`. The first row that matches decides.

| Column and body | Do |
|---|---|
| Defined, body starting `Scope locked`, no sub-issues | cut it |
| Todo, no sub-issues, a task created for its own breakdown | cut it. A task at Todo meant to stay one leaf goes to `/boundaries` instead |
| Defined, body in the ticket standard, no sub-issues, a leaf `/issue-review` counted over the size gate | cut it as it is, with no reset to Todo |
| Defined, Ready For Development or In Progress, with sub-issues | `--rewrite` here, or `/issue-review <n>`. Never a second cut |
| Ready For Development | reply `Next: /prep <n>` and stop |
| Planned or later | say so and stop |
| anything else | say what you found and stop |

`--rewrite` needs existing children. List them with `gh api repos/MustaMohamed/MoneyApp/issues/<n>/sub_issues --jq '.[].number'`.

## Steps

1. **Read the parent and map the code.** Run `gh issue view <n>`. List the milestone's other open tickets with `gh issue list --milestone "<m>" --state open`. Send one read-only scout (`subagent_type: Explore`, `model: sonnet`) to map the modules the work touches. The work is the Building list on an epic, and the Task Definition and Acceptance on a task.

   Draw the candidate cuts. Then send the same scout each candidate's tasks. It returns each task's file list, counted per [splitting.md § Size gate](references/splitting.md#size-gate). Before you show the table, cut a task at or over the gate again, or propose it at Todo for its own run. Cut by outcome and bundle nothing, however small a task is. `/issue-review` folds each small ticket into a related one per [splitting.md § Combining](references/splitting.md#combining).
2. **Stop 1, the split.** Build one candidate table for each cut in [splitting.md](references/splitting.md) that fits. It shows:
   - the task titles and their edges
   - each task's files under `src/` and counted ~lines, from the scout's list
   - how many tasks run in parallel, and the longest chain
   - any task proposed for its own later breakdown

   Put the recommended option first, with the reason. For a cut that does not fit, write one line saying why. Send the candidates with their visual per [question-visuals.md](../issue-review/references/question-visuals.md). The visual draws each cut's tasks as boxes with their edges and ~lines. Ask exactly: **"Which split?"** Wait for the answer.
3. **Draft the bodies** for the chosen cut, one per task, per [ticket-body.md](references/ticket-body.md). Fill these sections from the parent and the scout:
   - Copy holds, verbatim, the strings that the parent's Rules name and the scout found for this task.
   - Decisions copies unchanged the lines of the parent's own `## Decisions` that bind this task. An epic has no such section.
   - Context opens with what the step-1 scout found for this task, or `none`, and its `Size:` line comes from the scout's list.

   Number the tickets upward, in order.

   When you split a leaf, make the children's Acceptance lines together cover every line of the parent's. Put each entry of the parent's Depends on in the header of the child that needs it. Leave the parent body as written. Its Acceptance now reads as the union of the children's.
4. **Stop 2, the gate.** Show the ordered table, then every body. The table gives each ticket's ID, title, depends-on, files and ~lines, and marks the tickets to be broken down later. Ask exactly: **"Create these N tickets?"** With `--rewrite`, ask exactly: **"Update these N tickets?"** On any answer but yes, revise and ask again.
5. **Create** each ticket in the order of [splitting.md § Order](references/splitting.md#order). The board's row order within a column is the only record of priority.

   ```bash
   gh issue create --title "MA-nnn — <title>" --label "module:<x>" --milestone "<m>" --body "$BODY"   # prints the URL; the number is its last segment
   bash scripts/board.sh link <parent> <child>
   bash scripts/board.sh status <child> Defined        # created for its own breakdown: Todo
   ```

   With `--rewrite`, edit each child with `gh issue edit <child> --body "$BODY"` instead:
   - Touch only a child at Todo or Defined. List a child at Ready For Development or past it as skipped.
   - Keep the number, the title, and any existing Context, Copy, Screen checks and Decisions. Draft Copy, Screen checks and Decisions per step 3 where the body lacks them.
   - Where Context lacks `Consumes` and `Produces`, add them above its `Size:` line.

   After the last ticket, post the cut once for `/issue-review` to check the set against: `gh issue comment <parent> --body "Cut: <delivery | module | incremental, or the mix named>"`.

   The cut leaves the parent at Defined, with `Reviewed none` on its header. A parent is never pulled or planned. `board.sh promote` moves it to Ready For Development with its first child, and it closes when its last child closes. Promote no child here, because Ready For Development is `/issue-review`'s to give.
6. **Reply** with the numbers created, each with its status, and `Next: /issue-review <parent>`.

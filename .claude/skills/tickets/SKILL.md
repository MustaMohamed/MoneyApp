---
name: tickets
description: "Use when a locked epic, a task marked for its own breakdown, or a leaf that turned out bigger than one PR must be cut into tasks: '/tickets <parent>', 'break down epic N', 'create the tasks for N', 'split N further', or '/tickets N --rewrite' to bring existing children into the ticket standard. Phase 3 of the define workflow: propose the split, draft standard bodies, create as sub-issues, then hand to issue-review. Not for brainstorming scope (boundaries) or reviewing the result (issue-review)."
argument-hint: "<parent issue number> [--rewrite]"
---

# Tickets

Phase 3 of the define workflow. Cuts a parent, an epic at Defined, a task at Todo, or a leaf at Defined, into tasks in the ticket standard, as sub-issues on the parent's milestone. Two stops for the user: the split choice and the creation. Writes nothing to disk. The `unslop` skill binds every body.

## Preconditions

`bash scripts/board.sh get <n>` says one of:

- Defined, body starting with `Scope locked`, no sub-issues yet: an epic.
- Todo: a task created for its own breakdown. A task at Todo meant to stay one leaf goes to `/boundaries` instead.
- Defined, body in the ticket standard, no sub-issues: a leaf `/issue-review` counted over the size gate, cut further here as it is, with no reset to Todo.

Sub-issues: `gh api repos/MustaMohamed/MoneyApp/issues/<n>/sub_issues --jq length`. Children already exist: `--rewrite` here or `/issue-review <n>`, never a second cut; both accept the parent at Defined, Ready For Development or In Progress, the columns it mirrors from its children. A leaf at Ready For Development is refused: it was counted within the gate and only `/prep` takes it; reply `Next: /prep <n>` and stop. Planned or later: a branch exists and the ticket is in delivery; say so and stop. Anything else: say what you found and stop. `--rewrite` needs existing children: `gh api repos/MustaMohamed/MoneyApp/issues/<n>/sub_issues --jq '.[].number'`.

## Steps

1. **Read the parent and map the code.** `gh issue view <n>`; the milestone's other open tickets, `gh issue list --milestone "<m>" --state open`; one read-only scout (`subagent_type: Explore`, `model: sonnet`) maps the modules the parent's Building list, or a task's Task Definition and Acceptance, touches, so cuts follow real seams. Draw the candidate cuts, then send the same scout each candidate's tasks for their file lists per [splitting.md § Size gate](references/splitting.md): a task over the gate, or at it, is cut again before the table is shown, or proposed at Todo for its own run; the gate is hard, so no candidate is shown over it. A task under ~100 lines is bundled with a same-screen or same-family sibling per [splitting.md § Floor](references/splitting.md) when one fits.
2. **Stop 1, the split.** For each cut in [references/splitting.md](references/splitting.md) that fits, one candidate table: task titles, edges, files under `src/` and counted ~lines per task from the scout's list, how many run in parallel, longest chain, and any task proposed for its own later breakdown. Recommended option first with the reason. A cut that does not fit gets one line saying why. The candidates go out with their visual per [question-visuals.md](../issue-review/references/question-visuals.md), each cut's tasks as boxes with their edges and ~lines. Ask exactly: **"Which split?"** and wait.
3. **Draft the bodies** for the chosen cut per [references/ticket-body.md](references/ticket-body.md), one per task. Rules are copied from the parent in plain words so every ticket stands alone. Out of scope names the owning task for each exclusion. Copy: the strings the parent's Rules name and the scout found for this task, verbatim, or `none`. Screen checks: `none`. Decisions: the lines of the parent's own `## Decisions` that bind this task, copied unchanged, or `none`; an epic has no such section. Context: what the step-1 scout found for this task, or `none`, then `Consumes` and `Produces`, the contracts with its siblings in this cut, then `Reuse:`, the parent epic's Reuse row copied for each screen the task owns, ending with the task's `Size:` line from the scout's list (§ Size gate); a task always has one. Header line: `Part of #<n>`; real depends-on only; `Verify emulator` when the task changes what a screen shows; Flags from the header table; `Reviewed none`, always, since only `/issue-review` writes a date there. Titles `MA-nnn — <title>`, numbered from `bash scripts/board.sh next-ma` upward in order. Splitting a leaf: the children's Acceptance lines together cover every line of the parent's, each of the parent's Depends on lands on the child that needs it, and the parent body stays as written; its Acceptance now reads as the union.
4. **Stop 2, the gate.** Show the ordered table (ID, title, depends-on, files, ~lines, and which are to be broken down later), then every body. Ask exactly: **"Create these N tickets?"** (`--rewrite`: **"Update these N tickets?"**). Anything but yes: revise and ask again. A rejected list costs nothing on GitHub.
5. **Create**, per ticket, in order:

   ```bash
   gh issue create --title "MA-nnn — <title>" --label "module:<x>" --milestone "<m>" --body "$BODY"   # prints the URL; the number is its last segment
   bash scripts/board.sh link <parent> <child>
   bash scripts/board.sh status <child> Defined        # created for its own breakdown: Todo
   ```

   `--rewrite`: `gh issue edit <child> --body "$BODY"` keeps number, title and an existing Context, Copy, Screen checks and Decisions, and adds `Consumes` and `Produces` above the Context's `Size:` line where it lacks them. It drafts Copy, Screen checks and Decisions per step 3 only where the body lacks each, writes the header with `Reviewed none`, and touches only a child at Todo or Defined. A child at Ready For Development or past it is listed as skipped and left alone.

   Once, after the last ticket: `gh issue comment <parent> --body "Cut: <delivery | module | incremental, or the mix named>"`, so `/issue-review` can check the set against it. The parent stays at Defined, with `Reviewed none` on its header; a parent is never pulled, follows its first child to Ready For Development through `board.sh promote`, closes through its children, and `/issue-review` marks it before any child. No child is promoted here: Ready For Development is `/issue-review`'s to give.
6. **Reply** with the numbers created, each with its status, and `Next: /issue-review <parent>`, the step that makes them pullable.

## Ordering

Per [references/splitting.md](references/splitting.md) § Order. The board's row order within a column is the priority; nothing else records it.

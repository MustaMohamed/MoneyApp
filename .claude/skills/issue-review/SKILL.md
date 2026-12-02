---
name: issue-review
description: "Reviews a locked epic or task, or the tickets cut from one, in fresh read-only subagents. Applies their deltas, asks or parks each open question, and marks and promotes what passes to Ready For Development. Use after an epic is locked or tickets are created, or when a Defined issue should be checked: '/issue-review <n>', 'review epic N', 'review the tickets of N'. Never for a leaf at Ready For Development, which only /prep takes, or for reviewing code or a PR (ship)."
argument-hint: "<issue number>"
---

# Issue review

This skill is the review step of the define workflow, and the only way an issue reaches Ready For Development.

- Every lens runs in a fresh read-only subagent, so the skill can run in the session that drafted the bodies.
- The run stops for the user only at step 6, on an `ask` or an open record, and never in an unattended run.
- Ready For Development is one-way. The skill never reviews a leaf there or past it, and never moves one back. Only a record answer at step 7 edits such a leaf.
- The run's only write on disk is one lease per issue under review, outside the checkout ([queue § Lease](../queue/SKILL.md)). An unattended run works in the primary checkout.
- The `unslop` skill binds every delta.

## Preconditions

Run `bash scripts/board.sh get <n>`. Go on at Defined, and on a parent with sub-issues also at Ready For Development or In Progress, since a parent mirrors its furthest child. On a leaf at Ready For Development, reply `Next: /prep <n>` and stop. On anything else, say what you found and stop.

## What gets reviewed

Review the issue's children when it has any, otherwise the issue itself. Review only children at Defined, or at Todo for a task created for its own breakdown, and list a child at Ready For Development or past it as skipped. A split parent whose header reads `Reviewed none` is reviewed again in every round over its children, so that it is marked before they are. Every review checks a body against its own parent only.

```bash
gh api repos/MustaMohamed/MoneyApp/issues/<n>/sub_issues --paginate --jq '.[] | select(.state == "open") | .number'
gh api repos/MustaMohamed/MoneyApp/issues/<n>/parent --jq .number   # exit 1, with the error JSON on stdout, when it has none
node scripts/board_next.mjs --format json </dev/null | jq -r '.actions[] | "\(.number) \(.status)"'   # one read for every open ticket; gh project item-list needs read:org
```

## Steps

1. **Gather** what the dispatches need:
   - the bodies under review and their board Status
   - the open records on `<n>` and on each issue under review, from `bash scripts/board.sh questions <issue>`, each with its body from `gh api repos/MustaMohamed/MoneyApp/issues/comments/<id> --jq .body`
   - the parent body, when there is one
   - the milestone sheet, from the first command below. No full body enters it.
   - when you review children, the cut, from the second command

   ```bash
   gh issue list --milestone "<m>" --state all --limit 1000 --json number,title,labels,state,body --jq '.[] | {number, title, labels: [.labels[].name], state, first: (.body | split("\n")[0]), decisions: ([.body | split("\n## ")[] | select(startswith("Decisions\n"))][0] // "none")}'
   gh issue view <parent> --json comments --jq '[.comments[].body | select(startswith("Cut:"))] | last'
   ```

   Before the first dispatch, run the Entry check of [queue § Lease](../queue/SKILL.md) for `<n>` and each child under review. Then write one lease per issue, with `skill=issue-review` and `worktree=` the primary checkout. In a run that `/queue Defined` started on a parent, the parent's lease already exists, and each child's lease copies its `task=` line.

2. **Map the code.** When you review children, dispatch one read-only scout (`subagent_type: Explore`, `model: sonnet`, breadth "medium"). Per child, it lists the folders, screens, migrations, money paths, native config and user copy the child touches. It also names the child's main surface, the deepest folder under `src/modules/` that the child changes, or the child itself when it changes no code. A review of one issue gets no scout.

   **Size every leaf.** Dispatch one fresh sizer per leaf under review (`subagent_type: general-purpose`), all in one message with the scout, if any. A parent, an epic and a body at Todo get no sizer. Give each sizer:
   - [references/sizing-charter.md](references/sizing-charter.md) verbatim
   - the leaf's body and the parent body
   - the absolute path of a checkout with a real `node_modules`
   - the size factor that `node /Users/musta/Code/projects/practice/MoneyApp/.claude/skills/land/scripts/estimate_ledger.mjs factor` prints, read once per run
   - the path of `.claude/skills/tickets/references/splitting.md`

3. **Group.** Children that share a main surface form a group, in MA order, with at most four per group. A single issue is its own group, and so is a split parent under review.

4. **Dispatch** one fresh subagent per group (`subagent_type: general-purpose`), all in one message. Give each reviewer:
   - [references/reviewer-charter.md](references/reviewer-charter.md) verbatim
   - the group's bodies, each with number, title and board Status
   - the parent body, the code map, each leaf's sizer return and the milestone sheet
   - the path of the standard the bodies follow ([epic-body.md](../epic/references/epic-body.md) or [ticket-body.md](../tickets/references/ticket-body.md))
   - the paths of CLAUDE.md, `.claude/skills/emulator-verify/features/`, the invariant list `.claude/skills/boundaries/references/invariants.md`, the canvas folder `~/.ship/MoneyApp/canvas/` and `docs/adr/`

5. **Children lens**, when you review a set. In the same message as the groups, dispatch one more fresh subagent (`subagent_type: general-purpose`). Give it [references/children-lens.md](references/children-lens.md) verbatim, every body under review, the parent body, the code map, the milestone sheet, the cut and the path of the canvas folder `~/.ship/MoneyApp/canvas/`.

6. **Stop.** A record holds an `ask` when it sits on the `ask`'s issue, its `Asked by:` line names the same check id, and its `Blocks:` line names the same line. Any other `ask` is asked or parked on its own, even a second `ask` from the same check on the same issue.

   **Typed run.** Show every mechanical delta grouped by issue, with its replacement text, for step 7 to apply with no question. Then put each open record from step 1 to the user, then every `ask`, one question at a time, with the answer the evidence points to first and its visual per [question-visuals.md](references/question-visuals.md). Two kinds of `ask` never reach the user:
   - An `ask` whose `Prior art:` line names a source that answers it, or whose answer you find in the sources of [reviewer-charter.md](references/reviewer-charter.md) § Before an `ask`. Apply it as a mechanical delta citing that source, and name it under the issue in the reply.
   - An `ask` on a question an open record holds. Ask the record instead.

   An answer that names a new task becomes a Rules line naming it, for `/tickets` to cut. A typed run parks nothing. A question the user defers ends the run once step 7 has applied the mechanical deltas, and the reply says which issue waits on what.

   **Unattended run.** Ask nothing. Park every `ask` except one an open record holds, as a record per [question-record.md](references/question-record.md) on the issue it lands on. Post each with `gh issue comment <n> --body "$RECORD"` once its restatement check is done.

7. **Apply.** In every run, apply to each issue's body from step 1 every mechanical delta first, then every answer, and write it with `gh issue edit <n> --body "$BODY"`. The lock line and the title stay.
   - Write each answer per [ticket-body.md § Writing an answer](../tickets/references/ticket-body.md#writing-an-answer), its Decisions line naming the step `/issue-review`.
   - An answer whose `into:` is `#<n> Cut` edits no body. A typed run posts the chosen cut's `writes:` text once with `gh issue comment <n> --body "Cut: <text>"`. An unattended run posts no cut, because [asks.md](../queue/references/asks.md) step 4 posts it.
   - When the cut's text starts `folded into`, close `<n>` and promote its parent per [splitting.md § Floor](../tickets/references/splitting.md#floor). Take `<p>` from `gh api repos/MustaMohamed/MoneyApp/issues/<n>/parent --jq .number`, run `gh issue close <n> --reason completed --comment "<host> carries the work"`, then run `bash scripts/board.sh promote <p>`.
   - Write each open record answered at step 6 the way asks.md step 4 writes an answer, on an `into:` sibling whatever its column, and close the record per [question-record.md](references/question-record.md) § State. Its body bullets go in the one edit above, and its cut is the one comment above.
   - Edit an epic body only while it has no tickets. Once they exist, a correction is a comment on the epic plus a Rules edit on the owning ticket.
   - Edit a split parent's body like a leaf's, as the union its children serve. A delta on a parent line lands on the child that owns it, in the same round.

8. **Mark and promote.** An issue passes when every `ask` on it was answered at step 6 and its sizer, if any, returned `within`.
   - In both run kinds, replace the `Size:` line of every leaf a sizer counted with the sizer's, whether or not the leaf passes.
   - An issue for which `bash scripts/board.sh questions <n>` prints a line gets no `Reviewed` date, and keeps a date already on its header.
   - An unattended run that parked an `ask` leaves its issue in the column it sat in.
   - Never mark a leaf counted at or over the gate, whatever the answer to its size `ask`. Write the seam into its body, and keep it at Defined with `Reviewed none`.
   - A run the user ended on a deferred question marks nothing. A deferred record stays open and moves nothing.
   - In a typed run, each issue with an `ask` from this run left unanswered, deferred or never reached, reads `Reviewed none` at Defined, wherever it sat. Move it with `bash scripts/board.sh status <n> Defined`.
   - Write `Reviewed <date>`, with today's date, on the header line of each passing issue under review, split parent or leaf, with `gh issue edit <n> --body "$BODY"`. Do not mark a leaf under a parent that reads `Reviewed none`.
   - Then run `bash scripts/board.sh promote <n>` once. It acts on the children of `<n>`, or on `<n>` when it has none. It moves to Ready For Development each marked leaf with every Depends on closed and a `Size:` line within the gate, and names each leaf it refuses.
   - A parent, whether an epic or a split task, is never pulled. Promote moves it to Ready For Development with its first child, as its column mirrors its children.
   - Create and close nothing here. A ticket folded and closed at step 7 gets no `Reviewed` date.

9. **Reply.** For each issue, give `approve` or `<k> deltas applied`, its board Status after step 8, and the children skipped because they are in delivery. A ticket folded at step 7 reads `folded into #<host>`, with what its `promote` printed. Add one line with the number of dispatches and minutes, then these lines:
   - `Next: /tickets <n>` after an epic's Self review, and for each leaf counted over the gate
   - `Next: /prep <n>` for each leaf now at Ready For Development
   - `Next: /queue asks` for each issue with a parked record

   Remove every lease this run wrote, here and at every other exit.

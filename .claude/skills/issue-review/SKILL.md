---
name: issue-review
description: "Reviews a locked epic or task, or the tickets cut from one, in fresh read-only subagents. Applies their deltas, asks or parks each open question, and marks and promotes what passes to Ready For Development. Use after an epic is locked or tickets are created, or when a Defined issue should be checked: '/issue-review <n>', 'review epic N', 'review the tickets of N'. Never for a leaf at Ready For Development, which only /prep takes, or for reviewing code or a PR (ship)."
argument-hint: "<issue number>"
---

# Issue review

This skill is the review step of the define workflow, and the only way an issue reaches Ready For Development. An issue that passes gets `Reviewed <date>` on its header line, a split parent as much as a leaf. `board.sh promote` then moves a marked leaf under a marked parent once every Depends on is closed. Ready For Development means nothing is open and the ticket's count is within the size gate. The run therefore ends with every `ask` answered and written into the body, and marks and promotes in the same run.

- Every lens runs in a fresh subagent that did not write the bodies and is read-only on the repository. The skill therefore works in the session that drafted them.
- The run stops for the user only on an `ask` or an open record. An unattended run never waits on the user. It parks each `ask` as a question record, and `/queue asks` puts it to the user later.
- Ready For Development is one-way. This skill never reviews a leaf there or past it, and never moves one back. Only a record answer at step 7 edits it.
- The run's one write on disk is the lease, outside the checkout, one per issue under review ([queue § Lease](../queue/SKILL.md)). An unattended run works in the primary checkout and writes nothing to that checkout.
- The `unslop` skill binds every delta.

## References

| File | When |
|---|---|
| [references/sizing-charter.md](references/sizing-charter.md) | Paste it verbatim into each sizer at step 2. |
| [references/reviewer-charter.md](references/reviewer-charter.md) | Paste it verbatim into each group reviewer at step 4. In a typed run, step 6 checks each `ask` against its § Before an `ask`. |
| [references/children-lens.md](references/children-lens.md) | Paste it verbatim into the set reviewer at step 5. |
| [references/question-visuals.md](references/question-visuals.md) | Read it before you put any question to the user at step 6. |
| [references/question-record.md](references/question-record.md) | Read it before an unattended run parks an `ask` at step 6, and before step 7 closes an answered record. |

## Preconditions

Run `bash scripts/board.sh get <n>`. Go on when it says Defined. On a parent with sub-issues, also go on at Ready For Development or In Progress, since a parent mirrors its furthest child. On a leaf at Ready For Development, reply `Next: /prep <n>` and stop. On anything else, say what you found and stop.

## What gets reviewed

Review the issue's children when it has any, otherwise the issue itself. Among the children, review only those whose board Status is Defined, or Todo for a task created for its own breakdown. List a child at Ready For Development or past it as skipped.

```bash
gh api repos/MustaMohamed/MoneyApp/issues/<n>/sub_issues --paginate --jq '.[] | select(.state == "open") | .number'
gh api repos/MustaMohamed/MoneyApp/issues/<n>/parent --jq .number   # exit 1, with the error JSON on stdout, when it has none
node scripts/board_next.mjs --format json </dev/null | jq -r '.actions[] | "\(.number) \(.status)"'   # one read for every open ticket; gh project item-list needs read:org
```

## Lenses

Group reviewers run Self and Parent under the reviewer charter. One set reviewer runs Children under the children lens.

- **Self** runs on every issue and checks: complete against its own Goal and the code, outcomes not solutions, Rules and Acceptance assertable, shape, triggers, overlap with sibling epics. On a ticket it adds the state walk, the copy check and the `Screen checks` rows.
- **Parent** runs on any issue with a parent and checks: the parent's Rules carried, a Building bullet served, the size gate counted against the real files, Verify and Flags true to the code, Depends on real.
- **Children** runs on a set and checks: coverage both ways for Building and for Rules, edges across the set, overlap on the milestone, the cut.

An epic gets Self, then Children once its tickets exist. A leaf ticket gets Self and Parent. A task cut further gets all three over its life, one hop at a time. While its header reads `Reviewed none`, it also gets its own Self and Parent again in every round over its children, so that it is marked before they are. Each review checks a body against its own parent only. The parent was checked against its parent when it was the child.

## Steps

1. **Gather.** Collect what the dispatches need:
   - the bodies under review and their board Status
   - the open records on `<n>` and on each issue under review, from `bash scripts/board.sh questions <issue>`, each with its body from `gh api repos/MustaMohamed/MoneyApp/issues/comments/<id> --jq .body`
   - the parent body, when there is one
   - the milestone sheet: every issue on the milestone with number, title, labels, state, the first line of its body and its `## Decisions` lines. No full body enters the sheet.
   - when you review children, the cut

   ```bash
   gh issue list --milestone "<m>" --state all --limit 1000 --json number,title,labels,state,body --jq '.[] | {number, title, labels: [.labels[].name], state, first: (.body | split("\n")[0]), decisions: ([.body | split("\n## ")[] | select(startswith("Decisions\n"))][0] // "none")}'
   gh issue view <parent> --json comments --jq '[.comments[].body | select(startswith("Cut:"))] | last'
   ```

   Before the first dispatch, run the Entry check of [queue § Lease](../queue/SKILL.md) for every issue under review, `<n>` and each child it reviews. Then write one lease per issue, with `skill=issue-review` and `worktree=` the primary checkout. A run that `/queue Defined` started on a parent finds the parent's lease written, and knows it as its own by the `task=` line. It writes each child's lease with that same `task=` line.

2. **Map the code.** When you review children, dispatch one read-only scout (`subagent_type: Explore`, `model: sonnet`, breadth "medium"). Per child, it lists the folders, screens, migrations, money paths, native config and user copy the child touches. It also names the child's main surface, the deepest folder under `src/modules/` that the child changes. A child with no code surface, such as a design ticket, is its own surface. When you review one issue, dispatch no scout. The reviewer maps for itself.

   **Size every leaf the way its planner will.** Dispatch one fresh sizer per leaf under review (`subagent_type: general-purpose`). Send all of them in one message, the same message as the scout. Give each sizer:
   - [references/sizing-charter.md](references/sizing-charter.md) verbatim
   - the leaf's body and the parent body
   - the absolute path of a checkout with a real `node_modules`, since the count runs on LSP find-references
   - the size factor that `node /Users/musta/Code/projects/practice/MoneyApp/.claude/skills/land/scripts/estimate_ledger.mjs factor` prints, read once per run
   - the path of `.claude/skills/tickets/references/splitting.md`, whose § Size gate defines what counts

   A parent, an epic and a body at Todo get no sizer. The sizer's list is the count. It goes to the group reviewer beside the body, and step 8 writes it as the body's `Size:` line.

3. **Group.** Children that share a main surface form a group, in MA order, at most four per group. The fifth starts the next group. A child on two surfaces goes with its main one. A single issue is its own group. A split parent whose header reads `Reviewed none` is its own group in the same round, reviewed against its own parent.

4. **Dispatch** one fresh subagent per group (`subagent_type: general-purpose`), all in one message. Give each reviewer:
   - [references/reviewer-charter.md](references/reviewer-charter.md) verbatim
   - the group's bodies, each with number, title and board Status
   - the parent body, the code map, each leaf's sizer return and the milestone sheet
   - the path of the standard the bodies follow ([epic-body.md](../epic/references/epic-body.md) or [ticket-body.md](../tickets/references/ticket-body.md))
   - the paths of CLAUDE.md, of `.claude/skills/emulator-verify/features/` and of the invariant list `.claude/skills/boundaries/references/invariants.md`
   - the path of the canvas folder `~/.ship/MoneyApp/canvas/`, whose frames the reviewer reads with the `undrawn` lines of its `rulings.md` applied ([merge.md § Write-back](../land/references/merge.md))
   - the path of `docs/adr/`, which the reviewer reads itself before it asks anything

5. **Children lens**, when you review a set. In the same message as the groups, dispatch one more fresh subagent (`subagent_type: general-purpose`). Give it [references/children-lens.md](references/children-lens.md) verbatim, every body under review, the parent body, the code map, the milestone sheet and the cut. Also give it the path of the canvas folder `~/.ship/MoneyApp/canvas/`. The lens reads the frames there with the `undrawn` lines of the folder's `rulings.md` applied, as in step 4.

6. **Stop.**

   **Typed run.** Show every mechanical delta grouped by issue, with its replacement text. Step 7 applies them with no question. Then put each open record from step 1 to the user, then every `ask`. Ask one question at a time, with the answer the evidence points to first and its visual per [question-visuals.md](references/question-visuals.md). Do not put two kinds of `ask` to the user:
   - An `ask` whose `Prior art:` line names a source that answers it, or whose answer you find in the sources that [reviewer-charter.md](references/reviewer-charter.md) § Before an `ask` lists. Apply it as a mechanical delta with that source cited, and name it under the issue in the reply.
   - An `ask` on a question an open record holds. Ask the record instead.

   A record holds an `ask` when it sits on the `ask`'s issue, its `Asked by:` line names the same check id, and its `Blocks:` line names the same line. Any other `ask` is asked or parked on its own, including a second `ask` from the same check on the same issue.

   Each answer becomes a delta on the body it lands on. A chosen cut becomes a `Cut:` comment at step 7. Write an answer that names a new task as a Rules line naming the new task, for `/tickets` to cut afterwards. A clean review shows `approve` per issue and asks only the open records. A run with no open record and no `ask` has no stop.

   A typed run parks nothing. A question the user defers ends the run once step 7 has applied the mechanical deltas. The run marks nothing, a deferred record stays open, and the reply says which issue waits on what.

   **Unattended run.** Ask nothing. Turn each `ask` into a record per [question-record.md](references/question-record.md) on the issue it lands on. Once its restatement check is done, post it with `gh issue comment <n> --body "$RECORD"`. An `ask` on a question an open record holds is not parked again. Then apply, mark and reply as below, and end.

7. **Apply.** In every run, per issue with deltas, take the body fetched in step 1. Apply every mechanical delta first, then every answer, and write the body with `gh issue edit <n> --body "$BODY"`. The lock line and the title stay.
   - Write each answer per [ticket-body.md § Writing an answer](../tickets/references/ticket-body.md#writing-an-answer), its Decisions line naming the step `/issue-review`.
   - An answer whose `into:` is `#<n> Cut` edits no body. A typed run posts the chosen cut's `writes:` text once with `gh issue comment <n> --body "Cut: <text>"`. The next run's step 1 reads that comment. An unattended run posts no cut. [asks.md](../queue/references/asks.md) step 4 posts it once the user chooses.
   - A cut whose text starts `folded into` then closes `<n>` and promotes its parent `<p>` per [splitting.md § Floor](../tickets/references/splitting.md#floor). Take `<p>` from `gh api repos/MustaMohamed/MoneyApp/issues/<n>/parent --jq .number`. Run `gh issue close <n> --reason completed --comment "<host> carries the work"`, then `bash scripts/board.sh promote <p>`.
   - Write each open record answered at step 6 the way asks.md step 4 writes an answer, on an `into:` sibling whatever its column. Close the record per [question-record.md](references/question-record.md) § State. Its body bullets go in the one edit above, and its cut is the one comment above.
   - Edit an epic body here only while it has no tickets. Once they exist, a correction is a comment on the epic plus a Rules edit on the owning ticket.
   - Edit a split parent's body like a leaf's, as the union its children serve. A delta on a parent line lands on the child that owns it, in the same round.

8. **Mark and promote.** An issue passes when every `ask` on it was answered at step 6 and its sizer, when it has one, returned `within`.
   - In both run kinds, replace the body's `Size:` line with the sizer's on every leaf it counted, whether or not the leaf passes.
   - Give no `Reviewed` date to an issue whose `bash scripts/board.sh questions <n>` prints a line. A date already on its header stays.
   - An unattended run that parked an `ask` leaves its issue in the column it sat in.
   - Never mark a leaf counted over the gate, or at it, whatever the answer to its size `ask`. Write the seam into its body, keep it at Defined with `Reviewed none`, and say `Next: /tickets <n>` in the reply. The next run reviews its children.
   - A run the user ended on a deferred question marks nothing. A deferred open record moves nothing.
   - In a typed run, each issue with an `ask` from this run left unanswered, deferred or never reached, reads `Reviewed none` at Defined, wherever it sat. Move it with `bash scripts/board.sh status <n> Defined`.
   - For each passing issue under review, split parent or leaf, write `Reviewed <today>` on its header line with `gh issue edit <n> --body "$BODY"`. Do not mark a leaf under a parent that reads `Reviewed none`, because its parent passes first.
   - Then run `bash scripts/board.sh promote <n>` once. It acts on the children of `<n>` when `<n>` has any, and on `<n>` itself otherwise. It moves to Ready For Development every marked leaf with every Depends on closed and a `Size:` line within the gate, and names each one it refuses.
   - A parent, whether an epic or a split task, is never pulled. Promote moves it to Ready For Development with its first child, as its column mirrors its children.
   - Create and close nothing here. A ticket folded at step 7, and closed there, gets no `Reviewed` date.

9. **Reply.** For each issue, give `approve` or `<k> deltas applied`, its board Status after step 8, and the children skipped because they are in delivery. A ticket folded at step 7 reads `folded into #<host>`, with what its `promote` printed. Add one line with the number of dispatches and minutes. Then add these lines:
   - `Next: /tickets <n>` after an epic's Self review, and for each leaf counted over the gate
   - `Next: /prep <n>` for each leaf now at Ready For Development
   - `Next: /queue asks` for each issue with a parked record

   Remove every lease this run wrote, here and at every other exit.

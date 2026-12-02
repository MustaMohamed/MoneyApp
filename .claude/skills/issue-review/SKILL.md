---
name: issue-review
description: "Reviews a locked epic or task, or every open ticket cut under one, in fresh read-only subagents. Applies their deltas, asks or parks each open question, folds small tickets into related ones, and marks and promotes what passes to Ready For Development. Use after an epic is locked or tickets are created, or when a Defined issue should be checked: '/issue-review <n>', 'review epic N', 'review the tickets of N'. Never for a leaf at Ready For Development, which only /prep takes, or for reviewing code or a PR (/land)."
argument-hint: "<issue number>"
---

# Issue review

This is the define workflow's review step and the only way an issue reaches Ready For Development.

- Every lens runs in a fresh read-only subagent, so the skill can run in the session that drafted the bodies.
- The run stops for the user only at step 6, on an `ask` or an open record, and never in an unattended run.
- Ready For Development is one-way. The skill never reviews a leaf there or past it, and never moves one back. Only a record answer at step 7 and a fold, on its host and its dependents, edit such a leaf.
- The run's only writes on disk are its leases, outside the checkout ([queue § Lease](../queue/SKILL.md)). An unattended run works in the primary checkout.
- The `unslop` skill binds every delta.

## Preconditions

Run `bash scripts/board.sh get <n>`. Go on at Defined, and for a parent with sub-issues also at Ready For Development or In Progress, since a parent mirrors its furthest child. On a leaf at Ready For Development, reply `Next: /prep <n>` and stop. On anything else, say what you found and stop.

## What gets reviewed

When `<n>` has no children, review `<n>` alone. Otherwise review every open issue under `<n>`, at every depth, that sits at Defined, and each Todo child created for its own breakdown. Review a split parent, `<n>` included, only while its header reads `Reviewed none`, so that it is marked before its children. List each issue at Ready For Development or past it as skipped. Check every body against its own parent only.

```bash
gh api repos/MustaMohamed/MoneyApp/issues/<n>/sub_issues --paginate --jq '.[] | select(.state == "open") | .number'   # repeat on each number printed, to every depth
gh api repos/MustaMohamed/MoneyApp/issues/<n>/parent --jq .number   # exit 1, with the error JSON on stdout, when it has none
node scripts/board_next.mjs --format json </dev/null | jq -r '.actions[] | "\(.number) \(.status)"'   # one read for every open ticket; gh project item-list needs read:org
```

## Steps

1. **Gather** what the dispatches need:
   - the bodies under review, their board Status and their parent bodies
   - the open records on `<n>` and on each issue under review, from `bash scripts/board.sh questions <issue>`, each with its body from `gh api repos/MustaMohamed/MoneyApp/issues/comments/<id> --jq .body`
   - the milestone sheet, from the first command below. No full body enters it.
   - when `<n>` has children, the cut of each parent whose children are under review, from the second command

   ```bash
   gh issue list --milestone "<m>" --state all --limit 1000 --json number,title,labels,state,body --jq '.[] | {number, title, labels: [.labels[].name], state, first: (.body | split("\n")[0]), decisions: ([.body | split("\n## ")[] | select(startswith("Decisions\n"))][0] // "none")}'
   gh issue view <parent> --json comments --jq '[.comments[].body | select(startswith("Cut:"))] | last'
   ```

   Before the first dispatch, run the Entry check of [queue § Lease](../queue/SKILL.md) for `<n>` and each issue under review. Then write one lease per issue, with `skill=issue-review` and `worktree=` the primary checkout. In a run that `/queue Defined` started on a parent, the parent's lease already exists, and every other lease copies that lease's `task=` line.

2. **Map and size.** Send these dispatches in one message:
   - When you review children, one read-only scout (`subagent_type: Explore`, `model: sonnet`, breadth "medium"). It lists the folders, screens, migrations, money paths (new money figures included), native config and user copy each issue under review touches, and names its main surface, the deepest folder under `src/modules/` it changes, or the issue itself when it changes no code. A review of one issue gets no scout.
   - One fresh sizer per leaf under review (`subagent_type: general-purpose`), with [references/sizing-charter.md](references/sizing-charter.md) verbatim and the inputs its § Inputs lists. A parent, an epic and a body at Todo get no sizer. The size factor is what `node /Users/musta/Code/projects/practice/MoneyApp/.claude/skills/land/scripts/estimate_ledger.mjs factor` prints, read once per run.

3. **Group.** Issues under one parent that share a main surface form a group, in MA order, at most four per group. A single issue is its own group, and so is a split parent under review.

4. **Dispatch** one fresh reviewer per group (`subagent_type: general-purpose`), all in one message, with [references/reviewer-charter.md](references/reviewer-charter.md) verbatim and the inputs its § Inputs lists. The standard is [epic-body.md](../epic/references/epic-body.md) or [ticket-body.md](../tickets/references/ticket-body.md), and the canvas folder is `~/.ship/MoneyApp/canvas/`.

5. **Children lens.** When `<n>` has children, dispatch in the same message one more fresh subagent (`subagent_type: general-purpose`) per parent whose children are under review. Give it [references/children-lens.md](references/children-lens.md) verbatim and the inputs its § Inputs lists for that parent. A review of a leaf gets no lens.

6. **Stop.** A record holds an `ask` when it sits on the `ask`'s issue, its `Asked by:` line names the same check id, and its `Blocks:` line names the same line. Every other `ask` is asked or parked on its own, even a second `ask` from the same check on the same issue.

   **Typed run.** Show every mechanical delta grouped by issue, with its replacement text, for step 7 to apply with no question. Then put to the user each open record from step 1, then every `ask`, one question at a time, with the answer the evidence points to first and its visual per [question-visuals.md](references/question-visuals.md). Two kinds of `ask` never reach the user:
   - An `ask` whose `Prior art:` line names a source that answers it, or whose answer you find in the sources of [reviewer-charter.md](references/reviewer-charter.md) § Before an `ask`. Apply it as a mechanical delta citing that source, and name it under its issue in the reply.
   - An `ask` on a question an open record holds. Ask the record instead.

   An answer that names a new task becomes a Rules line naming it, for `/tickets` to cut. A typed run parks nothing. A question the user defers ends the run once step 7 has applied the mechanical deltas, and the reply says which issue waits on what.

   **Unattended run.** Ask nothing. Park every `ask` that no open record holds as a record per [question-record.md](references/question-record.md), on the issue it lands on. Post each with `gh issue comment <n> --body "$RECORD"` once its restatement check is done.

7. **Apply.** In every run, apply to each issue's body from step 1 every mechanical delta first, then every answer, and write it with `gh issue edit <n> --body "$BODY"`. The lock line and the title stay.
   - Write the sizer's `Size:` line, plus any file P3 added, on every counted leaf, passing or not.
   - Write each answer per [ticket-body.md § Writing an answer](../tickets/references/ticket-body.md#writing-an-answer), its Decisions line naming the step `/issue-review`.
   - An answer whose `into:` is `#<n> Cut` edits no body. A typed run posts the chosen cut's `writes:` text once with `gh issue comment <n> --body "Cut: <text>"`. An unattended run posts no cut, because [asks.md](../queue/references/asks.md) step 4 posts it. When the cut starts `folded into`, apply none of its option's `writes:` into the host and close nothing. Step 8 tries that host alone for the guest.
   - Write each open record answered at step 6 the way asks.md step 4 writes an answer, on an `into:` sibling whatever its column, and close the record per [question-record.md](references/question-record.md) § State. Its body bullets go in the one edit above, and its cut is the one comment above.
   - Edit an epic body only while it has no tickets. Once they exist, a correction is a comment on the epic plus a Rules edit on the owning ticket.
   - Edit a split parent's body like a leaf's, as the union its children serve. A delta on a parent line lands on the child that owns it, in the same round.

8. **Combine.** An issue passes when every `ask` on it was answered at step 6 and its sizer, if any, returned `within`. In both run kinds, fold small passing leaves into related tickets per [splitting.md § Combining](../tickets/references/splitting.md#combining), and ask nothing. A run ended on a deferred question skips this step.
   - Guests are the passing leaves under review that count under 150 lines and have no open record, smallest first, then in MA order.
   - Hosts are the tickets § Combining admits.
   - For each guest, try the hosts in § Combining's order. When a host's counted figure and Depends on fit, dispatch one fresh sizer as at step 2 on the bundle body, the host body with the guest folded in. Before you recount a host outside this run, run its Entry check. If another run holds its lease, skip that host and go on. Otherwise write its lease.
   - When a guest's last `Cut:` comment, read with step 1's second command, starts `folded into`, try only the host it names, with the same fit rules and recount. If it does not fit, the guest stands alone, and the reply says why.
   - On `within`, fold per § The fold. Otherwise try the next host.

9. **Mark and promote.**
   - Write `Reviewed <date>`, with today's date, on the header line of each passing issue under review, split parent or leaf, with `gh issue edit <n> --body "$BODY"`. Mark no leaf under a parent that reads `Reviewed none`, no folded guest, and no body at Todo. A Todo child created for its own breakdown keeps `Reviewed none`, so it keeps holding the rest of its epic.
   - An issue for which `bash scripts/board.sh questions <n>` prints a line gets no date, and keeps one already on its header.
   - An unattended run that parked an `ask` leaves its issue in the column it sat in.
   - Never mark a leaf counted at or over the gate, whatever the answer to its size `ask`. Write the seam into its body, and keep it at Defined with `Reviewed none`.
   - A run the user ended on a deferred question marks nothing. A deferred record stays open and moves nothing.
   - In a typed run, each issue with an `ask` from this run left unanswered, deferred or never reached, reads `Reviewed none` at Defined, wherever it sat. Move it with `bash scripts/board.sh status <n> Defined`.
   - Run `bash scripts/board.sh promote <issue>` once on `<n>`, and once on each parent under it with a child this run marked. When `<n>` is a leaf with a parent, run it on that parent instead. It prints a line for each leaf it skips or holds.
   - Then promote the leaves elsewhere in the epic that this review stopped holding. First remove every lease this run wrote, because `board_next.mjs` reports a leased leaf as `lease held`. Take the epic `<e>` of `<n>` per [splitting.md § Combining](../tickets/references/splitting.md#combining), and run `bash scripts/board.sh promote <p>` once for each number this prints. Each number is the parent of a listed leaf, or the leaf itself when it has no parent.

     ```bash
     node scripts/board_next.mjs --format json --scope <e> </dev/null | jq -r '.actions[] | select(.action == "marked, every Depends on closed, promote missed") | (.parent // .number)' | sort -u
     ```
   - A parent is never pulled. `promote` moves it to Ready For Development with its first child.
   - Create and close nothing here.

10. **Reply.** For each issue, give `approve` or `<k> deltas applied` and its board Status after step 9, then the issues skipped because they are in delivery. Name each fold, as `#<guest> folded into #<host>`, and each hold, with what `promote` printed. Add one line with the dispatch count and minutes, then these lines:
    - `Next: /tickets <n>` after an epic's Self review, and for each leaf counted over the gate
    - `Next: /prep <n>` for each leaf now at Ready For Development
    - `Next: /issue-review <u>` for each unreviewed leaf `<u>` that a hold names
    - `Next: /queue asks` for each issue with a parked record or a hold on an open question

    Remove every lease this run wrote, here and at every other exit.

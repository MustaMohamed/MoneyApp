---
name: prep
description: "Writes, reviews, and commits the implementation plan for one leaf ticket at Ready For Development, then moves the ticket to Planned. Use for '/prep <n>', 'prep MA-013', or any ask to plan a ready ticket before code. Also use '/prep N --replan' to plan a Planned ticket again from scratch, and '/prep N --amend' when the plan is wrong about the code, which is how /land calls it."
argument-hint: "<issue number> [--replan | --amend]"
---

# Prep

`/prep` takes one leaf ticket from Ready For Development to Planned. A typed run asks the user only at steps 4 and 6. An unattended run, as [question-record.md](../issue-review/references/question-record.md) defines it, parks instead (§ Exits). No step moves the ticket back to Todo or Defined.

## Preconditions

Run `bash scripts/board.sh get <n>` and `gh api repos/MustaMohamed/MoneyApp/issues/<n>/sub_issues --jq length`. Go on when the first prints Ready For Development and the second prints 0. Otherwise:

- If the issue has children, say that it is a parent, name the children, and stop.
- If the ticket is at Planned, print the branch and the plan URL, and stop. With `--replan`, plan again from scratch instead.
- `--amend` runs at Planned, In Progress, In Review, and Awaiting Human, and it writes no board Status.
- In any other case, say what you found and stop.

The issue body follows the [ticket standard](../tickets/references/ticket-body.md). If it lacks a section other than Copy, Screen checks, or Decisions, say that it never passed `/issue-review`, and stop.

## Roles

- **Conductor, this session.** It alone runs `gh`, commits, pushes, and writes the board, and it never writes a line of the plan.
- **Planner, probe, and reviewer.** Each dispatch is one fresh subagent with `subagent_type: general-purpose`, never a panel, and it never gets this conversation. Its prompt holds its charter from `references/` verbatim, the issue body verbatim under `## Ticket #<n>`, its report path, and § Returns verbatim, plus the parts its step lists.

## Returns

Every `/prep` dispatch returns at most 15 lines. A ticket that adds a charter carries this shape and the open list. A return holds these lines, in order, and nothing else:

1. The verdict line, required.
2. The counts line, required: `calls <n> · files <k>`, where `<k>` counts the repository files the dispatch changed: 1 when the planner wrote the plan, 0 on gaps and for the reviewer, and for the probe, the files it changed in the probe worktree. The line has no `sha`.
3. `report: <absolute path>`, followed by ` · <section> <first>-<last>` for each report section that a verdict on the open list sends the conductor to.

The report is the one file a read-only dispatch writes, and it never sits in a worktree. Its path is `~/.ship/MoneyApp/MA-XXX/prep/planner-<k>.md`, `probe-<k>.md`, or `reviewer-<r>.md`, where `<k>` counts that role's dispatches in the run and `<r>` is the review round. Each section is a `## <section>` heading, and a bare planner `plan` writes a report with no section.

**Open list.** The conductor opens a report for these verdicts only:

- gaps and `over budget` from the planner
- `findings` and `questions` from the reviewer
- a finding the planner disputes
- `differs` and a quoted refusal from the probe

It reads the range the `report:` line names with Read `offset` and `limit`, never the whole file. When a range does not start on its section's heading, it finds the heading with `grep -n '^## ' <report>`. This section does not bind a record's restatement check ([question-record.md](../issue-review/references/question-record.md)), which gets the record text alone and whose restatement the conductor reads whole.

## Steps

### 1. Read the ticket

Run `gh issue view <n> --json title,body,url`. Take the MA id and the slug from the title: `MA-013 — Account type tile fill` gives `MA-013` and `account-type-tile-fill`. The slug is lowercase and at most five words, and each run of non-alphanumerics becomes one `-`.

### 2. Set up the branch and the ticket worktree

If `gh issue develop --list <n>` shows a linked branch, reuse it. Otherwise, create the linked branch and the ticket worktree:

```bash
gh issue develop <n> --name feat/MA-XXX-<slug> --base main
git -C /Users/musta/Code/projects/practice/MoneyApp fetch origin
git -C /Users/musta/Code/projects/practice/MoneyApp worktree add .claude/worktrees/MA-XXX feat/MA-XXX-<slug>
cd /Users/musta/Code/projects/practice/MoneyApp/.claude/worktrees/MA-XXX
test -L node_modules && rm -f node_modules                                # a symlink into the primary is never kept
cmp -s package-lock.json ../../../package-lock.json \
  && { test -d node_modules || cp -c -R ../../../node_modules node_modules; } \
  || npm ci
```

If the ticket worktree already exists, reuse it.

Then run the Entry check of [queue § Lease](../queue/SKILL.md) and write the lease, with `skill=prep` and `worktree=` the ticket worktree. When `/land` calls `/prep`, always with `--amend`, the lease is `/land`'s, so run no Entry check and leave the lease at `skill=ship` past the exit. Last, EnterWorktree into the ticket worktree as [ship § Worktrees](../land/SKILL.md) states.

### 3. Dispatch the planner

Create `.work/MA-XXX/` and `~/.ship/MoneyApp/MA-XXX/prep/`, and on `--replan`, delete the old plan. Then dispatch the planner ([references/planner-charter.md](references/planner-charter.md)) with one message that also holds these parts:

- The parent body, verbatim, under `## Parent #<p>`, from `gh issue view <p> --json body --jq .body` on the `Part of` number.
- Absolute paths to the ticket worktree, its `CLAUDE.md`, the canvas folder `~/.ship/MoneyApp/canvas/`, and the output file `<worktree>/.work/MA-XXX/plan.md`.
- The `.claude/rules/` files: `review.md` always, and the others by the paths in Context, or by the modules Task Definition names when Context is `none`.
- The size factor, read once per run from `node /Users/musta/Code/projects/practice/MoneyApp/.claude/skills/land/scripts/estimate_ledger.mjs factor`.
- With `--amend`, the current plan path, the discrepancy text verbatim, and the objective "amend the plan where the code contradicts it; leave every other step as it is".

**Planner budget.** A planner dispatch, a revise included, can return `over budget`, with the partial plan at the plan path and the steps left, never gaps of step 4, in its report. Send that dispatch's message to one fresh planner with the partial plan's path and the `steps left` range added, and an objective limited to the steps left. The written steps stay as they are.

A second `over budget` ends the run:

- On a first run, typed or unattended, move the partial plan to `~/.ship/MoneyApp/MA-XXX/prep/plan-partial.md`, and take the Blocked exit with the reason `the planner ran over budget twice`. The reply names that path.
- On `--replan`, move the partial plan to the same path, and restore the committed plan with `git checkout HEAD -- .work/MA-XXX/plan.md`. Keep the ticket worktree, write nothing to the board or the issue, and reply that the replan ran over budget twice, with that path.
- Under `--amend`, return one gap to `/land`, `the planner ran over budget twice`, with the partial plan's path and the `steps left` range.

### 4. Answer the gaps

Ask no gap that a source in the planner charter's Gaps section answers. Re-dispatch the planner once with that answer and its source cited, and name both under the ticket in the reply.

The gap "sized past one PR" is a trim, never a return (Trim at a seam, below). Every other gap goes one of three ways:

- **Typed.** Show the gaps that remain as one list in one file. Each gap carries the planner's question and your recommended answer first, with its visual per [question-visuals.md](../issue-review/references/question-visuals.md). Ask exactly: **"Answer these?"** Write each answer as a body delta in Acceptance or Rules, per [ticket-body.md § Writing an answer](../tickets/references/ticket-body.md#writing-an-answer) with the step `/prep`, all in one `gh issue edit <n> --body "$BODY"` that keeps the title and every header field but Verify, and re-dispatch the planner once. A gap the user leaves open, or any gap after that re-dispatch, takes the Blocked exit with the gap in one line as the reason. Ask nothing else.
- **Unattended.** Park each gap, with the planner's pick as option A.
- **`--amend`.** Return the gaps to `/land`, never to the user.

#### Trim at a seam

Under `--amend`, the size gap takes step 7's amendment refusal, never a trim.

Read each seam the planner names. Then read every open ticket whose Depends on names `#<n>`, from `gh issue list --milestone "<m>" --state open --search "in:body #<n>"`, and note whether each needs the first part, the remainder, or both.

- With one seam, trim there with no ask, typed or unattended.
- With two or more in a typed run, show each seam as a column with its visual per [question-visuals.md](../issue-review/references/question-visuals.md), the two parts and their dependents drawn as boxes. Ask exactly **"Which seam?"**, and trim at the answer.
- With two or more in an unattended run, park one record whose options are the seams, recommended first. Each option carries `writes: Seam: <the first part's Acceptance lines in one line>` and `into: #<n> Rules`.

To trim, run these in order:

```bash
gh issue create --title "MA-nnn — <remainder title>" --label "module:<x>" --milestone "<m>" --body "$REST"   # MA-nnn from bash scripts/board.sh next-ma
bash scripts/board.sh link <parent> <new>                # skipped when <n> has no parent
bash scripts/board.sh status <new> Defined
gh issue edit <n> --body "$BODY"
gh issue edit <dependent> --body "$DEP"                  # per ticket whose Depends on names #<n> and needs the remainder
gh issue comment <n> --body "<lead> <the seam in one line>; the rest is #<new>. The Size: line missed <files>"
```

- `$REST` is a body in the ticket standard ([ticket-body.md](../tickets/references/ticket-body.md)), with every section filled or `none`. It holds the Acceptance lines that the first part does not cover, moved unchanged with the `Screen checks` and `Copy` rows that serve them, Decisions, and Rules without its `Seam:` lines. Its header is `Part of #<parent> · Depends on MA-XXX (#<n>) · Verify and Flags true to its own files · Reviewed none`, and its Context ends with the planner's `Size:` line for the remainder.
- `$BODY` is this ticket's body without those Acceptance lines and their rows, with an Out of scope line naming `MA-nnn (#<new>)` for each and the `Size:` line rewritten from the planner's count. It gains no section, and its header, title, and `Reviewed` date stay, except that Verify on a body with `Screen checks` follows the rows that remain.
- `$DEP` is a dependent's body with `MA-nnn (#<new>)` added to its header's Depends on, and nothing else changed. A dependent whose body does not show which part it needs gets the edge.
- `<lead>` is `Trimmed at /prep, seam chosen <yyyy-mm-dd>:` for a seam answered in the session, dated today, and for a Rules `Seam:` line that the planner's gap carried, dated as that line. Any other trim's `<lead>` is `Trimmed at /prep, one seam:`.

Then re-dispatch the planner once on the trimmed body. Create the remainder even when it is over the gate, since `/issue-review <new>` sends it to `/tickets`. If the trimmed body comes back over the gate, take the Blocked exit with the reason `no seam fits the gate`.

### 5. Run review round 1, with the probe beside it

Every review round dispatches a reviewer ([references/reviewer-charter.md](references/reviewer-charter.md)). Its prompt also holds the parent body under `## Parent #<p>`, the absolute plan and ticket worktree paths, the canvas folder path, and the size factor read at step 3.

The probe runs on a first run and on `--replan`, and only when the body has `## Screen checks` and the state list is not empty. The state list is the rows whose risk is not `none`, in table order, then the plan's Risks lines written `<features file> · <state>: …` that the list lacks.

Without a probe, review round 1 goes alone from the ticket worktree. With a probe, read `mqa claims` once:

- If a row is free, create the probe worktree with the commands below and EnterWorktree into it. Dispatch the probe and review round 1 in one message, on the uncommitted plan.
- If no row is free, dispatch review round 1 at once from the ticket worktree, and start the wait. When it exits, create the probe worktree, enter it, and dispatch the probe.

```bash
bash .claude/skills/emulator-verify/mqa.sh claims | grep -qw free     # the one read; exit 0 is a free row
# No free row: the wait is its own Bash call, run_in_background: true. It exits once `mqa claims` prints a free row; the touch keeps the lease live.
until bash .claude/skills/emulator-verify/mqa.sh claims | grep -qw free; do touch ~/.ship/MoneyApp/queue/leases/<n>; sleep 60; done
git -C /Users/musta/Code/projects/practice/MoneyApp worktree add --detach .claude/worktrees/MA-XXX-probe feat/MA-XXX-<slug>
cp -c -R <worktree>/node_modules /Users/musta/Code/projects/practice/MoneyApp/.claude/worktrees/MA-XXX-probe/node_modules
```

Dispatch the probe ([references/probe-charter.md](references/probe-charter.md)) with `model: sonnet`. Its prompt also holds the plan path in the ticket worktree, the probe worktree path, the state list, and the shots path `~/.ship/MoneyApp/MA-XXX/probe/`.

After the probe returns, finish in this order:

1. On a `no slot` return, wait it out on the loop above. On a `build held` return, wait on the load loop of [implement.md § Re-entry](../land/references/implement.md). Then re-dispatch the probe, with the probe worktree kept.
2. Once the probe has returned, read `mqa claims`. If it still names the probe worktree, run `bash .claude/skills/emulator-verify/mqa.sh release` from the probe worktree.
3. Once the probe and the reviewer have both returned, EnterWorktree back into the ticket worktree. Run `git worktree remove --force` on the probe worktree, then `git worktree prune`.

### 6. Revise once

The reviewer's `questions` and the probe's `differs choice` states are gaps of step 4.

- **Typed.** Wait for review round 1, and for the probe when one ran. Then ask the questions and the choices as one list and write the answers, as step 4 does, with a choice's shots in its visual.
- **Unattended.** As soon as review round 1 returns, park the reviewer's questions (§ Exits, With a probe in flight). A dispatched probe's `differs choice` states park too once it returns, with `Asked by: prep, probe, <date>`.

Then dispatch the planner once, from the ticket worktree, with every `differs fix` fact, `not probed` state, `REBUILD` verdict, finding, and answered question. The message also holds the probe and reviewer report paths and ranges, and the answered bodies. Its objective is "revise the plan for exactly these probe results and findings".

- An answered question starts no reviewer round.
- A `blocking` finding in review round 1 starts a fresh reviewer on the revised plan, with the report path of review round 1. Round 2's findings and answered questions get one more revise before step 7, and two rounds is the cap.
- Deltas only, or `approve`, go to step 7 after the revise, or with no revise when nothing came back.

Under `--amend`, a finding the planner disputes returns to `/land`, never to the user. Otherwise, a typed run puts it to the user with both sides and its visual per [question-visuals.md](../issue-review/references/question-visuals.md), and one more planner dispatch applies the ruling. An unattended run parks it, with the reviewer's side and the planner's side as options and the side you recommend as A.

### 7. Count the size gate, then commit, push, and move the board

Before the commit, run three counts over the plan file:

```bash
P=<worktree>/.work/MA-XXX/plan.md
L=/Users/musta/Code/projects/practice/MoneyApp/.claude/skills/land/scripts/estimate_ledger.mjs
F=$(node "$L" factor)
grep -cE '^### [0-9]+\.' "$P"                                                         # steps, over 8 trims
grep -c '^## Size' "$P"                                                                # 0 trims
node "$L" plan-lines "$P" | awk -v f="${F:?factor missing}" '{print $1, "x", f, "=", $1 * f}'   # the ## Size src/ sum x the factor: 400 or more trims
```

If any count is over its line, re-dispatch the planner for the seams, and trim at one as step 4 does, even when the reviewer said otherwise.

Under `--amend`, a count over its line on the amended plan refuses the amendment. Re-dispatch the planner to amend without the added scope, which becomes its own ticket, through `/tickets`, or from `/land` as a triage deferral. The branch and its commits stay.

Then run:

```bash
git -C <worktree> add .work/MA-XXX/plan.md
git -C <worktree> commit -m "plan(MA-XXX): implementation plan"        # --amend: "plan(MA-XXX): amend, <why in five words>"; --replan: "plan(MA-XXX): replan"
git -C <worktree> push -u origin feat/MA-XXX-<slug>
gh issue comment <n> --body "Plan: <blob URL of the file at the pushed commit> · <k> steps · reviewed in <r> round(s) · probe <t> tokens, <s> of <m> states"   # or "· no probe"
bash scripts/board.sh status <n> Planned                                 # --amend at In Progress: no board write
```

In the `Plan:` comment, `<t>` sums the tokens the Agent tool reports for the run's probe dispatches, and the probe's verdict line gives `<s> of <m> states`.

### 8. Reply

- The branch and the plan URL.
- Step 7's counts: the step count, the `## Size` sum, and that sum times the ledger factor.
- The planner's self-assessment paragraph, verbatim, read with `sed -n '/^## Self-assessment/,$p' <worktree>/.work/MA-XXX/plan.md`. Nothing gates on it.
- Each probed state's result from the probe's verdict line, and any refusal from the `refusal` range of its report. Without a probe, `no probe`.
- The review rounds and their verdicts, which never go into the plan.
- `Next: /land <n>`.

A ticket parked at step 4 or 6 replies with its record URLs and `Next: /queue asks`. When `/land` calls `/prep`, `/prep` sends no reply, and ship continues.

## Exits

A run that ends with no plan commit keeps the branch. A park or a Blocked exit in a run that probed posts `gh issue comment <n> --body "Plan: parked · probe <t> tokens, <s> of <m> states"` before the run ends.

**Blocked.** Run `bash scripts/board.sh status <n> Blocked`. Post `gh issue comment <n> --body "Blocked on a ruling: <reason>"`, with the reason the blocking step names. Remove the ticket worktree (`git worktree remove --force`) and the lease. Reply with the reason. The ticket returns to Ready For Development by hand, once the ruling is in its body.

**Park.** Write each question as a record per [question-record.md](../issue-review/references/question-record.md) on `<n>`, with `Left: Ready For Development`, and post it with `gh issue comment <n> --body "$RECORD"` once its restatement check is done. After the last record, run `bash scripts/board.sh status <n> Blocked`. Remove the ticket worktree (`git worktree remove --force`) and the lease. Post no `Blocked on a ruling:` comment. Reply per step 8.

**Return to `/land`.** `/land` parks what an `--amend` run returns. That run never removes the ticket worktree, because the worktree and the branch carry the implementer's commits.

**With a probe in flight.** A park or a Blocked exit stops a running slot wait with TaskStop on its task id, and dispatches no probe. It removes no worktree and no lease until a dispatched probe returns and step 5 releases its claim.

## Rules

- The plan is a file on the branch and nowhere else, not on main, not in this conversation, and not in an issue comment beyond the one-line pointer.
- A plan over any count of step 7, or with more than one product outcome outside a bundle under `splitting.md` § Combining, is the gap "sized past one PR", and no ruling makes it a plan. `.claude/skills/tickets/references/splitting.md` § Size gate defines the gate, and `/tickets` alone cuts a ticket into children.

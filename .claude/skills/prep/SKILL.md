---
name: prep
description: "Writes, reviews, and commits the implementation plan for one leaf ticket at Ready For Development, then moves the ticket to Planned. Use for '/prep <n>', 'prep MA-013', or any ask to plan a ready ticket before code. Also use '/prep N --replan' to plan a Planned ticket again from scratch, and '/prep N --amend' when the plan is wrong about the code, which is how /land calls it."
argument-hint: "<issue number> [--replan | --amend]"
---

# Prep

`/prep` is the first half of delivery. It takes one leaf ticket from Ready For Development to Planned. At the end, the ticket branch exists on GitHub, linked to the issue, and carries one commit, the reviewed plan at `.work/MA-XXX/plan.md`. `/land` starts from that commit.

The run asks the user in two places, and both are exceptional. The first is a gap the ticket cannot answer, including a choice among two or more seams (step 4). The second is a review finding the planner disputes (step 6). When a plan is over the size gate and has one seam, the run trims it there without asking. An unattended run, as [question-record.md](../issue-review/references/question-record.md) defines it, never waits on the user at either place. It parks the question and ends (§ Exits). Ready For Development is one-way. No step moves the ticket back to Todo or Defined. The `unslop` skill binds the plan and every return.

## Preconditions

Run `bash scripts/board.sh get <n>` and `gh api repos/MustaMohamed/MoneyApp/issues/<n>/sub_issues --jq length`. Go on when the first prints Ready For Development and the second prints 0. These cases differ:

- If the issue has children, it is a parent that `/tickets` cut. It closes through its children, and `/prep` never plans it. Say so, name the children, and stop.
- If the ticket is at Planned, print the branch and the plan URL, and stop. With `--replan`, plan again from scratch instead.
- `--amend` fixes a plan that is wrong about the code. `/prep` accepts it at Planned, In Progress, In Review, and Awaiting Human, the states `/land` calls it from. An amend writes no board Status.
- In any other case, say what you found and stop.

The issue body follows the ticket standard: the header line `Part of · Depends on · Verify · Flags`, then Task Definition, Goal, Acceptance, Rules, Copy, Screen checks, Decisions, Links, Out of scope, and Context. A body reviewed before Copy, Screen checks, and Decisions joined the standard lacks those three, and `/prep` plans it all the same. A body that lacks any other section never reached Ready For Development through `/issue-review`. Say so and stop.

## Roles

- **Conductor, this session.** It reads the issue, owns the branch and the ticket worktree, dispatches, commits, pushes, and writes the board. It never writes a line of the plan.
- **Planner, a fresh subagent.** It writes the plan file and its report, and nothing else. It gets the issue body and paths but never this conversation, because the implementer later gets exactly what the planner gets.
- **Probe, a fresh subagent per dispatch.** It renders the marked screen states on the emulator, in its own worktree, and returns what it saw. It writes nothing outside that worktree, its shots path, and its report.
- **Reviewer, a fresh subagent per round.** It reads the plan and returns a verdict. It edits nothing but its report.
- Subagents never run `gh`, never commit, and never push.

Each subagent's charter is a file in `references/`. The conductor pastes it verbatim at the dispatch: the planner's at step 3, and the probe's and the reviewer's at step 5.

## Returns

Every dispatch under a `/prep` charter returns at most 15 lines. This shape and the open list below bind the planner, the probe, the reviewer, and any charter added later. A ticket that adds a `/prep` charter carries both. `/land` and `/prep` share this return shape. A return holds these lines, in order:

1. The verdict line, required.
2. The counts line, required: `calls <n> · files <k>`. `<k>` is the number of repository files the dispatch changed. For the planner, it is 1 when the planner wrote the plan and 0 on gaps. For the reviewer, it is 0. For the probe, it is the number of files the probe changed in the probe worktree. No `/prep` dispatch commits, so the line carries no `sha`.
3. The `LSP:` line and the worktree Bash ran in, only where the charter asks for them.
4. Last, `report: <absolute path>`, followed by ` · <section> <first>-<last>` for each report section that a verdict on the open list sends the conductor to.

The report is the one file a read-only dispatch writes, and it never sits in a worktree. Its path is `~/.ship/MoneyApp/MA-XXX/prep/planner-<k>.md`, `probe-<k>.md`, or `reviewer-<r>.md`. In the path, `<k>` counts that role's dispatches in the run, and `<r>` is the review round. Every return names its report. Each section is a `## <section>` heading. A bare planner `plan` writes a report with no section.

**Open list.** The conductor opens a report for these verdicts only:

- gaps and `over budget` from the planner
- `findings` and `questions` from the reviewer
- a finding the planner disputes
- `differs` and a quoted refusal from the probe

It reads the range the `report:` line names with Read `offset` and `limit`, and never the whole file. When a range does not start on its section's heading, it finds the heading again with `grep -n '^## ' <report>`. This section does not bind a record's restatement check ([question-record.md](../issue-review/references/question-record.md)). That check gets the record text alone, and the conductor reads its restatement whole.

## Steps

### 1. Read the ticket

Run `gh issue view <n> --json title,body,url`. Take the MA id and the slug from the title: `MA-013 — Account type tile fill` gives `MA-013` and `account-type-tile-fill`. The slug is lowercase, each run of non-alphanumerics becomes one `-`, and it has at most five words. Read the header line. Verify and Flags shape the plan (step 3). Depends on is closed and Reviewed carries a date, or the board would not say Ready For Development.

### 2. Set up the branch and the ticket worktree

If `gh issue develop --list <n>` shows a linked branch, reuse it. Otherwise, create the branch on GitHub, linked to the issue, and then the ticket worktree:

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

The planner needs LSP, and LSP needs a real `node_modules`. When the lockfile matches the primary checkout's, the APFS clone takes ~10 s. Otherwise, `npm ci` runs. A symlink would do for the planner, but it breaks `/land`'s builds later, and `/land` reuses this worktree. If the ticket worktree already exists, reuse it, and never re-run the create.

Then run the Entry check of [queue § Lease](../queue/SKILL.md) and write the lease, with `skill=prep` and `worktree=` the ticket worktree. When `/land` calls `/prep`, which it does with `--amend` only, the lease is `/land`'s. In that case, run no Entry check. The lease keeps `skill=ship` and stays at the exit. Last, before the planner's dispatch, EnterWorktree into the ticket worktree as [ship § Worktrees](../land/SKILL.md) states.

### 3. Dispatch the planner

Create `.work/MA-XXX/` and `~/.ship/MoneyApp/MA-XXX/prep/`. On `--replan`, also delete the old plan. Then dispatch the planner with `subagent_type: general-purpose` and one message that holds these parts:

- [references/planner-charter.md](references/planner-charter.md), verbatim.
- The issue body, verbatim, under a heading `## Ticket #<n>`.
- The parent body, verbatim, under `## Parent #<p>`. `<p>` is the `Part of` number, and `gh issue view <p> --json body --jq .body` prints the body.
- Absolute paths to the ticket worktree, to `CLAUDE.md` in it, to the canvas folder `~/.ship/MoneyApp/canvas/`, and to the output file `<worktree>/.work/MA-XXX/plan.md`. The planner reads the canvas frames with the `undrawn` lines of the folder's `rulings.md` applied ([merge.md § Write-back](../land/references/merge.md)).
- § Returns, verbatim, and the report path it names.
- The `.claude/rules/` files. `review.md` always goes. The others go by the paths in Context, or by the modules Task Definition names when Context is `none`.
- The size factor, from `node /Users/musta/Code/projects/practice/MoneyApp/.claude/skills/land/scripts/estimate_ledger.mjs factor`. Read it once per run.
- With `--amend`, the current plan path and the discrepancy text verbatim, with the objective "amend the plan where the code contradicts it; leave every other step as it is".

**Planner budget.** The planner has 100 tool calls per dispatch, a revise included. At 80, it returns `over budget`, as the implementer does at its own limit. The plan written so far stays at the plan path, and the planner's report lists the steps left. Steps left are never gaps of step 4.

Then dispatch one fresh planner with the message of the dispatch that went over budget. That message is step 3's, or a revise's with its report paths, ranges, and answered bodies, and it includes § Returns. Add the partial plan's path and the report's `steps left` range. The fresh planner's objective is that dispatch's, limited to the steps left. The written steps stay as they are.

A second `over budget`, from that fresh planner, ends the run:

- On a first run, typed or unattended, move the partial plan to `~/.ship/MoneyApp/MA-XXX/prep/plan-partial.md`. Then take the Blocked exit (§ Exits) with the reason `the planner ran over budget twice`. The reply names the partial plan's path.
- On `--replan`, move the partial plan to the same path. Restore the committed plan with `git checkout HEAD -- .work/MA-XXX/plan.md`. Keep the ticket worktree, and write nothing to the board or the issue. The reply says that the replan ran over budget twice and names the partial plan's path.
- Under `--amend`, return one gap to `/land`, `the planner ran over budget twice`, with the partial plan's path and the `steps left` range (§ Exits).

### 4. Answer the gaps

A planner that returns gaps instead of a plan has succeeded. Before you show anything, read each gap against the sources that the planner charter's Gaps section lists. They are the parent body, the canvas frame with its `undrawn` rulings applied, the repo docs, and the code. Do not ask a gap that one of these sources answers. Instead, re-dispatch the planner once with the answer and its source cited. Name the gap and the source under the ticket in the reply.

The gap "sized past one PR" is a trim, never a return (Trim at a seam, below). Every other gap goes one of three ways:

- **Typed.** Show the gaps that remain as one list. Each gap carries the planner's question and your recommended answer first, with its visual per [question-visuals.md](../issue-review/references/question-visuals.md). The whole list shares one file. Ask exactly: **"Answer these?"** Each answer becomes a body delta in Acceptance or Rules, written per [ticket-body.md § Writing an answer](../tickets/references/ticket-body.md#writing-an-answer) with the step `/prep`. One `gh issue edit <n> --body "$BODY"` writes the deltas. It keeps the title and every header field but Verify. Then re-dispatch the planner once. If the user leaves a gap open, or gaps come back after the re-dispatch, take the Blocked exit. The reason is the gap in one line. Ask nothing else. The reply reports the planner's self-assessment, and nothing gates on it.
- **Unattended.** Do not ask "Answer these?". Turn each gap into a record per [question-record.md](../issue-review/references/question-record.md) on `<n>`, with the planner's pick as option A and `Left: Ready For Development`. Then take the park exit.
- **`--amend`.** Return the gaps to `/land`, which parks them. The user never sees them.

#### Trim at a seam

Under `--amend`, the size gap takes step 7's amendment refusal instead, never a trim. The added scope becomes its own ticket, which from `/land` is a triage deferral. Otherwise, a trim keeps the ticket at Ready For Development.

For each seam the planner names, read these in order:

1. The first part, with its Acceptance lines, files, and ~lines.
2. The remainder, the same way.
3. Every open ticket whose Depends on names `#<n>`, from `gh issue list --milestone "<m>" --state open --search "in:body #<n>"`. For each, note whether it needs the first part, the remainder, or both.

Then act on the number of seams:

- With one seam, trim there with no ask, typed or unattended.
- With two or more in a typed run, show each seam as a column with its visual per [question-visuals.md](../issue-review/references/question-visuals.md). Draw the two parts and their dependents as boxes. Ask exactly **"Which seam?"**, and trim at the answer.
- With two or more in an unattended run, park one record, the way you park an unattended gap above. Its options are the seams, recommended first. Each option carries `writes: Seam: <the first part's Acceptance lines in one line>` and `into: #<n> Rules`. Then take the park exit.

To trim, run these commands in order:

```bash
gh issue create --title "MA-nnn — <remainder title>" --label "module:<x>" --milestone "<m>" --body "$REST"   # MA-nnn from bash scripts/board.sh next-ma
bash scripts/board.sh link <parent> <new>                # skipped when <n> has no parent
bash scripts/board.sh status <new> Defined
gh issue edit <n> --body "$BODY"
gh issue edit <dependent> --body "$DEP"                  # per ticket whose Depends on names #<n> and needs the remainder
gh issue comment <n> --body "<lead> <the seam in one line>; the rest is #<new>. The Size: line missed <files>"
```

The commands take these values:

- `$REST` is a body in the ticket standard ([ticket-body.md](../tickets/references/ticket-body.md)), with every section filled or `none`. It holds the Acceptance lines that the first part does not cover, moved unchanged. Each line keeps the `Screen checks` and `Copy` rows that serve it. It copies Decisions, and it copies Rules without any line that starts `Seam:`. Its header is `Part of #<parent> · Depends on MA-XXX (#<n>) · Verify and Flags true to its own files · Reviewed none`. Its Context ends with the planner's `Size:` line for the remainder.
- `$BODY` is this ticket's body without those Acceptance lines and their `Screen checks` and `Copy` rows. It adds an Out of scope line naming `MA-nnn (#<new>)` for each, and it rewrites the `Size:` line from the planner's count. `$BODY` gains no section it lacked. Its header, title, and `Reviewed` date stay. The one exception is Verify on a body with `Screen checks`, which follows the rows that remain.
- `$DEP` is a dependent's body with `MA-nnn (#<new>)` added to its header's Depends on, and nothing else changed. A dependent is at Defined while `#<n>` is open, so the trim edits no Ready ticket. If a dependent's body does not show which part it needs, it gets the edge.
- `<lead>` is `Trimmed at /prep, seam chosen <yyyy-mm-dd>:` in two cases. For a seam answered in the session, the date is today. For a trim at a Rules `Seam:` line that the planner's gap carried, the date is that line's. Every other trim's `<lead>` is `Trimmed at /prep, one seam:`.

The comment names the files that the ticket's `Size:` line missed. Each one is a miss at `/issue-review`.

Then re-dispatch the planner once on the trimmed body. Create a remainder over the gate all the same. `/issue-review <new>` sends it to `/tickets`. If the trimmed body comes back over the gate again, take the Blocked exit with the reason `no seam fits the gate`.

### 5. Run review round 1, with the probe beside it

Every review round dispatches a reviewer with `subagent_type: general-purpose` and a prompt that holds these parts:

- [references/reviewer-charter.md](references/reviewer-charter.md), verbatim.
- The issue body, verbatim, under `## Ticket #<n>`, and the parent body under `## Parent #<p>`.
- The plan path and the worktree path, each an absolute path in the ticket worktree.
- The canvas folder path. The reviewer reads its frames with the `undrawn` lines of its `rulings.md` applied.
- The size factor read at step 3.
- Its report path, and § Returns verbatim.

The probe runs on a first run and on `--replan`, never on `--amend`. It runs only when the body has `## Screen checks` and the state list is not empty. The state list is the rows whose risk is not `none`, in table order. After them come the plan's Risks lines written `<features file> · <state>: …` that the list does not already hold. The probe takes the first 3 states, and the rest are `not probed`.

Without a probe, review round 1 goes alone from the ticket worktree. With a probe, read `mqa claims` once and act on it:

- If a row is free, create the probe worktree, detached at the ticket branch head, with a clone of the ticket worktree's `node_modules`. EnterWorktree into it. Dispatch the probe and review round 1 in one message, on the uncommitted plan.
- If no row is free, dispatch review round 1 at once from the ticket worktree. Run the wait in the background. When the wait exits, create the probe worktree, enter it, and dispatch the probe.

```bash
bash .claude/skills/emulator-verify/mqa.sh claims | grep -qw free     # the one read; exit 0 is a free row
# No free row: the wait is its own Bash call, run_in_background: true. It exits once `mqa claims` prints a free row; the touch keeps the lease live.
until bash .claude/skills/emulator-verify/mqa.sh claims | grep -qw free; do touch ~/.ship/MoneyApp/queue/leases/<n>; sleep 60; done
git -C /Users/musta/Code/projects/practice/MoneyApp worktree add --detach .claude/worktrees/MA-XXX-probe feat/MA-XXX-<slug>
cp -c -R <worktree>/node_modules /Users/musta/Code/projects/practice/MoneyApp/.claude/worktrees/MA-XXX-probe/node_modules
```

Dispatch the probe with `subagent_type: general-purpose` and `model: sonnet`. Its prompt holds these parts:

- [references/probe-charter.md](references/probe-charter.md), verbatim.
- The issue body, verbatim, under `## Ticket #<n>`.
- The plan path in the ticket worktree, and the probe worktree path.
- The state list.
- The shots path `~/.ship/MoneyApp/MA-XXX/probe/`.
- Its report path, and § Returns verbatim.

After the probe returns, finish in this order:

1. On a `no slot` return, wait it out on the loop above. On a `build held` return, wait on the load loop of [implement.md § Re-entry](../land/references/implement.md). Then re-dispatch the probe, with the probe worktree kept.
2. Once the probe has returned, read `mqa claims`. If it still names the probe worktree, run `bash .claude/skills/emulator-verify/mqa.sh release` from the probe worktree.
3. Once the probe and the reviewer have both returned, EnterWorktree back into the ticket worktree. Run `git worktree remove --force` on the probe worktree, then run `git worktree prune`.

### 6. Revise once

The reviewer's `questions` and the probe's `differs choice` states are gaps of step 4.

- **Typed.** Wait for review round 1, and for the probe when one ran. Then ask the questions and the choices as one list, as step 4 does. Put a choice's shots in its visual. Each answer is a body delta per step 4.
- **Unattended.** As soon as review round 1 returns, park the reviewer's questions as records and take the park exit. That park stops a slot wait that is still running and dispatches no probe (§ Exits). A probe already dispatched still returns. Park its `differs choice` states as records too, with `Asked by: prep, probe, <date>`. In an unattended run with no reviewer question, a `differs choice` parks the same way once the probe returns.

Then dispatch the planner once, from the ticket worktree, with every `differs fix` fact, `not probed` state, `REBUILD` verdict, finding, and answered question. The message also holds § Returns verbatim, the probe and reviewer report paths and ranges, and the answered bodies. Its objective is "revise the plan for exactly these probe results and findings".

What came back decides the next round:

- An answered question starts no reviewer round.
- A `blocking` finding in review round 1 starts a fresh reviewer on the revised plan, with the report path of review round 1. Round 2's findings and answered questions get one more revise. Then the plan goes to step 7. Two rounds is the cap.
- Deltas only, or `approve`, go to step 7 after the revise. If nothing came back, they go with no revise.

A finding the planner disputes goes one of three ways:

- Under `--amend`, it returns to `/land` as a gap does, and the user never sees it.
- In a typed run, it goes to the user with both sides and its visual per [question-visuals.md](../issue-review/references/question-visuals.md). One more planner dispatch applies the ruling.
- In an unattended run, park it the way step 4 parks a gap. The reviewer's side and the planner's side are options A and B, and the side you recommend is A. Then take the park exit.

### 7. Count the size gate, then commit, push, and move the board

Only the conductor runs this step. The size gate is hard ([splitting.md § Size gate](../tickets/references/splitting.md)), and there is no override to ask for. Do not rely on the reviewer to catch a plan over the gate. Before the commit, run three counts over the plan file:

```bash
P=<worktree>/.work/MA-XXX/plan.md
L=/Users/musta/Code/projects/practice/MoneyApp/.claude/skills/land/scripts/estimate_ledger.mjs
F=$(node "$L" factor)
grep -cE '^### [0-9]+\.' "$P"                                                         # steps, over 8 trims
grep -c '^## Size' "$P"                                                                # 0 trims
node "$L" plan-lines "$P" | awk -v f="${F:?factor missing}" '{print $1, "x", f, "=", $1 * f}'   # the ## Size src/ sum x the factor: 400 or more trims
```

If any count is over its line, trim the ticket the way step 4 trims for the planner's size gap. Trim even when the reviewer or a ruling said otherwise, and re-dispatch the planner for the seam.

`--amend` runs the same counts on the amended plan. If any count is over its line, refuse the amendment, and re-dispatch the planner to amend without the added scope. That scope becomes its own ticket, through `/tickets`, or from `/land` as a triage deferral. The branch and its commits stay.

Then commit, push, comment, and move the board:

```bash
git -C <worktree> add .work/MA-XXX/plan.md
git -C <worktree> commit -m "plan(MA-XXX): implementation plan"        # --amend: "plan(MA-XXX): amend, <why in five words>"; --replan: "plan(MA-XXX): replan"
git -C <worktree> push -u origin feat/MA-XXX-<slug>
gh issue comment <n> --body "Plan: <blob URL of the file at the pushed commit> · <k> steps · reviewed in <r> round(s) · probe <t> tokens, <s> of <m> states"   # or "· no probe"
bash scripts/board.sh status <n> Planned                                 # --amend at In Progress: no board write
```

In the `Plan:` comment, `<t>` is the sum of the tokens that the Agent tool reports for the run's probe dispatches. The probe's verdict line gives `<s> of <m> states`.

The plan commit is the branch's first commit, so every review reads the plan beside the code it produced. The plan never reaches main. `/land` removes the file in its last commit before the merge, and the PR's head ref keeps the plan commit reachable. When `/land` has to rebase the branch, it re-comments the new blob URL.

### 8. Reply

The reply holds these items:

- The branch and the plan URL.
- From step 7's counts: the step count, the `## Size` sum, and the counted figure, which is that sum times the ledger factor.
- The planner's self-assessment paragraph, verbatim, read with `sed -n '/^## Self-assessment/,$p' <worktree>/.work/MA-XXX/plan.md`.
- Each probed state's result from the probe's verdict line, and any refusal from the `refusal` range of its report. Without a probe, `no probe`.
- The review rounds and their verdicts. These never go into the plan.
- `Next: /land <n>`.

A ticket parked at step 4 or 6 replies with its record URLs and `Next: /queue asks`. When `/land` calls `/prep`, `/prep` sends no reply, and ship continues.

## Exits

A run that ends with no plan commit keeps the branch. Apart from the `--replan` ending of step 3, it ends one of three ways.

**Blocked.** Run `bash scripts/board.sh status <n> Blocked`. Post `gh issue comment <n> --body "Blocked on a ruling: <reason>"`. Remove the ticket worktree (`git worktree remove --force`) and the lease, and keep the branch. Reply with the reason. `<reason>` is the gap in one line, `no seam fits the gate`, or `the planner ran over budget twice`, as the step that blocks names it. The ticket returns to Ready For Development by hand, once the ruling is in its body.

**Park.** Only an unattended run parks. Run the restatement check of each record ([question-record.md](../issue-review/references/question-record.md)). Once its check is done, post the record with `gh issue comment <n> --body "$RECORD"`. After the last record, run `bash scripts/board.sh status <n> Blocked`. Remove the ticket worktree (`git worktree remove --force`) and the lease, and keep the branch. Post no `Blocked on a ruling:` comment. Reply per step 8, with the record URLs and `Next: /queue asks`.

**Return to `/land`.** Only an `--amend` run returns. It sends a gap, a disputed finding, or the planner's second `over budget` back to `/land`, which parks it. The run writes nothing to the board. It never removes the branch or the ticket worktree, because they carry the implementer's commits.

**With a probe in flight.** A park or a Blocked exit stops a slot wait that is still running, with TaskStop on its task id. It dispatches no probe. It waits for a dispatched probe to return and for the release of step 5. Until then, it removes no ticket worktree, no probe worktree, and no lease. If the run probed and ends at a park or a Blocked exit with no plan commit, post `gh issue comment <n> --body "Plan: parked · probe <t> tokens, <s> of <m> states"` before it ends.

## Rules

- The plan is a file on the branch and nowhere else. It is not in an issue comment beyond the one-line pointer, not in this conversation, and not on main.
- A plan with any of the following is a gap, "sized past one PR", and not a plan:
  - more than 8 steps
  - 400 or more counted lines under `src/`, as step 7 counts them
  - no `## Size` section
  - more than one product outcome, outside a bundle under `splitting.md` § Floor

  No ruling makes it a plan. `.claude/skills/tickets/references/splitting.md` § Size gate defines the gate, and `/tickets` and `/issue-review` count it before any ticket reaches `/prep`. `/tickets` is the only skill that cuts a ticket into children. Here, the conductor trims a plan over the gate at its one seam, or at the seam the user chose among two or more. The remainder is a sibling at Defined (step 4).
- The planner names only the files and symbols it opened. A guessed path is a finding at review and a defect at delivery.
- Each planner dispatch is one planner, and each review round is one reviewer. There is no panel, because the ticket standard already bounds the size a panel was for.

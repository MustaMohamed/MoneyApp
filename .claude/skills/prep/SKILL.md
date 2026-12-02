---
name: prep
description: "Use when a ticket at Ready For Development needs its implementation plan before code: '/prep <n>', 'prep MA-013'. Also '/prep N --replan' for a Planned ticket and '/prep N --amend' when the plan is wrong about the code. Ends with the plan committed on the ticket branch and the ticket at Planned."
argument-hint: "<issue number> [--replan | --amend]"
---

# Prep

The first half of delivery. Takes one leaf task from Ready For Development to Planned: the ticket branch exists on GitHub, linked to the issue, and carries one commit, the reviewed plan at `.work/MA-XXX/plan.md`. `/land` starts from that commit. The user has two stops here, both exceptional: a gap the ticket cannot answer, a choice among two or more seams included, or a review finding the planner disputes. A plan over the gate with one seam is trimmed there with no stop. An unattended run, as [question-record.md](../issue-review/references/question-record.md) defines it, never waits on the user at either: it parks the gap or the disputed finding as a question record, sends the ticket to Blocked and ends. Ready For Development is one-way: no step here moves the ticket back to Todo or Defined. The `unslop` skill binds the plan and every return.

## Preconditions

`bash scripts/board.sh get <n>` prints Ready For Development and `gh api repos/MustaMohamed/MoneyApp/issues/<n>/sub_issues --jq length` prints 0. An issue with children is a parent cut by `/tickets`; it closes through them and is never planned: say so, name the children, and stop. Planned: print the branch and the plan URL and stop, unless `--replan` (plan again from scratch). `--amend` (fix a plan that is wrong about the code) is accepted at Planned, In Progress, In Review and Awaiting Human, which is how `/land` calls it, and writes no board Status. Anything else: say what you found and stop.

The issue body is in the ticket standard: header line `Part of · Depends on · Verify · Flags`, then Task Definition, Goal, Acceptance, Rules, Copy, Screen checks, Decisions, Links, Out of scope, Context. A body reviewed before Copy, Screen checks and Decisions joined the standard lacks those three, and `/prep` plans it all the same. A body without the others never reached Ready For Development through `/issue-review`; say so and stop.

## Roles

- **Conductor, this session:** reads the issue, owns the branch and the worktree, dispatches, commits, pushes, writes the board. Never writes a line of the plan.
- **Planner, a fresh subagent:** writes the plan file and its report, nothing else. Gets the issue body and paths, never this conversation.
- **Probe, a fresh subagent per dispatch:** renders the marked screen states in its own worktree on the emulator and returns what it saw. Writes nothing outside that worktree, its shots path and its report.
- **Reviewer, a fresh subagent per round:** reads, returns a verdict, edits nothing but its report.
- Subagents never run `gh`, never commit, never push.

## Returns

Every dispatch under a `/prep` charter returns at most 15 lines. The shape binds the planner, the probe, the reviewer and any charter added later; a ticket that adds a `/prep` charter carries this shape and the open list below. In order:

1. The verdict line, required.
2. The counts line, required: `calls <n> · files <k>`, `<k>` the repository files the dispatch changed: the planner 1 when it wrote the plan and 0 on gaps, the reviewer 0, the probe the files it changed in the probe worktree. No `/prep` dispatch commits, so the line carries no `sha`.
3. The `LSP:` line and the worktree Bash ran in, only where the charter asks for them.
4. Last, `report: <absolute path>` followed by ` · <section> <first>-<last>` for each report section a verdict of the open list sends the conductor to. `/land` and `/prep` share this return shape.

The report is the one file a read-only dispatch writes, never in a worktree: `~/.ship/MoneyApp/MA-XXX/prep/planner-<k>.md`, `probe-<k>.md` or `reviewer-<r>.md`, where `k` counts that role's dispatches in the run and `r` is the review round. Every return names it. Each section is a `## <section>` heading, and a bare planner `plan` writes a report with no section.

The conductor opens a report only on these: gaps and `over budget` from the planner, `findings` and `questions` from the reviewer, a finding the planner disputes, and `differs` and a quoted refusal from the probe. It reads the range the `report:` line names with Read `offset` and `limit`, never the whole file. A range that does not start on its section's heading is found again with `grep -n '^## ' <report>`. A record's restatement check ([question-record.md](../issue-review/references/question-record.md)) gets the record text alone, and its restatement is read whole; this section does not bind it.

## Steps

1. **Read the ticket.** `gh issue view <n> --json title,body,url`. The MA id and the slug come from the title, `MA-013 — Account type tile fill` → `MA-013`, `account-type-tile-fill`: lowercase, every run of non-alphanumerics to one `-`, at most five words. Read the header line: Verify and Flags shape the plan (step 3); Depends on is closed and Reviewed carries a date, or the board would not say Ready For Development.

2. **Branch and worktree.** A linked branch may already exist, `gh issue develop --list <n>`; reuse it. Otherwise create it on GitHub, linked to the issue:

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

   The planner needs LSP, and LSP needs a real `node_modules`: the APFS clone is ~10 s when the lockfile matches the primary checkout, `npm ci` otherwise. A symlink would do for the planner but breaks `/land`'s builds later, and this worktree is the one `/land` reuses. If the worktree already exists, reuse it; never re-run the create.

   Then run the Entry check of [queue § Lease](../queue/SKILL.md) and write the lease, `skill=prep` and `worktree=` this worktree. Called from `/land`, which calls it with `--amend` only, the lease is `/land`'s: no check, `skill=ship`, and it stays at the exit. Last, before the planner's dispatch, EnterWorktree into the worktree as [ship § Worktrees](../land/SKILL.md) states.

3. **Dispatch the planner**, `subagent_type: general-purpose`, one message: [references/planner-charter.md](references/planner-charter.md) verbatim; the issue body verbatim, under a heading `## Ticket #<n>`; the parent body verbatim, `gh issue view <p> --json body --jq .body` for the `Part of` number, under `## Parent #<p>`; absolute paths to the worktree, `CLAUDE.md` in it, the canvas folder `~/.ship/MoneyApp/canvas/`, whose frames the planner reads with the `undrawn` lines of its `rulings.md` applied ([merge.md § Write-back](../land/references/merge.md)), and the output file `<worktree>/.work/MA-XXX/plan.md` (create `.work/MA-XXX/` and `~/.ship/MoneyApp/MA-XXX/prep/`); § Returns verbatim and the report path it names; the `.claude/rules/` files: `review.md` always, the others by the paths in Context, or by the modules Task Definition names when Context is `none`; the size factor, `node /Users/musta/Code/projects/practice/MoneyApp/.claude/skills/land/scripts/estimate_ledger.mjs factor`, read once per run. `--amend`: also the current plan path and the discrepancy text verbatim, with the objective "amend the plan where the code contradicts it; leave every other step as it is". `--replan`: the old plan is deleted first.

   **Planner budget.** 100 tool calls per dispatch, a revise included. At 80 the planner returns `over budget`, as the implementer does at its own limit: the plan written so far stays at the plan path, and the steps left are in its report, never gaps of step 4. Dispatch one fresh planner with the message of the dispatch that went over budget, § Returns included, step 3's or a revise's with its report paths, ranges and answered bodies, plus the partial plan's path and the report's `steps left` range. Its objective is that dispatch's, limited to the steps left, and the written steps stay as they are. A second `over budget`, from that fresh planner, ends the run. On a first run, typed or unattended, the ticket goes to Blocked as a trimmed body back over the gate does (step 4): `bash scripts/board.sh status <n> Blocked`, `gh issue comment <n> --body "Blocked on a ruling: the planner ran over budget twice"`, the partial plan moved to `~/.ship/MoneyApp/MA-XXX/prep/plan-partial.md`, the worktree and the lease removed as step 4 removes them, the branch kept, and the reply names the partial plan's path. On `--replan` the partial plan moves to the same path, `git checkout HEAD -- .work/MA-XXX/plan.md` restores the committed plan, the worktree stays, you write nothing to the board or the issue, and the reply says the replan ran over budget twice and names the partial plan's path. Under `--amend` it returns to `/land` as one gap, `the planner ran over budget twice`, with the partial plan's path and the `steps left` range, and with no board write and no removal.

4. **Gap list, the one stop.** A planner that returns gaps instead of a plan is a successful dispatch. Before anything is shown, read each gap against the sources the planner charter's Gaps bullet lists, the parent body, the canvas frame with its `undrawn` rulings applied, the repo docs and the code; a gap one of them answers is not asked: re-dispatch the planner once with the answer and its source cited, and the reply names the gap and the source under the ticket. Show the gaps that remain as one list, each with the planner's question and your recommended answer first, with their visual per [question-visuals.md](../issue-review/references/question-visuals.md), one file for the list. Ask exactly: **"Answer these?"** An answer becomes a body delta in Acceptance or Rules, written per [ticket-body.md § Writing an answer](../tickets/references/ticket-body.md#writing-an-answer) with the step `/prep`. One `gh issue edit <n> --body "$BODY"` writes it and keeps the title and every header field but Verify; then re-dispatch the planner once. A gap the user leaves open, or gaps again after the re-dispatch: `bash scripts/board.sh status <n> Blocked`, `gh issue comment <n> --body "Blocked on a ruling: <the gap in one line>"`, remove the worktree (`git worktree remove --force`) and the lease, keep the branch, and reply with the gap; the ticket returns to Ready For Development by hand once the ruling is in its body. `--amend`: gaps return to `/land`, which parks them, and are never shown to the user; no board write, and the branch and worktree are never removed; they carry the implementer's commits. Nothing else is asked; the planner's self-assessment is reported, not gated.

   **Unattended**, no "Answer these?": each gap becomes a record per [question-record.md](../issue-review/references/question-record.md) on `<n>`, the planner's pick as option A and `Left: Ready For Development`, posted with `gh issue comment <n> --body "$RECORD"` once its restatement check is done. Then `bash scripts/board.sh status <n> Blocked`, remove the worktree (`git worktree remove --force`) and the lease and keep the branch as above, with no `Blocked on a ruling:` comment, and reply. A size gap outside `--amend` follows the paragraph below. `--amend` gaps return to `/land` as above.

   **The gap "sized past one PR" is a trim, never a return.** Under `--amend` it takes step 7's amendment refusal instead, never a trim: the added scope becomes its own ticket, from `/land` a triage deferral. Otherwise a trim keeps the ticket at Ready For Development. Read each seam the planner names: the first part, its Acceptance lines, files and ~lines, then the remainder the same way, then every open ticket whose Depends on names `#<n>`, `gh issue list --milestone "<m>" --state open --search "in:body #<n>"`, each with whether it needs the first part, the remainder or both. One seam is trimmed at with no ask, typed or unattended. With two or more, a typed run shows each seam as a column with its visual per [question-visuals.md](../issue-review/references/question-visuals.md), the two parts and their dependents as boxes, asks exactly **"Which seam?"**, and trims at the answer. An unattended run parks one record as above, its options the seams, recommended first, each with `writes: Seam: <the first part's Acceptance lines in one line>` and `into: #<n> Rules`, and the ticket goes to Blocked. To trim, in order:

   ```bash
   gh issue create --title "MA-nnn — <remainder title>" --label "module:<x>" --milestone "<m>" --body "$REST"   # MA-nnn from bash scripts/board.sh next-ma
   bash scripts/board.sh link <parent> <new>                # skipped when <n> has no parent
   bash scripts/board.sh status <new> Defined
   gh issue edit <n> --body "$BODY"
   gh issue edit <dependent> --body "$DEP"                  # per ticket whose Depends on names #<n> and needs the remainder
   gh issue comment <n> --body "<lead> <the seam in one line>; the rest is #<new>. The Size: line missed <files>"
   ```

   `$REST` is a body in the ticket standard ([ticket-body.md](../tickets/references/ticket-body.md)) with every section, filled or `none`: the Acceptance lines the first part does not cover, moved unchanged, each with the `Screen checks` and `Copy` rows that serve it; Rules, less a line that starts `Seam:`, and Decisions copied; header `Part of #<parent> · Depends on MA-XXX (#<n>) · Verify and Flags true to its own files · Reviewed none`; Context ending with the planner's `Size:` line for the remainder. `$BODY` is this ticket's body with those Acceptance lines and their `Screen checks` and `Copy` rows removed, an Out of scope line naming `MA-nnn (#<new>)` for each, and the `Size:` line rewritten from the planner's count. `$BODY` gains no section it lacked. Its header, title and `Reviewed` date stay, except that on a body with `Screen checks` its Verify follows the rows that remain. `$DEP` is a dependent's body with `MA-nnn (#<new>)` added to its header's Depends on and nothing else changed; a dependent is at Defined while `#<n>` is open, so no Ready ticket is edited, and one whose need cannot be read from its body gets the edge. `<lead>` is `Trimmed at /prep, seam chosen <yyyy-mm-dd>:` for a seam answered in the session, dated today, and for a trim at a Rules `Seam:` line the planner's gap carried, dated as that line. Every other trim's `<lead>` is `Trimmed at /prep, one seam:`. Then re-dispatch the planner once on the trimmed body. A remainder over the gate is created all the same; `/issue-review <new>` sends it to `/tickets`. A trimmed body that comes back over the gate again goes to Blocked as an open gap does, with the comment `Blocked on a ruling: no seam fits the gate`.

5. **Probe beside review round 1.** A reviewer's prompt, every round, `subagent_type: general-purpose`: [references/reviewer-charter.md](references/reviewer-charter.md) verbatim, the issue body verbatim, the parent body under `## Parent #<p>`, the plan path and the worktree path, each an absolute path in the ticket worktree, the canvas folder path, whose frames the reviewer reads with the `undrawn` lines of its `rulings.md` applied, the size factor read at step 3, its report path and § Returns verbatim. The probe runs on a first run and on `--replan`, never on `--amend`, and only when the body has `## Screen checks` and the state list is not empty. The list is the rows whose risk is not `none`, in table order, then the plan's Risks lines written `<features file> · <state>: …` that are not already in it; the first 3 are probed and the rest are `not probed`. Without a probe, review round 1 goes alone from the ticket worktree. With one, read `mqa claims` once. A free row: create the probe worktree, detached at the ticket branch head, with a clone of the ticket worktree's `node_modules`, EnterWorktree into it, and dispatch the probe and review round 1 in one message on the uncommitted plan. No free row: review round 1 goes at once from the ticket worktree, the wait runs in the background, and on its exit you create the probe worktree, enter it and dispatch the probe.

   ```bash
   bash .claude/skills/emulator-verify/mqa.sh claims | grep -qw free     # the one read; exit 0 is a free row
   # No free row: the wait is its own Bash call, run_in_background: true. It exits once `mqa claims` prints a free row; the touch keeps the lease live.
   until bash .claude/skills/emulator-verify/mqa.sh claims | grep -qw free; do touch ~/.ship/MoneyApp/queue/leases/<n>; sleep 60; done
   git -C /Users/musta/Code/projects/practice/MoneyApp worktree add --detach .claude/worktrees/MA-XXX-probe feat/MA-XXX-<slug>
   cp -c -R <worktree>/node_modules /Users/musta/Code/projects/practice/MoneyApp/.claude/worktrees/MA-XXX-probe/node_modules
   ```

   Dispatch the probe, `subagent_type: general-purpose`, `model: sonnet`: [references/probe-charter.md](references/probe-charter.md) verbatim, the issue body verbatim under `## Ticket #<n>`, the plan path in the ticket worktree, the probe worktree path, the state list, the shots path `~/.ship/MoneyApp/MA-XXX/probe/`, its report path and § Returns verbatim. A `no slot` return is waited out on the loop above, a `build held` return on the load loop of [implement.md § Re-entry](../land/references/implement.md), and the probe is dispatched again with the worktree kept. Once the probe has returned, when `mqa claims` still names the probe worktree, run `bash .claude/skills/emulator-verify/mqa.sh release` from the probe worktree. Once the probe and the reviewer have both returned, EnterWorktree back into the ticket worktree, run `git worktree remove --force` on the probe worktree, and `git worktree prune`. A park or a Blocked exit stops a wait still running, TaskStop on its task id, and dispatches no probe. It waits for a dispatched probe's return and the release above, and removes no ticket worktree, probe worktree or lease before then.

   `<t>` in a `Plan:` comment is the sum of the run's probe dispatches as the Agent tool reports them. A run that probed and ends with no plan commit, a park or a Blocked exit, posts `gh issue comment <n> --body "Plan: parked · probe <t> tokens, <s> of <m> states"` before it ends.

6. **Revise once.** The reviewer's `questions` and the probe's `differs choice` states are gaps of step 4. A typed run waits for review round 1 and the probe, when one ran, then asks them as one list, a choice with its shots in its visual, and each answer is a body delta per step 4. An unattended run parks the reviewer's questions as records as soon as review round 1 returns, and the ticket goes to Blocked. That park is step 5's park exit: it stops a slot wait still running and dispatches no probe, and a probe already dispatched still returns, its `differs choice` states parked as records too, `Asked by: prep, probe, <date>`. A `differs choice` in an unattended run with no reviewer question parks the same way once the probe returns. Every `differs fix` fact, `not probed` state, `REBUILD` verdict, finding and answered question goes to one planner dispatch from the ticket worktree, with § Returns verbatim, the probe and reviewer report paths and ranges and the answered bodies, and the objective "revise the plan for exactly these probe results and findings". An answered question fires no reviewer round. A `blocking` finding in review round 1 runs a fresh reviewer on the revised plan, with the report path of review round 1; round 2's findings and answered questions get one more revise, and the plan goes to step 7. Two rounds is the cap. Deltas only, or `approve`, go to step 7 after the revise, or with no revise when nothing came back. Under `--amend`, a finding the planner disputes returns to `/land` as a gap does and is never shown to the user. Otherwise a finding the planner disputes goes to the user with both sides and its visual per [question-visuals.md](../issue-review/references/question-visuals.md); one more planner dispatch applies the ruling. Unattended, a disputed finding is parked as a gap is in step 4, the reviewer's side and the planner's side as options A and B, the side you recommend as A; the ticket goes to Blocked and the run ends. Round count and verdicts go into the reply, not into the plan.

7. **Size gate, then commit, push, board.** Conductor only. Before the commit, three counts over the plan file. Any one over its line trims the ticket exactly as the planner's size gap does (step 4), whatever the reviewer or a ruling said; the planner is re-dispatched for the seam. The gate is hard ([splitting.md § Size gate](../tickets/references/splitting.md)); there is no override to ask for:

   ```bash
   P=<worktree>/.work/MA-XXX/plan.md
   L=/Users/musta/Code/projects/practice/MoneyApp/.claude/skills/land/scripts/estimate_ledger.mjs
   F=$(node "$L" factor)
   grep -cE '^### [0-9]+\.' "$P"                                                         # steps, over 8 trims
   grep -c '^## Size' "$P"                                                                # 0 trims
   node "$L" plan-lines "$P" | awk -v f="${F:?factor missing}" '{print $1, "x", f, "=", $1 * f}'   # the ## Size src/ sum x the factor: over 400 trims
   ```

   `--amend` runs the same counts on the amended plan. Over any line, the amendment is refused: the planner is re-dispatched to amend without the added scope, and that scope becomes its own ticket, through `/tickets` or, from `/land`, a triage deferral. The branch and its commits stay.


   ```bash
   git -C <worktree> add .work/MA-XXX/plan.md
   git -C <worktree> commit -m "plan(MA-XXX): implementation plan"        # --amend: "plan(MA-XXX): amend, <why in five words>"; --replan: "plan(MA-XXX): replan"
   git -C <worktree> push -u origin feat/MA-XXX-<slug>
   gh issue comment <n> --body "Plan: <blob URL of the file at the pushed commit> · <k> steps · reviewed in <r> round(s) · probe <t> tokens, <s> of <m> states"   # or "· no probe"
   bash scripts/board.sh status <n> Planned                                 # --amend at In Progress: no board write
   ```

   The plan commit is the branch's first commit, so every review reads the plan beside the code it produced. It never reaches main: `/land` removes the file in its last commit before the merge, and the PR's head ref keeps the plan commit reachable. When `/land` has to rebase the branch it re-comments the new blob URL.

8. **Reply.** Branch, plan URL, from step 7's counts the step count, the `## Size` sum and the counted figure, that sum × the ledger factor, the planner's self-assessment paragraph verbatim, read from the plan with `sed -n '/^## Self-assessment/,$p' <worktree>/.work/MA-XXX/plan.md`, each probed state's result from the probe's verdict line and any refusal from its report's `refusal` range, or `no probe`, review rounds, and `Next: /land <n>`. The probe's verdict line also gives the `<s> of <m> states` of step 7's `Plan:` comment. A ticket parked at step 4 or 6 replies with its record URLs and `Next: /queue asks`. Called from `/land`: no reply; ship continues.

## Rules

- The plan is a file on the branch, nowhere else: not in an issue comment beyond the one-line pointer, not in this conversation, not on main.
- A plan that names more than 8 steps, more than ~400 counted lines under `src/`, which is the `## Size` section's `src/` sum × the ledger factor as step 7 counts it, or no `## Size` section, or serves more than one product outcome outside a § Floor bundle, is a gap ("sized past one PR"), not a plan, and no ruling makes it one; the definition is `.claude/skills/tickets/references/splitting.md` § Size gate, counted at `/tickets` and `/issue-review` before any ticket reaches here. `/tickets` is the only skill that cuts a ticket into children; a plan over the gate here is trimmed at its one seam, or at the seam the user chose among two or more, and the remainder is a sibling at Defined (step 4). The conductor checks the steps, the `## Size` section and the lines mechanically before the commit; the reviewer is not the last line. A trim names, in the comment, the files the ticket's `Size:` line missed, and each one is a miss at `/issue-review`.
- The planner names files and symbols it opened; a guessed path is a finding at review and a defect at delivery.
- One planner, one reviewer per round. No panel; the ticket standard already bounds the size a panel was for.

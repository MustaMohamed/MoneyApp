---
name: land
description: "Takes one Planned leaf ticket to Awaiting Human: implements its committed plan in fresh subagents, opens the PR, runs the review battery, triages and fixes, re-checks, and writes the merge summary. Use when the user invokes /land with an issue number or MA id, or asks to resume a ticket that has ~/.ship/MoneyApp/MA-XXX/state.md. '/land' with no number pulls nothing."
argument-hint: "<issue number> | MA-XXX"
---

# Land

You, the main session, are the conductor. Fresh subagents run the implementation, every review lens and every re-check, on the branch `/prep` created.

## Entry

`/land <n>` takes an issue number or an MA id. Resolve an MA id with `gh issue list --search "MA-XXX" --state all --json number,title --jq '.[] | select(.title | startswith("MA-XXX ")) | .number'`, and a number's MA id with `gh issue view <n> --json title --jq .title`.

**Lease check.** Once you know `<n>`, run the Entry check of [queue § Lease](../queue/SKILL.md). When it passes, write the lease before step 1 or 2 acts, with `skill=ship`, `worktree=` set to the implementation worktree or, before it exists, the primary checkout, and `task=` kept when the lease is the run's own and absent otherwise.

1. **Resume** when `~/.ship/MoneyApp/MA-XXX/state.md` exists.
   1. Run `bash scripts/board.sh questions <n>` first. If it prints a record, dispatch and park nothing, reply `Next: /queue asks`, and stop.
   2. With no record open and the ticket back from Blocked, rewrite `issue.md` as Setup does before the next dispatch.
   3. Read `state.md`, announce the phase, branch, PR and any open loop, and continue in that phase's file. Never redo a completed phase.
2. Otherwise run `bash scripts/board.sh get <n>` and act on the column:
   - **Planned**: enter phase 1.
   - **Ready For Development** with no sub-issues: the ticket has no plan. Reply `Next: /prep <n>` and run nothing.
   - **Ready For Development** with sub-issues: the ticket is a parent, never pulled. Name its children at Ready For Development and stop.
   - **In Progress**, **In Review** or **Awaiting Human** with no `state.md`: another machine or session owns the ticket. Report the branch (`gh issue develop --list <n>`) and the PR (`gh pr list --head <branch> --state all`), and stop.
   - Any other column: say what you found and stop.
3. `/land` with no number pulls nothing and says so.

### Setup

Run Setup once, then write `state.md`. The rebase and `--force-with-lease` push below are standing requests in CLAUDE.md and need no ask.

```bash
mkdir -p ~/.ship/MoneyApp/MA-XXX/findings/render
BR=$(gh issue develop --list <n> | awk -F'\t' '{print $1}' | grep -E "^(feat|fix|refactor|perf|docs)/MA-XXX-" | head -1)   # prints name<TAB>url per linked branch; empty → stop, the ticket was not planned
git -C /Users/musta/Code/projects/practice/MoneyApp fetch origin
# Reuse the worktree /prep left; create it only when this machine has none:
test -d /Users/musta/Code/projects/practice/MoneyApp/.claude/worktrees/MA-XXX \
  || git -C /Users/musta/Code/projects/practice/MoneyApp worktree add .claude/worktrees/MA-XXX "$BR"
cd /Users/musta/Code/projects/practice/MoneyApp/.claude/worktrees/MA-XXX
# Main moved since /prep (exit 1): the next call rebases, force-pushes and re-comments the plan's blob URL at the new SHA
git merge-base --is-ancestor origin/main HEAD; echo "exit $?"
git rebase origin/main > ~/.ship/MoneyApp/MA-XXX/setup.log 2>&1 \
  && git push --force-with-lease >> ~/.ship/MoneyApp/MA-XXX/setup.log 2>&1 \
  && gh issue comment <n> --body "Plan: <new blob URL>, rebased onto main" >> ~/.ship/MoneyApp/MA-XXX/setup.log 2>&1; echo "exit $?"; tail -20 ~/.ship/MoneyApp/MA-XXX/setup.log
test -L node_modules && rm -f node_modules                                  # a symlink into the primary is never kept
# Lockfile as the primary's (exit 0): the next call copies the primary's node_modules when none is here; otherwise the call after it runs npm ci
cmp -s package-lock.json ../../../package-lock.json; echo "exit $?"
test -d node_modules || cp -c -R ../../../node_modules node_modules
npm ci > ~/.ship/MoneyApp/MA-XXX/npm-ci.log 2>&1; echo "exit $?"; tail -20 ~/.ship/MoneyApp/MA-XXX/npm-ci.log
gh issue view <n> --json body --jq .body > ~/.ship/MoneyApp/MA-XXX/issue.md
cp .work/MA-XXX/plan.md ~/.ship/MoneyApp/MA-XXX/plan.md                     # dispatches read this copy; the branch copy leaves before the merge
```

Setup also reads each issue comment's first line with `gh issue view <n> --json comments --jq '.comments[].body | split("\n")[0]'`, and turns each that starts `Trimmed at /prep, one seam:` ([prep step 4](../prep/SKILL.md)) into a `## Decisions` line in `state.md`: `<date> <the seam and the remainder's number> · /prep, one seam · <cost if wrong>`.

Before any dispatch, rewrite the lease's `worktree=` to the implementation worktree, per [queue § Lease](../queue/SKILL.md), and EnterWorktree into it. A resume already holds its lease from the Lease check.

## Phases

Load each phase's file on entry, and read [references/returns.md](references/returns.md) before the first dispatch.

1. Implement, [implement.md](references/implement.md).
2. Battery, [battery.md](references/battery.md).
3. Triage and fix, [triage.md](references/triage.md).
4. Re-check, [recheck.md](references/recheck.md).
5. Blind check and merge summary, [merge.md](references/merge.md) and [blind.md](references/blind.md).

Record a phase with nothing to do as vacuous (`P4: vacuous, no fixes`). Never skip one silently.

## Artifacts

`~/.ship/MoneyApp/MA-XXX/` is outside every repo and worktree. The merge summary, `~/.ship/MoneyApp/queue/ship-<n>-summary.md`, sits beside the run log and stays.

```
issue.md                         # the ticket body at entry; every dispatch but the blind check's gets this path
plan.md                          # the plan as committed on the branch; every dispatch but the blind check's gets this path
pr.md                            # the PR body, written at phase 2, completed at phase 5
state.md                         # phase state, one Log line per phase, written when its dispatch goes and completed when it ends; the only resume point
findings/cycle-<n>.md            # each triage's consolidated list, what the re-check verifies against
findings/<role>-<sha>[-<k>].md   # each dispatch's report, references/returns.md
findings/chain-<sha>.log         # the implementer's parity chain output
findings/render/                 # render pass and render lens screenshots, and the invariant pass's bounds dumps
findings/blind/<head7>/          # each blind check's rows file, and the blind walk's walk and shots, one folder per head
features/<screen>.md             # the conductor's cut of each features file, emulator-verify/features/README.md § The rule
```

Anything a later phase consumes goes in a file, not in your context. Write `state.md` as each phase goes, never at the end, and stop to re-read the hard rules when it does not match what you are doing.

### state.md

```markdown
# MA-XXX — <title>
issue: #<n>
branch: <type>/MA-XXX-<slug>
worktree: /Users/musta/Code/projects/practice/MoneyApp/.claude/worktrees/MA-XXX
plan: .work/MA-XXX/plan.md @ <sha>
verify: emulator | none · flags: <as on the ticket>
phase: <1-5>
deep_mode: no | yes (<trigger>)
review_level: low | medium | high
pr: <url or ->
implementer: <agent id of the phase 1 implementer, for fix cycles 1 and 2>
cycle: <0-4>

## Log
- <date> P1: dispatched · <sha>, chain green, render pass 3 screens
- <date> screens: <features file>, …
- <date> invariants: holds | <screen>: <node>[, …][ · unread <k>]
- <date> unwalked: <features file>
- <date> P2: pushed <sha>, PR <url> · correctness 0 / quality 2 / render 1 / code-review 3 (medium), CI green
- <date> P3 c1: findings written · fix dispatched · fix pushed <sha>

## Decisions
<!-- one line when the decision is made; phase 5 reads every line -->
- <date> <decision> · <who> · <cost if wrong>

## Parked
- <date> <record URL> · <case 1, 2 or 3 of § Parking> · miss: <check id or /prep step, or none>

## Adjudications
<!-- read by phase 3 triage and phase 4 re-checks, never by a first-pass lens -->
- FP class: built-in code-review may diff against a stale local main; verify "unrelated file" findings against origin/main...HEAD before triage.
- <label> → <ruling> (<date>), settled by <ticket text | frame | shipped convention | smallest change>, <why in one line>
```

Each cycle's visit to phase 3 or 4 takes its own Log line. Log facts only: SHAs, verdicts, counts, decisions. Each dispatch's `budget:` line and each Log line that implement.md or merge.md names stays a line of its own. Keep the file under 15 KB.

**Resume inside a phase** whose Log line is not completed. Read the rest from the commits (`git log --oneline origin/main..HEAD | tail -20`), the unpushed commits (`git log --oneline origin/<branch>..HEAD | tail -20`), the tree (`git status --short | tail -20`) and, in phase 3 or 4, `findings/cycle-<cycle>.md`.

With unpushed commits, push them, re-point the review worktree, and continue. With uncommitted edits, run the discard of [implement.md § Re-entry](references/implement.md) (Discrepancy STOP), then re-dispatch the last dispatch.

## Hard rules

1. **Subagents never touch the issue or the PR, never push, and never merge.** Only you run `gh`, `git push` and the built-in `code-review`, and only the human merges.
2. **Reviewers never write code.** The implementer fixes findings and commits.
3. **Lenses read only.** Each lens works in the review worktree and writes only its report. The render lens and the blind walk alone run the app from the implementation worktree, since a symlinked `node_modules` resolves zero routes. The render lens edits nothing there, and the blind walk edits only a source force, which it reverts. Otherwise that worktree is the implementer's.
4. **The run asks the user nothing.** Rule every dispute per § Rulings, and park what you cannot rule per § Parking.
5. **One branch, one PR, targeting main, opened with `Closes #<n>`.** Never stack PRs.
6. **Workflow artifacts never reach main.** The one workflow output that merges is a decision record under `docs/adr/`, written through a plan step.
7. **You never edit code**, one-character fixes included. Your only commits are the rebase, the push of what the implementer committed, and the plan removal at phase 5.
8. **Adjudicated findings stay adjudicated.** Triage closes a re-found item by citing the ledger, and only new evidence reopens it. A fresh reviewer's confidence is not evidence, even when three reviewers re-find a ruled finding.
9. **Dispatch first, journal second.** Never leave an agent slot idle while you write `state.md` or PR text.
10. **The size gate holds through delivery.** Recount scope that arrives after the plan, by a ruling, a folded ticket or another ticket's Acceptance, with the plan's figure, per `.claude/skills/tickets/references/splitting.md` § Size gate. Over ~400 planned lines or 8 steps, the addition is its own ticket and never this PR, whoever asks or rules.

## Deep mode

Decide deep mode once, at phase 2 entry. Any one trigger is enough:

- the header Flags name `money path`, `data-loss migration`, `native change` or `secure store`
- the diff passes ~400 lines excluding tests, lockfiles and generated files
- conductor judgment: a novel pattern or a wide blast radius

**Review level**, the built-in `code-review`'s effort, is decided with it.

- When every path on the `Size:` line of `issue.md` ends in `.md` or `.sh`, the level is `low`, or `high` in deep mode with any Flag.
- For any other `Size:` line, it is `medium`, or `high` in deep mode.

## Fix loop

The cap is four cycles of phase 3 and phase 4, counted in `state.md` as `cycle:`.

- Cycles 1 and 2 continue the phase 1 implementer, and cycles 3 and 4 dispatch a fresh one ([implement.md § Re-entry](references/implement.md)).
- After cycle 4's re-check, dispatch nothing. Every open finding is `not fixed`, and phase 5 runs.
- `prep --amend` does not reset the count.
- Re-run a lens or re-checker killed by a transient API error. The re-run is not a cycle.

## Rulings

Settle a dispute, or an ambiguous verification, by the first of these that answers it:

1. The ticket text.
2. The frame in `~/.ship/MoneyApp/canvas/`, for layout, geometry and colour, read with its `undrawn` lines in `~/.ship/MoneyApp/canvas/rulings.md` applied ([merge.md § Write-back](references/merge.md)).
3. The shipped convention, for glyphs, icons and number formats.
4. The smallest change.

Write each ruling as an `## Adjudications` line in `state.md`. A ruling for a finding puts it on the fix list, and one against it makes it `rejected`, citing what settled it: the ticket line, quoted, the frame file, the convention's `path:line`, or the smallest change's `## Decisions` line. A ruling that reached the smallest change is also a `## Decisions` line: `<date> <decision> · conductor, smallest change · <cost if wrong>`.

## Parking

Three cases stop a run, typed or unattended. Park each, and never decide it.

1. **A Flag the diff needs that the header lacks**, from the Flags row of [ticket-body.md § Header line](../tickets/references/ticket-body.md#header-line). Check at phase 2 entry on the Flag-path read of [battery.md](references/battery.md) item 2, and at triage on the Flags the quality lens names for its danger surfaces. The record's `Miss:` line names the `/issue-review` check id or the `/prep` step that should have asked.
2. **A ticket line that cannot hold, or that the code contradicts** ([triage.md](references/triage.md) item 6), with a `Miss:` line as in case 1.
3. **Gaps `prep --amend` returns** ([implement.md § Re-entry](references/implement.md)). Write one record per gap, with no `Miss:` line.

Park in this order:

1. Run `bash scripts/board.sh get <n>` for the column the record's `Left:` names.
2. Write one record per question, per [question-record.md](../issue-review/references/question-record.md), with `Asked by:` naming `ship` and the phase. After its restatement check, post it with `gh issue comment <n> --body "$RECORD"`.
3. Run `bash scripts/board.sh status <n> Blocked`.
4. Write one line per record under `## Parked` in `state.md`.
5. Release the lease, per [queue § Lease](../queue/SKILL.md).
6. Reply with the record URLs and `Next: /queue asks`, and end the run.

The worktree, the branch and `state.md` stay.

## Worktrees

The implementation worktree is `.claude/worktrees/MA-XXX`. The review worktree is `.claude/worktrees/MA-XXX-review`, detached at the pushed SHA, one per battery, and re-pointed for re-checks:

```bash
git -C /Users/musta/Code/projects/practice/MoneyApp worktree add --detach .claude/worktrees/MA-XXX-review <sha>
# exists already (resume, re-check): re-point, never re-create
git -C /Users/musta/Code/projects/practice/MoneyApp/.claude/worktrees/MA-XXX-review checkout --detach <new-sha>
# LSP needs deps; lenses never build or run, so a symlink from the implementation worktree serves (-sfn: idempotent)
ln -sfn /Users/musta/Code/projects/practice/MoneyApp/.claude/worktrees/MA-XXX/node_modules /Users/musta/Code/projects/practice/MoneyApp/.claude/worktrees/MA-XXX-review/node_modules
```

Every dispatch naming the review worktree carries this review worktree line:

> First call EnterWorktree with `path` set to the review worktree. If Bash is then refused there, EnterWorktree back to the implementation worktree, at the same head during a battery or re-check, and run git there with the SHA named in each command. Keep Read, Grep and LSP on the review worktree's paths. Your return names the worktree Bash ran in and carries `LSP: used | not used, <why>`.

Wherever these skills call EnterWorktree, a refusal because the folder is already the working folder is a pass. Subagents never create or remove worktrees.

## Dispatch recipe

A subagent prompt holds these parts, in order:

1. The charter from the phase file, verbatim.
2. Absolute paths: `issue.md`, `plan.md`, the worktree, the diff range or PR URL, and the report path.
3. The repo required reading: `CLAUDE.md` at the worktree root and the `.claude/rules/` files matching the touched paths.
4. The return shape of [returns.md](references/returns.md), with a line that says the `unslop` skill binds the return.

Never paste conversation history, and never summarize the ticket or the plan. Only re-check dispatches get the ledger.

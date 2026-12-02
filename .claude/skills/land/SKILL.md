---
name: land
description: "Takes one Planned leaf ticket to Awaiting Human: implements its committed plan in fresh subagents, opens the PR, runs the review battery, triages and fixes, re-checks, and writes the merge summary. Use when the user invokes /land with an issue number or MA id, or asks to resume a ticket that has ~/.ship/MoneyApp/MA-XXX/state.md. '/land' with no number pulls nothing."
argument-hint: "<issue number> | MA-XXX"
---

# Land

This skill takes one leaf ticket from Planned to Awaiting Human in five phases. It works on the branch `/prep` created and ends with a merge summary. You, the main session, are the conductor. Fresh subagents run the implementation, every review lens and every re-check. Each gets file paths, never this conversation. The human has one gate, the merge. You decide everything else and ask nothing.

The lease, the summary file and question records label the run `ship`, the skill's name before Claude Code took `/ship`.

## Entry

`/land <n>` takes an issue number or an MA id. An MA id resolves through `gh issue list --search "MA-XXX" --state all --json number,title --jq '.[] | select(.title | startswith("MA-XXX ")) | .number'`, because the search alone returns every issue that mentions the id. The reverse, `gh issue view <n> --json title --jq .title`, gives MA-XXX. MA-XXX names the artifact directory, the branch and the worktree.

**Lease check.** Run the Entry check of [queue § Lease](../queue/SKILL.md) on `<n>` as soon as you know it. When it passes, write the lease at once, before step 1 resumes or step 2 acts. The lease holds `skill=ship`, `worktree=` set to the implementation worktree when it exists or else the primary checkout, and `task=`, kept when the lease is the run's own.

1. **Resume** when `~/.ship/MoneyApp/MA-XXX/state.md` exists.
   1. Run `bash scripts/board.sh questions <n>` first. If it prints a record, stop there. Dispatch nothing, park nothing, and reply `Next: /queue asks`.
   2. If no record is open and the ticket is back from Blocked, write `issue.md` again from the issue, as Setup does, before the next dispatch.
   3. Read `state.md`. Announce the phase, branch, PR and any open loop. Load that phase's file and continue. Never redo a completed phase.
2. Otherwise run `bash scripts/board.sh get <n>` and act on the column:
   - **Planned**: enter phase 1.
   - **Ready For Development** with no sub-issues: the ticket has no plan. Reply `Next: /prep <n>` and run nothing.
   - **Ready For Development** with sub-issues: the ticket is a parent, and its column mirrors its children. Name the children at Ready For Development and stop. Never pull from a parent.
   - **In Progress**, **In Review** or **Awaiting Human** with no `state.md`: another machine or session owns the ticket. Report the branch (`gh issue develop --list <n>`) and the PR (`gh pr list --head <branch> --state all`), and stop.
   - Any other column: say what you found and stop.
3. `/land` with no number pulls nothing and says so.

### Setup

Run Setup once, then write `state.md`. CLAUDE.md lists the rebase and the `--force-with-lease` push below as a standing request, so they need no ask.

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

Setup also reads the first line of each issue comment with `gh issue view <n> --json comments --jq '.comments[].body | split("\n")[0]'`. A trim comment carries its seam and its remainder on that line ([prep step 4](../prep/SKILL.md)). Each line that starts `Trimmed at /prep, one seam:` becomes a line under `## Decisions` in `state.md`: `<date> <the seam and the remainder's number> · /prep, one seam · <cost if wrong>`. Item 6 of the merge summary prints it.

### Lease and working folder

Before any dispatch, rewrite the lease's `worktree=` to the implementation worktree, per [queue § Lease](../queue/SKILL.md). Then EnterWorktree into the implementation worktree, as § Worktrees states. A resume already holds its lease from the Lease check.

On every return from Awaiting Human to In Review, write the lease whole before the next dispatch ([merge.md § A change after the summary](references/merge.md)). The lease holds `skill=ship`, `worktree=` set to the implementation worktree, and `task=`, kept when the lease is the run's own and absent otherwise.

### The plan and the header

The plan is `.work/MA-XXX/plan.md` at the branch's first commit, and Setup copies it to `plan.md` for dispatches. The plan never reaches main, because phase 5 removes it. The header line of `issue.md` drives three things:

- `Verify emulator` turns on the render pass (phase 1) and the render lens (phase 2).
- The Flags decide deep mode (§ Deep mode).
- `Depends on` is closed, or the ticket would not be Planned.

## Phases

Load a phase's file when you enter the phase. The file holds the method, and this table is the map. Read [references/returns.md](references/returns.md) before the first dispatch. It sets every dispatch's return, the reports you open, and how you read shell output.

| # | Phase | File | Actor | Board | Exit |
|---|---|---|---|---|---|
| 1 | Implement | [implement.md](references/implement.md) | test writer for `first` cases (60 tool calls), composed implementer (120), test writer for `after` cases (60), in sequence | In Progress at dispatch | red tests committed, then green: parity chain, render pass when `Verify emulator`, committed, not pushed |
| 2 | Battery | [battery.md](references/battery.md) | you push and open the PR, then the lenses run in parallel | In Review | every lens report in |
| 3 | Triage and fix | [triage.md](references/triage.md) | you triage, a verifier checks findings in deep mode, the implementer fixes | In Review, or Blocked on a park | consolidated fixes pushed |
| 4 | Re-check | [recheck.md](references/recheck.md) | one fresh re-checker per pushed fix | | all fixed, no new findings, at most 4 cycles counted with phase 3 |
| 5 | Merge summary | [merge.md](references/merge.md) | you remove the plan file and write the summary, and the human merges | Awaiting Human, or In Review on a change the user asks for below the cap of § Fix loop | summary sent, then a typed run watches the merge and cleans up |

Record a phase with nothing to do as vacuous (`P4: vacuous, no fixes`). Never skip one silently. There is no fast lane and no mode: one ticket, one branch, one PR.

## Artifacts

`~/.ship/MoneyApp/MA-XXX/` is outside every repo and worktree, and [merge.md § After the merge](references/merge.md) deletes it. The merge summary is `~/.ship/MoneyApp/queue/ship-<n>-summary.md`, beside the run log, and it stays.

```
issue.md                         # the ticket body at entry; every dispatch gets this path
plan.md                          # the plan as committed on the branch; every dispatch gets this path
pr.md                            # the PR body, written at phase 2, completed at phase 5
state.md                         # phase state, one Log line per phase, written when its dispatch goes and completed when it ends; the only resume point
findings/cycle-<n>.md            # each triage's consolidated list, what the re-check verifies against
findings/<role>-<sha>[-<k>].md   # each dispatch's report, references/returns.md
findings/chain-<sha>.log         # the implementer's parity chain output
findings/render/                 # render pass and render lens screenshots, and the invariant pass's bounds dumps
features/<screen>.md             # the conductor's cut of each features file, emulator-verify/features/README.md § The rule
```

Anything a later phase consumes goes in a file, not in your context. Write `state.md` as each phase goes, never at the end. A crash loses the session, and `state.md` is the only resume point.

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

Each phase takes one Log line, and in phases 3 and 4 each cycle's visit takes one. Write the line when the phase's dispatch goes, and complete it when the phase ends. Log facts only: SHAs, verdicts, counts, decisions. These lines stay lines of their own:

- the REBUILD, `not probed after amend`, `screens:`, `invariants:` and `unwalked:` lines ([implement.md](references/implement.md) § Re-entry, under Build logged, Amend logged and Unwalked logged, and § Exit)
- the `change triaged` lines ([merge.md § A change after the summary](references/merge.md))
- each dispatch's `budget:` line

Keep the file under 15 KB.

**Resume inside a phase**, when its Log line is not completed. Read the rest from these sources:

- the commits, `git log --oneline origin/main..HEAD | tail -20`
- the unpushed commits, `git log --oneline origin/<branch>..HEAD | tail -20`
- the tree, `git status --short | tail -20`
- `findings/cycle-<cycle>.md`, in phase 3 or 4

With unpushed commits, push them, re-point the review worktree, and continue. With uncommitted edits, run the discard of [implement.md § Re-entry](references/implement.md) (Discrepancy STOP), then re-dispatch the last dispatch.

## Hard rules

1. **Subagents never touch the issue or the PR, never push, and never merge.** Only you run `gh`, `git push` and the built-in `code-review`. Merges are the human's, even with CI green.
2. **Reviewers never write code.** Findings route to the implementer, who fixes and commits. A fix that a reviewer commits gets no independent re-check. The rule matters most when fixing it yourself looks faster than a re-dispatch.
3. **Lenses read only.** Each lens works in the review worktree, entered as § Worktrees states, and writes its one report ([returns.md](references/returns.md)). The render lens is the one exception. It runs the app from the implementation worktree, because a symlinked `node_modules` resolves zero routes, and it edits nothing there. Otherwise the implementation worktree belongs to the implementer alone.
4. **The run asks the user nothing.** Rule every dispute per § Rulings, and park what you cannot rule per § Parking. The merge is the user's, and no run answers it.
5. **One branch, one PR, targeting main, opened with `Closes #<n>`.** Never stack PRs.
6. **Workflow artifacts never reach main.** The plan stays on the branch for review and leaves it before the merge. The one workflow output that merges is a decision record under `docs/adr/`, written through a plan step.
7. **You never edit code**, one-character fixes included. Your only commits are the rebase, the push of what the implementer committed, and the plan removal at phase 5.
8. **Adjudicated findings stay adjudicated.** Triage closes a re-found item by citing the ledger, and only new evidence reopens it. A fresh reviewer's confidence is not evidence. Three reviewers re-finding a ruled finding shows that the lenses are sensitive, not that a new defect exists.
9. **Dispatch first, journal second.** Never leave an agent slot idle while you write `state.md` or PR text.
10. **The size gate holds through delivery.** Scope can arrive after the plan through a ruling, a folded ticket, or a note that is another ticket's Acceptance. Recount it together with the plan's figure, per `.claude/skills/tickets/references/splitting.md` § Size gate. Over ~400 planned lines or 8 steps, the addition is its own ticket and never this PR, whoever asks. A ruling adds scope to the work, not room to the gate.

## Deep mode

Decide deep mode once, at phase 2 entry, on the PR diff and the ticket header, and record it in `state.md`. Any one trigger is enough:

- the header Flags name `money path`, `data-loss migration`, `native change` or `secure store`
- the diff passes ~400 lines excluding tests, lockfiles and generated files
- conductor judgment: a novel pattern or a wide blast radius

Deep mode has three consequences:

- the built-in `code-review` runs at the review level below
- the conformance lens joins the battery
- triage adversarially verifies findings before the fix dispatch

**Review level.** Decide it together with deep mode, and write it to `state.md` as `review_level:`.

- When every path on the `Size:` line of `issue.md` ends in `.md` or `.sh`, the level is `low`. In deep mode it stays `low` while the Flags read `none`, and is `high` with any Flag.
- For any other `Size:` line, the level is `high` in deep mode and `medium` out of it.

## Fix loop

Phase 2 findings pool into one triage (phase 3), which writes one consolidated `findings/cycle-<n>.md` and sends one fix dispatch. You push the fix commits. The re-check (phase 4) reads the delta against the findings file.

The cap is four cycles of phase 3 and phase 4, counted in `state.md` as `cycle:`.

- Cycles 1 and 2 continue the phase 1 implementer. Cycles 3 and 4 dispatch a fresh one on the findings still open ([implement.md § Re-entry](references/implement.md)).
- After cycle 4's re-check, dispatch nothing. Every open finding is `not fixed`, and phase 5 runs.
- With `cycle:` at 4, a red CI read at phase 5 dispatches nothing either, and neither does a change asked after the summary. Each is `not fixed` or a ticket ([merge.md](references/merge.md), [triage.md](references/triage.md) item 8).
- `prep --amend` does not reset the count.
- Re-run a lens or re-checker killed by a transient API error. The re-run does not count as a cycle.
- Rule a dispute per § Rulings. The dispute stays in the loop.

## Rulings

Settle a dispute, or an ambiguous verification, by the first of these that answers it:

1. The ticket text.
2. The frame in `~/.ship/MoneyApp/canvas/`, for layout, geometry and colour, read with its `undrawn` lines in `~/.ship/MoneyApp/canvas/rulings.md` applied ([merge.md § Write-back](references/merge.md)).
3. The shipped convention, for glyphs, icons and number formats.
4. The smallest change.

Write each ruling as an `## Adjudications` line in `state.md` that names which of the four settled it. A ruling against a finding makes it `rejected`. Cite what settled it: the ticket line, quoted, when the ticket text settled it, or else the frame file, the convention's `path:line`, or the smallest change's `## Decisions` line. A ruling that reached the smallest change is also a `## Decisions` line: `<date> <decision> · conductor, smallest change · <cost if wrong>`.

## Parking

Three cases stop a run, typed or unattended alike. Park each one, and never decide it.

1. **A Flag the diff needs that the header lacks**, from the Flags row of [ticket-body.md § Header line](../tickets/references/ticket-body.md#header-line). Check for it at phase 2 entry, on the Flag-path read of [battery.md](references/battery.md) item 2. Check again at triage, on the Flags the quality lens names for its danger surfaces. The record gets a `Miss:` line naming the `/issue-review` check id or the `/prep` step that should have asked.
2. **A ticket line that cannot hold, or that the code contradicts** ([triage.md](references/triage.md) item 6). The record gets a `Miss:` line as in case 1.
3. **Gaps `prep --amend` returns** ([implement.md § Re-entry](references/implement.md)). Write one record per gap, with no `Miss:` line.

Park in this order:

1. Run `bash scripts/board.sh get <n>`. It gives the column the record's `Left:` names.
2. Write one record per question, per [question-record.md](../issue-review/references/question-record.md), with `Asked by:` naming `ship` and the phase. After its restatement check, post it with `gh issue comment <n> --body "$RECORD"`.
3. Run `bash scripts/board.sh status <n> Blocked`.
4. Write one line per record under `## Parked` in `state.md`: the record URL, the case, and the miss or `none`.
5. Release the lease, per [queue § Lease](../queue/SKILL.md).
6. Reply with the record URLs and `Next: /queue asks`, and end the run.

The worktree, the branch and `state.md` stay. The parked question stays undecided, and the run does not wait on it. After the run resumes, the merge summary's last item repeats each miss.

## Worktrees

The implementation worktree is `.claude/worktrees/MA-XXX`, which `/prep` creates and this skill reuses. The review worktree is `.claude/worktrees/MA-XXX-review`. It is detached at the pushed SHA, one per battery, and re-pointed for re-checks:

```bash
git -C /Users/musta/Code/projects/practice/MoneyApp worktree add --detach .claude/worktrees/MA-XXX-review <sha>
# exists already (resume, re-check): re-point, never re-create
git -C /Users/musta/Code/projects/practice/MoneyApp/.claude/worktrees/MA-XXX-review checkout --detach <new-sha>
# LSP needs deps; lenses never build or run, so a symlink from the implementation worktree serves (-sfn: idempotent)
ln -sfn /Users/musta/Code/projects/practice/MoneyApp/.claude/worktrees/MA-XXX/node_modules /Users/musta/Code/projects/practice/MoneyApp/.claude/worktrees/MA-XXX-review/node_modules
```

The review worktree is under this repository's `.claude/worktrees/`, so a subagent can enter it. Every dispatch that names it carries this review worktree line:

> Call EnterWorktree with `path` set to the review worktree as your first action. If Bash is then refused there, EnterWorktree back to the implementation worktree, which is at the same head during a battery or a re-check. Run git there with the SHA named in each command, and keep Read, Grep and LSP on the review worktree's paths. Your return names the worktree Bash ran in and carries `LSP: used | not used, <why>`.

Wherever these skills call EnterWorktree, a refusal because the folder is already the working folder counts as a pass.

Teardown after the merge runs in this order: the review worktree (`--force`), the implementation worktree, the local branch, `git worktree prune`, `git remote prune origin`. Subagents never create or remove worktrees.

## Dispatch recipe

A subagent prompt holds these parts, in order:

1. The charter from the phase file, verbatim.
2. Absolute paths: `issue.md`, `plan.md`, the worktree, the diff range or PR URL, and the report path.
3. The repo required reading: `CLAUDE.md` at the worktree root and the `.claude/rules/` files matching the touched paths.
4. The return shape of [returns.md](references/returns.md), with a line that says the `unslop` skill binds the return.

Never paste conversation history, and never summarize the ticket or the plan. Pass the paths. Re-check dispatches also get `findings/cycle-<n>.md` and `## Adjudications` verbatim. First-pass lenses never get the ledger. The return shape and the open list of returns.md bind every /land charter, including a lens or charter added later. A ticket that adds a charter carries them. Your own shell reads follow the same file.

## Red flags

Stop and re-read the hard rules when you are about to do any of these:

- run `git push`, `gh` or a merge inside a subagent prompt
- let a reviewer "quickly fix" anything, or edit a file yourself
- start phase 1 with the board not at Planned
- answer the merge gate because the human is away
- ask the user anything
- hand `## Adjudications` to a first-pass lens
- keep a findings list only in your context
- let the implementer improvise around a plan that is wrong about the code. A discrepancy STOP is the `prep --amend` path ([implement.md § Re-entry](references/implement.md)), and improvisation is where phase 2 findings come from.

Stop too when `state.md` does not match what you are doing.

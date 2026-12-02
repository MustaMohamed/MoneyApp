# Phase 5, Merge

## Remove the plan from the branch

Do this after the last re-check, before the summary.

```bash
cd /Users/musta/Code/projects/practice/MoneyApp/.claude/worktrees/MA-XXX
git ls-files --error-unmatch .work/MA-XXX/plan.md >/dev/null 2>&1; echo "exit $?"   # exit 1: already removed (a second visit here), skip the next call
git rm -r -q .work/MA-XXX > ~/.ship/MoneyApp/MA-XXX/plan-removal.log 2>&1 \
  && git commit -m "plan(MA-XXX): remove the plan before merge" >> ~/.ship/MoneyApp/MA-XXX/plan-removal.log 2>&1 \
  && git push >> ~/.ship/MoneyApp/MA-XXX/plan-removal.log 2>&1 \
  && git show --stat HEAD >> ~/.ship/MoneyApp/MA-XXX/plan-removal.log 2>&1; echo "exit $?"; tail -20 ~/.ship/MoneyApp/MA-XXX/plan-removal.log   # the push runs the pre-push hook; --stat: one file, one deletion, paste it into the summary
```

A later fix loop dispatches with the same plan at `~/.ship/MoneyApp/MA-XXX/plan.md`.

## Present for merge

The run ends in this order:

1. Re-read CI by the jq line of [returns.md](returns.md). Below the cap of [SKILL.md § Fix loop](../SKILL.md), a red check goes back through phase 3 and nothing below runs. At the cap, it is an item 1 finding and the steps below run.
2. Run § Write-back. Write-back comes before the blind check so that `rulings.md` holds this run's `undrawn` lines when the walker reads the frames.
3. Run the blind check of [blind.md](blind.md) at the pushed head. Skip this step when the Log of `state.md` already holds a `blind: … at <head7>` line for that head. When the check gives a verdict, record its verdict word and ledger kind:

   ```bash
   node /Users/musta/Code/projects/practice/MoneyApp/.claude/skills/land/scripts/blind_ledger.mjs record <pr> <n> <screen|test> <pass|fail|unwalked> <head7>
   ```

   It prints `recorded #<pr>`, or `kept #<pr>` when the ledger holds the PR already. The ledger keeps each PR's first verdict, while item 7 shows this summary's. Then write the Log line `- <date> blind: <verdict line> at <head7>`. With no check, write `- <date> blind: none at <head7>` and record nothing.

   A red line from the test map's CI wait counts as a red check of step 1. Below the cap, it goes back through phase 3 and nothing below runs. At the cap, it is an item 1 finding, and the test map runs.
4. Run `bash scripts/board.sh status <n> "Awaiting Human"`.
5. Write the merge summary below to `~/.ship/MoneyApp/queue/ship-<n>-summary.md`.
6. Append the summary file from item 1 on, without the PR URL line, to the three phase 2 lines of `pr.md`, then run `gh pr edit <pr-url> --body-file ~/.ship/MoneyApp/MA-XXX/pr.md`.
7. Send item 7's screenshots with `SendUserFile`.
8. An unattended run removes its lease, [queue § Lease](../../queue/SKILL.md), and writes its log line, [queue column.md](../../queue/references/column.md) § Log.
9. Send the summary as the run's last message.

Post nothing on the issue or the PR beyond the body edits of step 6 and § Write-back. No run merges, approves a review, or turns on auto-merge.

### The merge summary

The PR URL heads the summary, then these ten items in order. An empty item reads `none`, except item 10. Every item reads a file, so any session can write it.

1. Findings `not fixed` at the cap of [SKILL.md § Fix loop](../SKILL.md), each with its `path:line`.
2. Decisions that reached "smallest change": the `## Decisions` lines of `state.md` whose who reads `conductor, smallest change`, each with its cost if wrong.
3. The header Flags, verbatim, and the `REBUILD` line from the Log of `state.md`.
4. In this order:
   - CI as step 1 read it, or as the test map's wait printed it when one ran: green, or a non-green check explained.
   - The commits after the last re-check, named: the plan removal with its `--stat`, and anything else. Never present an unreviewed head as reviewed.
   - Each lens whose `state.md` line reads `LSP: not used`.
   - The size flag: the `Delivered:` line of `node .claude/skills/land/scripts/pr_size.mjs <pr>`, flagged `over 400` with `planned ~<n>` from the plan header beside it when its lines under `src/` pass 400, and `none` otherwise.
   - The files the plan never named, from `node /Users/musta/Code/projects/practice/MoneyApp/.claude/skills/land/scripts/estimate_ledger.mjs misses <pr>`, one per line, or `none`.
   - The blind check's agreement streak, as `node /Users/musta/Code/projects/practice/MoneyApp/.claude/skills/land/scripts/blind_ledger.mjs streak` prints it.
5. What was built, one line per Acceptance line.
6. Every other decision, under the heading `## Decisions the ticket or plan did not state`: a table with the columns Decision, Who, Cost if wrong, copy decisions first. Its rows are the `## Decisions` lines of `state.md` that item 2 does not hold, and this run's `## Adjudications` lines that items 2 and 9 do not hold, less those settled by `ticket text`.
7. In this order:
   - The blind check's verdict line: `Blind check: pass | fail <k> | unwalked <k> at <head7>`, `Blind check: unwalked, <reason> at <head7>` when the check could not run, or `Blind check: none, no src/ change`.
   - After a blind walk, one shot per row from its report, each with its verdict, fails first. For an `unwalked` row, show the render lens's shot of that state instead, labelled `render lens @<sha7>`, or `no shot` when there is none. Find it with `grep -n '<state>' <report> | head -5` in the latest render lens report, `findings/render-<sha7>.md`.
   - Each path that a `blind: force left in` Log line names just above this head's verdict line. Show the path beside each row the report lists after the row marked `force <path>`, or beside every row when no row carries that mark.
   - After a test map, one line per row: `<Acceptance line> · <test name>`, or `<Acceptance line> · no test`.
   - Each state the Log of `state.md` records as not probed.
   - Each `unwalked:` Log line's screen.
   - Each unread count: the phase 1 `invariants:` Log line's, for the pass over every walked screen, each later `invariants:` Log line's with the cycle it came from, and the render lens's on the P2 Log line.
8. Tickets opened, by number.
9. `rejected` findings, each with what settled it, per [SKILL.md § Rulings](../SKILL.md).
10. Under the heading `## Questions that should have been asked earlier`, a table with the columns Record and Check, one row per `## Parked` line of `state.md` that carries a record URL and a `miss:` other than `none`. Record is the line's record URL, and Check is its miss. With no such line, write the heading and the header row alone, never `none`.

### Watch the merge

Then watch for the merge.

```bash
# Bash tool, run_in_background: true. Paste the asks function of queue column.md § Changes asked at Awaiting Human first, in this call. The touch keeps the lease live.
until gh pr view <pr-url> --json state --jq .state | grep -qE 'MERGED|CLOSED' || [ "$(asks)" -gt 0 ]; do touch ~/.ship/MoneyApp/queue/leases/<n>; sleep 60; done; gh pr view <pr-url> --json state,mergedAt
```

- `MERGED` starts the post-merge list.
- `CLOSED` without `mergedAt` is a closed PR, not a merge. Stop and report.
- `OPEN` means `asks` printed above 0. Go to § A change after the summary.

An unattended run ends at step 9 with no watch, and `/queue` runs § After the merge on its next pass.

## Write-back

Check every line before writing it, so a resumed phase 5 writes nothing twice.

1. **Decisions.** Each row item 6 reads becomes one line under the ticket body's `## Decisions`: `<yyyy-mm-dd> · <Decision> · as built · <Who> · /land`. The first line replaces the section's `none`. Skip a row whose Decision the section holds, and a body with no `## Decisions`. No line starts `Delivered: `, the prefix step 2 of § After the merge looks for. Read the body once with `gh issue view <n> --json body --jq .body > ~/.ship/MoneyApp/MA-XXX/body.md`, edit that file, and write it once with `gh issue edit <n> --body-file ~/.ship/MoneyApp/MA-XXX/body.md`.
2. **Rulings.** Each Decisions line from item 1 that changes what a frame shows adds one line to `~/.ship/MoneyApp/canvas/rulings.md`, created when absent: `- <yyyy-mm-dd> · <canvas> · <frame id> · <ruling> · MA-XXX (#<n>) · undrawn`. Skip a line the file holds for this ticket and frame. An `undrawn` line overrides its frame for every step that reads it, until device QA redraws the frame and rewrites `undrawn` as `drawn <yyyy-mm-dd>` (`.claude/skills/device-qa/SKILL.md` step 4). Between two differing `undrawn` lines on one frame, the later date wins. A /land run publishes no Artifact and redraws no frame.

## A change after the summary

A message in the task after the summary is a finding of a new triage, and so is each PR comment, review or review comment that [queue column.md](../../queue/references/column.md) § Changes asked at Awaiting Human counts.

To list the URLs, replace the last stage of its `asks` function, `| wc -l | tr -d ' '`, with `| grep '^https://' | head -20`. Read each URL alone, its fragment mapped to an API path:

- `#issuecomment-<id>` to `repos/MustaMohamed/MoneyApp/issues/comments/<id>`
- `#pullrequestreview-<id>` to `repos/MustaMohamed/MoneyApp/pulls/<pr>/reviews/<id>`
- `#discussion_r<id>` to `repos/MustaMohamed/MoneyApp/pulls/comments/<id>`

The read is `gh api <path> --jq .body | sed -n '1,40p'`, then the next 40 lines while the last read filled its window, never `tail -20`.

A resume at phase 5 runs that read first, and so does phase 5 before it writes the summary file again. An untriaged change goes through this section first. Log each triaged comment or review, at the cap too, as `- <date> change triaged: <url>`, which the `asks` function then skips.

Below the cap of [SKILL.md § Fix loop](../SKILL.md), return in this order:

1. `bash scripts/board.sh status <n> "In Review"`.
2. Write the lease whole before the next dispatch, with the fields of the Lease check in [SKILL.md § Entry](../SKILL.md).
3. Enter phase 3.

At the cap, dispatch nothing. The change is `not fixed`, or a ticket by a deferral of [triage.md](triage.md) item 6, and phase 5 writes the summary again.

## After the merge

The `/land` session whose watch fired runs this list, and so does `/queue` on its next pass ([queue column.md](../../queue/references/column.md) § Merged since the last run). A merge outside `/land` runs it from CLAUDE.md's "After I merge a PR", skipping steps 2, 4 and 7 and writing the step 1 log to the session scratchpad. Every step reads before it writes, so a second caller finds it done. Run the steps in order:

1. **Confirm** with `gh pr view <pr-url> --json state,mergedAt`, always with the URL. A session in a worktree then runs `ExitWorktree` (action `keep`), since the worktree guard refuses `git -C` there. Then run `git -C /Users/musta/Code/projects/practice/MoneyApp checkout main > ~/.ship/MoneyApp/MA-XXX/post-merge.log 2>&1 && git -C /Users/musta/Code/projects/practice/MoneyApp pull --ff-only origin main >> ~/.ship/MoneyApp/MA-XXX/post-merge.log 2>&1; echo "exit $?"; tail -20 ~/.ship/MoneyApp/MA-XXX/post-merge.log`. Check that `git ls-tree origin/main .work` prints nothing.
2. **Ledgers, then the size write-back.** Run both ledger commands first, on every merge. `streak` counts a PR only after `blind_ledger.mjs merged` runs on it:

   ```bash
   node /Users/musta/Code/projects/practice/MoneyApp/.claude/skills/land/scripts/estimate_ledger.mjs record <pr>
   node /Users/musta/Code/projects/practice/MoneyApp/.claude/skills/land/scripts/blind_ledger.mjs merged <pr>
   ```

   `estimate_ledger.mjs` prints `recorded <k> rows for #<n>` or `already recorded`, and `blind_ledger.mjs` prints `merged #<pr>: agree` or `merged #<pr>: disagree`. Either may print a `skipped:` line instead, and neither stops the list. Append both lines to `~/.ship/MoneyApp/MA-XXX/post-merge.log`.

   Then, unless `gh issue view <issue> --json comments --jq '[.comments[].body | select(startswith("Delivered: "))] | length'` prints more than 0, write one line on the ticket for the next planner. `pr_size.mjs` prints the delivered half, and `<planned>` is the plan header's figure:

   ```bash
   gh issue comment <issue> --body "$(node /Users/musta/Code/projects/practice/MoneyApp/.claude/skills/land/scripts/pr_size.mjs <pr>) · planned ~<planned> lines"
   ```

3. **Closed.** `gh issue view <n> --json state` reads closed through `Closes #<n>`. Close it explicitly only if the keyword was missing. Within a minute or two, the `Board on merge` Action (`.github/workflows/board-on-merge.yml`) runs `board.sh status <n> Done` and `promote <parent>`, and `bash scripts/board.sh get <n>` reads Done. When `gh run list --workflow board-on-merge.yml --limit 1` shows it failed, run both idempotent commands here.
4. Write the final `state.md` line, `P5: merged <sha>, cleaned`, before any deletion.
5. **Teardown**, in this order: the review worktree (`--force`), the implementation worktree, the local branch, `git worktree prune`, `git remote prune origin` ([SKILL.md § Worktrees](../SKILL.md)). The squash commit shares no history with the branch, so deleting the branch needs `-D`, used only after `gh pr list --head <branch> --state all` reads `MERGED`. Skip the teardown while another run holds a live lease on the ticket, [queue § Lease](../../queue/SKILL.md).
6. Run `npm ci` in the primary checkout if the merge moved `package-lock.json`.
7. **Artifacts last.** Delete `~/.ship/MoneyApp/MA-XXX/`. Nothing writes after this step.

# Phase 5, Merge (the human gate, then the post-merge list)

The human merges with the whole picture on one screen, and the conductor then removes everything the run created.

## Remove the plan from the branch

Do this after the last re-check, before the summary. The plan never reaches main. The PR's head ref keeps its commit reachable, so the pointer on the issue still resolves.

```bash
cd /Users/musta/Code/projects/practice/MoneyApp/.claude/worktrees/MA-XXX
git ls-files --error-unmatch .work/MA-XXX/plan.md >/dev/null 2>&1; echo "exit $?"   # exit 1: already removed (a second visit here), skip the next call
git rm -r -q .work/MA-XXX > ~/.ship/MoneyApp/MA-XXX/plan-removal.log 2>&1 \
  && git commit -m "plan(MA-XXX): remove the plan before merge" >> ~/.ship/MoneyApp/MA-XXX/plan-removal.log 2>&1 \
  && git push >> ~/.ship/MoneyApp/MA-XXX/plan-removal.log 2>&1 \
  && git show --stat HEAD >> ~/.ship/MoneyApp/MA-XXX/plan-removal.log 2>&1; echo "exit $?"; tail -20 ~/.ship/MoneyApp/MA-XXX/plan-removal.log   # the push runs the pre-push hook; --stat: one file, one deletion, paste it into the summary
```

A fix loop after this point, such as a change the user asks for (§ A change after the summary), dispatches with `~/.ship/MoneyApp/MA-XXX/plan.md`, which holds the same content.

## Present for merge

The run ends in this order:

1. Re-read CI now, by the jq line of [returns.md](returns.md). A red check below the cap of [SKILL.md § Fix loop](../SKILL.md) routes back through phase 3, and nothing below runs. At the cap, the red check is an item 1 finding, and the steps below run.
2. Run § Write-back, then `bash scripts/board.sh status <n> "Awaiting Human"`.
3. Write the merge summary below to `~/.ship/MoneyApp/queue/ship-<n>-summary.md`. Every run writes it, typed or unattended.
4. Complete the PR body. `pr.md` keeps its three lines from phase 2 and gains the summary file's content from its item 1 on, leaving out the PR URL line. Then run `gh pr edit <pr-url> --body-file ~/.ship/MoneyApp/MA-XXX/pr.md`. The body is the PR's own record, read after `state.md` is gone. The summary file stays, because the queue's measure reads it.
5. Send item 7's screenshots with `SendUserFile`.
6. An unattended run removes its lease, [queue § Lease](../../queue/SKILL.md), and writes its log line, [queue column.md](../../queue/references/column.md) § Log.
7. Send the summary as the run's last message.

Post nothing on the issue or the PR beyond the PR body edit of step 4 and the ticket body edit of § Write-back. No run merges, approves a review, or turns on auto-merge.

### The merge summary

The PR URL heads the summary, and ten items follow in this order. Write each item `none` when it is empty, except item 10, whose heading and table header row are always written. Every item reads a file, so a session that did not run the battery can write it.

1. Findings `not fixed` at the cap of [SKILL.md § Fix loop](../SKILL.md), each with its `path:line`.
2. Decisions that reached "smallest change": the `## Decisions` lines of `state.md` whose who reads `conductor, smallest change`, each with its cost if wrong.
3. The header Flags, verbatim, and the `REBUILD` line from the Log of `state.md`.
4. In this order:
   - CI as step 1 read it: green, or a non-green check explained.
   - The commits after the last re-check, named: the plan removal with its `--stat`, and anything else. Never present an unreviewed head as reviewed.
   - Each lens whose `state.md` line reads `LSP: not used`.
   - The size flag. Take the `Delivered:` line of `node .claude/skills/land/scripts/pr_size.mjs <pr>`. When its lines under `src/` pass 400, flag it `over 400`, with `planned ~<n>` from the plan header beside it. Otherwise write `none`.
   - Last, the files the plan never named, from `node /Users/musta/Code/projects/practice/MoneyApp/.claude/skills/land/scripts/estimate_ledger.mjs misses <pr>`, one per line, or `none`.
5. What was built, one line per Acceptance line.
6. Every other decision, under the heading `## Decisions the ticket or plan did not state`: a table with the columns Decision, Who, Cost if wrong, with copy decisions first. Its rows come from the `## Decisions` lines of `state.md` that item 2 does not hold. They also come from this run's `## Adjudications` lines that items 2 and 9 do not already hold, less those settled by `ticket text`.
7. In this order:
   - One screenshot per `Screen checks` row of `issue.md` on a body that has the section, else per screen the plan's Screens section lists, from `findings/render/`.
   - Each state the Log of `state.md` records as not probed.
   - Each `unwalked:` Log line's screen.
   - Each unread count, when its line carries one:
     - the phase 1 `invariants:` Log line's count, for the pass over every walked screen
     - each later `invariants:` Log line's count, a fix cycle's included, with the cycle it came from
     - the render lens's count on the P2 Log line
8. Tickets opened, by number.
9. `rejected` findings, each with what settled it, per [SKILL.md § Rulings](../SKILL.md): the ticket line quoted, the frame file, the convention's `path:line`, or the smallest change's `## Decisions` line.
10. Questions that should have been asked earlier, under the heading `## Questions that should have been asked earlier`: a table with the columns Record, Check. It has one row per `## Parked` line of `state.md` that carries a record URL and whose `miss:` is not `none`. Record is the line's record URL, and Check is its miss. With no such line, write the heading and the header row alone, never `none`.

### Watch the merge

Then wait, with a watch on the merge, so the user never needs to say "merged". **The human merges, never the conductor.** A change asked after the summary goes to § A change after the summary.

```bash
# Bash tool, run_in_background: true. Paste the asks function of queue column.md § Changes asked at Awaiting Human first, in this call. The touch keeps the lease live.
until gh pr view <pr-url> --json state --jq .state | grep -qE 'MERGED|CLOSED' || [ "$(asks)" -gt 0 ]; do touch ~/.ship/MoneyApp/queue/leases/<n>; sleep 60; done; gh pr view <pr-url> --json state,mergedAt
```

- `MERGED` starts the post-merge list.
- `CLOSED` without `mergedAt` is a closed PR, not a merge: stop and report.
- `OPEN` means `asks` printed above 0: go to § A change after the summary.

An unattended run ends at step 7 with no watch, and `/queue` runs § After the merge on its next pass.

## Write-back

Step 2 of § Present for merge runs this section, before the move to Awaiting Human. Check every line before you write it, so a resumed phase 5 writes nothing twice.

1. **Decisions.** Each row item 6 reads becomes one line under the ticket body's `## Decisions`: `<yyyy-mm-dd> · <Decision> · as built · <Who> · /land`. The first line written replaces the section's `none`. Skip a row whose Decision the section already holds. A body with no `## Decisions` gets nothing. No written line starts `Delivered: `, the prefix that step 2 of § After the merge looks for. Read the body once, with `gh issue view <n> --json body --jq .body > ~/.ship/MoneyApp/MA-XXX/body.md`. Make the edit in that file. Write it once, with `gh issue edit <n> --body-file ~/.ship/MoneyApp/MA-XXX/body.md`.
2. **Rulings.** Each Decisions line from item 1 that changes what a frame shows adds one line to `~/.ship/MoneyApp/canvas/rulings.md`, which you create when it is absent: `- <yyyy-mm-dd> · <canvas> · <frame id> · <ruling> · MA-XXX (#<n>) · undrawn`. Skip a line the file already holds for this ticket and frame. An `undrawn` line overrides its frame for every step that reads the frame, until device QA redraws the frame and rewrites `undrawn` as `drawn <yyyy-mm-dd>` (`.claude/skills/device-qa/SKILL.md` step 4). When two `undrawn` lines on one frame differ, the later date wins. A /land run publishes no Artifact and redraws no frame.

## A change after the summary

A message in the task after the summary is a finding of a new triage. So is a PR comment, review or review comment created after the summary file's last write. [queue column.md](../../queue/references/column.md) § Changes asked at Awaiting Human has the count.

To list the URLs, take its `asks` function and replace the last stage, `| wc -l | tr -d ' '`, with `| grep '^https://' | head -20`. The new stage keeps only URL lines, because `asks` prints `0` when there is no summary file. Read each URL alone, its fragment mapped to an API path:

- `#issuecomment-<id>` to `repos/MustaMohamed/MoneyApp/issues/comments/<id>`
- `#pullrequestreview-<id>` to `repos/MustaMohamed/MoneyApp/pulls/<pr>/reviews/<id>`
- `#discussion_r<id>` to `repos/MustaMohamed/MoneyApp/pulls/comments/<id>`

The read is `gh api <path> --jq .body | sed -n '1,40p'`, then the next 40 lines while the last read filled its window. It reads by line range, as a report is read, and is never cut to `tail -20`.

A resume at phase 5 runs that read first. Before phase 5 writes the summary file again, it reads for anything newer than the previous file's last write. A change not yet triaged goes through this section first. Each PR comment, review or review comment triaged, at the cap too, is a `state.md` Log line ending in its URL, `- <date> change triaged: <url>`. The read skips a URL that `state.md` holds.

Below the cap of [SKILL.md § Fix loop](../SKILL.md), return in this order:

1. `bash scripts/board.sh status <n> "In Review"`.
2. Write the lease whole before the next dispatch, [SKILL.md § Lease and working folder](../SKILL.md).
3. Enter phase 3.

At the cap, dispatch nothing. The change is `not fixed`, or a ticket by a deferral of [triage.md](triage.md) item 6, and phase 5 writes the summary again.

## After the merge

Two callers run this list: the `/land` session whose watch fired, and `/queue` on its next pass ([queue column.md](../../queue/references/column.md) § Merged since the last run). A merge outside `/land` runs it too, from CLAUDE.md's "After I merge a PR". That caller skips steps 2, 4 and 7, and writes the step 1 log to the session scratchpad. Every step reads before it writes, so a second caller finds each step done and moves on. Run the steps in order:

1. **Confirm** with `gh pr view <pr-url> --json state,mergedAt`, always with the URL. Then a session in a worktree first runs `ExitWorktree` (action `keep`), since the worktree guard refuses `git -C` inside a worktree session. A caller outside a worktree skips it. Then run `git -C /Users/musta/Code/projects/practice/MoneyApp checkout main > ~/.ship/MoneyApp/MA-XXX/post-merge.log 2>&1 && git -C /Users/musta/Code/projects/practice/MoneyApp pull --ff-only origin main >> ~/.ship/MoneyApp/MA-XXX/post-merge.log 2>&1; echo "exit $?"; tail -20 ~/.ship/MoneyApp/MA-XXX/post-merge.log`.
2. **Size write-back.** Write one line on the ticket, so the next planner sees the calibration. Skip it when `gh issue view <issue> --json comments --jq '[.comments[].body | select(startswith("Delivered: "))] | length'` prints more than 0. `Delivered: ` is the prefix `pr_size.mjs` prints. `pr_size.mjs` prints the delivered half, counted as `.claude/skills/tickets/references/splitting.md` § Size gate counts it. `<planned>` is the figure from the plan header:

   ```bash
   gh issue comment <issue> --body "$(node /Users/musta/Code/projects/practice/MoneyApp/.claude/skills/land/scripts/pr_size.mjs <pr>) · planned ~<planned> lines"
   ```

   Then add the merge to the estimate ledger, which sets the size factor ([splitting.md § Size gate](../../tickets/references/splitting.md)). Run it even when you skipped the comment above. `record` reads the ledger first and skips a PR it already holds:

   ```bash
   node /Users/musta/Code/projects/practice/MoneyApp/.claude/skills/land/scripts/estimate_ledger.mjs record <pr>
   ```

   It prints `recorded <k> rows for #<n>`, `already recorded`, or a `skipped:` line: no plan, a plan written before the per-file `## Size` section, an unmerged PR, or a `gh` failure. None of them stops the post-merge list. Write the line to the step's log.

3. **Closed.** `gh issue view <n> --json state` reads closed, because `Closes #<n>` closed it. Close it explicitly only if the keyword was missing. Closed is the done signal. The `Board on merge` Action (`.github/workflows/board-on-merge.yml`, which needs the `BOARD_TOKEN` repo secret) runs `board.sh status <n> Done` and `promote <parent>` on the server within a minute or two. `bash scripts/board.sh get <n>` reads Done once it has. If it has not, as a failure in `gh run list --workflow board-on-merge.yml --limit 1` shows, run the two commands here. Both are idempotent. `promote` moves the children the close unblocked to Ready For Development, and closes a parent whose children are all closed, at every level up.
4. Write the final `state.md` line, `P5: merged <sha>, cleaned`, before any deletion.
5. **Teardown**: the review worktree, the implementation worktree, the local branch, `git worktree prune`, `git remote prune origin` ([SKILL.md § Worktrees](../SKILL.md)). Worktrees go first, because a branch checked out in one cannot be deleted. The squash commit shares no history with the branch, so deleting the branch needs `-D`. Use `-D` only after `gh pr list --head <branch> --state all` reads `MERGED`. Skip the teardown while another run holds a live lease on the ticket, [queue § Lease](../../queue/SKILL.md).
6. Run `npm ci` in the primary checkout if the merge moved `package-lock.json`. Without it, `node_modules` belongs to neither branch, and every later check runs against a tree that matches nothing.
7. **Artifacts last.** Delete `~/.ship/MoneyApp/MA-XXX/`. Nothing writes after this step. The durable record is the PR, whose commits include the plan, the issue, and any decision record.

## Checklist

- [ ] Ten items in order, `none` where empty, item 4 ending in the size flag and the files the plan never named, and item 10's heading and table header row written. CI read after the last push.
- [ ] Summary in `~/.ship/MoneyApp/queue/ship-<n>-summary.md`, PR body completed with the summary, screenshots sent, and the summary as the last message. § Write-back run before Awaiting Human, and nothing else posted on the issue or the PR.
- [ ] Plan removed from the branch before the summary. `git ls-tree origin/main .work` prints nothing after the merge.
- [ ] Merge verified by URL, issue closed, and Done and `promote` run.
- [ ] `state.md` final line written before teardown. Worktrees, branch and prunes done. `npm ci` run if the lockfile moved.
- [ ] Artifacts deleted last.

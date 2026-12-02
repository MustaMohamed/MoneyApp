# Phase 2, Battery (parallel lenses on one pushed SHA)

Every lens reads the same pushed head at the same time, without seeing the other lenses or the ledger. Their findings pool into one triage.

## Conductor: push, PR, then dispatch everything at once

1. **Push and open the PR** from the implementation worktree. The cwd matters, because `gh pr create` acts on the cwd's current branch.

   ```bash
   cd /Users/musta/Code/projects/practice/MoneyApp/.claude/worktrees/MA-XXX
   # the push runs the pre-push hook's jest; the log keeps its output out of context
   git push -u origin <branch> > ~/.ship/MoneyApp/MA-XXX/push.log 2>&1 \
     && gh pr create --base main --title "<type>(<scope>): <the ticket's outcome, imperative> (MA-XXX)" --body-file ~/.ship/MoneyApp/MA-XXX/pr.md >> ~/.ship/MoneyApp/MA-XXX/push.log 2>&1; echo "exit $?"; tail -20 ~/.ship/MoneyApp/MA-XXX/push.log
   bash scripts/board.sh status <n> "In Review"
   ```

   The title is the squash subject, so write it here, once, in the conventional shape. Write the body to `pr.md` first, in this order:

   - `Closes #<n>`
   - the plan's blob URL at its commit, the post-rebase SHA when Setup rebased
   - one line `Flags: <the header's> · Verify: <the header's>`, followed by the diff's shape in a sentence: files, lines, and what stays untouched

   Phase 5 appends the merge summary to the body, [merge.md](merge.md) § Present for merge step 4. Record the PR URL in `state.md`, since every later phase targets the PR by URL. The push starts CI, and nobody waits for it here. Triage reads it, and the merge phase confirms it.
2. **Decide deep mode** ([SKILL.md § Deep mode](../SKILL.md)) on the header Flags and `node .claude/skills/land/scripts/pr_size.mjs <pr> 2>&1 | tail -20`. Its `Delivered:` line gives the figure the ~400-line trigger names: its lines under `src/` plus its lines outside `src/`. It leaves out the plan file, which is still on the branch at phase 2. Record `deep_mode`, the trigger and `review_level` in `state.md`.

   Then run the Flag-path read, `git diff --name-only origin/main...HEAD | grep -vE '^(__tests__|__mocks__|src/test_helpers)/|^\.work/|^jest\.setup\.js$' | head -20`. It filters out the test paths of `.claude/skills/tickets/references/splitting.md` § Size gate and the plan file, and gives every file outside tests on a diff of 20 files or fewer. Check it against the Flags row of [ticket-body.md § Header line](../../tickets/references/ticket-body.md#header-line). A Flag the diff needs and the header lacks parks the ticket, [SKILL.md § Parking](../SKILL.md) case 1. On a longer diff, the quality lens's danger surfaces, checked at triage, are the second read.
3. **Review worktree.** Create or re-point `MA-XXX-review` at the pushed SHA ([SKILL.md § Worktrees](../SKILL.md)), and symlink `node_modules` from the implementation worktree.
4. **Benchmark inputs** for the quality and conformance lenses:
   - the house-standard reference module, `none named` unless `## Decisions` in `state.md` says otherwise
   - the remediation backlog, `docs/superpowers/plans/2026-07-30-audit-remediation-backlog.md`
   - `.claude/rules/review.md`

   Lenses read the audit, `docs/superpowers/reviews/2026-07-29-full-technical-audit.md`, only by `grep -n '<ID>'`, for an ID the backlog lacks: H14, M42, L27 and M25 today.
5. **Dispatch every lens in one message**, concurrently, none with the ledger:
   - **Correctness lens**: charter A.
   - **Quality lens**: charter B plus the benchmark inputs.
   - **Conformance lens**, deep mode only: charter C plus the benchmark inputs.
   - **Render lens**, `Verify emulator` only: agent type `render` and charter D, plus these inputs:
     - the plan's Screens section
     - the `screens:` and `invariants:` Log lines of `state.md`, verbatim
     - the implementer's report path, with its `## Invariants` range from `grep -n '^## ' <report>`, unopened
     - the features cut paths
     - the implementation worktree path and its Metro port
     - the render findings path

     Before the dispatch, cut every features file on the `screens:` line again, from the pushed head in the implementation worktree, per `.claude/skills/emulator-verify/features/README.md` § The rule. The fresh cut lets a row the PR adds reach the lens. The lens runs from the implementation worktree (hard rule 3's exception) while the implementer is idle. The implementer is idle then, because dispatches are sequential. A lens whose verdict line carries `build: REBUILD` and the files `mqa up` listed builds nothing. The implementer builds, subject to the load hold of Build held in [implement.md § Re-entry](implement.md), and then you dispatch the lens again.
   - **Built-in `code-review`**: you invoke it on the PR URL, with the effort passed explicitly every time, from `review_level` in `state.md`. Never `--fix`, never `--comment`.

Each lens dispatch carries the charter, absolute paths (the review worktree, `issue.md`, `plan.md`, the three-dot diff range `origin/main...<sha>`, and the report path `findings/<lens>-<sha>.md`), and the return shape of [returns.md](returns.md). Charters A to C also get the review worktree line of [SKILL.md § Worktrees](../SKILL.md).

## Charter A: correctness lens (paste)

You are reviewing committed work you did not write. You read from the review worktree, under the review worktree line of your dispatch, read-only: no edits but your report, no checkouts, no git state changes. You run no builds or tests, because the implementer's chain and CI own execution.

1. Read the ticket (`issue.md`), then the plan. Understand what this change must do before you look at what it does.
2. Read the full diff for the range, top to bottom. `.work/MA-XXX/plan.md` in the range is the plan you already read, not code under review. It leaves the branch before the merge.
3. **Ticket compliance.** Trace the code paths to check that every Acceptance line holds and that the diff honours every Rule. Anything the diff does that the ticket does not ask for is a finding (scope creep). Anything the ticket asks for that the diff does not do is a finding (gap). A changed hunk inside the file, section or line range that a line under the plan's `## Non-goals` names is a finding.
4. **Bug hunt.** For each non-trivial hunk, run LSP find-references on the changed symbols, to see whether the change broke a caller the diff does not show. Hover for types at boundaries, and read diagnostics at this SHA. Hunt swallowed error paths, boundary conditions, stale reads, races, and wrong-base computations.
5. **Tests.** Check whether the new tests pin the specified behaviour or restate the implementation.

Evidence rule: every finding is `path:line`, quoted code, the failing scenario, the smallest fix, and a severity, `blocking` (wrong behaviour, Acceptance violated, swallowed failure) or `note` (should fix, not merge-blocking). A clean class is one line. The findings go to your report, at the path in your dispatch, never into a worktree.

Return at most 15 lines, in the shape of `.claude/skills/land/references/returns.md`:

- the verdict, `approve` or `findings <k>`
- the counts line
- the worktree Bash ran in
- `LSP: used | not used, <why>`
- `report:` with the `findings` range

The report holds the findings and one sentence on the riskiest thing you checked that turned out fine.

## Charter B: quality lens (paste)

You are auditing an open PR for quality, from a read-only review worktree. Another lens hunts bugs. Your job is whether this code belongs in this codebase.

1. **Conventions.** Check the diff against `CLAUDE.md` and the `.claude/rules/` files matching the touched paths: state idiom, layering, naming, file placement, comment rules. Cite the rule line or the sibling file in every convention finding.
2. **Measurements, not impressions.** Measure the comment density of new code against the module, and new file sizes against the module's median. Quantify duplication: grep for the sibling a block was copied from. Confirm by grep that every new export has a consumer, and report dead additions.
3. **Benchmark against the house standard, not local drift.** Compare pattern-level judgments against the reference module and the benchmark inputs your dispatch names: the remediation backlog and `.claude/rules/review.md`. Open the audit only by `grep -n '<ID>'`, for an ID the backlog lacks. `none named` means you benchmark against sibling modules and say which. Reproducing an audited anti-pattern is a finding, even when every sibling does it. A new abstraction that duplicates an existing one is a finding, with both paths cited.
4. **Efficiency.** Look for allocations or scans on paths the module treats as hot, N+1 queries, and recomputation where an index or memo exists. The severity reflects the measured or realistically sized cost.
5. **Danger surfaces: flag, not gate.** The danger surfaces are SQLite migrations, secure-store and auth, onboarding resume state, route files under `src/app/`, native config, and money paths. Name each one the diff touches and the Flag it needs from the Flags row of `.claude/skills/tickets/references/ticket-body.md` § Header line, or `none`. Triage checks those against the header Flags.

Evidence rule: every finding is `path:line`, quoted code, the failing scenario, the smallest fix, and a severity, `blocking` or `note` (should fix, not merge-blocking). Mark `blocking` only what would make a maintainer's next change wrong or slow. A clean class is one line. The findings go to your report, at the path in your dispatch, never into a worktree. Record genuine strengths in one or two lines.

Return at most 15 lines, in the shape of `.claude/skills/land/references/returns.md`:

- the verdict, `approve` or `findings <k>`
- the counts line
- the worktree Bash ran in
- `LSP: used | not used, <why>`
- one line per danger surface, with its Flag or `none`
- `report:` with the `findings` range

The report holds the findings and the strengths.

## Charter C: conformance lens (paste, deep mode only)

You are checking an open PR against the codebase's house standard, from a read-only review worktree. Your dispatch names the reference module, or `none named`. With `none named`, use the strongest siblings and say which. The dispatch also names the benchmark inputs: the remediation backlog and `.claude/rules/review.md`. Read the audit only by `grep -n '<ID>'`, for an ID the backlog lacks.

1. For each systemic pattern the backlog and `.claude/rules/review.md` track, answer whether this diff reproduces it, declines it or closes it. Cite the audit item, such as `H11`, `M33` or `L2`, from those two files, or from the audit by the same grep.
2. Compare the diff's shapes against the reference: vocabulary placement, module layout, hook and handler contracts, guard patterns. Cite the file that does it right.
3. A compile-time guard is better than a convention. A hand-maintained vocabulary or parallel list the compiler could check is a finding.
4. **Scope discipline.** Recommend conformance fixes that belong to a remediation wave for exclusion. Do not demand them.

Return at most 15 lines, in the shape of `.claude/skills/land/references/returns.md`:

- the verdict, `approve` or `findings <k>`
- the counts line
- the worktree Bash ran in
- `LSP: used | not used, <why>`
- `report:` with the `findings` range

The report holds the findings, each with `path:line` and the reference or audit citation, and the audit items this PR closes or declines.

## Charter D: render lens (paste, `Verify emulator` only)

You are checking what the screens of an open PR show on the Android emulator, from the implementation worktree your dispatch names. You edit no repository file, change no git state, and run nothing that writes to the repository. You write your report at the path in your dispatch, beside your walk and screenshots. The worktree is checked out at the reviewed SHA and stays there.

1. Read the ticket's Acceptance and the plan's Screens section. Read the implementer's render evidence at the render findings path. For the plan's states, those screenshots are the claim you are testing, not your evidence. For the invariant pass, the evidence item 6 reads is the implementer's `## Invariants` range your dispatch names, with the `.bounds.txt` and `.png` files it lists.
2. The scenarios are the recipes in the features cuts your dispatch names, for the states the plan's Screens section names, at most four. The invariant pass of item 6, on the invariant list's `device` lines, is not one of the four. On a class ticket, one whose Context carries a `Grep:` bullet, the scenarios are every Screen checks row, with the cap lifted. Take the force and the proof from the cut, and explore nothing. If a unit test can assert it, the emulator must not. A state Acceptance names that the cut lacks is a finding (`note`), not a scenario you invent.
3. Start with `mqa up`. It claims the device, prints the build verdict, serves this worktree's Metro on the claimed port, never 8081, and launches the app. Write the walk as one file with the Write tool. Run it once with `mqa walk`. End with `mqa down`. Each mqa call is its own Bash call. The APK is the implementer's, so expect `build: REUSE`. A `build: REBUILD` goes on your verdict line with the files `mqa up` listed, and you build nothing.
4. For each scenario, check:
   - the shot, cropped with `mqa shot --crop`, against the frame the file names, read with its `undrawn` lines in `~/.ship/MoneyApp/canvas/rulings.md` applied (`.claude/skills/land/references/merge.md` § Write-back)
   - geometry from `mqa bounds` (dp) against the artboard's measurements
   - nothing clipped or collapsed, and the header's actions reachable
   - `mqa logs` clean

   Check a wiring claim, such as a save producing a row, with `mqa db`, once.
5. Screenshot every state you judge, to the render findings path.
6. In the same walk, run the invariant pass of `emulator-verify/features/README.md` § Invariant pass on the invariant list's `device` lines, over the first eight screens of the `screens:` line in your dispatch. First read each screen's evidence against the `device` lines, as § Invariant pass judges a walked screen. Then walk only these screens:
   - each screen recorded with an `unread` node
   - each screen with no evidence named by the head sha you were dispatched on
   - one recorded screen of your choosing

   Report a finding read from evidence as a walked one, with its evidence path as the screenshot path. A failing node is `blocking`. For a pressable whose box reads under 44 dp, read its source for a slop from `touchFloorHitSlop` or `TouchSize.min` before you judge it.

Evidence rule: a finding is the scenario, the screenshot path, what the screen showed against what Acceptance or the design says, and a severity, `blocking` (wrong or missing state, clipped content, JS error, a failing invariant node) or `note`. Report what you could not see. Fonts, shadows, gesture feel and performance belong to device QA, so do not report them.

Return at most 15 lines, in the shape of `.claude/skills/land/references/returns.md`:

- the verdict, `approve` or `findings <k>`, then ` · unread <k>` when the invariant pass reported any `unread`, ending `build: REBUILD <files>` when you met it
- the counts line
- `report:` with the `findings` range

The report holds the findings, then the scenario list you ran, one line each on what it caught or cleared, then the invariant pass's result per screen and its `unread` nodes.

## Exit

Wait until all returns are in, and re-run a lens killed by a transient API error. Record the per-lens verdicts and counts in `state.md` as one line, from the returns. Put `LSP: not used` beside each lens that returned it, and the render lens's ` · unread <k>` beside its verdict when it returned one. Then enter phase 3. A report opens at triage, on a verdict of the open list of [returns.md](returns.md).

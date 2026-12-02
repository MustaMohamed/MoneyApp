# Phase 2, Battery

## Conductor

1. **Push and open the PR** from the implementation worktree.

   ```bash
   cd /Users/musta/Code/projects/practice/MoneyApp/.claude/worktrees/MA-XXX
   # the push runs the pre-push hook's jest; the log keeps its output out of context
   git push -u origin <branch> > ~/.ship/MoneyApp/MA-XXX/push.log 2>&1 \
     && gh pr create --base main --title "<type>(<scope>): <the ticket's outcome, imperative> (MA-XXX)" --body-file ~/.ship/MoneyApp/MA-XXX/pr.md >> ~/.ship/MoneyApp/MA-XXX/push.log 2>&1; echo "exit $?"; tail -20 ~/.ship/MoneyApp/MA-XXX/push.log
   bash scripts/board.sh status <n> "In Review"
   ```

   The title is the squash subject, so write it here, once, in the conventional shape. First write `pr.md`: `Closes #<n>`, the plan's blob URL at its commit (the post-rebase SHA when Setup rebased), and one line `Flags: <the header's> · Verify: <the header's>` followed by a sentence on the diff's shape: files, lines, and what stays untouched.

   Record the PR URL in `state.md`, and do not wait for the CI the push starts.
2. **Decide deep mode** ([SKILL.md § Deep mode](../SKILL.md)) on the header Flags and `node .claude/skills/land/scripts/pr_size.mjs <pr> 2>&1 | tail -20`, whose `Delivered:` line, the lines inside and outside `src/` without the plan file, is the figure for the ~400-line trigger. Record `deep_mode`, the trigger and `review_level` in `state.md`.

   Then run the Flag-path read, `git diff --name-only origin/main...HEAD | grep -vE '^(__tests__|__mocks__|src/test_helpers)/|^\.work/|^jest\.setup\.js$' | head -20`, and check it per [SKILL.md § Parking](../SKILL.md) case 1.
3. **Review worktree.** Create or re-point `MA-XXX-review` at the pushed SHA, with `node_modules` symlinked ([SKILL.md § Worktrees](../SKILL.md)).
4. **Benchmark inputs** for the quality and conformance lenses: the house-standard reference module, `none named` unless `## Decisions` in `state.md` names one, the remediation backlog `docs/superpowers/plans/2026-07-30-audit-remediation-backlog.md`, `.claude/rules/review.md`, and the audit `docs/superpowers/reviews/2026-07-29-full-technical-audit.md` for the IDs the backlog lacks, today H14, M42, L27 and M25.
5. **Dispatch every lens concurrently in one message**, each per [SKILL.md § Dispatch recipe](../SKILL.md) with the review worktree, the range `origin/main...<sha>` and the report path `findings/<lens>-<sha>.md`. Charters A to C also get the review worktree line of [SKILL.md § Worktrees](../SKILL.md).
   - **Correctness lens**: charter A.
   - **Quality lens**: charter B plus the benchmark inputs.
   - **Conformance lens**, deep mode only: charter C plus the benchmark inputs.
   - **Render lens**, `Verify emulator` only: agent type `render` and charter D, plus the plan's Screens section, the `screens:` and `invariants:` Log lines of `state.md` verbatim, the implementer's report path with its `## Invariants` range from `grep -n '^## ' <report>`, the features cut paths, the implementation worktree path and its Metro port, and the render findings path.

     First re-cut the features files per `.claude/skills/emulator-verify/features/README.md` § The rule. The lens runs from the implementation worktree (hard rule 3) while the implementer is idle. When it returns `build: REBUILD`, the implementer builds under the load hold of Build held in [implement.md § Re-entry](implement.md), and you dispatch the lens again.
   - **Built-in `code-review`**: invoke it on the PR URL with the effort from `review_level` in `state.md`, passed explicitly every time. Never `--fix`, never `--comment`.

## Charter A: correctness lens (paste)

You are reviewing committed work you did not write, read-only, from the review worktree under your dispatch's review worktree line: no edits but your report, no checkouts, no git state changes, no builds or tests.

1. Read the ticket (`issue.md`), then the plan.
2. Read the full diff for the range, top to bottom. `.work/MA-XXX/plan.md` in the range is the plan you already read, not code under review.
3. **Ticket compliance.** Trace the code paths to check that every Acceptance line holds and the diff honours every Rule. A finding is scope creep (the diff does what the ticket does not ask), a gap (the ticket asks what the diff does not do), or a changed hunk inside the file, section or line range a line under the plan's `## Non-goals` names.
4. **Bug hunt.** For each non-trivial hunk, run LSP find-references on the changed symbols, for a broken caller the diff does not show. Hover for types at boundaries, and read diagnostics at this SHA. Hunt swallowed error paths, boundary conditions, stale reads, races, and wrong-base computations.
5. **Tests.** Check whether the new tests pin the specified behaviour or restate the implementation.

Evidence rule: every finding is `path:line`, quoted code, the failing scenario, the smallest fix, and a severity, `blocking` (wrong behaviour, Acceptance violated, swallowed failure) or `note` (should fix, not merge-blocking). A clean class is one line. The findings go to your report, at the path in your dispatch, never into a worktree.

Return per `.claude/skills/land/references/returns.md`, with the verdict `approve` or `findings <k>` and `report:` with the `findings` range. The report holds the findings and one sentence on the riskiest thing you checked that turned out fine.

## Charter B: quality lens (paste)

You are auditing an open PR for quality, from a read-only review worktree. Another lens hunts bugs. Your job is whether this code belongs in this codebase.

1. **Conventions.** Check the diff against `CLAUDE.md` and the `.claude/rules/` files matching the touched paths: state idiom, layering, naming, file placement, comment rules. Cite the rule line or the sibling file in every convention finding.
2. **Measurements, not impressions.** Measure new code's comment density against the module, and new file sizes against the module's median. Quantify duplication by grepping for the sibling a block was copied from. Confirm by grep that every new export has a consumer, and report dead additions.
3. **Benchmark against the house standard, not local drift.** Compare pattern-level judgments against the benchmark inputs your dispatch names: the reference module, the remediation backlog and `.claude/rules/review.md`. Open the audit only by `grep -n '<ID>'`, for an ID the backlog lacks. With `none named`, benchmark against sibling modules and say which. Reproducing an audited anti-pattern is a finding, even when every sibling does it. So is a new abstraction that duplicates an existing one, with both paths cited.
4. **Efficiency.** Look for allocations or scans on paths the module treats as hot, N+1 queries, and recomputation where an index or memo exists. The severity reflects the measured or realistically sized cost.
5. **Danger surfaces: flag, not gate.** They are SQLite migrations, secure-store and auth, onboarding resume state, route files under `src/app/`, native config, and money paths. Name each one the diff touches and the Flag it needs from the Flags row of `.claude/skills/tickets/references/ticket-body.md` § Header line, or `none`.

Evidence rule: every finding is `path:line`, quoted code, the failing scenario, the smallest fix, and a severity, `blocking` or `note` (should fix, not merge-blocking). Mark `blocking` only what would make a maintainer's next change wrong or slow. A clean class is one line. The findings go to your report, at the path in your dispatch, never into a worktree. Record genuine strengths in one or two lines.

Return per `.claude/skills/land/references/returns.md`, with the verdict `approve` or `findings <k>`, one line per danger surface with its Flag or `none`, and `report:` with the `findings` range. The report holds the findings and the strengths.

## Charter C: conformance lens (paste, deep mode only)

You are checking an open PR against the codebase's house standard, from a read-only review worktree. Your dispatch names the reference module, or `none named`, in which case use the strongest siblings and say which, plus the remediation backlog and `.claude/rules/review.md`. Read the audit only by `grep -n '<ID>'`, for an ID the backlog lacks.

1. For each systemic pattern the backlog and `.claude/rules/review.md` track, answer whether this diff reproduces, declines or closes it. Cite the audit item, such as `H11`, from those two files or from the audit by the same grep.
2. Compare the diff's shapes against the reference: vocabulary placement, module layout, hook and handler contracts, guard patterns. Cite the file that does it right.
3. A compile-time guard is better than a convention. A hand-maintained vocabulary or parallel list the compiler could check is a finding.
4. **Scope discipline.** Recommend conformance fixes that belong to a remediation wave for exclusion. Do not demand them.

Return per `.claude/skills/land/references/returns.md`, with the verdict `approve` or `findings <k>` and `report:` with the `findings` range. The report holds the findings, each with `path:line` and the reference or audit citation, and the audit items this PR closes or declines.

## Charter D: render lens (paste, `Verify emulator` only)

You are checking what the screens of an open PR show on the Android emulator, from the implementation worktree your dispatch names, checked out at the reviewed SHA. You edit no repository file, change no git state, and run nothing that writes to the repository. You write your report at the path in your dispatch, beside your walk and screenshots.

1. Read the ticket's Acceptance, the plan's Screens section, and the implementer's render evidence at the render findings path. For the plan's states, those screenshots are the claim you are testing, not your evidence.
2. The scenarios are the recipes in the features cuts your dispatch names, for at most four states the plan's Screens section names, not counting the invariant pass of item 6. On a class ticket, one whose Context carries a `Grep:` bullet, the scenarios are every Screen checks row, with no cap. Take the force and the proof from the cut, and explore nothing. If a unit test can assert it, the emulator must not. A state Acceptance names that the cut lacks is a finding (`note`), not a scenario you invent.
3. Start with `mqa up`, which claims the device, prints the build verdict, serves this worktree's Metro on the claimed port, never 8081, and launches the app. Write the walk as one file with the Write tool, run it once with `mqa walk`, and end with `mqa down`, each mqa call its own Bash call. The APK is the implementer's, so expect `build: REUSE`, and build nothing on `build: REBUILD`.
4. For each scenario, check:
   - the shot, cropped with `mqa shot --crop`, against the frame the file names, read with its `undrawn` lines in `~/.ship/MoneyApp/canvas/rulings.md` applied (`.claude/skills/land/references/merge.md` § Write-back)
   - geometry from `mqa bounds` (dp) against the artboard's measurements
   - nothing clipped or collapsed, and the header's actions reachable
   - `mqa logs` clean

   Check a wiring claim, such as a save producing a row, with `mqa db`, once.
5. Screenshot every state you judge into the render findings path.
6. In the same walk, run the invariant pass of `emulator-verify/features/README.md` § Invariant pass on the invariant list's `device` lines, over the first eight screens of the `screens:` line in your dispatch. First judge each screen's evidence, the implementer's `## Invariants` range your dispatch names with the `.bounds.txt` and `.png` files it lists, against the `device` lines, as § Invariant pass judges a walked screen. Then walk only each screen recorded with an `unread` node, each screen with no evidence named by the head sha you were dispatched on, and one recorded screen of your choosing.

   Report a finding read from evidence as a walked one, with its evidence path as the screenshot path. A failing node is `blocking`. Before you judge a pressable whose box reads under 44 dp, read its source for a slop from `touchFloorHitSlop` or `TouchSize.min`.

Evidence rule: a finding is the scenario, the screenshot path, what the screen showed against what Acceptance or the design says, and a severity, `blocking` (wrong or missing state, clipped content, JS error, a failing invariant node) or `note`. Report what you could not see. Do not report fonts, shadows, gesture feel or performance, which belong to device QA.

Return per `.claude/skills/land/references/returns.md`, with the verdict `approve` or `findings <k>`, then ` · unread <k>` when the invariant pass reported any `unread`, ending `build: REBUILD <files>` when you met it, and `report:` with the `findings` range. The report holds the findings, then the scenarios you ran, one line each on what it caught or cleared, then the invariant pass's result per screen and its `unread` nodes.

## Exit

Once all returns are in, record the per-lens verdicts and counts in `state.md` as one line, with `LSP: not used` beside each lens that returned it and the render lens's ` · unread <k>` beside its verdict, then enter phase 3.

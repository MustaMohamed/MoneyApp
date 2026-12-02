# Phase 1, Implement

Two dispatches run in sequence on one worktree and branch. The test writer never sees the implementation and the implementer never edits a test file, so the tests pin Acceptance, not the code. Before this split, 0 of 158 implementer runs on the accounts redesign wrote a test first.

**Board.** At dispatch, run `bash scripts/board.sh status <n> "In Progress"`, which moves the parents too.

## Conductor: the test writer first

The test writer writes the plan's `Test: first` cases. With no step reading `first`, skip it and put `tests first: vacuous` on the P1 Log line. Its prompt follows [SKILL.md § Dispatch recipe](../SKILL.md), says nothing about the implementation, and names as required reading `.claude/rules/tests.md`, `.claude/rules/review.md` and the `moneyapp-testing` skill.

After the implementer commits, a second, shorter dispatch of the same charter writes the `Test: after` cases, adding the implementer's report path and the objective "write the `after` cases against the exported signatures. Read no function body." A failing `after` test is a phase 3 finding, a real defect or a wrong test, never a reason to re-run the implementer.

### Test writer charter (paste)

You write a plan's tests, before its code exists or, on the `after` dispatch, after it (item 7). You do not implement, design or re-plan.

1. Read the ticket's Acceptance and Rules, then each plan step's `Test:` line marked for this dispatch (`first`, or `after` on the second) and the `Change:` line beside it for the interface it names. Load the `moneyapp-testing` skill before you write anything.
2. Write the case each `Test:` line names, in `__tests__/` as a logic-only `.ts` file, or in the existing `.tsx` suite the line names, under the Render-suite policy in `.claude/rules/tests.md`. Assert the behaviour the Acceptance line states: returned values, thrown error types, row state after the operation. In a `.tsx` case, assert the handler an interaction fires or the token-bound style the component renders. Import an interface the plan names and the code lacks as named. Never compare a `Strings` value, or a member or call of one, with a literal of its own text by `toBe` or `toEqual`, alone or inside an object or array literal.
3. Run each file: `npm test -- --ci <file> > .work/MA-XXX/red.log 2>&1; grep -nE "✕|●|Expected|Received|Cannot find" .work/MA-XXX/red.log | head -20`. Every test must fail on its assertion or on the missing interface the plan names, never on a typo, a wrong path or a mock that swallows the call. Delete or fix a test that passes against the current code.
4. Touch only `__tests__/`, and `src/test_helpers/` when a plan step names it.
5. An Acceptance line you cannot test at any layer the repo tests goes in your report with the reason. It is the implementer's render pass or a gap, not your guess.
6. **You have 60 tool calls.** Commit as `test(MA-XXX): red tests for steps <list>`. Never push.
7. **On the `after` dispatch**, items 2 and 3 invert. Import the exported symbols the implementer's report names under `## Files and exports`, and read only their signatures. Every test must pass on the first run. A failing test goes into your report as it is, with its log lines. Change neither the test nor the code. Commit as `test(MA-XXX): after cases for steps <list>`.

Return per `.claude/skills/land/references/returns.md`, with the verdict `red <k>`, or `green <k>` or `failing <k>` on the `after` dispatch, and `report:` with the `failing` range. The report holds one line per test file with its failing reason as the log shows it, then the Acceptance lines with no test and why.

## Conductor: compose the implementer

Never dispatch `@layla`, who writes no code. Build the prompt from three layers:

1. **Repo layer.** The required reading of [SKILL.md § Dispatch recipe](../SKILL.md), `CLAUDE.md` first. Name the fast subset, `npm run format:check && npm run lint && npm run typecheck && npm test -- --ci`, per commit, and the full CI parity chain from `CLAUDE.md` § Commands, once, before hand-off.
2. **Task layer**, from the plan header and the ticket:
   - the module and the decision record the plan names
   - the conventions of `CLAUDE.md`, the rules files and the `money-rules` skill that this change depends on
   - for `Verify emulator`, the plan's Screens section with the path of each screen's features cut, `~/.ship/MoneyApp/MA-XXX/features/<screen>.md`, and the Metro port this worktree owns (never 8081). Write each cut before the dispatch, per `.claude/skills/emulator-verify/features/README.md` § The rule.
3. **Charter layer.** The implementer charter below, verbatim.

Also pass the recipe's paths, the branch name, the chain log path `~/.ship/MoneyApp/MA-XXX/findings/chain-<sha>.log`, and the test writer's commit SHA and report path.

## Re-entry

- **Fix dispatch.** The objective is "address exactly the findings in the file below, nothing else".
  - A continued cycle is a SendMessage with the objective and the path of `findings/cycle-<n>.md` to the agent id in the `implementer:` field of `state.md`. If that implementer no longer answers, dispatch a fresh one with the three layers and the whole file appended verbatim.
  - A fresh cycle dispatches the three layers with a file that lists only the findings still open.
  - The SendMessage and each fresh fixer name the report path, `findings/implementer-<sha>[-<k>].md` on the cycle's start head, with `-<k>` per parallel fixer.
  - The fixer edits a test file only for a finding that names it.
  - On a `Verify emulator` ticket, the cycle re-runs the invariant pass at the fix head on each screen with a fixed node, and returns its `invariants:` line.
  - The budget is 60 tool calls, and the fast subset runs before the commit. The full chain does not run again, since CI on the pushed head is the chain.
- **Over budget.** Dispatch a fresh implementer with the same three layers, the counts line's SHA as the base, and the report path, whose `Steps left` range holds the remaining steps. It is the same phase, not a cycle. Record `budget: <calls> / <calls>` per dispatch in `state.md`.
- **Build held.** Wait in one background Bash call that touches the lease and re-reads the load each minute, then re-dispatch as over budget does. It is not a cycle.

  ```bash
  # Bash tool, run_in_background: true. Exits once the 1-minute load is at or below the ceiling of column.md § Holds (Host load).
  while sysctl -n vm.loadavg | awk -v c=<ceiling> '{exit !($2 > c)}'; do touch ~/.ship/MoneyApp/queue/leases/<n>; sleep 60; done
  ```

- Write three kinds of `state.md` Log line, which phase 5 prints:
  - **Build logged.** A verdict line's `build: REBUILD`, with the files `mqa up` listed.
  - **Amend logged.** After every `prep --amend`, whichever phase called it, each `not probed:` state on the `## Amendments` lines it added, as `- <date> not probed after amend: <features file> · <state>`.
  - **Unwalked logged.** Each screen past the eighth on the implementer's `screens:` line, as `- <date> unwalked: <features file>`.
- **Discrepancy STOP.** The plan is wrong about the code.
  1. Discard the dead attempt's uncommitted edits, `git -C <worktree> checkout -- . && git -C <worktree> clean -fd`, so the amend planner and the next implementer start from the last commit.
  2. Run the `prep` skill with `--amend` and the `Discrepancy` range of the implementer's report verbatim. It commits the amended plan and pushes.
  3. Refresh `plan.md` with `cp <worktree>/.work/MA-XXX/plan.md ~/.ship/MoneyApp/MA-XXX/plan.md`.
  4. Re-dispatch the implementer, or the test writer for a discrepancy on a test.

  Gaps the amend returns park the ticket, [SKILL.md § Parking](../SKILL.md) case 3.

## Implementer charter (paste)

You execute the plan. You do not design, re-plan, or expand scope.

1. Before you touch code, read the required docs, the ticket and the plan, and check your steps against the current code as a short edit list of files, symbols and test names. The plan gives interfaces and invariants, and the code wins on line-level detail. When the plan is wrong about the code (a file moved, a symbol renamed, an approach impossible), STOP and return verdict `discrepancy` rather than improvise.
2. Work only inside the worktree, on the named branch. Do not touch the plan file, `.work/MA-XXX/plan.md`.
3. Follow the plan's step order, each step turning its red `first` tests from the test commit green. Put the new signature of a step whose interface differs from its Change line in `## Deviations`. Edit nothing in `__tests__/` or `src/test_helpers/` but a case a plan step marks `owned by implementer`. Return a red test you believe asserts the wrong thing as a `discrepancy`, with the test, the assertion and the Acceptance line it misreads in `## Discrepancy`. Never change it to pass.
4. Match the surrounding code's idiom. When your instinct conflicts with `CLAUDE.md` or a rules file, the rules win.
5. **Cadence and budget.** After each step, run targeted tests for the layer you touched (`npm test -- --ci <path>`), and the fast subset before each commit. Every check writes to a file whose tail you read, `... > .work/MA-XXX/check.log 2>&1; tail -20 .work/MA-XXX/check.log`, and on a failure `grep -nE "FAIL|error|✕" .work/MA-XXX/check.log | head -20`. Never read a full jest or chain output. **You have 120 tool calls.** At 100, stop adding steps, commit what is green, and return `over budget` with the SHA, the steps done and the steps left in `## Steps left`. Run `mqa needs-build` once. A second build in one run is a return, not a retry.
6. **Self-review before committing.** Read `git diff origin/main...HEAD` once, file by file, as a hostile reviewer, and past 800 changed lines outside tests only the files of your last step. Fix convention breaks, leftover debug output, dead code, error paths that swallow failures, copy-paste that brought code this change does not need, and new symbols nothing consumes.
7. Run the full CI parity chain, `npm run ci:local`, once, into the chain log your dispatch names, and read its tail as item 5 says. None of its output enters your report or your return. On any failure, fix it or return `blocked`.

   The chain skips CI's `Patched React Native compiles (Android)` job. That job compiles ReactAndroid's Java and Kotlin from the patched source when a PR changes `patches/**`, `app.json`, `package.json` or `package-lock.json`, except a `package.json` change confined to scripts npm does not run on install (`scripts/package_json_scripts_only.mjs`). On any other PR it passes without compiling. Only a local or EAS build compiles a C++ hunk in a patch, and locally `mqa build` or `npx expo run:android` runs the job's compile inside the Android build. The job has no retry, so re-run one that dies on a download and not on the compile.
8. **Render pass, then invariant pass, on a `Verify emulator` header only.** The `emulator-verify` skill has the mechanics.
   - **Start.** After the parity chain, run `mqa up`, which claims the device and prints the build verdict.
   - **Build.** On `build: REBUILD`, read `sysctl -n vm.loadavg` first. If its first figure is above the ceiling of `.claude/skills/queue/references/column.md` § Holds (Host load), build nothing, commit what is green, and return `build held` with your SHA and `## Steps left`. Otherwise run `mqa build`, then `mqa install`, one call each, once, asking nobody, then `mqa up` again. Run `mqa down` before you return.
   - **Walk.** Use one mqa verb per Bash call. With the Write tool, write one `mqa walk` script from the recipes your features cuts give for the plan's states, and explore nothing. Read a state whose row a plan step adds from that row as the step commits it.
   - **Check** pixels, not behaviour: each named state against its frame, read with its `undrawn` lines in `~/.ship/MoneyApp/canvas/rulings.md` applied ([merge.md](merge.md) § Write-back), nothing clipped or collapsed, and no red screen or JS error in `mqa logs`. Add a state the features file lacks to it in this commit, with its frame or `no frame`. Screenshot every state you claim into the findings/render path. Never walk a data cycle, which the integration tests prove. `mqa db` is a wiring spot-check at most, one save and one row. On a render defect, fix it, run the fast subset, and re-shoot.
   - **Invariant pass.** In the same walk, run the invariant pass of `emulator-verify/features/README.md` § Invariant pass on the invariant list's `device` lines, over the first eight screens of the screens list.
     - The screens list is the screens the ticket's `Screen checks` rows name, or the plan's Screens on a body without that section, in that order, then the screens that mount a shared component this PR changed. Find those by `git grep` on the component's import path, repeated on each importer until every chain ends at a screen's `index.tsx`.
     - Name each screen by its features file. A reachable screen without one gets one in this commit, per that section.
     - A screen from a shared-component importer has no cut. Read its features file's `Reach it`, `Outbound` and `Gotchas` sections and the lift row its sheet line reads by range, `grep -n '^## ' <file>` then Read with `offset` and `limit`, never the whole file.
     - The pass runs at a committed head. For each screen it records, save the box read (`mqa bounds '~'`) and the `mqa shot` at each viewport under the findings/render path, as `<features stem>-<sha7>-v<k>.bounds.txt` and `<features stem>-<sha7>-v<k>.png`, where `<sha7>` is that head. A fix commits and re-shoots.
     - Fix a failing node in the PR's files in this PR (fast subset, re-shoot) while the plan's `expected diff` plus the fix's estimate stays within `.claude/skills/tickets/references/splitting.md` § Size gate. Over the gate, the node stays on the `invariants:` line and triage defers it.
9. Commit with a conventional message. **Never push. Never run `gh`. Never write workflow files into the repo.**

Return per `.claude/skills/land/references/returns.md`:

- the verdict, `done`, `over budget`, `build held`, `blocked` or `discrepancy`, then `deviations <k>` when a step deviated and `build: REBUILD <files>` when you met it
- the counts line, with your last commit's SHA
- `report:` with the range of each section your verdict, or an `invariants:` line that names a node, opens
- on a `Verify emulator` ticket, `screens: <features file>, <features file>, …`, the whole screens list in its order, and `invariants: holds` or `invariants: <screen>: <node>[, <screen>: <node>]`, ending ` · unread <k>` when the pass reported any `unread`

The report's sections:

- `## Commits`: branch and SHAs
- `## Files and exports`
- `## Render evidence`: screenshot paths per state, or `no UI surface`
- `## Invariants`: per walked screen, each failing node with its box and shot path, each `unread` node, lift and close, and the paths of its saved `.bounds.txt` and `.png` files
- `## Deviations`, with reasons
- `## Steps left`
- `## Discrepancy`: `path:line`
- `## Blocked`: the failing check and its chain-log line range
- `## Flag first`: the one thing you would flag first, reviewing this diff

## Exit

When the work is committed and green and any `after` cases are in, record in `state.md` the test SHA, the implementation SHA, the outcomes and the tool-call counts, then enter phase 2. Log the `screens:` line and each `invariants:` line, a fix cycle's included, in the order returned. When the verdict line carries `deviations`, write one `## Decisions` line per deviation from the report's `Deviations` range: `<date> <decision> · implementer · <cost if wrong>`.

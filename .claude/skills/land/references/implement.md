# Phase 1, Implement (a test writer, then one composed implementer)

The plan becomes commits on the ticket branch. First come the tests the plan names, committed red. Then comes the code that makes them green, self-reviewed, with the CI parity chain green. When the header says `Verify emulator`, the render pass is done too. Nothing is pushed.

Two dispatches run in sequence, in the same worktree, on the same branch. The test writer never sees the implementation, and the implementer never edits a test file, so the tests pin Acceptance, not the code. The split is what makes test-first happen. On the accounts redesign, 0 of 158 implementer runs wrote a test before their first source edit, and the median run started its tests at message 36 of 73.

**Board.** Run `bash scripts/board.sh status <n> "In Progress"` at dispatch. The script also moves the parent, and its parent, to In Progress when they are not there yet. A parent stays In Progress until `promote` closes it with its last child.

## Conductor: dispatch the test writer first

The test writer writes the plan's `Test: first` cases. Skip it only when no step reads `first`. The P1 Log line of `state.md` then carries `tests first: vacuous`.

The prompt holds these parts, and nothing about the implementation:

- the charter below, verbatim
- absolute paths to `issue.md`, `plan.md`, the worktree, the branch and its report, `~/.ship/MoneyApp/MA-XXX/findings/test-writer-<sha>.md`
- the required reading: `CLAUDE.md`, `.claude/rules/tests.md`, `.claude/rules/review.md`, and the `moneyapp-testing` skill by name

The `Test: after` cases get a second, shorter dispatch of the same charter once the implementer has committed. It adds the implementer's report path. The test writer reads the report's `## Files and exports` section, which lists the files and exported symbols, not the diff. The dispatch also adds the objective "write the `after` cases against the exported signatures. Read no function body." An `after` test that fails is a phase 3 finding, a real defect or a wrong test, never a reason to re-run the implementer.

### Test writer charter (paste)

You write the tests for a plan. On the first dispatch its code does not exist yet. On the `after` dispatch it does (item 7). You do not implement, design or re-plan.

1. Read the ticket's Acceptance and Rules. Then read every plan step's `Test:` line marked for this dispatch (`first`, or `after` on the second) and the `Change:` line beside it for the interface it names. Load the `moneyapp-testing` skill before you write anything.
2. For each `Test:` line, write the case it names. Write it in `__tests__/` as a logic-only `.ts` file, or as a case in the existing `.tsx` suite the `Test:` line names, under the Render-suite policy in `.claude/rules/tests.md`. Assert the behaviour the Acceptance line states: returned values, thrown error types, row state after the operation. In a `.tsx` case, assert the handler an interaction fires or the token-bound style the component renders. Import an interface the plan names and the code lacks as named. The test fails at run time until the implementer adds the interface, and that failure is the point. Never compare a `Strings` value with a literal of its own text by `toBe` or `toEqual`. The ban covers a member or a call of one, alone or inside an object or array literal.
3. Run each file: `npm test -- --ci <file> > .work/MA-XXX/red.log 2>&1; grep -nE "✕|●|Expected|Received|Cannot find" .work/MA-XXX/red.log | head -20`. Every test must fail on its assertion or on the missing interface the plan names, never on a typo, a wrong path or a mock that swallows the call. A test that passes against the current code proves nothing about this change. Delete it or fix the assertion.
4. Touch only `__tests__/`, and `src/test_helpers/` when a plan step names it. Make no source edits.
5. If you cannot turn an Acceptance line into a test at any layer the repo tests, say so in your report with the reason. It is the implementer's render pass or a gap, not your guess.
6. **You have 60 tool calls.** Commit as `test(MA-XXX): red tests for steps <list>`. Never push.
7. **On the `after` dispatch**, the code exists, and items 2 and 3 invert. Import the exported symbols the implementer's report names under `## Files and exports`, and read their signatures, never a function body. Every test must pass on the first run. A test that fails goes into your report as it is, with the log lines, under verdict `failing <k>`, and enters phase 3 as a finding. Do not change the test to pass, and do not touch the code. Commit as `test(MA-XXX): after cases for steps <list>`.

Return at most 15 lines, in the shape of `.claude/skills/land/references/returns.md`:

- the verdict, `red <k>` on the first dispatch, `green <k>` or `failing <k>` on the `after` one
- the counts line
- `report:` with the `failing` range

The report holds one line per test file with its failing reason as the log shows it, then the Acceptance lines with no test and why.

## Conductor: compose the implementer

Never dispatch `@layla`, who rules on money and writes no code. Assemble the prompt from three layers.

1. **Repo layer.** The required reading, in this order: the worktree's `CLAUDE.md`, then the `.claude/rules/` files matching the plan's files (`database.md`, `ui.md`, `state.md`, `money.md`, `tests.md`, `review.md`, `business.md`). Name the two verification commands: the fast subset, `npm run format:check && npm run lint && npm run typecheck && npm test -- --ci`, per commit, and the full CI parity chain from `CLAUDE.md` § Commands, once, before hand-off.
2. **Task layer.** From the plan header and the ticket:
   - the module
   - the conventions this change depends on:
     - UI: HeroUI primitive first, tokens through `ms()` and `msFont()`, copy in `constants/strings.ts`, no `useState` in `index.tsx`
     - money: rounding and formatting per the `money-rules` skill
     - DB: `null` only for DB-mapped nullable columns
   - the decision record the plan names
   - for `Verify emulator`, the plan's Screens section with the path of each screen's features cut, `~/.ship/MoneyApp/MA-XXX/features/<screen>.md`, and the Metro port this worktree owns (never 8081). Write each cut before the dispatch, per `.claude/skills/emulator-verify/features/README.md` § The rule.
3. **Charter layer.** The implementer charter below, verbatim.

Also pass these:

- absolute paths to `issue.md`, `plan.md` and the worktree, and the branch name
- its report path, `~/.ship/MoneyApp/MA-XXX/findings/implementer-<sha>.md`
- its chain log path, `~/.ship/MoneyApp/MA-XXX/findings/chain-<sha>.log`
- the test writer's commit SHA and report path. The report lists the test files and their failing reasons.

Open neither the test writer's report nor the one the implementer hands the `after` dispatch.

## Re-entry

- **Fix dispatch (from phase 3).** The objective is "address exactly the findings in the file below, nothing else". [SKILL.md § Fix loop](../SKILL.md) says which cycles continue the phase 1 implementer, which dispatch a fresh one, and where the cap falls.
  - A continued cycle is a SendMessage to the agent id in the `implementer:` field of `state.md`, which you wrote at the implementer's dispatch. It carries the objective and the path of `findings/cycle-<n>.md`. If that implementer no longer answers, replace it with a fresh one: three layers, with the whole file appended verbatim.
  - A fresh cycle dispatches three layers with a file that lists only the findings still open.
  - The SendMessage and each fresh fixer name the report path, `findings/implementer-<sha>[-<k>].md` on the cycle's start head, with `-<k>` per parallel fixer.
  - The fixer edits a test file only for a finding that names it.
  - On a `Verify emulator` ticket, the cycle re-runs the invariant pass at the fix head on each screen a fixed node is on, and returns its `invariants:` line again.
  - The budget is 60 tool calls. The fast subset runs before the commit. The full chain does not run again: CI on the pushed head is the chain, and triage reads it first. The commit and no-push rules are unchanged.
- **Over budget.** The implementer returned `over budget`. Open the `Steps left` range of its report. Dispatch a fresh implementer with the same three layers, the SHA from the counts line as the base, and the report path. The report's steps left are the plan's remaining steps. It is the same phase, not a cycle. Record `budget: <calls> / <calls>` per dispatch in `state.md`.
- **Build held.** The implementer returned `build held`, its SHA on the counts line. Wait in one background Bash call that touches the lease and re-reads the load each minute. Then open the `Steps left` range of its report and re-dispatch on the SHA, as over budget does. It is not a cycle.

  ```bash
  # Bash tool, run_in_background: true. Exits once the 1-minute load is at or below the ceiling of column.md § Holds (Host load).
  while sysctl -n vm.loadavg | awk -v c=<ceiling> '{exit !($2 > c)}'; do touch ~/.ship/MoneyApp/queue/leases/<n>; sleep 60; done
  ```

- **Build logged.** On a verdict line that carries `build: REBUILD`, write it and the files `mqa up` listed as a `state.md` Log line. Phase 5 prints it.
- **Amend logged.** After every `prep --amend`, whichever phase called it, read the `## Amendments` lines this amend added. Write each `not probed:` state on them as a `state.md` Log line, `- <date> not probed after amend: <features file> · <state>`. Phase 5 prints it.
- **Unwalked logged.** Write each screen past the eighth on the implementer's `screens:` line as a `state.md` Log line, `- <date> unwalked: <features file>`. Phase 5 prints it.
- **Discrepancy STOP.** The implementer returned that the plan is wrong about the code.
  1. Discard the dead attempt's uncommitted edits, `git -C <worktree> checkout -- . && git -C <worktree> clean -fd`, so the amend planner reads a clean tree and the next implementer starts from the last commit.
  2. Run the `prep` skill with `--amend` and the `Discrepancy` range of the implementer's report verbatim. It commits the amended plan and pushes.
  3. Refresh `plan.md` with `cp <worktree>/.work/MA-XXX/plan.md ~/.ship/MoneyApp/MA-XXX/plan.md`.
  4. Re-dispatch the implementer.

  Gaps the amend returns park the ticket, [SKILL.md § Parking](../SKILL.md) case 3.

## Implementer charter (paste)

You execute the plan. You do not design, re-plan, or expand scope.

1. Read the required repo docs, the ticket, and the plan fully before you touch code. Turn your steps into a short concrete edit list (files, symbols, test names), checked against the code as it is now. The plan gives interfaces and invariants, and the current code wins on line-level detail. If the plan is wrong about the code (a file moved, a symbol renamed, an approach impossible), STOP and return verdict `discrepancy`, with its `path:line` in your report's `## Discrepancy`. Do not improvise around it.
2. Work only inside the worktree, on the named branch. Do not touch the plan file, `.work/MA-XXX/plan.md`.
3. Follow the plan's step order. The `first` tests for each step already exist at the test commit and are red, and your step makes them green. A step whose interface you shape differently from the Change line is a plan deviation. Put it in your report's `## Deviations` with the new signature, so the `after` test writer has it. **Test files are not yours.** You do not edit `__tests__/` or `src/test_helpers/`, except a case a plan step marks `owned by implementer`. A red test you believe asserts the wrong thing is a discrepancy. STOP and return verdict `discrepancy`, with the test, the assertion and the Acceptance line it misreads in your report's `## Discrepancy`. Do not change it to pass.
4. Match the surrounding code's idiom. When your instinct conflicts with `CLAUDE.md` or a rules file, the rules win.
5. **Cadence and budget.** After each step, run targeted tests for the layer you touched (`npm test -- --ci <path>`). Run the fast subset before each commit, and the full parity chain exactly once, at item 7. Every check writes to a file, and you read the tail: `... > .work/MA-XXX/check.log 2>&1; tail -20 .work/MA-XXX/check.log`, and on a failure `grep -nE "FAIL|error|✕" .work/MA-XXX/check.log | head -20`. Never read a full jest or chain output. **You have 120 tool calls.** At 100, stop adding steps. Commit what is green, and return `over budget` with the SHA, the steps done and the steps left in your report's `## Steps left`. A fresh implementer for the rest costs less than your context from here, and the conductor dispatches one. Run `mqa needs-build` once. A second build in one run is a return, not a retry.
6. **Self-review before committing.** Read `git diff origin/main...HEAD` once, file by file, as a hostile reviewer. Past 800 changed lines outside tests, read only the files you touched in the last step, because the correctness lens re-reads the whole diff with a fresh context. Look for these, and fix what you find:
   - breaks of the conventions in the required reading
   - leftover debug output or dead code
   - error paths that swallow failures
   - copy-paste from a sibling that brought along things this change does not need
   - new symbols that nothing consumes
7. Run the full CI parity chain, `npm run ci:local`, once. Send its output to the chain log your dispatch names, `findings/chain-<sha>.log`, and read its tail as item 5 says. None of its output enters your report or your return. On any failure, fix it or return `blocked`. Never report done with a red chain.

   The chain skips CI's `Patched React Native compiles (Android)` job. When a PR changes `patches/**`, `app.json`, `package.json` or `package-lock.json`, that job compiles ReactAndroid's Java and Kotlin from the patched source. On any other PR, it passes without compiling. It also passes without compiling on a PR whose only such change is a `package.json` change confined to scripts npm does not run on install (`scripts/package_json_scripts_only.mjs`). Only a local or EAS build compiles a C++ hunk in a patch. Locally, `mqa build` or `npx expo run:android` runs the job's compile inside the Android build. The job has no retry, so re-run one that dies on a download and not on the compile.
8. **Render pass and invariant pass, only when the header says `Verify emulator`: the plan's states, then the screens list.** The `emulator-verify` skill has the mechanics and economics.
   - **Start.** Run the parity chain first, then `mqa up`, which claims the device, prints the build verdict and serves this worktree's own Metro for a cold launch.
   - **Build.** On `build: REBUILD`, first read `sysctl -n vm.loadavg`. If its first figure is above the ceiling of `.claude/skills/queue/references/column.md` § Holds (Host load), build nothing. Commit what is green and return `build held`, as over budget does, with your SHA, the steps done and the steps left in your report's `## Steps left`. Otherwise build and install once, as the skill says, `mqa build` then `mqa install`, one call each, asking nobody. Then run `mqa up` again, and put `build: REBUILD` and the files `mqa up` listed on your verdict line. Run `mqa down` before you return.
   - **Walk.** Use one mqa verb per Bash call, and write the walk with the Write tool. The walk is the recipes from the features cuts your dispatch names for the plan's states, copied into one `mqa walk` script. Explore nothing. Read a state whose row a plan step adds from that row as the step commits it.
   - **Check.** The pass checks pixels, not behaviour:
     - each named state against its frame, read with its `undrawn` lines in `~/.ship/MoneyApp/canvas/rulings.md` applied ([merge.md](merge.md) § Write-back)
     - nothing clipped or collapsed
     - no red screen or JS error in `mqa logs`

     A state you meet that the features file does not carry goes into the features file in this commit, with its frame or `no frame`. Screenshot every state you claim into the findings/render path in your dispatch. Never walk a data cycle, because the integration tests at the test commit already prove it. `mqa db` is a wiring spot-check at most, one save and one row. On a render defect, fix it, run the fast subset, and re-shoot.
   - **Invariant pass.** In the same walk, the invariant pass of `emulator-verify/features/README.md` § Invariant pass checks the invariant list's `device` lines on the first eight screens of the screens list.
     - The screens list starts with the screens the ticket's `Screen checks` rows name, or the plan's Screens on a body without that section, in that order. Then come the screens that mount a shared component this PR changed. To find them, `git grep` the component's import path, and repeat on each importer until every chain ends at a screen's `index.tsx`.
     - Name each screen by its features file. A reachable screen without one gets one in this commit, per that section.
     - A screen that comes from a shared-component importer has no cut. Read its features file for its `Reach it`, `Outbound` and `Gotchas` sections and the lift row its sheet line reads, by range: `grep -n '^## ' <file>`, then Read with `offset` and `limit`, never the whole file.
     - The pass runs at a committed head. For each screen it records, save the box read (`mqa bounds '~'`) and the `mqa shot` at each viewport under the findings/render path, as `<features stem>-<sha7>-v<k>.bounds.txt` and `<features stem>-<sha7>-v<k>.png`, where `<sha7>` is that head. A fix commits and re-shoots.
     - Fix a failing node in the PR's files in this PR (fast subset, re-shoot) while the plan's `expected diff` plus the fix's estimate stays within `.claude/skills/tickets/references/splitting.md` § Size gate. Over the gate, the node stays on the `invariants:` line and triage defers it.
9. Commit with a conventional message. **Never push. Never run `gh`. Never write workflow files into the repo.**

Return at most 15 lines, in the shape of `.claude/skills/land/references/returns.md`:

- the verdict, `done`, `over budget`, `build held`, `blocked` or `discrepancy`, then `deviations <k>` when a step deviated and `build: REBUILD <files>` when you met it
- the counts line, with your last commit's SHA
- `chain: <path>`
- on a `Verify emulator` ticket, `screens: <features file>, <features file>, …`, the whole screens list in its order, and `invariants: holds` or `invariants: <screen>: <node>[, <screen>: <node>]`, ending ` · unread <k>` when the pass reported any `unread`
- `report:` with the range of each section your verdict, or an `invariants:` line that names a node, opens

The report has these sections:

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

- Committed and green: the `after` test dispatch when the plan has `after` cases, then phase 2.
- Discrepancy: `prep --amend`, then re-dispatch. A discrepancy on a test goes to the test writer, not the implementer.
- Over budget: re-dispatch on the SHA.

Record in `state.md` the test SHA, the implementation SHA, the outcomes and the tool-call counts. Write the `screens:` line and each `invariants:` line, a fix cycle's included, as Log lines of their own, in the order returned. Write one `## Decisions` line per plan deviation, read from the report's `Deviations` range when the verdict line carries `deviations`: `<date> <decision> · implementer · <cost if wrong>`.

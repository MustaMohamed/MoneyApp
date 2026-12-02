# Phase 5, Blind check

The blind check judges the PR's final head against the ticket, with nothing from the run in its inputs. Its verdict shows what a reader holding only the ticket and the result would conclude. You run it at step 3 of [merge.md § Present for merge](merge.md) each time you write the summary, at the head that summary presents.

The check only reports. Its verdict goes in the merge summary, no fix cycle starts from it, and you never mark a row passed or override a verdict. The user still merges.

## Pick the check

A PR changes `src/` when the `Delivered:` line of `node .claude/skills/land/scripts/pr_size.mjs <pr>` reads `<k> files under src/` with `<k>` above 0. Decide on the file count, since the line count takes additions only and reads 0 for a change that only deletes.

| Ticket | Check | Ledger kind |
|---|---|---|
| `Verify emulator`, and the PR changes `src/` | the blind walk | `screen` |
| `Verify none`, and the PR changes `src/` | the test map | `test` |
| the PR changes no file under `src/` | none | nothing recorded |

## Dispatch the check

Write the rows file from the live ticket body, which holds any Acceptance line `/land` added:

```bash
mkdir -p ~/.ship/MoneyApp/MA-XXX/findings/blind/<head7>
gh issue view <n> --json body --jq .body | awk '{sub(/\r$/, "")} /^## /{keep = ($0 == "## Acceptance" || $0 == "## Screen checks")} keep' > ~/.ship/MoneyApp/MA-XXX/findings/blind/<head7>/rows.md
grep -c '^- ' ~/.ship/MoneyApp/MA-XXX/findings/blind/<head7>/rows.md
```

The `sub` strips a trailing carriage return, which would stop the headings from matching. Each head gets its own folder, so a second walker never sees the first walker's shots. When the count is 0, dispatch nothing, and the verdict line is `unwalked, no rows`.

Each dispatch follows [SKILL.md § Dispatch recipe](../SKILL.md), with the inputs below in place of its parts 2 and 3. The report path is `findings/blind-<head7>.md`, per [returns.md](returns.md).

**Blind walk.** Dispatch agent type `blind-walk` with the blind walk charter and these inputs:

- the rows file
- the features folder, `.claude/skills/emulator-verify/features/` in the implementation worktree
- from that folder, `README.md` and each file the `Screen checks` rows name, to read whole. With no `Screen checks` section, the files are those the § Files table of `README.md` maps to a screen the Acceptance lines name, since the whole folder is too much for one walker to read.
- the canvas folder `~/.ship/MoneyApp/canvas/`, with its `rulings.md`
- the implementation worktree, its Metro port, the shots folder `findings/blind/<head7>/` and the report path

Before the dispatch, save the implementation worktree's `git status --short`, so that the restore after the walk touches only what the walker changed:

```bash
git status --short > ~/.ship/MoneyApp/MA-XXX/findings/blind/<head7>/status-before.txt
```

On a `build: REBUILD` return, record nothing. Have the implementer build as [battery.md](battery.md) item 5 describes for the render lens, then dispatch a fresh walker.

When the walker returns, print the status lines the first read did not hold, to catch any force the walker left behind:

```bash
git status --short | grep -vxF -f ~/.ship/MoneyApp/MA-XXX/findings/blind/<head7>/status-before.txt
```

Each line is a two-letter status, a space and a path. Skip a line whose path the first read also printed, since a path that was there before the walk is not the walker's. Restore a tracked path with `git checkout -- <path>`. Remove an untracked path, status `??`, with `rm -r <path>`. For each path, write the Log line `- <date> blind: force left in <path>, restored`. Commit nothing.

**Test map.** The test map needs CI settled at the head. Wait until no check is pending, for at most 25 minutes, so the wait ends inside the Bash tool's 30-minute background default:

```bash
# Bash tool, run_in_background: true. The touch keeps the lease live.
for i in $(seq 25); do gh pr checks <pr-url> --json bucket --jq '.[].bucket' | grep -q pending || break; touch ~/.ship/MoneyApp/queue/leases/<n>; sleep 60; done; gh pr checks <pr-url> --json name,bucket --jq '.[] | [.name, .bucket] | join(" ")'
```

Then act on the lines the wait printed. With no line, or a line ending `pending`, dispatch nothing, and the verdict line is `unwalked, CI pending`. With a line ending `fail`, follow step 3 of [merge.md § Present for merge](merge.md). Otherwise, dispatch a fresh `general-purpose` agent with the test map charter and these inputs:

- the rows file
- the PR's test files, from `gh pr diff <pr-url> --name-only | grep '^__tests__/' | head -40`, as paths in the review worktree re-pointed at the head ([SKILL.md § Worktrees](../SKILL.md))
- the CI lines the wait printed
- the report path

Give neither dispatch anything else: not the plan, the diff, a finding, an earlier screenshot, `state.md`, or another section of the ticket.

## Blind walk charter (paste)

You are checking what an app's screens show on the Android emulator against a ticket's rows, from the worktree your dispatch names. You know the ticket only through its rows file.

1. The rows are the `Screen checks` rows of the rows file. On a file without that section, each Acceptance line is a row.
2. Reach each row's state by its features file: `Reach it`, the `Force` cell of the state's `States` row, and the seeding and forcing sections. Those recipes say how to reach a state, never what the state should show. For an Acceptance-line row, find its screen among the features files your dispatch names.
3. Write one walk that covers every row in the rows file's order, run it once, and shoot each state into your shots folder.
4. Judge each shot against the Acceptance lines and the frame its `States` row names, read from the canvas folder with the `undrawn` lines of its `rulings.md` applied. Judge against those two alone. A features file's `Proof` cells and `Gotchas` section help you reach and read a state, and are no standard to judge it against.
5. A row is `pass` when its shot shows what the rows file and the frame say, nothing is clipped or collapsed, and `mqa logs` is clean. Otherwise it is `fail`. A row whose state you could not reach is `unwalked`, never `fail`.

Report one line per row under `## Rows`, in the rows file's order:

- `<k>. <row, verbatim> · pass · <shot path>`
- `<k>. <row, verbatim> · fail: saw <what the shot shows>, the row says <what it says> · <shot path>`
- `<k>. <row, verbatim> · unwalked: <why>`

When a row's state took a source force, end its line with ` · force <path>`.

Return per `.claude/skills/land/references/returns.md`. The verdict is `fail <k>` when any row fails, else `unwalked <k>` when any row is unwalked, else `pass`, and it ends `build: REBUILD <files>` when you met it. The `report:` line carries the `rows` range.

## Test map charter (paste)

You are mapping a ticket's Acceptance lines to the tests that assert them. You read the files your dispatch names, edit nothing and run nothing.

1. Each Acceptance line of the rows file is a row. Skip the `Screen checks` section.
2. For each row, find a test in the listed test files whose expectation fails when the behaviour the line states breaks. A test that only runs the code, or asserts something nearby, does not map.
3. A test maps only when the CI lines in your dispatch show its job passed.

Report one line per row under `## Rows`, in the rows file's order:

- `<k>. <Acceptance line, verbatim> · pass · <test file>: <test name>`
- `<k>. <Acceptance line, verbatim> · fail · no test`

Return per `.claude/skills/land/references/returns.md`. The verdict is `fail <k>` when any row has no test, else `pass`. The `report:` line carries the `rows` range.

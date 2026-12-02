# Returns and reads (every /land dispatch, and the conductor's own reads)

No whole diff, check run, comment thread or report enters the conductor's context unless a verdict calls for it. The return shape and the open list below bind every /land charter, including a lens or charter added later.

## Return

A /land dispatch returns at most 15 lines, in this order, and nothing else:

1. The verdict line, in its charter's words, ending `build: REBUILD <the files mqa up listed>` when the dispatch met it.
2. The counts line, `calls <n> · sha <sha> · files <k>`, where `<k>` is the number of repository files it changed, 0 for a read-only dispatch.
3. Where the review worktree line of [SKILL.md § Worktrees](../SKILL.md) asks for them, `worktree: <the path Bash ran in>` and `LSP: used | not used, <why>`.
4. On the quality lens, one line per danger surface with its Flag or `none`.
5. On the implementer, `chain: <the chain log path>`, then, on a `Verify emulator` ticket, its `screens:` and `invariants:` lines ([implement.md](implement.md) § Implementer charter).
6. Last, `report: <absolute path>`, followed by ` · <section> <first>-<last>` for each report section that a verdict of the open list sends the conductor to.

## Report

Everything else is in the report, at the path the dispatch names, `~/.ship/MoneyApp/MA-XXX/findings/<role>-<sha>[-<k>].md`.

- `<role>` is one of `test-writer`, `implementer`, `correctness`, `quality`, `conformance`, `render`, `verifier`, `recheck`.
- `<sha>` is the 7-character head the dispatch starts from, a continued fix cycle's SendMessage included.
- `-<k>` numbers parallel dispatches of one role on one head: the file-disjoint fixers of [triage.md](triage.md) item 8 and the per-fix re-checkers of [recheck.md](recheck.md) item 3 alike.

Each section is one `## ` heading. For a read-only dispatch, the report is the one file it writes, aside from the render lens's walk and screenshots under `findings/render/`. The report is never in a worktree. A re-dispatch on the same head overwrites a report the conductor has already read.

## Open list

The conductor opens a report only on these verdicts:

- `findings`, from a lens, or from a re-checker with new delta findings
- `not-fixed`, from the re-checker
- `partial` and `refuted`, from the verifier
- `over budget`, `build held`, `blocked`, `discrepancy`, `deviations`, and an `invariants:` line that names a node, at its `invariants` range, from the implementer
- `failing`, from the `after` test writer

An `invariants: holds` line opens nothing, with or without ` · unread <k>`. The conductor reads the range the `report:` line names, with Read `offset` and `limit`, never the whole file. When a range does not start on its section's heading, the conductor finds the section again with `grep -n '^## ' <report>`.

A report the next dispatch consumes goes to that dispatch by path, and the conductor does not open it. The test writer's report goes to the implementer, the implementer's to the `after` test writer, and the implementer's `## Invariants` range to the render lens. The implementer returns the path of its chain log, `findings/chain-<sha>.log`.

## Not bound

The three sections above bind neither of these:

- The restatement check of a parked record ([SKILL.md § Parking](../SKILL.md) step 2) gets the record text alone, and the conductor reads its restatement whole.
- The built-in `code-review` is a Skill call, not a dispatch, and the conductor reads its return as it comes.

## Shell reads

- The conductor reads PR checks as `gh pr checks <pr-url> --json name,state --jq '.[] | [.name, .state] | join(" ")'`.
- At triage it reads the diff's stat and the Non-goals hunk headers of [triage.md](triage.md) item 1. No step reads the full diff.
- Setup reads the issue's comments as their first lines.
- The conductor reads a change after the summary per [merge.md § A change after the summary](merge.md).
- Every other result ends `2>&1 | tail -20` or `| grep <pattern> | head -20`.
- A command whose exit code gates the next step writes to a log under `~/.ship/MoneyApp/MA-XXX/` named for its step. The conductor reads the log's tail: `<command> > <log> 2>&1; echo "exit $?"; tail -20 <log>`, and for a chain `A > <log> 2>&1 && B >> <log> 2>&1; echo "exit $?"; tail -20 <log>`.
- No command here uses a brace group, a subshell, `git -C` inside a worktree session, or `\(` interpolation in jq, because the worktree guard refuses all four.

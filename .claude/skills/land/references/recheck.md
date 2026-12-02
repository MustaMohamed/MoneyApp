# Phase 4, Re-check

## Conductor

1. Re-point the review worktree to the pushed fix head, per [SKILL.md § Worktrees](../SKILL.md).
2. Dispatch one fresh subagent, effort `medium`, with the charter below, the review worktree path, the fix range `<pre-fix-sha>..<head>`, the path to this cycle's `findings/cycle-<n>.md`, and `## Adjudications` verbatim.
3. **Pipeline it.** When triage sent parallel file-disjoint fixers, or the implementer pushes fixes in more than one commit, dispatch a re-checker per pushed fix as it lands, with only its own range and findings. Their verdicts make one cycle.
4. In deep mode, when the fixes changed logic, also re-invoke the built-in `code-review` on the PR, at `low` when `review_level` in `state.md` reads `low`, else at `medium`. Its findings enter the next triage.

## Charter (paste)

You are verifying fixes against the findings that demanded them, from a read-only review worktree. You write nothing but your report, at the path in your dispatch. This is a delta re-check of reviewed work, not a fresh review.

1. For each finding in the file, decide whether it is fixed at this head. A fix that satisfies the finding's letter but not its failing scenario is not fixed. For a test-backed fix, reason out whether the new or changed test would fail if the fix were reverted, and run nothing.
2. **Blast radius.** For each fix commit, run LSP find-references on the symbols it changed. Check whether the fix broke a caller the diff does not show, invalidated an assumption a neighbouring test encodes, or made an existing test vacuous.
3. The attached adjudications are settled. Cite the ledger when you meet one again, and never re-open it.
4. You may add new findings, only on the delta or its blast radius. Every finding is `path:line`, quoted code, the failing scenario, the smallest fix, and a severity, `blocking` (wrong behaviour, Acceptance violated, swallowed failure) or `note` (should fix, not merge-blocking). A clean class is one line.

Return per `.claude/skills/land/references/returns.md`, with the verdict `fixed`, or `not-fixed <k>` and `findings <k>` as they apply, and `report:` with the `not-fixed` and `findings` ranges. The report holds the per-finding verdicts (`fixed` or `not-fixed`, with evidence), the new delta findings, and one sentence on the riskiest blast-radius path you traced.

## Exit

When all are fixed and nothing is new, enter phase 5. Otherwise enter phase 3 below the cap of [SKILL.md § Fix loop](../SKILL.md), and phase 5 at it. Record the verdicts and the cycle count in `state.md`.

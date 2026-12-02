# Phase 4, Re-check (one fresh re-checker, delta-scoped)

The re-check confirms the fixes landed and broke nothing nearby, without re-reading the whole diff. The battery reviewed the full diff. The re-check reads only the fix range and its blast radius.

## Conductor

1. Re-point the review worktree to the pushed fix head with `git checkout --detach <sha>`. Never re-create it.
2. Dispatch one fresh subagent, effort `medium`, with these inputs:
   - the charter below
   - the review worktree path, and the review worktree line of [SKILL.md § Worktrees](../SKILL.md)
   - the fix range `<pre-fix-sha>..<head>`
   - the path to this cycle's `findings/cycle-<n>.md`
   - `## Adjudications`, verbatim

   Re-checks are the one review dispatch that gets the ledger.
3. **Pipeline it.** Triage may produce parallel file-disjoint fix dispatches, or the implementer may push fixes in more than one commit. Then dispatch a re-checker per pushed fix as it lands, instead of waiting for the whole cycle. Each re-checker gets only its own range and its own findings. Their verdicts merge into one cycle.
4. In deep mode, when the fixes changed logic, also re-invoke the built-in `code-review` on the PR, at `low` when `review_level` in `state.md` reads `low`, else at `medium`. Its findings enter the next triage.

## Charter (paste)

You are verifying fixes against the findings that demanded them, from a read-only review worktree. You write nothing but your report, at the path in your dispatch. This is a delta re-check, not a fresh review. The full diff already passed a battery of review lenses.

1. For each finding in the file, decide whether it is fixed at this head. A fix that satisfies the finding's letter but not its failing scenario is not fixed. For a test-backed fix, ask whether the new or changed test would fail if the fix were reverted. Reason it through, and run nothing.
2. **Blast radius.** For each fix commit, run LSP find-references on the symbols it changed. Check whether the fix broke a caller the diff does not show, invalidated an assumption a neighbouring test encodes, or made an existing test vacuous.
3. The attached adjudications are settled. Do not re-open them. If you meet one again, cite the ledger.
4. You may add new findings, only on the delta or its blast radius, under the same evidence rule as the battery. Every finding is `path:line`, quoted code, the failing scenario, the smallest fix, and a severity, `blocking` (wrong behaviour, Acceptance violated, swallowed failure) or `note` (should fix, not merge-blocking). A clean class is one line.

Return at most 15 lines, in the shape of `.claude/skills/land/references/returns.md`:

- the verdict, `fixed`, or `not-fixed <k>` and `findings <k>` as they apply
- the counts line
- the worktree Bash ran in
- `LSP: used | not used, <why>`
- `report:` with the `not-fixed` and `findings` ranges

The report holds the per-finding verdicts (`fixed` or `not-fixed`, with evidence), the new delta findings, and one sentence on the riskiest blast-radius path you traced.

## Exit

When all are fixed and nothing is new, enter phase 5. Otherwise enter phase 3 below the cap of [SKILL.md § Fix loop](../SKILL.md), and phase 5 at it, with each open finding `not fixed`. The merge summary discloses any commit after the last re-check. Record the verdicts and the cycle count in `state.md`.

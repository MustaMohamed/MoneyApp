# Phase 3, Triage and fix

## Triage, in this order

1. **CI and Non-goals first.** Read the checks by the jq line of [returns.md](returns.md), and a red check's log only through `| grep <pattern> | head -20`. A red check is a finding, pooled with the lenses'. Re-read a check still running before the fix dispatch. Derive a known-flaky failure once per SHA, then cite it. Then run `git diff --stat origin/main...HEAD`, and `git diff -U0 origin/main...HEAD -- <file> | grep '^@@'` for each file a line under the plan's `## Non-goals` names. A changed hunk inside the file, section or line range that line names is a finding. Never read the full diff.
2. **De-duplicate** the pooled findings, the report ranges [returns.md](returns.md) opens. The same defect found twice is one finding with two citations.
3. **Close ledger matches** (`## Adjudications` in `state.md`) with the citation, per hard rule 8 of [SKILL.md](../SKILL.md).
4. **Verify known false-positive (FP) classes** before you dismiss anything. A dismissal needs recorded evidence, never disbelief. Before you call a built-in `code-review` finding on an "unrelated" file a stale-base artifact, check `git diff --name-only origin/main...HEAD | grep -F '<file>' | head -20`. Never dismiss an ambiguous verification as an FP. Add a new FP class to the ledger.
5. **Deep mode: verify before fixing.** Dispatch a fresh verifier with the charter below, the review worktree path and the surviving findings. Drop and record `refuted` findings, and re-scope `partial` ones to what survived.
6. **Sort what remains.** A finding ends `fixed` in this PR, `ticket #<n>` by a deferral below, `not fixed` at the cap of [SKILL.md § Fix loop](../SKILL.md), or `rejected`, never as a trade-off.

   - **`blocking`** goes to the fix list, except a failing invariant-pass node.
   - **A failing invariant-pass node**, from the implementer's `invariants` range or the render lens, in this PR's files goes to the fix list while the recount per `splitting.md` § Size gate stays within the gate, and to a deferral over it. Outside this PR's files, sort it as Beyond this ticket.
   - **`note` on this PR's own diff** goes to the fix list, unless the fix contradicts a line of this ticket, which makes it `rejected` with that line quoted.
   - **Beyond this ticket**: the fix is another ticket's Acceptance, a new Acceptance line, or a ruling that adds scope. Recount per hard rule 10, with the plan's `expected diff` plus the addition's own estimate, files and steps. Within the gate, it goes to the fix list, through `prep --amend` when the plan must change, then [implement.md § Re-entry](implement.md), Amend logged, and a folded ticket's `Closes #N` joins the PR body. Over the gate, it goes to a deferral.
   - **The ticket is wrong**: an Acceptance line cannot hold, or a Rule contradicts the code. Park it, [SKILL.md § Parking](../SKILL.md) case 2. On the resume, when the plan must change, `prep --amend` runs first, then implement.md § Re-entry, Amend logged. The amended implementation re-enters a full phase 2.
   - **Deferral, the family check first.** A deferred finding is an instance of a class: the same defect on another screen, module, slot, primitive or string. Before creating anything, look for the class on the milestone in three places:
     - `gh issue list --milestone "<m>" --state all --search "<two or three words that name the defect>" --limit 20 2>&1 | tail -20`
     - the merged siblings' Out of scope lines, each by `gh issue view <k> --json body --jq .body | grep -A8 '^## Out of scope' | head -20`
     - the audit backlog (`docs/superpowers/plans/2026-07-30-audit-remediation-backlog.md`) for the item the lens cited, through `| head -20`

     With an open ticket for the class, add this site to its Acceptance with `gh issue edit`, and create no ticket. With an open ticket for another *instance*, re-scope it to the class: its Goal names the defect, its Acceptance lists every site from one `git grep` through `| head -20`, and its Context cites every instance found so far. With neither, the new ticket is the class ticket, with its sites from the grep, never one site.

     A class ticket, new or re-scoped, takes the class ticket shape of `ticket-body.md` § Context, `Grep:`, and its Verify follows the rows per `ticket-body.md` § Header line. An instance ticket never names a sibling instance of its own class in Out of scope, because that site is an Acceptance line. On the accounts redesign, one untrimmed name check became twelve tickets of 55M tokens or more each, because each Out of scope was the next ticket's Goal.

     When no class ticket exists and the fix is under ~100 lines, an open ticket that changes the same screen takes the fix per `splitting.md` § Floor, if its `Size:` recount stays within the gate. Edit its Acceptance and `Size:` line instead of creating a ticket.

     Each Acceptance edit above brings the site's `Copy` bullet and `Screen checks` row per `.claude/skills/tickets/references/ticket-body.md` § Writing an answer.
   - **Deferral**: a standard ticket, not a note, created the way `/tickets` creates one.
     1. Take the title `MA-nnn — <title>` from `bash scripts/board.sh next-ma`.
     2. Write the body per the ticket standard. Copy and Decisions are filled or `none`. Screen checks is `none`, except on a class ticket, whose rows the family check writes. The header is `Part of #<parent> · Depends on MA-XXX (#<n>) · Verify <emulator|none> · Flags <...> · Reviewed none`. Context points at this PR and the `path:line`.
     3. `gh issue create --title "MA-nnn — <title>" --label "module:<x>" --milestone "<m>" --body "$BODY"`
     4. `bash scripts/board.sh link <parent> <new>`
     5. `bash scripts/board.sh status <new> Defined`
     6. Record the number, and name `/issue-review <new>` in the reply.

     "Deferred" without a number is not a disposition.
   - **Dispute**, the implementer against a lens or you against a surviving finding: rule it per [SKILL.md § Rulings](../SKILL.md).
7. **Write `findings/cycle-<n>.md`**: each finding with `path:line`, quoted code, severity and the required outcome.
8. **Fix dispatch.** With `cycle:` below the cap of [SKILL.md § Fix loop](../SKILL.md), increment `cycle:` in `state.md`, then dispatch the implementer per [implement.md § Re-entry](implement.md): one dispatch per cycle, and parallel fixers only when the findings are provably file-disjoint. With `cycle:` at the cap, dispatch nothing. Each finding on the list is `not fixed`, or a ticket by a deferral in item 6.
9. **Push the fix commits** from the worktree.

## Charter: finding verifier (deep mode, paste)

You are adversarially verifying review findings against the code, from a read-only review worktree: no edits but your report, and no git state changes.

1. For each finding, try to refute it. Read `path:line` and its callers and callees with LSP, and check whether the claimed failure can occur.
2. Give each finding one verdict:
   - `confirmed`: it holds. Say why the refutation failed.
   - `partial`: it holds narrower than claimed. State exactly what survives.
   - `refuted`: it cannot occur. Give the `path:line` evidence.
3. Judge only the findings given, and add none.
4. Write the verdict table to your report, at the path in your dispatch.

Return per `.claude/skills/land/references/returns.md`, with the verdict `confirmed <a> · partial <b> · refuted <c>` and `report:` with the `partial` and `refuted` ranges.

## Exit

When the fixes are pushed, enter phase 4. With nothing to fix, or `cycle:` at the cap, write `P4: vacuous` in `state.md`, then enter phase 5 with the triage table. Record the outcomes as counts: `fixed / ticket (numbers) / not fixed / rejected / ledger / FP / refuted / amended`.

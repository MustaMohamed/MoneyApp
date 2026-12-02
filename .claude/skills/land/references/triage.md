# Phase 3, Triage and fix (conductor triages, implementer fixes)

Every battery finding gets exactly one adjudication and at most one fix dispatch. The ledger stops re-litigation, and the consolidated findings file keeps each cycle to one fix dispatch.

## Triage, in this order

1. **CI and Non-goals first.** Read the checks by the jq line of [returns.md](returns.md). Read a red check's log only through `| grep <pattern> | head -20`. A red check is a finding of this triage, pooled with the lenses. For a check still running, note it and re-read it before the fix dispatch. Derive a known-flaky failure once per SHA, and cite it after that. Then run `git diff --stat origin/main...HEAD`. For each file that a line under the plan's `## Non-goals` names, run `git diff -U0 origin/main...HEAD -- <file> | grep '^@@'`. A changed hunk inside the file, section or line range that line names is a finding of this triage. You never read the full diff. In deep mode, the verifier reads the files per finding.
2. **De-duplicate** across lenses. The pooled findings are the report ranges whose verdict opens them, per [returns.md](returns.md). The same defect found twice is one finding with two citations.
3. **Close ledger matches** (`## Adjudications` in `state.md`) with the citation. A lens that independently re-finds a ruled finding shows the lenses are sensitive. Note it and move on.
4. **Verify known false-positive (FP) classes** before you dismiss anything. A dismissal needs recorded evidence, never disbelief. For a built-in `code-review` finding on an "unrelated" file, check `git diff --name-only origin/main...HEAD | grep -F '<file>' | head -20` before you call it a stale-base artifact. Rule an ambiguous verification per [SKILL.md § Rulings](../SKILL.md), and never dismiss it as an FP. Add a new FP class to the ledger.
5. **Deep mode: verify before fixing.** Dispatch a fresh verifier with the charter below, the review worktree path, the surviving findings and the review worktree line of [SKILL.md § Worktrees](../SKILL.md), never the ledger. Drop and record `refuted` findings. Re-scope `partial` ones to what survived.
6. **Sort what remains.** A finding ends one of four ways, and none is left as a trade-off:
   - `fixed` in this PR
   - `ticket #<n>`, opened or edited by a deferral below
   - `not fixed`, still open at the cap of [SKILL.md § Fix loop](../SKILL.md)
   - `rejected`, with the ticket line the fix contradicts, quoted, or, for a dispute ruled against the finding, what settled it per [SKILL.md § Rulings](../SKILL.md).

   Sort each finding this way:

   - **`blocking`** goes to the fix list, except a failing invariant-pass node, which the next bullet sorts.
   - **A failing invariant-pass node**, from the implementer's `invariants` range or the render lens. In this PR's files, it goes to the fix list while the recount per `splitting.md` § Size gate stays within the gate. Over the gate, it goes to a deferral. Outside this PR's files, sort it as Beyond this ticket below: the fix list within the gate, and the class ticket with its grep over it.
   - **`note` on this PR's own diff** goes to the fix list, unless the fix contradicts a line of this ticket. Then it is `rejected`, with that line quoted.
   - **Beyond this ticket**: the fix is another ticket's Acceptance, a new Acceptance line, or a ruling that adds scope. Recount per `.claude/skills/tickets/references/splitting.md` § Size gate, with the plan's `expected diff` plus the addition's own estimate, and its files and steps. Within the gate, it goes to the fix list, through `prep --amend` when the plan must change, then [implement.md § Re-entry](implement.md), Amend logged. A folded ticket's `Closes #N` joins the PR body. Over the gate, it goes to a deferral below, whoever asked for it in this PR (hard rule 10).
   - **The ticket is wrong**: an Acceptance line cannot hold, or a Rule contradicts the code. Park it, [SKILL.md § Parking](../SKILL.md) case 2. `/queue asks` writes the answer into the body. On the resume, when the plan must change, `prep --amend` runs first, then implement.md § Re-entry, Amend logged. The amended implementation re-enters a full phase 2, and the cycle count continues.
   - **Deferral, the family check first.** A deferred finding is an instance of a class: the same defect on another screen, module, slot, primitive or string. Before you create anything, look for the class on the milestone in three places:
     - `gh issue list --milestone "<m>" --state all --search "<two or three words that name the defect>" --limit 20 2>&1 | tail -20`
     - the merged siblings' Out of scope lines, each by `gh issue view <k> --json body --jq .body | grep -A8 '^## Out of scope' | head -20`
     - the audit backlog (`docs/superpowers/plans/2026-07-30-audit-remediation-backlog.md`) for the item the lens cited, through `| head -20`

     Then act on what you found:

     - An open ticket for the class exists: add this site to its Acceptance with `gh issue edit`, and create no new ticket.
     - An open ticket for another *instance* exists: re-scope that ticket to the class. Its Goal names the defect, its Acceptance lists every site from one `git grep` through `| head -20`, and its Context cites every instance found so far.
     - Nothing exists: the new ticket is the class ticket, with its sites from the grep, never one site.

     A class ticket, new or re-scoped, takes the class ticket shape of `ticket-body.md` § Context, `Grep:`. Its Verify follows the rows per `ticket-body.md` § Header line. On the accounts redesign, one untrimmed name check became twelve tickets, and one unkeyed store slot became six. Each ticket's Out of scope was the next ticket's Goal, at a pipeline cost of at least 55M tokens each. An instance ticket never names a sibling instance of its own class in Out of scope. That site is an Acceptance line.

     When no class ticket exists and the fix is under ~100 lines, look for an open ticket that changes the same screen. If its `Size:` recount stays within the gate, that ticket takes the fix per `splitting.md` § Floor. Edit its Acceptance and `Size:` line instead of creating a ticket.

     Three edits change an open ticket's Acceptance: the class ticket's new site, the re-scoped instance ticket, and the same-screen ticket. Each one brings the site's `Copy` bullet and `Screen checks` row per `.claude/skills/tickets/references/ticket-body.md` § Writing an answer.
   - **Deferral**: a standard ticket, not a note, created the way `/tickets` creates one.
     1. Take the title `MA-nnn — <title>` from `bash scripts/board.sh next-ma`.
     2. Write the body per the ticket standard. Copy and Decisions are filled or `none`. Screen checks is `none`, except on a class ticket, whose rows the family check writes. The header is `Part of #<parent> · Depends on MA-XXX (#<n>) · Verify <emulator|none> · Flags <...> · Reviewed none`. Context points at this PR and the `path:line`.
     3. `gh issue create --title "MA-nnn — <title>" --label "module:<x>" --milestone "<m>" --body "$BODY"`
     4. `bash scripts/board.sh link <parent> <new>`
     5. `bash scripts/board.sh status <new> Defined`
     6. Record the number. `/issue-review <new>` is what makes the ticket pullable, so name it in the reply.

     "Deferred" without a number is not a disposition.
   - **Dispute**, the implementer against a lens or you against a surviving finding: rule it per [SKILL.md § Rulings](../SKILL.md). A ruling for the finding puts it on the fix list. A ruling against it makes it `rejected`. Quote the ticket line when the ticket text settled it. Otherwise cite the frame file, the convention's `path:line`, or the smallest change's `## Decisions` line.
7. **Write `findings/cycle-<n>.md`**: each finding with `path:line`, quoted code, severity and the required outcome. The fixer receives this file, and the re-check verifies against it.
8. **Fix dispatch.** With `cycle:` below the cap of [SKILL.md § Fix loop](../SKILL.md), increment `cycle:` in `state.md`. Then dispatch the implementer as a phase 1 re-entry per [implement.md § Re-entry](implement.md). Send one dispatch per cycle, and parallel fixers only when the findings are provably file-disjoint. With `cycle:` at the cap, dispatch nothing. Each finding on the list is `not fixed`, or a ticket by a deferral in item 6, and phase 5 runs.
9. **Push the fix commits** from the worktree, and re-point the review worktree. A fix that exists only locally is invisible to the PR and is lost at teardown.

Back from Awaiting Human on a change the user asks for, run [merge.md § A change after the summary](merge.md), then this triage.

## Charter: finding verifier (deep mode, paste)

You are adversarially verifying review findings against the code, from a read-only review worktree: no edits but your report, and no git state changes.

1. For each finding, try to refute it. Read `path:line` and its callers and callees with LSP, and check whether the claimed failure can occur.
2. Give each finding one verdict:
   - `confirmed`: it holds. Say why the refutation failed.
   - `partial`: it holds narrower than claimed. State exactly what survives.
   - `refuted`: it cannot occur. Give the `path:line` evidence.
3. Judge only the findings given, and add none.
4. Write the verdict table to your report, at the path in your dispatch.

Return at most 15 lines, in the shape of `.claude/skills/land/references/returns.md`:

- the verdict, `confirmed <a> · partial <b> · refuted <c>`
- the counts line
- the worktree Bash ran in
- `LSP: used | not used, <why>`
- `report:` with the `partial` and `refuted` ranges

## Exit

When the fixes are pushed, enter phase 4. With nothing to fix, or `cycle:` at the cap, write `P4: vacuous` in `state.md`, then enter phase 5 with the triage table. Record the outcomes as counts: `fixed / ticket (numbers) / not fixed / rejected / ledger / FP / refuted / amended`.

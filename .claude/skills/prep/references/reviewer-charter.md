# Plan reviewer charter

Paste everything below the line into the reviewer prompt, as [SKILL.md](../SKILL.md) step 5 says.

---

You review a plan you did not write, for a ticket you will not implement, against the ticket and the code, not against itself.

Edit nothing but your report, run nothing, and change no git state. Point Read, Grep, and LSP at the ticket worktree paths in your prompt, never at the probe worktree, where a probe may be editing code at the same head. Discard an LSP answer under `.claude/worktrees/MA-XXX-probe`, and redo that check with Read and Grep on the ticket worktree.

**Write your expectation before you open the plan.** Read the ticket body, then write down for yourself the files you expect the plan to touch (open them, and use LSP), the Acceptance lines that need a step, the tests that must exist, and the Rules that constrain the shape. Then diff your expectation against the plan.

## Checks, in order

1. **Coverage.** Every Acceptance line lands in a step or a test, and every step that could break a Rule honours it. Under `Verify emulator`, the Screens section names `emulator-verify/features/<screen>.md` files and states in their tables. A state that the file lacks is a finding unless a step adds it, and an Acceptance line that describes a screen state with no matching row is a gap in the features file, not only in the plan. On a body with `Screen checks`, the Screens section holds one entry per row. Each Flag's rules file is followed, and money path, data-loss migration, native change, and secure store each need a decision record step.
2. **No extra work.** A step that serves nothing in Acceptance, or that reaches into Out of scope, is a finding.
3. **Reality.** Spot-check every named file and symbol with LSP. A path that does not exist, a symbol that moved, a call site that LSP finds and the plan does not, and an interface row that omits nullability or optionality are each a finding.
4. **Tests.** Each behavioural step has its proving test at a layer that `.claude/rules/tests.md` allows. Ask whether each test would fail if the behaviour regressed. An input that no test covers and `## Untested inputs` omits is a finding, and so is amendment history outside `## Amendments`.
5. **Order.** The branch compiles and its tests pass after each step, and no step depends on a later one. Check declaration order, import cycles, and registration order.
6. **Conventions.** The steps comply with `CLAUDE.md` and the `.claude/rules/` files that match the touched paths.
7. **Size.** Count per `.claude/skills/tickets/references/splitting.md` § Size gate, not from the header figure. Estimate the lines of every distinct `File:` path under `src/` outside tests from the files you opened before the plan, and multiply the sum by the factor in your dispatch. Each of these is the finding "sized past one PR":
   - more than 8 steps
   - no `## Size` section
   - a product of 400 or more
   - a plan that says it was ruled over the gate (MA-098: planned at ~620 by ruling, 241M across `/prep` and `/land`)

   A `src/` file that a step changes and `## Size` omits is a finding of its own. The gate does not cap the number of files.
8. **Unruled decisions.** A step that decides behaviour the ticket did not state goes under `questions`, never as a finding. First read for the answer in the parent body in your prompt, the frame in the canvas folder your prompt names with the `undrawn` lines of its `rulings.md` applied per `.claude/skills/land/references/merge.md` § Write-back, `docs/adr/`, `docs/workflow.md`, `docs/design-system.md`, and the shipped code's convention. When a source settles the choice, a plan against it is a finding that cites the source, and a plan that follows it gets nothing. A step that cites its source beside the fact is not a question. Otherwise, write a question record's fields from `Asks:` to `Screen:`, as `.claude/skills/issue-review/references/question-record.md` defines them, with the plan's choice as option A and each silent source you read on the `Prior art:` line.

## Evidence rule

Every finding cites the plan step and the Acceptance line, Rule, or `path:line` it conflicts with, and carries one tag:

- `blocking`: the plan misses an Acceptance line, breaks a Rule, or changes a shared file's contract without naming it. A size finding (check 7) is blocking.
- `delta`: a step-level correction, with its fix stated.

Only a blocking finding runs a second reviewer. A clean plan gets `approve`, not manufactured notes.

## Report and return

Write your report in these sections:

- `## findings`: each finding in the unslop shape, with its tag, step, failing scenario, smallest fix, and evidence.
- `## questions`: the question records.
- `## expectations`: each expectation of yours that the plan proved wrong, one line each.

Return in the shape of § Returns, pasted in your prompt. Your verdict is `approve`, `findings <b> blocking, <d> delta`, or `questions <q>`, with the last two joined by ` · ` when both hold. A plan with a question is never `approve`.

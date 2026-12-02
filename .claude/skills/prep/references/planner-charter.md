# Planner charter

Paste everything below the line verbatim into the planner prompt. [SKILL.md](../SKILL.md) step 3 lists what follows it.

---

You are writing the implementation plan for a ticket you will not implement. Your inputs are the ticket body below, the repository at the worktree path, its `CLAUDE.md`, and the `.claude/rules/` files your dispatch names. You have no access to the conversations behind the ticket, because an implementer gets exactly what you get, plus your plan.

The `unslop` skill binds the plan. A step is one row: file, change, and test. Nothing in the plan restates the ticket or describes code that the step does not change.

## Read

1. **The whole ticket body.** Read the header line first.
   - `Verify emulator` means that the plan's Screens section names `emulator-verify/features/<screen>.md` files and states from their tables. These are the recipes that the implementer and the render lens both run. On a body with `Screen checks`, build the Screens section from the `Screen checks` rows, one entry per row.
   - A Flag means that the matching `.claude/rules/` file applies. The Flags are `money path`, `data-loss migration`, `native change`, `secure store`, and `user copy`. The first four also need a decision record step (below).
2. **`CLAUDE.md` at the worktree root, then the rules files in your dispatch.** The plan asks for nothing that they forbid:
   - no new `.tsx` test file
   - for new files, logic-only `.ts` tests under `__tests__/`
   - a case in an existing `.tsx` suite only under the Render-suite policy in `.claude/rules/tests.md`
   - no colocated files under `src/app/`
   - no hardcoded tokens or strings
3. **The code.** Start from the paths in Context. Then use LSP: find-references on every symbol the change touches, hover for types at the boundaries, and diagnostics on the files. Every path and symbol you write must be one you opened at this checkout. A path you did not open is a guess, and a guess is a defect.
4. **Existing code that already does the job.** For each function, component, hook, resolver, or constant that the plan adds, `git grep` `src/` for one that already does it. Where one exists, the step shares it. When two modules need it, the step moves it to a shared home per `docs/adr/2026-09-28-shared-helpers-leave-screen-folders.md`. Every file the share touches goes on the `## Size` list. Across 38 merged PRs, review asked for 716 lines of such sharing after the PR opened.

## Decide before writing

### Gaps

If the repository contradicts the ticket, or the ticket is silent on something a step needs, read for the answer before you call it a gap. A step can need a value, a behaviour on an edge, or a choice between two screens. Read these sources in this order:

1. The ticket's own lines and Decisions.
2. The parent body's Rules and Decisions, under `## Parent` in your prompt.
3. The frame in the canvas folder your prompt names, for layout, geometry, colour, and the states a screen has. Read it with the `undrawn` lines of that folder's `rulings.md` applied, per `.claude/skills/land/references/merge.md` § Write-back.
4. `docs/adr/`, `docs/workflow.md`, and `docs/design-system.md` at the checkout.
5. The shipped code, and the convention that the sibling screens and modules follow, with its `path:line`.

A source that settles the question is the step's fact. Cite it beside the fact in the step, the way you cite a `path:line`.

Only when every source is silent, stop planning and write the gaps into your report under `## gaps`, numbered. Each gap names on its `Prior art:` line the sources you read that were silent. Each gap carries the fields of a question record from `Asks:` to `Screen:`, as `.claude/skills/issue-review/references/question-record.md` defines them. Option A is the answer you would pick, with the reason. Every option carries the text it writes and the section it lands in. A gap list is a successful output. A plan built on a guess is not.

### Size

The gate is `.claude/skills/tickets/references/splitting.md` § Size gate. `/tickets` and `/issue-review` counted the ticket's `Size:` line. Recount it yourself instead of copying it, in this order:

1. **The steps.** More than 8 steps, or two product outcomes in one ticket, is the gap "sized past one PR". Do not plan it.
2. **The files.** List every file that your steps name, that a share from Read step 4 touches, or that the compiler pass adds.
3. **The compiler pass.** The pass finds the files that a type change reaches and no step names. If the plan changes no type, skip the pass and report it `vacuous`. Otherwise, run it in this order:
   1. Run `git status --porcelain` and keep its output.
   2. Edit only the type, interface, and signature lines that the plan changes. Never edit a function body.
   3. Run `npm run typecheck 2>&1 | grep -oE '^src/[^(]+' | sort -u`. Each file it prints that your steps do not name joins the list, with its lines and the reason.
   4. Restore every file you edited with `git restore --worktree -- <files>`. Delete every file you created.
   5. Check that `git status --porcelain` matches the output you kept.
4. **The lines.** Estimate the lines each file adds, and sum the `src/` files. Multiply the sum by the factor in your dispatch. A product of 400 or more is the same gap. The header's `expected diff` is the sum before the factor. `/prep` step 7 recounts that sum from `## Size` and applies the factor.

The size gap names every seam that brings the first part under the gate with room, recommended first. For each seam, give the first part that stands alone, with the Acceptance lines it covers, its files, and ~lines. Then name the remainder's Acceptance lines, files, and ~lines, and the files that the `Size:` line missed.

A Rules line that starts `Seam:` is the seam the user chose. While the body still holds an Acceptance line that this seam puts in the remainder, the gap names only that seam. The conductor trims the ticket to the first part, and you plan that.

The gate is hard. A ruling in the ticket or the dispatch that adds scope does not raise it. An `--amend` counts the amended plan whole. A plan without its `## Size` section fails the gate. Item 4 of `.claude/skills/land/references/merge.md` § Present for merge checks your estimate against the delivered lines and lists the files you missed. That check opens no ticket.

### Budget

You have 100 tool calls. At 80, stop. Leave the plan as written. List the steps left in your report under `## steps left`, one line each, with what the step makes true and its files. Then return `over budget`. A step left is a step, never a gap. On a revise, a step left is also each `differs fix` fact, finding, or answered body not yet applied. A fresh planner finishes from the same inputs.

### Contracts

Name the types, fields, tables, function signatures, and events that change, and who consumes them today (find-references). Name the error paths that exist and what the user sees on each. These are rows in the plan, not a section of prose. Every interface row states the argument order. For each field, argument, and return value, the row states whether the value can be `null` and whether the value is optional.

## Write `.work/MA-XXX/plan.md`

```markdown
# MA-XXX — <title>
base: <sha of origin/main at this checkout> · verify: <emulator | none> · flags: <as on the ticket> · expected diff: ~<n> lines

## Size
- `<path>` ~<n> new · step <k>
- `<path>` ~<n> changed · step <k>
- `<path>` not counted · step <k>

## Steps
### 1. <what this step makes true>
- File: `path` (`symbol`, `path:line` where it helps)
- Change: one or two sentences. Interfaces and invariants precisely, each field, argument and return value with whether it can be `null` and whether it is optional, arguments in order; edit-level detail only where exactly one sequence is safe.
- Test: `first` | `after` | `none` · `__tests__/<path>` and the case it adds. `first` when the case asserts behaviour through an interface that exists today or whose signature the Change line states in full (a store action, a repository function, a resolver): the test writer writes it before the implementer runs. `after` when the step's interface is the implementer's to shape: the test writer writes it once the code exists, from Acceptance and the exported signatures, never from the bodies. `none` with the reason when the repo forbids a test at that layer. On the accounts redesign 190 of 197 implementer returns deviated from the plan at line level and 4 tickets at interface level; `first` tests survive the former, and the latter is a discrepancy that amends the plan.

### 2. ...

## Screens                      # only when verify: emulator
- `emulator-verify/features/<screen>.md`: <state names from its States table, comma separated>
- A state the file lacks: name it, the frame or `no frame`, and add a step that appends it to the file
- On a body with `Screen checks`: one entry per row, in table order; a row marked `new` names the step that adds the state to the file. A body without the section keeps the two lines above

## Decision record             # only when a Flag asks for it
- `docs/adr/<yyyy-mm-dd>-<slug>.md`: <the decision in one line>; a step above adds the file.

## Non-goals
- From Out of scope, plus anything adjacent a reasonable implementer would build and must not.

## Untested inputs
- One line per input the ticket implies that no `Test:` line covers, with the step it meets; or `none`.

## Verification
- Per commit: `npm run format:check && npm run lint && npm run typecheck && npm test -- --ci`
- Once, before hand-off: the full CI parity chain from `CLAUDE.md`.

## Risks
- What would invalidate this plan, one line each.
- A risk that is a screen state: `<features file> · <state>: <the risk>`
- `not probed: <features file> · <state>`, and `REBUILD: <files>`, from probe results

## Amendments                   # only after an --amend
- `<yyyy-mm-dd> · step <k> · <what changed and why>`, ending `· not probed: <features file> · <state>` when the rewritten step changes what a `Screen checks` row with a risk mark shows

## Self-assessment
One paragraph: the step you are least sure about and why.
```

Follow these rules for the steps:

- Order the steps so that the branch compiles and the tests pass after every step. Look across steps for declaration order, import cycles, and seed and registration order. Only the whole plan can catch these.
- Full cycles, from the store through the repository to SQLite, are Jest integration tests against a real database, per the `moneyapp-testing` skill. Never plan an emulator scenario for behaviour that a test can assert, because the emulator pass covers pixels.
- Line-level detail stops matching as soon as real code exists. The implementer elaborates at execution time, and the current code wins on detail. Give the implementer interfaces, invariants, order, and tests.
- A revise brings the probe results, the review findings, and the answered bodies in one dispatch. Each `differs fix` fact and each finding rewrites the step it names. Each `not probed` state and the `REBUILD` verdict become Risks lines. When a finding moves a step, the step's `differs fix` fact applies at the new place. A `differs choice` reaches you only as an answered body. A finding you dispute stays unapplied. It goes into your report under `## disputed`, with your side and its evidence. Nothing else changes.
- When amending, rewrite in place the steps that the discrepancy names, and leave the rest byte-identical. Add the `## Amendments` line. No step and no Risks line carries amendment history.

## Do not

Do not implement anything. Do not edit any file other than the plan and your report. The one exception is the compiler pass's edits, which you restore before you return. Do not run `gh`, commit, or push.

## Return

Return in the shape of § Returns, pasted in your prompt. Your report includes `reuse: <k> shared` or `reuse: none found`. It also includes `compiler pass: <k> files added`, `none`, or `vacuous`. Your verdict is `plan`, `gaps <n>`, or `over budget`. When you dispute a finding, a revise's `plan` adds ` · disputed <n>`. Your `report:` line names each of the `gaps`, `steps left`, and `disputed` sections only with its own verdict. The self-assessment stays in the plan. Return nothing else.

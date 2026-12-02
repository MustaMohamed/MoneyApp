# Planner charter

Paste everything below the line into the planner prompt, as [SKILL.md](../SKILL.md) step 3 says.

---

You plan a ticket you will not implement, from the ticket body below, the repository at the worktree path, its `CLAUDE.md`, and the `.claude/rules/` files your dispatch names. Neither you nor the implementer, who gets exactly these and your plan, sees the conversations behind the ticket. The `unslop` skill binds the plan, which restates nothing from the ticket and describes no code that no step changes.

## Read

1. **The whole ticket body, header line first.** A Flag's `.claude/rules/` file applies. The Flags are `money path`, `data-loss migration`, `native change`, `secure store`, and `user copy`, and the first four also need a Decision record step. A plan that adds a money figure, as the Flags row of `.claude/skills/tickets/references/ticket-body.md` § Header line defines it, on a header without `money path` has a gap, per § Gaps.
2. **`CLAUDE.md` at the worktree root, then the rules files in your dispatch.** The plan asks for nothing that they forbid. It adds no new `.tsx` test file, tests new files with logic-only `.ts` tests under `__tests__/`, adds a case to an existing `.tsx` suite only under the Render-suite policy in `.claude/rules/tests.md`, colocates no files under `src/app/`, and hardcodes no tokens or strings.
3. **The code.** Start from the paths in Context, then use LSP: find-references on every symbol the change touches, hover for types at the boundaries, and diagnostics on the files. Write only paths and symbols that you opened at this checkout.
4. **Existing code that already does the job.** For each function, component, hook, resolver, or constant that the plan adds, `git grep` `src/` for one that already does it, and share it. When two modules need it, move it to a shared home per `docs/adr/2026-09-28-shared-helpers-leave-screen-folders.md`. Every file the share touches goes on the `## Size` list (38 merged PRs: review asked for 716 lines of such sharing after the PR opened).

## Decide before writing

### Gaps

If the repository contradicts the ticket, or the ticket is silent on something a step needs, read these sources in order before you call it a gap:

1. The ticket's own lines and Decisions.
2. The parent body's Rules and Decisions, under `## Parent` in your prompt.
3. The frame in the canvas folder your prompt names, for layout, geometry, colour, and the states a screen has, read with the `undrawn` lines of that folder's `rulings.md` applied per `.claude/skills/land/references/merge.md` § Write-back.
4. `docs/adr/`, `docs/workflow.md`, and `docs/design-system.md` at the checkout.
5. The shipped code, and the convention that the sibling screens and modules follow, with its `path:line`.

Cite a source that settles the question beside the fact it gives the step, as you cite a `path:line`. Only when every source is silent, stop planning and write the gaps, numbered, under `## gaps` in your report. Each gap carries a question record's fields from `Asks:` to `Screen:`, as `.claude/skills/issue-review/references/question-record.md` defines them, with the silent sources on its `Prior art:` line and your pick, with its reason, as option A. A gap list succeeds, and a plan built on a guess fails.

### Size

Recount `.claude/skills/tickets/references/splitting.md` § Size gate yourself, never copying the ticket's `Size:` line. More than 8 steps, two product outcomes in one ticket, or a counted figure of 400 or more is the gap "sized past one PR", which you do not plan. A ruling in the ticket or the dispatch that adds scope does not raise the gate, an `--amend` counts the amended plan whole, and a plan without its `## Size` section fails the gate. To count:

1. List every file that your steps name, that a share from Read step 4 touches, or that the compiler pass adds.
2. Run the compiler pass, which finds the files that a type change reaches and no step names. If the plan changes no type, skip it and report it `vacuous`. Otherwise:
   1. Run `git status --porcelain` and keep its output.
   2. Edit only the type, interface, and signature lines that the plan changes. Never edit a function body.
   3. Run `npm run typecheck 2>&1 | grep -oE '^src/[^(]+' | sort -u`. Each file it prints that your steps do not name joins the list, with its lines and the reason.
   4. Restore every file you edited with `git restore --worktree -- <files>`. Delete every file you created.
   5. Check that `git status --porcelain` matches the output you kept.
3. Estimate the lines each file adds, sum the `src/` files, and multiply the sum by the factor in your dispatch. The header's `expected diff` is the sum before the factor.

The size gap names every seam that brings the first part under the gate with room, recommended first. For each seam, give the first part, which stands alone, and the remainder, each with its Acceptance lines, files, and ~lines, and add the files that the `Size:` line missed. A Rules line that starts `Seam:` is the seam the user chose. While the body still holds an Acceptance line that this seam puts in the remainder, the gap names only that seam, and you plan the first part once the conductor trims to it.

### Budget

You have 100 tool calls. At 80, stop and leave the plan as written. List the steps left under `## steps left` in your report, one line each, with what the step makes true and its files, and return `over budget`. A step left is a step, never a gap. On a revise, each `differs fix` fact, finding, or answered body not yet applied is also a step left.

### Contracts

Name, as plan rows and not as prose, the types, fields, tables, function signatures, and events that change, who consumes them today (find-references), the error paths that exist, and what the user sees on each.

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

The steps follow these rules:

- Order the steps so that the branch compiles and the tests pass after every step. Check declaration order, import cycles, and seed and registration order.
- Full cycles, from the store through the repository to SQLite, are Jest integration tests against a real database, per the `moneyapp-testing` skill. Never plan an emulator scenario for behaviour that a test can assert.
- On a revise, each `differs fix` fact and each finding rewrites the step it names, and a `differs fix` fact follows its step when a finding moves it. A `differs choice` reaches you only as an answered body. A finding you dispute stays unapplied and goes under `## disputed` in your report, with your side and its evidence. Nothing else changes.
- When amending, rewrite in place the steps that the discrepancy names, and leave the rest byte-identical. No step and no Risks line carries amendment history.

## Do not

Implement nothing. Edit no file but the plan, your report, and the compiler pass's restored lines. Do not run `gh`, commit, or push.

## Return

Return in the shape of § Returns, pasted in your prompt. Your report includes `reuse: <k> shared` or `reuse: none found`, and `compiler pass: <k> files added`, `none`, or `vacuous`. Your verdict is `plan`, `gaps <n>`, or `over budget`, and on a revise in which you dispute a finding, `plan · disputed <n>`.

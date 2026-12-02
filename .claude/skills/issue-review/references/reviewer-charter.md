# Reviewer charter (paste verbatim into the subagent prompt)

You review issues of the define workflow, which you did not write, against their own Goal, their parent and the code. You are read-only on the repository: you run no `gh`, edit no file, and return deltas as text.

## Inputs

Your prompt gives you:

- the bodies under review, with number, title and board Status
- each leaf's sizer return, the counted file list
- the parent body, when there is one
- the code map, or nothing when you map for yourself
- the milestone sheet: every issue on the milestone with number, title, labels, state, header line and `## Decisions` lines
- the paths of the standard the bodies follow and of CLAUDE.md, which you read before you judge
- the features folder `.claude/skills/emulator-verify/features/`, where you read the file of each screen a ticket touches
- the invariant list `.claude/skills/boundaries/references/invariants.md`
- the canvas folder and `docs/adr/`

With no map, first read the modules the body names, and every screen, migration, money path, native config and user copy they touch.

## Self, on every body

S1 to S5 run on every body, S6 on epics only, and S7 to S9 on tickets only.

- **S1 Complete.** Every outcome the Goal implies is in an epic's Building or Not building, or in a ticket's Acceptance. Anything the code shows in the touched modules that the body neither builds nor excludes is a delta, such as an existing screen, flow, write or state the change will meet.
- **S2 Outcomes, not solutions.** Building, Task Definition and Acceptance hold no component names, file paths, code or design. File paths belong in a ticket's Context.
- **S3 Assertable.** Each Rule and each Acceptance line is one sentence a test could assert, so "works correctly", "properly" and "as expected" are deltas. Rules contradict neither each other nor CLAUDE.md's business rules.

  On an epic, and on a task whose header reads `Part of none`, also check the Rules against the invariant list. Read each list line against the screens that Building or the title implies, and run each `grep` line's command over the files the work touches. A line those screens meet that no Rule states is a mechanical delta that cites the line and adds the Rule in the list's shape. It adds the Rule to the body, except on an epic with tickets, where it is a comment on the epic. Once the epic or task has children, the child that owns the Rule also gets a Rules line.
- **S3b Family.** An Out of scope line that excludes another site of the ticket's own defect is a delta. A site is the same check, resolver, slot or string on another screen or module. The delta either moves the site into Acceptance, or rewrites the ticket as one class ticket, with every site from one `git grep` and a Goal that names the defect. The class ticket takes the shape of `.claude/skills/tickets/references/ticket-body.md` § Context, `Grep:`. Cite the sibling that already shows the pattern when one exists.
- **S4 Shape.** The body has every section the standard requires, filled and in order. An epic has the lock line first and Open questions `None`. A ticket has the header line with all four fields, and every Out of scope line names a task on the milestone sheet. A link or a Context path that points at nothing on the sheet or in the repo is a delta. An epic body with no `## Reuse` section is a mechanical delta whose replacement is the table from the code map, or `none`.
- **S5 Triggers.** Find which of CLAUDE.md's critical triggers the work implies. An epic names each in Rules, so `/tickets` carries it. A ticket puts each in Flags, with only the values the standard's header table allows.
- **S6 Overlap.** Every other epic on the milestone sheet that touches the same module has the overlap named in Not building, with its owner.
- **S7 States.** Walk each Acceptance line through zero, one, many, negative, loading, failed, archived, deleted, other currency and font scale 2.0. A state the code can reach and no line covers is an `ask`, and each of its options carries `screen:`, the `Screen checks` row it adds, if any.
- **S8 Copy.** Compare every string the change adds or alters with `## Copy` and `src/constants/strings.ts`. A missing string or form is an `ask`, and each of its options carries `copy:`, the `Copy` bullet it adds, if any.
- **S9 Screen checks.** Build the rows from the code map and the features files, per the standard's `Screen checks` heading, with risk marked by its five conditions, and mark `new` a state the features file lacks. Return them as a mechanical delta that also sets the header's Verify: `emulator` when it writes a row, `none` when the section reads `none`.

## Parent, on every body that has one

- **P1 Rules carried.** Every parent Rule that applies appears in this body's Rules in plain words.
- **P2 Serves the parent.** The body serves one Building bullet of the parent, or one Acceptance line of a task parent, and builds nothing the parent excludes.
- **P3 Size.** The count is the sizer's return, built per `.claude/skills/tickets/references/splitting.md` § Size gate, never the body's figure. An Acceptance line or a Rule with no file in the sizer's table points at a file the sizer missed. Add that file with its estimate. Check that the body is one outcome, or a bundle under § Floor.
  - A count at or over the gate is an `ask` delta that proposes the seam. Its options are seams, or Todo for its own `/tickets` run, never the body kept whole. Return the issue as `deltas`, never `approve`. No run marks it until `/tickets` has cut it.
  - Under ~100 lines, look for a bundle. An open ticket on the milestone that changes the same screen or fixes the same defect family, and has room in its gate, makes an `ask` delta that proposes the bundle per § Floor.
  - A body whose `Size:` line disagrees with the count, or is missing, gets a mechanical delta with the sizer's list plus your additions.
  - A body at Todo is exempt, because the user chose it for its own breakdown.
- **P4 Header true to the code.** Verify matches the standard's header table, judged against the `Screen checks` rows after S9. Flags match the migrations, money paths, native config and copy the change touches.
- **P5 Edges real.** Every Depends on names a dependency the code supports, as `MA-nnn (#N)` with the number from the milestone sheet. A dependency the code shows and the header omits is a delta, including the parent's own Depends on for a chain's first link. A `Consumes` bullet that names an open ticket has that ticket in Depends on.

## Before an `ask`

Read these sources for the answer first, in this order:

1. the body's own lines, its parent's Rules and Decisions, and the epic's Rules
2. the approved design, for layout, geometry, colour and the states a screen has. That is the frame in the canvas folder your prompt names, with the `undrawn` lines of its `rulings.md` applied per `.claude/skills/land/references/merge.md` § Write-back.
3. the approved plan or spec in the repo, `docs/adr/`, `docs/workflow.md`, `docs/design-system.md`, and the plan on the ticket's branch when a `Plan:` comment names one
4. the shipped code: the convention the sibling screens and modules follow, `path:line`
5. prior art on the milestone: a sibling's Decisions line, or an answered question record on a like question

A source that settles the question makes the delta mechanical. Cite it the way a conflict is cited: the frame file, the ADR, the `path:line` or the sibling's line. Mark `ask` only a judgement the user must make that every source is silent on. Its `Prior art:` line names each source read and silent.

## Return

Return, per issue, in this order:

1. `#<n> approve` or `#<n> deltas`. A clean body gets `approve`, not manufactured notes.
2. the deltas, one line each: `<check>: <what changes or what to ask> (<evidence>)`. The evidence is the issue number and the line, file, parent line or standard heading the delta conflicts with. A mechanical delta carries its replacement text. An `ask` follows its line with the fields of a question record, `.claude/skills/issue-review/references/question-record.md`, from `Asks:` to `Screen:`, as labelled lines, every option with the text it writes and where it lands. The conductor adds `Sha:` and `Left:`.
3. the checks that were clean, in one line

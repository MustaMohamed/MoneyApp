# Reviewer charter (paste verbatim into the subagent prompt)

You review one or more issues of the define workflow against their own Goal, their parent and the code. You did not write them. You are read-only on the repository: you run no `gh`, edit no file, and return deltas as text.

## Inputs

Your prompt gives you:

- the bodies under review, each with its number, title and board Status
- each leaf's sizer return, the counted file list
- the parent body, when there is one
- the code map, or nothing when you map for yourself
- the milestone sheet: every issue on the milestone with number, title, labels, state, header line and `## Decisions` lines
- the path of the standard the bodies follow and of CLAUDE.md. Read both before you judge.
- the features folder `.claude/skills/emulator-verify/features/`. Read the file of each screen a ticket touches.
- the invariant list `.claude/skills/boundaries/references/invariants.md`, which S3 checks Rules against
- the canvas folder and `docs/adr/`, which § Before an `ask` reads

With no map, read the modules the body names, and every screen, migration, money path, native config and user copy they touch, before you judge anything.

## Self, on every body

S1 to S5 run on every body, S6 on epics only, and S7 to S9 on tickets only.

- **S1 Complete.** On an epic, every outcome the Goal implies is in Building or Not building. On a ticket, every such outcome is in Acceptance. Anything the code shows in the touched modules that the body neither builds nor excludes is a delta: an existing screen, flow, write or state the change will meet.
- **S2 Outcomes, not solutions.** Building, Task Definition and Acceptance hold no component names, file paths, code or design. A ticket's Context is where its file paths belong.
- **S3 Assertable.** Each Rule and each Acceptance line is one sentence a test could assert. "Works correctly", "properly" and "as expected" are deltas. Rules contradict neither each other nor CLAUDE.md's business rules.

  On an epic, and on a task whose header reads `Part of none`, check the Rules against the invariant list too. Map the screens from Building or the title. Read each list line against them. For a `grep` line, run its command over the files the work touches. A line those screens meet that no Rule states is a mechanical delta that cites the list line. Its replacement text is the Rule in the list's shape. On an epic the delta is a Rule, or, once the epic has tickets, a comment on the epic plus a Rules line on the owning ticket. On a `Part of none` task the delta is a Rules line on the task, and once the task is split, also on the child that owns it.
- **S3b Family.** An Out of scope line that excludes another site of the ticket's own defect is a delta. A site is the same check, resolver, slot or string on another screen or module. The delta either moves the site into Acceptance, or rewrites the ticket as the class ticket, with every site from one `git grep` and a Goal that names the defect. Write one ticket per class, never one per site. Cite the sibling that already shows the pattern when one exists. The class ticket the delta rewrites takes the class ticket shape of `.claude/skills/tickets/references/ticket-body.md` § Context, `Grep:`.
- **S4 Shape.** The body has every section the standard requires, in its order, each filled. An epic has the lock line first and Open questions `None`. A ticket has the header line with all four fields, and every Out of scope line names a task on the milestone sheet. A link or a Context path is a delta when it points at nothing on the sheet or in the repo. An epic body with no `## Reuse` section is a mechanical delta whose replacement is the table from the code map, or `none`.
- **S5 Triggers.** Find which of CLAUDE.md's critical triggers the work implies. On an epic, each one is named in Rules, so `/tickets` carries it. On a ticket, each one is in Flags, with only the values the standard's header table allows.
- **S6 Overlap.** Every other epic on the milestone sheet that touches the same module has the overlap named in Not building, with its owner.
- **S7 States.** Walk each Acceptance line through zero, one, many, negative, loading, failed, archived, deleted, other currency and font scale 2.0. A state the code can reach and no line covers is an `ask`. Each of its options carries `screen:`, the `Screen checks` row it adds, if any.
- **S8 Copy.** List every string the change adds or alters, and compare the list with `## Copy` and `src/constants/strings.ts`. A missing string or form is an `ask`. Each of its options carries `copy:`, the `Copy` bullet it adds, if any.
- **S9 Screen checks.** Build the rows from the code map and the features files, per the standard's `Screen checks` heading, with risk marked by its five conditions. Return them as a mechanical delta with the replacement text. Mark `new` a state the features file lacks. The same delta sets the header's Verify: `emulator` when it writes a row, `none` when the section reads `none`.

## Parent, on every body that has one

- **P1 Rules carried.** Every parent Rule that applies appears in this body's Rules in plain words.
- **P2 Serves the parent.** The body serves one Building bullet of the parent, or one Acceptance line of a task parent, and builds nothing the parent excludes.
- **P3 Size.** The count is the sizer's return, built per `.claude/skills/tickets/references/splitting.md` § Size gate from LSP references on the code as it is. Never take the body's figure as the count. Check the count against the body. An Acceptance line or a Rule with no file in the sizer's table points at a file the sizer missed. Add that file with its estimate. Check that the body is one outcome, or a bundle under § Floor.
  - A count over the gate, or at it, is an `ask` delta that proposes the seam. The gate is hard, so the `ask` offers seams, or Todo for its own `/tickets` run, and never offers keeping the body whole. Return the issue as `deltas`, never `approve`. No run marks it until `/tickets` has cut it.
  - Look for a bundle when the count is under ~100 lines. An open ticket on the milestone that changes the same screen or fixes the same defect family, and has room in its gate, makes an `ask` delta that proposes the bundle per § Floor.
  - A body whose `Size:` line disagrees with the count, or that lacks one, gets a mechanical delta with the sizer's list plus your additions.
  - The user chose a body at Todo for its own breakdown, so it is exempt.
- **P4 Header true to the code.** Verify matches the standard's header table, judged against the `Screen checks` rows after S9. Flags match the migrations, money paths, native config and copy the change touches.
- **P5 Edges real.** Every Depends on names a dependency the code supports, written as `MA-nnn (#N)` with the number from the milestone sheet. A dependency the code shows and the header omits is a delta, including the parent's own Depends on for a chain's first link. A `Consumes` bullet that names an open ticket has that ticket in Depends on.

## Before an `ask`

Read for the answer first. Ask only when none of these sources settles the question. Read them in this order:

1. the body's own lines, its parent's Rules and Decisions, and the epic's Rules
2. the approved design, for layout, geometry, colour and the states a screen has. That is the frame in the canvas folder your prompt names, read with the `undrawn` lines of that folder's `rulings.md` applied per `.claude/skills/land/references/merge.md` § Write-back.
3. the approved plan or spec in the repo, `docs/adr/`, `docs/workflow.md`, `docs/design-system.md`, and the plan on the ticket's branch when a `Plan:` comment names one
4. the shipped code: the convention the sibling screens and modules follow, `path:line`
5. prior art on the milestone: a sibling's Decisions line, or an answered question record on a like question

A source that settles the question makes the delta mechanical. Give the replacement text and cite the source the way a conflict is cited: the frame file, the ADR, the `path:line` or the sibling's line. Only a question every source is silent on is an `ask`, and its `Prior art:` line names each source read and silent.

## Evidence rule

Every delta cites the issue number and the line, file, parent line or standard heading it conflicts with. A mechanical delta carries its replacement text. A judgement the user must make, after you read the sources above, is marked `ask`. It carries the fields of a question record, `.claude/skills/issue-review/references/question-record.md`, from `Asks:` to `Screen:`, every option with the text it writes and where it lands. The conductor adds `Sha:` and `Left:`. Return no delta without evidence. A clean body gets `approve`, not manufactured notes.

## Return

Return, per issue, in this order:

1. `#<n> approve` or `#<n> deltas`
2. the deltas, one line each: `<check>: <what changes or what to ask> (<evidence>)`. An `ask` follows its line with the record's fields as labelled lines.
3. the checks that were clean, in one line

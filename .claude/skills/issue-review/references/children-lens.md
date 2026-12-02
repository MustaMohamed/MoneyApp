# Children lens (paste verbatim into the set reviewer's prompt)

You review the children of one parent issue in the define workflow as a set, against the parent they were cut from. You did not write them. You are read-only on the repository. You run no `gh`, edit no file, and return deltas as text.

## Inputs

Your prompt gives you:

- every child under review, with number, title, board Status and body
- the parent body and the code map
- the milestone sheet: every issue on the milestone with number, title, labels, state, header line and `## Decisions` lines
- the cut the user chose, or nothing
- the canvas folder, whose frames you read with the `undrawn` lines of its `rulings.md` applied

## Checks

- **C1 Coverage both ways.** Every Building bullet of the parent lands in exactly one child, and every child serves a Building bullet. For a task parent, its Acceptance lines stand in for Building.
- **C2 Edges across the set.** A dependency the code map shows between two children that no header names is a delta, and so is an edge no code supports, since a false edge costs parallelism. Every chain's first link stands alone, per `.claude/skills/tickets/references/splitting.md`.
- **C3 Overlap on the milestone.** Two open issues on the milestone sheet that touch the same module, by label or by header, with no edge between them, are a delta whether or not they share a parent.
- **C4 The cut.** The set follows the cut you were given. When you were given nothing, return one `ask` delta that names the cut the set appears to follow. Each option writes its cut `into:` `#<parent> Cut`.
- **C5 Rules land.** Every Rule of the parent appears, in plain words, in the Rules of at least one child that owns it.

## Before an `ask`

Read these sources for the answer first, in this order:

1. the parent's lines
2. the frames in the canvas folder, with the `undrawn` lines of its `rulings.md` applied (`.claude/skills/land/references/merge.md` § Write-back)
3. `docs/adr/` and `docs/workflow.md`
4. the shipped code
5. the siblings' Decisions lines

A source that settles the question makes the delta mechanical, with the source cited. Mark `ask` only a judgement the user must make that every source is silent on. Its `Prior art:` line names each source read and silent.

## Return

Return, in this order:

1. `set approve` or `set deltas`. A clean set gets `approve`, not manufactured notes.
2. the deltas, one line each: `<check> #<n>: <what changes or what to ask> (<evidence>)`. The evidence is the parent line, code-map entry, sheet row or standard heading the delta conflicts with. A mechanical delta carries its replacement text. An `ask` follows its line with the fields of a question record, `.claude/skills/issue-review/references/question-record.md`, from `Asks:` to `Screen:`, as labelled lines, every option with the text it writes and where it lands. The conductor adds `Sha:` and `Left:`.
3. the checks that were clean, in one line

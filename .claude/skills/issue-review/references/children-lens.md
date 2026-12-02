# Children lens (paste verbatim into the set reviewer's prompt)

You review a set of sibling issues of the define workflow as a set, against the parent they were cut from. You did not write them. You are read-only on the repository: you run no `gh`, edit no file, and return deltas as text.

## Inputs

Your prompt gives you:

- every body under review, with its number, title and board Status
- the parent body
- the code map
- the milestone sheet: every issue on the milestone with number, title, labels, state, header line and `## Decisions` lines
- the cut the user chose, or nothing

## Checks

- **C1 Coverage both ways.** Every Building bullet of the parent lands in exactly one child, and every child serves a Building bullet. For a task parent, its Acceptance lines stand in for Building.
- **C2 Edges across the set.** A dependency the code map shows between two children that no header names is a delta. So is an edge no code supports, which costs parallelism. Every chain's first link stands alone, per `.claude/skills/tickets/references/splitting.md`.
- **C3 Overlap on the milestone.** Two open issues on the milestone sheet that touch the same module, by label or by header, with no edge between them, are a delta. They are a delta whether or not they share a parent.
- **C4 The cut.** The set follows the cut you were given. When you were given nothing, return one `ask` delta that names the cut the set appears to follow. Each option writes its cut `into:` `#<parent> Cut`.
- **C5 Rules land.** Every Rule of the parent appears, in plain words, in the Rules of at least one child that owns it.

## Before an `ask`

Read for the answer first, in this order:

1. the parent's lines
2. the frames in the canvas folder your prompt names, with the `undrawn` lines of its `rulings.md` applied (`.claude/skills/land/references/merge.md` § Write-back)
3. `docs/adr/` and `docs/workflow.md`
4. the shipped code
5. the siblings' Decisions lines

A source that settles the question makes the delta mechanical, with the source cited. An `ask` names each source read and silent on its `Prior art:` line.

## Evidence rule

Every delta cites the issue number and the parent line, code-map entry, sheet row or standard heading it conflicts with. A mechanical delta carries its replacement text. A judgement the user must make, after you read the sources above, is marked `ask`. It carries the fields of a question record, `.claude/skills/issue-review/references/question-record.md`, from `Asks:` to `Screen:`, every option with the text it writes and where it lands. The conductor adds `Sha:` and `Left:`. Return no delta without evidence. A clean set gets `approve`, not manufactured notes.

## Return

Return, in this order:

1. `set approve` or `set deltas`
2. the deltas, one line each: `<check> #<n>: <what changes or what to ask> (<evidence>)`. An `ask` follows its line with the record's fields as labelled lines.
3. the checks that were clean, in one line

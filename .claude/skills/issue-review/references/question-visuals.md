# Visuals for questions to the user

Check every question the main session puts to the user against the table below before you send it, in any session. CLAUDE.md requires the check, and every asking step of `/issue-review`, `/boundaries`, `/tickets`, `/prep` and `/queue` cites this file. A subagent returns its question as text and draws nothing. The session that asks the user makes the visual. Send a question on a yes row with its visual in the same message, so the user never has to ask for it. Send any other question as text, and make no file. Four sessions show the cost of skipping it. On MA-098, MA-110 and twice on MA-111, the user asked for visuals or answered "No preference" to text-only options. Once the file came, the user answered each question in one letter.

## When a question needs one

Read the rows top to bottom. The first row that matches decides.

| The question | Visual | What it draws |
|---|---|---|
| A gate confirming text the user has just read: `Lock this scope?`, `Create these N tickets?` (stop 1 drew the split), the merge | no | nothing |
| Options that differ in what a screen shows: a layout, a state, a ring, a colour, a size, a tile, a label that truncates | yes | the screen under each option |
| Options that differ in how the app behaves over time: loading, a tap, a drag, Save, navigation, a preselect | yes, a GIF | each panel playing the same gesture or wait, the result where they part outlined, per § The GIF |
| Options that differ in a figure on screen across cases: a money rule, rounding, a sign | yes | the row or card under each option in a normal case and in the edge case (overspent month, negative, zero) |
| Options that differ in a structure: a ticket split (`Which split?`), a seam among two or more (`Which seam?`, one column per seam), dependency order, which ticket owns what, a table's columns, what a delete cascades to | yes | boxes and arrows under each option, with ~lines on each box |
| Options that differ only in words: a copy string, a name | no | the strings side by side in the message |
| A fact the user holds | no | nothing |
| Anything else | no | nothing |

When the user asks for a visual on a no row, make one.

## The file

- Make one file per question message, in the session scratchpad. It is an HTML page named `<id>-<topic>.html`, or on the over-time row a GIF named `<id>-<topic>.gif`. `<id>` is the MA id, or `issue-<n>` for an issue without one, or `session` outside any issue. `<topic>` names the question, so no two questions share a file. A message that asks several questions at once, as `/prep`'s gap list does, gets one file with one numbered section per question on a yes row.
- Put a `Today` column first: what the app, the ticket or the board shows now. Then add one column per option, on the same data, labelled `A (recommended)`, `B`, `C` in the order the message asks them. An option that keeps today's shape takes the Today column's place, labelled `A (recommended) · today's shape`. A gate on one proposal draws today's shape and the proposal, labelled `Today` and `Proposed`. On MA-139 the options went out with no Today column, and the user asked for the current behaviour beside them.
- Set the columns side by side at desktop width, and stack them one under another below 700 px (`display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr))`). Each keeps its label on top.
- Draw everything the columns share identically, and give each part that differs a dashed outline in one highlight colour. Two mockups that differ only in fill colour read as identical at a glance (MA-098).
- Draw the state where the options diverge most: the edge month, the error after Save, the accounts still loading at mount, the drag in progress. Add the resting state beside it when that is what the user sees most.
- Under each drawing, put a table with one row per differing part, a Today column and one column per option. Where the options differ in cost, add a cost row, such as lines, a canvas frame to add or a rule to change.
- For a question about a designed screen, take its colours, sizes and copy from the frame in `~/.ship/MoneyApp/canvas/`. Apply the `undrawn` lines of `~/.ship/MoneyApp/canvas/rulings.md` to the frame first, per `.claude/skills/land/references/merge.md` § Write-back. For any other question, put one line under the title that says the colours and names are placeholders.
- Build an HTML page from inline CSS and SVG only, with no external requests.

## The GIF

Options that differ over time are an animation, not frames side by side. On MA-139 the frames went out as an HTML page, and the user asked for a GIF of the current behaviour and the options.

- Draw it with Pillow from `python3`, in the scratchpad. It is a drawing, not an emulator recording, since the options are not built, and the message says so.
- Make it about 720 px wide. Stack the panels one under another, `Today` first and then each option, each with its label on top, so the GIF reads on a phone.
- Play one scene per case where the options could part, and name the case in a caption above the panels. A scene shows the screen at rest, the gesture or the wait, then the result held about 3 seconds. Every panel plays the same gesture on the same data.
- In a scene where the options part, give each option's result the dashed outline.
- End on the part table, one row per case and one column per panel, held about 6 seconds. The GIF loops.
- The colour, copy and placeholder rules of § The file apply, with the placeholder line as a caption.

The file serves only the question. It goes under no issue's Links and settles no design ticket's frames. `/boundaries` step 6 still decides when a mockup is its own ticket.

## Sending

Send the file with `SendUserFile`, `display: "render"`, in the same message as the question, before its text. Use `status: "proactive"`, since the user did not ask for the file and may be answering from their phone. Use `"normal"` only when the user's last message asked for the visual. The caption names the question and what the dashed outline marks. The message text carries the question, the options with the recommendation first, and the part table.

In a session with no `SendUserFile`, such as a terminal `claude`, run `open <absolute path>` to show the file in the browser. For a GIF, run `open -a Safari <absolute path>`, because Preview shows a GIF as still frames. Print the absolute path as the first line of the question message.

Never use the inline widget, which does not reach the user's other device (MA-110). Never use an Artifact, because the file lasts only as long as the question.

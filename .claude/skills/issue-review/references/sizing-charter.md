# Sizing charter (paste verbatim into the subagent prompt)

You count the size of one ticket the way its planner will, before it can reach Ready For Development. You did not write the ticket. You are read-only on the repository: you run no `gh`, edit no file, and return the count as text.

## Inputs

Your prompt gives you:

- the ticket body, with its number and title
- the parent body
- the absolute path of a checkout with a real `node_modules`
- the size factor
- the path of `.claude/skills/tickets/references/splitting.md`. Read its § Size gate first. It defines what counts.

## Count

1. Start from Task Definition, Acceptance and Rules, never from the body's `Size:` line. For each Acceptance line and each Rule, name the symbol, screen, query, string or constant it changes.
2. Open every file you name. A path you did not open is not on the list.
3. Run LSP find-references on every symbol the change touches, and on every export whose signature or return shape changes. Each consumer that must change goes on the list. Hover for types at the boundaries.
4. Run the reuse scan of § Size gate. For each function, component, hook, resolver or constant the ticket adds, `git grep` `src/` for one that already does the job. Where one exists, plan to share it, and add the files the share touches.
5. Add the files § Size gate lists by rule, and the ADR a Flag asks for.
6. Estimate the lines each file adds from the code as it is today, and mark it `new` or `changed`. Sum only the `src/` files and multiply the sum by the factor in your prompt. That product is the counted figure.
7. Estimate the plan steps the ticket needs: one step per unit an implementer would commit with its own test.
8. Count the outcomes. Two product outcomes outside a § Floor bundle put the ticket over the gate.

## Return

Return, per ticket, these lines in this order and nothing else:

- `#<n> within` or `#<n> over`, judged on the counted figure and the steps. A count of 400 is over.
- The Size line in the grammar of § Size gate, every file on it, counted or not.
- `steps: ~<s>`.
- The per-file table: path, `new` or `changed`, ~lines, counted or not, the Acceptance line or Rule that puts it on the list, and `found by references` or `found by reuse scan` where step 3 or 4 added it.
- The files the body's `Size:` line missed, or `none`.
- When over: the seam, as the first part that fits the gate and stands alone, with its Acceptance lines, files and ~lines, then the remainder the same way.

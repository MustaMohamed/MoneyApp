# ADR: the define-and-deliver flow rewrite

- **Date:** 2026-12-02
- **Status:** accepted
- **Decided by:** the user, in the `/queue asks` session of 2026-12-02, one question at a time.
- **Applies to:** `.claude/skills/{issue-review,tickets,prep,land,queue}/`, `docs/workflow.md`,
  `docs/workflow-graph.html`, `CLAUDE.md`, `scripts/board_next.mjs` and its test,
  `scripts/board.sh` (`promote`), `.claude/skills/land/scripts/pr_size.mjs`.

## Why

Three costs of the current flow:

- Small tickets each pay a full review battery. 91 of 247 sized tickets are under 100 lines and 45
  more are at 100 to 199; `splitting.md` § Floor bundles only a ticket under 100 lines with a
  same-screen sibling.
- The size estimate uses a flat 1.25 that fits half the PRs. Over the last 40 merged PRs with a
  plan, 18 merged within ±15% of the plan's `expected diff`, 10 ran past 1.4×, and 8 merged over
  400 while 1.25 flagged 3 plans.
- Every PR waits on the user's merge, including the 58 of the last 59 closed tickets that carry no
  `data-loss migration`, `native change` or `secure store` Flag.

## Where the estimate misses

Over 38 merged PRs (#905 left out: it carried two other tickets' work), the plans said 8,917
lines outside tests:

- the files the plan named delivered 9,347, a median of 1.05× per PR (middle half 0.96 to 1.17);
- files the plan never named delivered 1,635: 919 written by the implementer (hooks, stores,
  shared components, consumers of a changed type) and 716 added during review (a helper shared,
  one resolver in place of two, a row extracted).

The per-file estimate is sound. The file list is what misses.

## Decisions

### 1. The size gate counts app code only

The ~400-line gate counts changed lines under `src/`, tests excluded as today. Markdown anywhere,
`scripts/`, `.claude/` (skills, skill scripts, emulator feature files), `docs/` and `.github/`
count nothing. The 8-step plan limit binds every ticket, app or not. The gate stays hard for what
it counts: no ruling lifts it.

### 2. The estimate finds its files before it counts

`/prep`'s planner, before it estimates:

1. **Reuse scan.** For each new function, component or resolver the plan adds, search for an
   existing one doing the same job; where one exists, the plan shares it and lists the files the
   share touches.
2. **Compiler pass.** In the `/prep` worktree, change only the types and signatures the plan
   touches, run `npx tsc --noEmit`, list every file that fails, then discard those edits. Each
   failing file is on the list.
3. **Per-file table.** The plan header carries one row per file outside tests: path, `new` or
   `changed`, ~lines, and the step or Rule that puts it there. `expected diff` is the table's sum.

`/issue-review`'s sizer runs the reuse scan and LSP find-references as today, and writes each
file's ~lines and `new` or `changed` on the `Size:` line; it runs no compiler pass (my call: the sizer is
read-only in the primary checkout and runs one per leaf in parallel).

The count held against 400 is `Σ per-file ~lines under src/ × factor`. The factor starts at 1.10:
named files ran 1.05×, and the rest covers what the scan and the pass will not catch (my call).

### 3. A merge ledger sets the factor

After each merge, the post-merge list runs a ledger script that reads the plan from its `Plan:`
comment's blob URL and the PR's files, and appends one row per file to
`~/.ship/MoneyApp/queue/estimates.jsonl`: ticket, path, `new` or `changed`, the sizer's ~lines,
the plan's ~lines, the lines at PR open, the lines merged. A file with no plan row is recorded as
a miss. Once 20 tickets are in the
ledger, the factor is the median of merged ÷ planned per ticket over the last 30, read by `/prep`
step 7 and the sizer from the script, never typed. The merge summary's item 4 shows each missed
file.

### 4. Combining tickets

Replaces `splitting.md` § Floor. A small ticket, a guest, folds into another ticket, its host,
when:

- the guest counts under ~150 lines (decision 2); two tickets of 150 or more never combine;
- the bundle's count is at or under 400 and its plan steps at or under 8; a host takes more than
  one guest while both hold;
- no ticket gains a wait: the bundle's Depends on is the union of both, so the two share their open
  depends-on, or one depends on the other;
- the host has no plan yet (Defined or Ready For Development, no lease).

The sizer returns an estimated step count beside its lines, and the combine pass holds the sum to
8; `/prep` enforces the real count (my call).

Host order, related tickets first: the same screen, then the same module, then a shared component
or defect family in common, each anywhere on the milestone; only when no related host fits, any
ticket in the same epic. Each outcome keeps its own Acceptance lines under a bold
lead-in. The folded ticket closes as completed with its `Cut: folded into` comment, as § Floor does
today. Combining is a mechanical delta at `/issue-review`, reported in its reply, never an `ask`
(my call: the rule is decided).

### 5. Review the whole epic before any ticket is pulled

No leaf of an epic moves to Ready For Development while any open leaf of that epic lacks a
`Reviewed` date. An open question record, a child at Todo for its own breakdown, or a leaf counted
over the gate and back at `/tickets` holds every sibling. `/issue-review <epic>` sizes every leaf,
runs the combine pass over the set, then marks; `promote` then moves leaves in Depends on order as
today. A leaf added later (a `/prep` trim remainder, a ticket `/land` opens) pauses promotion in
its epic until it is reviewed. "Epic" is the leaf's top ancestor under the milestone. An unreviewed
leaf that waits on a sibling, through Depends on or a `Blocked on #m` comment, holds no sibling on
that chain, so the two never deadlock; `board_next.mjs` names the hold and the leaf causing it
(my call).

### 6. Blind walk before the merge

On a `Verify emulator` ticket, after the last re-check, one fresh agent walks the PR's final head
on the emulator. It gets the ticket's Acceptance and `Screen checks` rows, the design frames with
the `rulings.md` `undrawn` lines applied, and the features files whole as they read at the PR
head: `Reach it`, the States table's `Force` column and the seeding and forcing sections are
recipes for reaching a state, not claims about it (my call). It never gets the plan, the diff, the
findings or any earlier screenshot. It walks every `Screen checks` row, shoots each, and returns
`pass`, `fail` or `unwalked` per row. Its shots are the ones the merge summary shows. The render
lens stays in the battery.

A row the walker could not reach is `unwalked`, not `fail`: it sends the ticket to Awaiting Human
and starts no fix cycle. The conductor never marks a row passed; a fail it judges a walker error
gets one re-walk by a fresh walker, and a second fail enters the fix loop (my call).

On a ticket that changes `src/` but no screen, a fresh agent gets the Acceptance lines and the
PR's test files and CI result, and maps each Acceptance line to a passing test; an unmapped line
fails (my call).

A ticket that changes nothing under `src/` (skills, docs, scripts, rules) gets no blind check and
always stops at Awaiting Human: it changes the automation every later ticket runs on.

A fail goes back through the fix loop and the blind walk runs again at the new head. At the fix
loop's cap the ticket stops at Awaiting Human (my call).

### 7. Auto-merge

`/land`, typed or unattended, squash-merges the PR itself (`gh pr merge --squash`) when all hold:

- CI green on a head that contains the current `origin/main`, re-read at the merge. When `main`
  has moved, `/land` rebases and pushes with `--force-with-lease` (its standing request) and waits
  for CI again; a clean rebase does not repeat the blind walk, since CI is the integration check
  (my call);
- no finding `not fixed`;
- the blind check passed at that head;
- no open question record on the ticket;
- the PR changes at least one file under `src/`;
- the header Flags name none of `data-loss migration`, `native change`, `secure store`.

It never admin-merges and never merges red or pending CI. Any other case stops at Awaiting Human
with the failing condition named. The merge summary is still written, its screenshots still sent,
and the post-merge list runs from the same session. "Smallest change" decisions and decisions the
ticket did not state go in the PR body and do not hold the merge (my call). Device QA when an epic
or module closes stays with the user.

## Delivery

Four docs PRs on `docs/<slug>` branches, in order, each merged by the user. Each PR also edits
the `CLAUDE.md`, `workflow.md` and `workflow-graph.html` lines it makes wrong, so no doc
contradicts a skill between PRs (my call). Every skill file or section a PR writes or rewrites
goes through `anthropic-skills:skill-creator`, then `pstack:unslop`, then pstack
`technical-writing`, and comes out focused and simple.

1. **Size gate and estimates:** decisions 1 to 3. `splitting.md`, the sizing, planner and
   reviewer charters, `/prep` step 7, `pr_size.mjs` counting `src/` only, the ledger script and
   its post-merge line.
2. **`/issue-review` rewrite and combining:** decisions 4 and 5. The skill text is rewritten and
   cut, not patched; `tickets` § Floor is replaced; `promote` and `board_next.mjs` hold an epic.
3. **Blind walk, report-only:** decision 6. The blind check runs once at the head the summary
   presents and its first verdict goes in the merge summary; no fix cycle starts from it, and the
   user still merges.
4. **Auto-merge on:** decision 7 and the blind check's fix-loop wiring, once its first verdict has
   matched the user's merge on 5 consecutive `Verify emulator` tickets and on 5 consecutive tickets
   without a screen, counted apart (pass and merged without a change asked, or fail and a change
   asked) (my call). `CLAUDE.md` (one human gate), `/queue` rules, `/land` hard rules and
   `merge.md`.

## Not changing

`/epic`, `/boundaries`, the invariant list, CI, Device QA, the question record format and
`/queue asks`, the render lens, the deep-mode triggers.

## Anti-goals

- A merge on red, pending or admin-forced CI.
- A bundle that makes a ready ticket wait.
- An estimate step that costs more than the overruns it prevents: the compiler pass edits types
  only and is discarded.

## Left to the builder

The per-file table's exact format, the ledger row schema and script name, the blind-walk charter
text and its agent type, where the combine pass sits among `/issue-review`'s steps, how the
5-ticket agreement count is recorded, and the `board_next.mjs` test cases.

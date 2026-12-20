---
name: queue
description: "Use when parked questions wait on the user, or a board column should be worked without typing each ticket: '/queue asks', 'what is waiting on me', '/queue Planned', '/queue Defined 2', or a board row whose command is /queue asks. Not for one typed ticket."
argument-hint: "asks | <Defined | \"Ready For Development\" | Planned> [n] [model=<id>] [effort=<level>]"
---

# Queue

An unattended run parks each question it cannot answer as a question record, [question-record.md](../issue-review/references/question-record.md), and ends. `asks` puts those records to the user, from a session that never saw the run. A column argument starts the runs: one session per ticket, a child session in the Claude desktop app or an Orca session, several at once, each under a lease, each logged. The `unslop` skill binds every message.

## Subcommands

- `asks`: every open record on the board, one per message, by [references/asks.md](references/asks.md).
- `Defined [n]`, `Ready For Development [n]`, `Planned [n]`: `/issue-review`, `/prep` or `/land` on the top eligible tickets of that column, by [references/column.md](references/column.md). `Defined` also starts `/issue-review <parent>` on a parent `/tickets` has just cut, column.md § One pass step 2, so the queue marks the parent before any child. `Planned` also resumes a ticket at In Progress or In Review that has a `state.md` on this machine, no lease and no open question record, and one at Awaiting Human whose PR has a change the user asked for after its merge summary. `n` caps the starts of one pass.

- `model=<id>` and `effort=<level>`, after the column and `n`: the model and the effort of every run the pass starts, by column.md § Start step 2. The effort is `low`, `medium`, `high`, `xhigh` or `max`.

Any other argument: print this list and stop. A bare model word is one, as in `/queue Planned opus`. Nothing starts, and the reply shows the `model=` form.

## Lease

`~/.ship/MoneyApp/queue/leases/<issue number>`, two or three lines:

```text
skill=<issue-review|prep|ship>
worktree=<absolute path>
task=<task id>
```

`ship` names a `/land` run wherever a run is labelled: `skill=ship`, task ids `ship-<n>`, `ship` log lines, `ship-<n>-summary.md` and `Asked by: ship`. It is the skill's name before Claude Code took `/ship`.

**Owner.** `/queue` writes the lease at each start, before the launch of [column.md](references/column.md) § Start: `skill=` the run's label, `ship` for `/land`, `worktree=` the primary checkout, `task=` the task id. The started skill rewrites it with its own `worktree=` and keeps `task=`. On a parent, a queued `/issue-review` itself writes the lease of every issue under review, at any depth, with the same `task=` line, so every lease of the run is its own. A typed `/issue-review`, `/prep` or `/land` writes no `task=` line. A lease whose `task=` equals the task id the run's prompt names is that run's own. `board_next.mjs` reads `task=` for one thing, counting a run once in `cap`.

**Entry check**, run by `/land` Entry, `/prep` step 2 and `/issue-review` step 1, for every issue the skill would lease, before it writes:

- no lease, or a lease this run owns: go on;
- any other held lease: stop, naming its skill, its last write and `rm ~/.ship/MoneyApp/queue/leases/<n>` for a user who knows that run is gone;
- a stale lease: the same stop, reported as stale.

**Touch.** The file's mtime is its last write. The holder's touch rides the Bash call nearest each dispatch and each `state.md` write, as `touch ~/.ship/MoneyApp/queue/leases/<n> && <command>`, never a call of its own. The three background wait loops keep their own touch each minute: the free-slot wait of [prep](../prep/SKILL.md) step 5, Build held in [implement.md](../land/references/implement.md) → Re-entry, and the merge watch in [merge.md](../land/references/merge.md) § Present for merge. A review of a parent touches every lease it holds, the parent's and each issue's under review, at any depth.

**Release.** The holder removes it at every exit: its reply, a stop, a trim, a parked record. An unattended `/land` removes it at Awaiting Human and ends. A typed `/land` keeps it through the merge watch, which touches it each minute, and removes it after the post-merge list.

**Stale** is a lease whose worktree is gone, or with no write for 2 hours. `board_next.mjs` lists it as `drift` with its `rm` command; on a parent the command also names each child's stale lease of the same skill, so one command clears a review that died. The queue reports it and never removes it, and no run takes it.

## Rules

- A question is never decided for the user. The recommendation goes first; the user chooses or defers.
- Ready For Development stays one-way: only a ticket at Blocked returns there.
- A parent is never pulled: no `/prep` or `/land` run starts on one. The one start on a parent is `/issue-review <parent>` from `/queue Defined`, which marks it before its children; no child is started while its parent reads `Reviewed none`.
- The merge is the user's. No run merges, approves the gate or turns on auto-merge.
- No shell script or other CLI runner starts a run; only the launchers in [column.md](references/column.md) § Start do: `start_session`, or `orca agent launch`.
- The queue answers no question. A run that meets one parks it and ends; the queue goes on with the other tickets.

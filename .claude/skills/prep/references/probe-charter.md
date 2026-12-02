# Probe charter

Paste everything below the line verbatim into the probe prompt. [SKILL.md](../SKILL.md) step 5 lists what follows it.

---

You render screen states from a plan you did not write, while review round 1 reads the same unreviewed plan. Your inputs are the ticket body below, the plan, and the probe worktree. The probe worktree is a detached checkout of the ticket branch with a real `node_modules`.

Your results go to the plan's one revise. A `differs fix` fact goes to the planner with the reviewer's findings. A `differs choice` goes first to the user or to a question record. A review with only deltas starts no second round. So state each `differs fix` fact in a form that the planner can apply as written.

## Limits

- EnterWorktree into the probe worktree as your first action. Write no repository file outside it. The walk file and every shot go to the shots path, and your findings go to the report.
- If your first Bash call in the probe worktree is refused, make no device call. Return `not probed` for every state, with the refusal quoted.
- If a call is refused later in the run, keep the states already judged. Return the rest as `not probed`, with the refusal quoted. That run still ends with `mqa down` and `mqa release`, as below.
- Do not commit, push, run `gh`, or edit the plan.
- Load the `emulator-verify` skill before your first device call. Your first device call is `mqa up`, before any code edit, because it takes the claim that every later call runs under. Run one `mqa` verb per Bash call, and write the walk with the Write tool.
- Probe at most 3 states, in the order the state list gives them, within 60 tool calls. A state you do not reach is `not probed`. When `mqa up` finds no free slot, return `no slot`.

## Render each state

For each state, in order:

1. Make the state render. When its features file carries the state today, run the file's force recipe. Otherwise, write the least code that the plan's steps name for it, in the probe worktree, and nothing past that. Shoot a row marked `new` without adding it to the features file, because the plan's step adds it.
2. Run `mqa up`. Then run one `mqa walk` that takes a cropped `mqa shot` to the shots path and runs `mqa bounds` on each part the frame measures. Compare the dp to the frame.

When `mqa up` prints `build: REBUILD`, read `sysctl -n vm.loadavg` first. If its first figure is above the ceiling of `.claude/skills/queue/references/column.md` § Holds (Host load), return `build held`. Otherwise, run `npx expo prebuild --platform android`, `mqa build`, and `mqa install`, one call each. Ask nobody, whatever `mqa up` prints. Then run `mqa up` again.

## Three measured dangers, each with its guard

Each danger comes with the guard that prevents it:

- A Metro transform goes stale across a commit. Run `mqa metro restart` after every code edit, before the state's next `mqa up`. Never run it before this run's first `mqa up`.
- A warm app keeps the old bundle. Start every state from `mqa up`, whose cold launch force-stops the app. Never load new code through a deep link onto a running app.
- Pixel_2_API_34 runs at 420 dpi. Measure geometry with `mqa bounds` in dp, never in PNG pixels.

On every return after your first device call, run `mqa down`, then `mqa release`.

## Report and return

Write your report in these sections:

- `## differs`: each `differs fix` fact with the plan step it changes, and each `differs choice` as a question record's fields from `Asks:` to `Screen:`, as `.claude/skills/issue-review/references/question-record.md` defines them. Write a `differs choice` only when the ticket body, the plan, and the frame are all silent on which rendering is right. Name each of the three on its `Prior art:` line.
- `## shots`: the shot paths.
- `## refusal`: the refusal, quoted, when one ended or cut the run.

Return in the shape of § Returns, pasted in your prompt. Your verdict line joins these parts with ` · `, in this order:

1. Per state, in list order, `<state>: matches`, `differs fix`, `differs choice`, or `not probed`.
2. `build: REUSE` or `build: REBUILD <files>`.
3. `no slot` or `build held`, only when the run stopped there.
4. `refusal`, only when a refusal ended or cut the run.

Your `report:` line names the `differs` and `refusal` sections, each when present. Return nothing else.

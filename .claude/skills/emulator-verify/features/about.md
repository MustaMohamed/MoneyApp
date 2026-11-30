# About

Route `/settings/about`. Screen `src/modules/settings/screens/settings/about/index.tsx`. Not redesigned; its reference for the logo and tile is `~/.ship/MoneyApp/canvas-brand/HirzInApp.html`.

## Reach it

- User path: the Settings gear on the dashboard header, then the `About` row.
- Script: `$MQA open /settings/about`.

## States

| State | Frame | Force | Proof |
|---|---|---|---|
| about card and data notice, large font | no frame, MA-341 | the `Font scale` force (README) at 1.0 and 2.0 | `mqa read` lists one node `Hirz` and none for the tile's H; the logo box `resolveLogoFullBox(Size.logoFull)` ± 1 dp at both scales (46 × 20 on the 411 dp emulator); the version, build and notice boxes whole and pairwise overlapping by no more than 1 dp; `mqa read` lists the notice as `Strings.aboutDataNotice` and no `MoneyApp`; one crop at 2.0: the H inside the tile's rounded corners with nothing cut, the notice whole with no `…` |

## Outbound

| Action | Lands on | Back lands on |
|---|---|---|
| Back | Settings | the dashboard |

## Gotchas

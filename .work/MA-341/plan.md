# MA-341 — In-app Hirz logo
base: b53cdbeb67519d8d3cfcebde27d278509489ea37 · verify: emulator · flags: user copy · expected diff: ~218 lines

## Steps
### 1. Brand colours and logo sizes exist as tokens, and every logo ink clears 3:1 on its fill
- File: `src/constants/theme_tokens.ts` (new `BrandTokens`), `src/constants/theme.ts` (`Size`, beside `logoMark` at `:207`)
- Change: add `export const BrandTokens = { cream: '#F0EBE3', gold: '#E0B968', tile: '#1B2B4B' } as const;`, each non-null and required. Its own literals, not aliases of `CoreTokens.text1` or `GoldTokens[400]`, so a text-colour change never recolours the logo. No light-theme entries: the app is dark-only (ticket Rules, Colours). Add to `Size`: `logoFullCompact: ms(19)` (onboarding), `logoFull: ms(22)` (dashboard and About), `aboutLogoTile: ms(80)`, `aboutLogoMark: ms(44)`; these are the em sizes and tile sizes `build_hirz_inplace.py` sets (`logo(19)`, `logo(22)`, `sym(44)`, `.abt` 80). `ms()` scales with screen width only (`src/utils/responsive.ts:13`), so none of them moves with font scale. Keep `Size.logoMark` as the H's default height.
- Test: `first` · `__tests__/components/ui/logo_brand_contrast.test.ts`, new: with `contrastRatio` from `src/modules/accounts/constants/account_palette.ts:65`, `BrandTokens.cream` and `BrandTokens.gold` each reach at least 3 on `CoreTokens.bg` (headers), `CoreTokens.surface` (About's card) and `BrandTokens.tile` (About's tile): Invariant 6.

### 2. The logo's accessibility resolver takes a role
- File: `src/components/ui/logo_mark.a11y.ts` (`resolveLogoMarkA11y`, `:27-30`)
- Change: export `type LogoA11yRole = 'image' | 'header'`. `NamedLogoMarkA11y.container.accessibilityRole` becomes `LogoA11yRole`. Overloads, arguments in this order: `resolveLogoMarkA11y(label: string, role?: LogoA11yRole): NamedLogoMarkA11y` (label non-null and required, role optional, default `'image'`); `resolveLogoMarkA11y(): DecorativeLogoMarkA11y`; `resolveLogoMarkA11y(label?: string, role?: LogoA11yRole): LogoMarkA11y` (both optional; kept public as today's third overload at `:29`, because `logo_mark.tsx:20` passes `accessibilityLabel`, a `string | undefined`); implementation `(label?: string, role?: LogoA11yRole): LogoMarkA11y` below the three. The decorative shape is unchanged and ignores `role`. Sole consumer today is `logo_mark.tsx:20`; step 4 adds `logo_full.tsx`. Precedent for a header-role wrapper around an SVG: `src/components/ui/display_headline.geometry.ts:83`.
- Test: `first` · `__tests__/components/ui/logo_mark_a11y.test.ts`: add a case that `resolveLogoMarkA11y(Strings.logoMarkA11y, 'header')` returns `accessible: true`, role `'header'`, label `Strings.logoMarkA11y`, and graphic hidden; add the default-role case returning `'image'`. Replace the copy mirror at `:9` (`toBe('MoneyApp logo')`) with `toBe(Strings.logoMarkA11y)` and drop the `MoneyApp` comment at `:13`, per the no-copy-mirrors rule in `.claude/rules/tests.md`.

### 3. One file holds the H and i·r·z shapes and the logo's box math
- File: `src/components/ui/logo_paths.ts` (new)
- Change: exports, all non-null and required:
  - `LOGO_UNIT_EM = 0.03092` (one grid unit in em of Sora Bold, `canvas-brand/README.md` § Geometry).
  - `LOGO_MARK_VIEWBOX = { minX: 7.5, minY: 4, width: 21.57, height: 33 }` and `LOGO_MARK_PATHS`, the H's four shapes from `canvas-brand/hirz-mark.svg`: `stem` (the rect `x 8 y 5.3 w 5.2 h 23.7` as a path `d`), `arch` (`{ d: 'M10.6 24 a7.685 7.685 0 0 1 15.37 0 V29', strokeWidth: 5.2 }`, stroked, no fill), `post` and `door` (gold fills, `d` verbatim).
  - `LOGO_LETTERS = { iStem, iDot, r, z }`, four path `d` strings in the same grid, traced once from `node_modules/@expo-google-fonts/sora/700Bold/Sora_700Bold.ttf`. The trace runs outside the repo with the Homebrew HarfBuzz 15.1.0 CLI already on this machine, so it needs no `uvx` or Python package and nothing enters `package.json`: `hb-shape --output-format=text <ttf> irz` gives the shaped pen x per glyph, kerning applied (i 0, r 334, z 755); `hb-view --output-format=svg --font-size=upem --margin=0 <ttf> irz -o <scratchpad>/irz.svg` gives each glyph's outline as one `<path>` in its `<defs>`, in font units with y already down and the baseline at 0; `hb-info <ttf>` gives `Units-Per-EM: 1000`. The commands go in the PR body and the file carries one comment line naming the font file and glyphs. Mapping, from the sheet's lockup (`build_hirz_inplace.py` `logo()`): the lockup origin is x = 8 − 0.082 / U; the letters' pen starts at origin + 0.8 / U (the H's 0.8 em advance); a font unit f maps to f × (1 / U) / unitsPerEm, and a `<defs>` y maps to 29 + y × (1 / U) / unitsPerEm with no further flip. The i's path has three subpaths: the one above the x-height (y < −548, the dot) is `iDot`, the stem and its top-left spur are `iStem`. Two decimals.
  - `LOGO_FULL_VIEWBOX = { minX: 7.5, minY, width, height }`: x from 7.5 to the z's ink right edge + 0.5; y from min(5.3, the i dot's top) − 1.3 to 30.3, the H's own margins in `hirz-mark.svg`, so the ink centres in a row.
  - `resolveLogoFullBox(emSize: number): { width: number; height: number }`: `LOGO_FULL_VIEWBOX.width × LOGO_UNIT_EM × emSize` and the same for height. Takes no font scale.
  - `resolveLogoMarkWidth(height: number): number`: `height × LOGO_MARK_VIEWBOX.width / LOGO_MARK_VIEWBOX.height`.
- Test: `first` · `__tests__/components/ui/logo_paths.test.ts`, new: `resolveLogoMarkWidth(44)` is 28.8 to one decimal (the sheet's `sym(44)` width); `resolveLogoFullBox` doubles both sides when `emSize` doubles and keeps `width / height` equal to the viewBox's ratio; the full box's height at `emSize` 1 is `LOGO_FULL_VIEWBOX.height × LOGO_UNIT_EM`.

### 4. `LogoMark` draws the H, and a new `LogoFull` draws the full logo from the same data
- File: `src/components/ui/logo_mark.tsx` (`LogoMark`), `src/components/ui/logo_full.tsx` (new `LogoFull`)
- Change: `logo_mark.tsx` drops the three rects, chevron and circle and exports `LogoMarkShapes()`, an `<G>` of the four `LOGO_MARK_PATHS` shapes: stem and arch in `BrandTokens.cream`, post and door in `BrandTokens.gold`. `LogoMark` keeps its props, all optional: `size?: number` (now the height in dp, default `Size.logoMark`; width `resolveLogoMarkWidth(size)`), `accessibilityLabel?: string` (absent means decorative, as today), `style?`. It draws `LogoMarkShapes` in an `Svg` with `LOGO_MARK_VIEWBOX`. Update the two doc comments that name `MoneyApp` and `assets/mockup.html`. `LogoFull` props: `size: number` (required, em size in dp), `role: LogoA11yRole` (required), `style?: StyleProp<ViewStyle>` (optional). It spreads `resolveLogoMarkA11y(Strings.logoMarkA11y, role).container` on a wrapper `View` and `.graphic` on an `Svg` of `resolveLogoFullBox(size)` with `LOGO_FULL_VIEWBOX`, drawing `LogoMarkShapes`, then `iStem`, `r`, `z` in cream and `iDot` in gold. No `Text`, so it never waits on Sora. Not a HeroUI-coverable component: an SVG brand mark, as `LogoMark` already is.
- Test: `none` · a render of either needs a new `.tsx` suite, which `.claude/rules/tests.md` forbids; shape data and a11y are covered by steps 2 and 3, pixels by the emulator pass.

### 5. The onboarding and dashboard headers show the full logo
- File: `src/modules/onboarding/components/onboarding_shell/onboarding_header.tsx` (`:28-36`), `src/modules/dashboard/screens/dashboard/index.tsx` (`:118-120`), `scripts/validate-structural-guards.js` (tab-header row `:302-316`, dashboard row `:317-321`)
- Change: onboarding: the grouping `View`, its comment, `<LogoMark />` and the `Strings.appName` `Typography` become `<LogoFull size={Size.logoFullCompact} role="image" />`; "Setup" and `height: geometry.height` stay; drop the `LogoMark` and `Spacing` imports. Dashboard: `Typography.Heading` becomes `<LogoFull size={Size.logoFull} role="header" />`; the row's `minHeight: Size.headerHeight` and the settings `Button` stay; drop the now-unused `Typography` import. The guard's tab-header row requires a `Typography` import from every tab screen, so move `DASHBOARD_INDEX` out of that row's files and extend the dashboard row to require the `Surface` and `Separator` imports and tags, `namedImport('@/components/ui/logo_full', 'LogoFull')`, `tag('LogoFull')` and `` holds(/<LogoFull\b[^>]*\brole="header"/, 'no `<LogoFull role="header">`') `` (`holds` at `:64`), so the dashboard's role is guarded where no unit test or `mqa` read sees it; its `needs` naming the logo and its header role.
- Test: `first` · `__tests__/scripts/validate_structural_guards.test.ts`: add to `REQUIRED` (`:471`), beside the `Button` seeds at `:489-490`, `withoutTag(DASHBOARD_INDEX, 'LogoFull', 'the dashboard header')` and a seed `` { guard: 'the header role on the dashboard logo', rel: DASHBOARD_INDEX, seed: () => replaceEvery(DASHBOARD_INDEX, 'role="header"', 'role="image"'), words: 'no `<LogoFull role="header">`' } ``.

### 6. About shows the H on a midnight tile and the full logo, and the copy says Hirz
- File: `src/modules/settings/screens/settings/about/index.tsx` (`:18-23`), `src/constants/strings.ts` (`:8`, `:15`, `:226`, `:1423`)
- Change: About: the placeholder comment and `chart-line` icon become `<LogoMark size={Size.aboutLogoMark} />` with no label (decorative); the tile drops `bg-default h-20 w-20` for `style={{ width: Size.aboutLogoTile, height: Size.aboutLogoTile, backgroundColor: BrandTokens.tile }}` and keeps its rounded corners, border and `mb-4`; the `Strings.appName` `Text` becomes `<LogoFull size={Size.logoFull} role="image" />` with the `mb-1` gap as a style margin; drop the `MaterialCommunityIcons` and `Colors` imports. Strings: `logoMarkA11y: 'Hirz'`, `startupErrorTitle: 'Hirz could not start'`, `aboutDataNotice: 'Hirz is local-only. All your financial data stays on your device.'`; delete `appName`, whose three consumers steps 5 and 6 replace. The developer primitives screen (`src/screens/dev/primitives/index.tsx:91`) changes nothing and reads `Hirz` through `logoMarkA11y`.
- Test: `none` · a copy value has no non-mirror assertion (`.claude/rules/tests.md`); `__tests__/screens/navigation/error_presentation_copy.test.ts` keeps passing unchanged, and the emulator rows read the copy on device.

### 7. The feature map covers the four Screen checks rows
- File: `.claude/skills/emulator-verify/features/onboarding.md`, `.claude/skills/emulator-verify/features/dashboard.md`, `.claude/skills/emulator-verify/features/about.md` (new), `.claude/skills/emulator-verify/features/README.md` (§ Files)
- Change: onboarding.md gains `N1 brand header, large font` (no frame, MA-341): a fresh install past the developer-menu intro (Gotchas), the `Font scale` force at 1.0 and 2.0; proof: `mqa read` lists one node `Hirz` and no `MoneyApp`; `mqa bounds 'label="Hirz"'` reads `resolveLogoFullBox(Size.logoFullCompact)` ± 1 dp at both scales; its box and `~Setup`'s overlap by no more than 1 dp, centres level ± 1 dp; the top of `~Step 1 of 4` on N1 equals ± 1 dp the top of `~Step 2 of 4` on N2 at the same scale; one crop at 2.0: `Setup` whole, cream stem and letters, gold post, door and i dot. dashboard.md gains `dashboard header, large font` (no frame, MA-341): a seed with onboarding complete, cold launch, the `Font scale` force at 1.0 and 2.0; proof: one node `Hirz`, no `MoneyApp`; its box `resolveLogoFullBox(Size.logoFull)` ± 1 dp at both scales and overlapping `label="Settings"`'s by no more than 1 dp; the top of the `Overview` segment's box at the same y ± 1 dp at 1.0 and 2.0; one crop at 2.0. The existing `startup error, large font` proof adds: `mqa read` lists `Hirz could not start` whole and no `MoneyApp`. about.md, in § File shape: header naming route `/settings/about` and screen `src/modules/settings/screens/settings/about/index.tsx`, not redesigned, with `~/.ship/MoneyApp/canvas-brand/HirzInApp.html` as its reference; Reach it (Settings gear on the dashboard header, the `About` row; script `$MQA open /settings/about`); one state `about card and data notice, large font` (frame cell `no frame, MA-341`): the `Font scale` force at 1.0 and 2.0; proof: one node `Hirz` and none for the tile's H; the logo box `resolveLogoFullBox(Size.logoFull)` ± 1 dp at both scales; the version, build and notice boxes whole and pairwise overlapping by no more than 1 dp; `mqa read` lists the notice as `Strings.aboutDataNotice` and no `MoneyApp`; one crop at 2.0: the H inside the tile's rounded corners with nothing cut, the notice whole with no `…`; Outbound (Back to Settings); Gotchas, an empty section. README § Files gains `| [about.md](about.md) | /settings/about | not redesigned |`.
- Test: `none` · docs only.

## Screens
- `emulator-verify/features/onboarding.md`: N1 brand header, large font (new, step 7)
- `emulator-verify/features/dashboard.md`: dashboard header, large font (new, step 7)
- `emulator-verify/features/dashboard.md`: startup error, large font (proof extended in step 7)
- `emulator-verify/features/about.md`: about card and data notice, large font (new file and state, step 7)

## Non-goals
- Launcher icon, adaptive icon, splash, `app.json` `expo.name` (MA-342).
- Package id, scheme, slug, EAS project, `moneyapp.db`, `createMoneyAppSelectors`, oxlint rule names, `package.json` `name`.
- A logo or name on screens that show neither today: empty states, the startup error icon.
- A light-theme colour path for the logo, or a colour prop on `LogoMark`/`LogoFull`.
- The Arabic name حرز anywhere.
- A committed trace script or a font-parsing dependency.
- Any change to `src/screens/dev/primitives/index.tsx`.

## Untested inputs
- Font scale 2.0 on all four screens: step 7 rows on device.
- First frame before Sora loads: step 4 draws no `Text`; not forced on device.
- The traced letter shapes against the sheet: step 3, judged from the step 7 crops against `HirzInApp.html`.

## Verification
- Per commit: `npm run format:check && npm run lint && npm run typecheck && npm test -- --ci`
- Once, before hand-off: the full CI parity chain from `CLAUDE.md` (`npm run ci:local`).

## Risks
- The trace depends on `hb-shape`, `hb-view` and `hb-info` staying on the implementer's machine (`/opt/homebrew/bin`, HarfBuzz 15.1.0); a `uvx` run is not a fallback, since the session classifier refused one in the probe. Without them, any outline tool the session is allowed to run outside the repo, with the same mapping, is acceptable.
- `not probed: about.md · about card and data notice, large font`
- A Sora `i` built as a composite with no separate dot contour: decompose through the glyph set before splitting contours.
- `onboarding.md · N1 brand header, large font`: the rail text tops may differ between N1 and N2 for a reason other than the header; then compare the rail's own box.
- `dashboard.md · dashboard header, large font`: `Typography.Heading`'s HeroUI header role leaves; the `View` role `header` must be what TalkBack reads, as with `DisplayHeadline`.
- `about.md · about card and data notice, large font`: the tile moves from 80 raw to `ms(80)` (84 on the 411 dp emulator); the H must stay inside its rounded corners.

## Self-assessment
Step 3 is the one I am least sure of. The letter positions come from a lockup the sheet built with browser text layout (the H in a 0.8 em box, then Sora text with default kerning), and reproducing that as fixed paths depends on reading the right advances and kern pairs and on the y flip about baseline 29. A small error there misplaces the letters against the H in a way no test catches: only the step 7 crops, read against `HirzInApp.html`, show it. The viewBox margins (0.5 left and right, 1.3 top and bottom) are my reading of `hirz-mark.svg`'s own margins applied to the lockup, chosen so the ink centres in the header row, which the sheet got from a 1.26 em line box instead.

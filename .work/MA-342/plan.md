# MA-342 — Launcher icon, adaptive icon, splash and launcher name
base: b53cdbeb67519d8d3cfcebde27d278509489ea37 · verify: none · flags: native change, user copy · expected diff: ~60 lines

## Steps
### 1. The launcher label reads Hirz, the adaptive background is midnight, and the app's identity is pinned
- File: `app.json` (`expo.name` line 3, `expo.android.adaptiveIcon.backgroundColor` line 22)
- Change: `expo.name` "MoneyApp" → "Hirz"; `adaptiveIcon.backgroundColor` "#0F1923" → "#1B2B4B". Nothing else in the file changes: top-level `backgroundColor` (line 9) and both splash backgrounds (lines 39, 41) stay `#0F1923`; `slug`, `scheme`, `ios.bundleIdentifier`, `android.package`, `extra.eas.projectId`, `owner` and the plugin list stay byte-identical. No `monochromeImage` key.
- Test: `first` · `__tests__/app_config_plugins.test.ts`: the assertion at `:36` expects `'#1B2B4B'`; a new case in `app.json plugin contract` pins `expo.slug` `'moneyapp'`, `expo.scheme` `'moneyapp'`, `expo.ios.bundleIdentifier` `'com.moneyapp.app'`, `expo.android.package` `'com.moneyapp.app'` and `expo.extra.eas.projectId` `'f93a540c-546b-40f5-9850-e44fe29f85ef'`, its title saying a change to any of them installs a new app beside the old one; a second new case expects `expo.name` `'Hirz'`.

### 2. Three SVG masters draw the H
- File: `docs/brand/hirz-icon.svg`, `docs/brand/hirz-adaptive.svg`, `docs/brand/hirz-splash.svg` (new; `docs/brand/` does not exist at base)
- Change: each is `width="1024" height="1024" viewBox="0 0 1024 1024"` holding one `<g transform="translate(512 512) scale(S) translate(-18.285 -17.15)">` around the four elements of `~/.ship/MoneyApp/canvas-brand/hirz-mark.svg` copied verbatim (stem `rect`, arch `path` stroke 5.2, gold post `path`, gold door `path`), so the H's ink box (8, 5.3)–(28.57, 29) is centred on the canvas. `hirz-icon.svg` puts `<rect width="1024" height="1024" fill="#1B2B4B"/>` before the group, S = 17.2391; `hirz-adaptive.svg` has no background, S = 11.4927; `hirz-splash.svg` has no background, S = 40.8. No filter, gradient or shadow. The icon and adaptive S put the H's height at 40% of the visible tile, the approved sheet's ratio (`HirzInApp.html`: `.tile{width:72px;height:72px}` holding the H at 40 px for the mark's 33-unit viewBox; 72 dp of the 108 dp adaptive canvas is 682.67 px, `__tests__/app_icon_assets.test.ts:8`). The ink is centred, not the sheet's viewBox, because the adaptive check requires ink centring within 1 px (`:89-93`) and the launcher icon matches it. The splash S keeps the existing 80–92% width band (`:113-118`): ink 839 × 967 px, width fill 0.82.
- Test: `none` · Jest has no SVG rasteriser (ticket Context); step 3's PNG checks cover what the masters render.

### 3. The three app images and the brand raster are rendered from the masters
- File: `docs/brand/hirz-icon.png` (new), `assets/icon.png`, `assets/adaptive-icon.png`, `assets/splash.png` (binary)
- Change: install `@resvg/resvg-js@2.6.2` into the session scratchpad only (`npm install --prefix "$S"`, MA-003's renderer, `docs/scopes/MA-onboarding-redesign/tasks/MA-003.md` step 2), render each master at 1024 × 1024 with `fitTo` width 1024: `hirz-icon.svg` → `docs/brand/hirz-icon.png`, `hirz-adaptive.svg` → `assets/adaptive-icon.png`, `hirz-splash.svg` → `assets/splash.png`; copy `docs/brand/hirz-icon.png` byte for byte to `assets/icon.png`. Write resvg's output as is, with no PNG optimiser pass: `decodePng` (`src/test_helpers/png.ts`) reads only 8-bit RGBA, colour type 6. `git diff --exit-code package.json package-lock.json` passes afterwards.
- Test: `first` · `__tests__/app_icon_assets.test.ts`: the master path at `:56-64` becomes `docs/brand/hirz-icon.png`; new cases sample exact RGBA at the image point of a mark unit, `512 + (u − 18.285) × S` across and `512 + (u − 17.15) × S` down, with the step 2 S per file: icon `#1B2B4B` at pixel (4, 4) and at unit (18.285, 19.515) (the gap between arch and door), cream `#F0EBE3` at (10.6, 17) on the stem and (18.285, 16.315) on the arch top, gold `#E0B968` at (25.97, 8) on the post and (18.285, 27) on the door, all alpha 255; the adaptive and splash images give the same cream and gold at those units and alpha 0 at the gap and at (4, 4). The two ink floors (`:78` adaptive, `:110` splash) are `after`: set once the PNGs exist, to the measured count × 0.9 rounded down to a 10,000 (estimates: adaptive ~47,000 → 40,000; splash ~597,000 → 530,000). The size, opacity, mask, safe-zone, centring, fill and transparency cases stay as they are.

### 4. A decision record states that the rebrand keeps the installed app's identity
- File: `docs/adr/2026-11-30-hirz-launcher-identity.md` (new, in the shape of `docs/adr/2026-11-28-plan-remove-from-detail.md`)
- Change: records that the launcher label, launcher icon, adaptive icon and splash change while `com.moneyapp.app`, the scheme `moneyapp`, the slug, the EAS project id, `moneyapp.db` and the secure-store keys (`src/modules/onboarding/repositories/onboarding.repository.ts:32`, `src/modules/currency/repositories/base_currency.repository.ts:22`) stay, so an update installs over the old copy and keeps its data, pinned by step 1's case; the H's 40% tile ratio and ink centring from step 2; the renderer kept outside `package.json`; no monochrome icon. Ticket MA-342, part of #1026.
- Test: `none` · a document; `npm run lint` checks its wording.

## Decision record
- `docs/adr/2026-11-30-hirz-launcher-identity.md`: the name, icon, adaptive icon and splash change and the package id, scheme, slug, EAS project, database file and secure-store keys stay, so an installed copy updates in place with its data; step 4 adds the file.

## Non-goals
- The in-app logo, `LogoMark`, `LogoFull`, `logo_paths.ts`, About's tile and every `src/constants/strings.ts` string (MA-341).
- Splash text, `android.adaptiveIcon.monochromeImage`, iOS dark or tinted icon variants, `web.favicon`.
- Any change to `imageWidth`, `resizeMode` or either splash background colour; any other `app.json` key; `package.json` `name`.
- Editing or moving anything under `docs/scopes/`, the Cross Fan masters included.
- Running `expo install --fix` (`.claude/rules/expo_config.md`).

## Untested inputs
- A copy installed before the update opening on its dashboard with its data: no Jest case can install over a build; step 1's identity pin covers the config side, Device QA at epic close covers the device.
- How a launcher shapes the adaptive icon (circle, squircle, rounded square): step 3's mask and safe-zone cases cover the geometry; Device QA covers the look.

## Verification
- Per commit: `npm run format:check && npm run lint && npm run typecheck && npm test -- --ci`
- After step 3, `npm run prebuild:check`, then read the generated `android/app/src/main/res/values/strings.xml` (`app_name` Hirz) and `values/colors.xml` (`iconBackground` `#1B2B4B`); `git diff app.json` shows only the two step 1 lines.
- Once, before hand-off: `npm run ci:local`.

## Risks
- resvg's output may not be colour type 6 RGBA for a fully opaque image; `decodePng` then throws, and the icon needs re-encoding to RGBA without changing a pixel.
- A sample point within a pixel of an antialiased edge fails the exact-colour cases; every unit point in step 3 sits at least 0.6 units inside its shape, which at the adaptive S is about 7 px.
- `expo.name` also names the generated Android Gradle root project and the iOS project folder; nothing in the repository or CI reads either name at base (`.github/workflows/pr-checks.yml` builds by Gradle task path), but a stale local `android/` from before the rename needs `npx expo prebuild --clean`.
- The 40% tile ratio reads off a sketch sheet; if the user wants the H larger at Device QA, only S in two masters and the renders change.

## Self-assessment
Step 3 is the least certain: the exact-RGBA sample cases assume resvg paints flat fills unblended, which MA-003 measured for its masters but not for these, and the floors are estimates from an analytic area of 358.65 square units that the render will refine.

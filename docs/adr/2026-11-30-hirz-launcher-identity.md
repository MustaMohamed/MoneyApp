# ADR: the Hirz rebrand changes what the launcher shows and keeps the installed app's identity

- **Date:** 2026-11-30
- **Status:** accepted
- **Ticket:** MA-342 (part of #1026), plan step 4
- **Decided by:** the ticket's Rules lines of 2026-11-30 and the approved sheet in `~/.ship/MoneyApp/canvas-brand/` (`HirzInApp.html`, `hirz-mark.svg`).
- **Applies to:** `app.json` (`expo.name`, `expo.android.adaptiveIcon`), `assets/icon.png`, `assets/adaptive-icon.png`, `assets/splash.png` and their masters in `docs/brand/`.

## 1. What changes

The launcher label reads `Hirz` (`expo.name`). The launcher icon, the adaptive icon and the splash draw the H of `hirz-mark.svg`: a cream `#F0EBE3` stem and arch, a gold `#E0B968` post and door. The launcher icon and the adaptive background are midnight `#1B2B4B`. The splash background and the top-level `backgroundColor` stay `#0F1923`.

## 2. What stays, so an update installs over the old copy with its data

- The Android package and iOS bundle id `com.moneyapp.app`, the scheme `moneyapp`, the slug `moneyapp` and the EAS project id. A change to any of them makes the store or the device treat the build as a new app, installed beside the old one.
- The database file `moneyapp.db` (`src/database/client.ts:9`) and the secure-store keys in `src/constants/secure_store_keys.ts`, written at `src/modules/onboarding/repositories/onboarding.repository.ts:32` and `src/modules/currency/repositories/base_currency.repository.ts:22`. A change to either opens an empty app on a phone that held data.

`__tests__/app_config_plugins.test.ts` pins the package, bundle id, scheme, slug and project id, so CI fails on a change to any of them. Device QA at the epic's close checks the update over an installed copy.

## 3. How the masters draw the H

Each master in `docs/brand/` is a 1024 square holding the four elements of `hirz-mark.svg` verbatim under one transform that centres the H's ink box, (8, 5.3) to (28.57, 29), on the canvas. Centring the ink and not the sheet's viewBox is what the adaptive check's 1 px centring tolerance needs, and the launcher icon follows it.

| Master | Background | Scale | Why |
|---|---|---|---|
| `hirz-icon.svg` | `#1B2B4B` | 17.2391 | H height 40% of the visible tile, the sheet's 40 px H in a 72 px tile |
| `hirz-adaptive.svg` | none | 11.4927 | the same 40% of the 72 dp visible area of the 108 dp canvas; ink inside the 66 dp safe zone |
| `hirz-splash.svg` | none | 40.8 | ink width 82% of the canvas, inside the splash check's 80 to 92% band |

`docs/brand/hirz-icon.png` is the verified raster of `hirz-icon.svg`; `assets/icon.png` is a byte copy of it, and `__tests__/app_icon_assets.test.ts` compares the two. If the H should read larger on a device, only the scale in the icon and adaptive masters, their renders and `MARK_SCALE` in `__tests__/app_icon_assets.test.ts` change.

## 4. The renderer stays outside the project

The PNGs are rendered once with `@resvg/resvg-js@2.6.2` installed into a scratch directory (`npm install --prefix <dir>`), as MA-003 did, at `fitTo` width 1024 and written without an optimiser pass, since `decodePng` in `src/test_helpers/png.ts` reads only 8-bit RGBA. Nothing enters `package.json` or `package-lock.json`.

## 5. No themed icon

There is no `android.adaptiveIcon.monochromeImage`. Before Android 16 QPR 2 a phone with themed icons shows the full-colour H; from 16 QPR 2 the system tints it from the wallpaper.

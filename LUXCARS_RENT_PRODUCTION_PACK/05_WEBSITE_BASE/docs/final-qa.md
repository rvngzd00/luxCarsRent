# Private garage verification · 18 December 2026

macOS arm64, Node 22.23.2, Vite 6.4.6. All paths below refer to the current revision. Earlier captures and reports remain available for historical comparison. No remote deployment, transaction or contact request was made.

| Check | Result and scope |
|---|---|
| Baseline | Existing installation, 11 tests and build succeeded. [Audit](private-garage/audit.md), [desktop](private-garage/screenshots/before1440h.png), [phone](private-garage/screenshots/before390h.png). |
| Install, logic, build | PASS. [Install](private-garage/logs/install.log), [14 tests](private-garage/logs/tests.log), [production bundle](private-garage/logs/build.log). Includes identity gating, date order and DST, matching, locales, camera, media, rig and selection state. Vite warns about the Three.js chunk. |
| Public files and URLs | PASS. File copies compared byte for byte and 68 production URLs returned matching byte lengths. [Log](private-garage/logs/assets.log). |
| Chromium 160 | PASS. [Full local interaction run](private-garage/logs/chromium.log). No captured page or console errors. Desktop monitor also rejected external HTTP requests and methods other than GET. |
| Playwright WebKit 27.2 | PASS. [Matrix, mobile emulation, validation, menu, Escape and dialog handoff](private-garage/logs/webkit.log). Coverage is narrower than Chromium. |
| Manual chapter choices | PASS. [Additional Vite dev checks](private-garage/logs/presentation.log) at widths 320, 390, 720, 768 and 1440 in Russian. Verified each of the three showroom selections reappeared in the garage. |
| Load and recovery | PASS. [Vite CSS hot replacement, delayed download, rapid selection, corrupt mesh](private-garage/logs/dev.log). Disabled WebGL tested with five matching stills. Context loss tested on showroom. |
| Text and accessibility | PASS for [200% native Chromium zoom](private-garage/logs/zoom.log), [both typefaces](private-garage/logs/fonts.log) with 22 Latvian letters and 52 Cyrillic sample characters including spaces. [axe-core](private-garage/logs/axe.log) reported zero violations for initial LV views at 1440 and 320 using WCAG A and AA tags through 2.2. This scan does not certify accessibility. |
| Firefox | BLOCKED. Playwright Nightly exited before navigation because it could not find the profile directory. [Default](private-garage/logs/firefox.log) and [alternate temporary directory](private-garage/logs/firefox-absolute.log). |
| External verification | UNTESTED on physical iOS Safari, Android, assistive technology, target GPU hardware and constrained real networks. No native language sign-off, manufacturer comparison or collision validation. |

Both engines checked LV, EN and RU layouts at 320×720, 375×812, 390×844, 430×932, 768×1024, 1024×768, 1280×720, 1440×900, 1920×1080, 2560×1440, 844×390 and 720×450. The document and inspected controls fit without horizontal overflow. Browser emulation is separate from physical-device QA.

Chromium exercised the five views in both directions, resize, headlights, range keyboard input, pointer drag, reset, skip, Back, category and saved filtering, local persistence and removal, finish choice, door, cabin, detail history, Escape, focus restoration, two and three comparisons, hotspot keys, request handoff, six-person no-match and three-person result. The request suite checked missing and reversed dates, missing locations, linked return, valid local preview, clipboard equality, translated summary, clearing stale state, language switching in every section and FAQ. Mobile tests included reduced motion, touch orbit, paint, door, menu and calendar access.

## Visual evidence

- [Opening](private-garage/screenshots/desktop-lv.png) · [English wide](private-garage/screenshots/hero-1920-en.png) · [2560](private-garage/screenshots/hero-2560-en.png) · [Russian](private-garage/screenshots/hero-1440-ru.png) · [full desktop](private-garage/screenshots/full-desktop.png). Full page uses the site's reduced-motion mode so the desktop scroll distance does not appear as empty space.
- [Lights off](private-garage/screenshots/headlights-off.png) · [drag](private-garage/screenshots/tour.png) · [profile](private-garage/screenshots/profile.png) · [wheel](private-garage/screenshots/wheel.png) · [hinge](private-garage/screenshots/door.png) · [cockpit](private-garage/screenshots/cabin.png) · [still mode](private-garage/screenshots/hero-fallback.png).
- [Collection](private-garage/screenshots/showroom.png) · [paint and door](private-garage/screenshots/showroom-door.png) · [detail](private-garage/screenshots/detail.png) · [comparison](private-garage/screenshots/comparison.png) · [inspection](private-garage/screenshots/editorial.png) · [match](private-garage/screenshots/concierge.png) · [inquiry](private-garage/screenshots/booking.png) · [summary](private-garage/screenshots/summary.png).
- [390×844](private-garage/screenshots/mobile-chromium-lv.png) · [menu](private-garage/screenshots/mobile-chromium-menu.png) · [collection](private-garage/screenshots/mobile-chromium-fleet.png) · [detail](private-garage/screenshots/mobile-chromium-dialog.png) · [inquiry](private-garage/screenshots/mobile-chromium-booking.png) · [320 RU](private-garage/screenshots/hero-320-ru.png) · [tablet](private-garage/screenshots/manual-768-0.png) · [landscape](private-garage/screenshots/hero-844-en.png) · [200%](private-garage/screenshots/zoom-200.png).

Inspection found a silent hero error, flat poster seams, excessive reflections, a bumper leaving the frame during drag, weak inactive text, a duplicate checkbox, a hard shadow edge in WebKit, an oversized tablet gutter, a two-pixel native range margin and a short-screen view that put the vehicle below the fold. Corrected and rechecked the affected states. Browser-generated date controls follow the browser locale. Static views use default paint. Simplified seat geometry and panel edges remain visible.

## Measurement

Local production preview in headless Chromium at 1440×900 with no throttling. The logged initial sample observed DOMContentLoaded at 24.6 ms, a largest contentful paint candidate at 100 ms and a raw pre-input layout shift sum of 0.00383. These numbers reflect a single loopback sample before interaction. They do not measure time to interactive 3D, field performance or frame rate.

Main JavaScript was 194.82 kB minified and 64.86 kB gzip. CSS was 31.44 kB and 8.00 kB gzip. The split Three.js chunk measured 519.99 kB and 130.66 kB gzip and exceeded Vite’s 500 kB advisory. The loader chunk measured 71.86 kB and 20.87 kB gzip. The initial GT render is 222,076 bytes desktop or 93,864 bytes compact. Only the active GLB was requested in the desktop startup sample, at 1,313,580 bytes before transfer overhead. The 51 WebP views are generated from the licensed assets, not all downloaded at entry.

## Reproduce

Run in 05_WEBSITE_BASE. The browser scripts require installed Playwright browsers.

```sh
npm install
npm test
npm run build
npm run dev
```

With the dev server running, use another terminal for the following commands. The hot replacement test briefly adds a CSS variable and removes it. The presentation test records an alternate font treatment, the full page, manual views and selection checks.

```sh
node scripts/dev-check.mjs
QA_URL=http://127.0.0.1:5173/ node scripts/presentation.mjs
npm run preview
```

With the production preview running on port 4173 use a separate terminal.

```sh
npm run qa
ENGINE=webkit npm run qa
node scripts/accessibility.cjs
node scripts/fonts.mjs
node scripts/zoom.mjs
node scripts/verify-assets.mjs
```

Optional asset regeneration requires the Vite dev server and the original source pack for the manifest. The compressed GLBs are already included. The following commands regenerate derivatives, overwrite render files and refresh the asset register. Rebuild and recheck afterward.

```sh
npm ci --prefix scripts/assets
node scripts/assets/render.mjs
node scripts/assets/generate-favicons.mjs
python3 scripts/asset-register.py
```

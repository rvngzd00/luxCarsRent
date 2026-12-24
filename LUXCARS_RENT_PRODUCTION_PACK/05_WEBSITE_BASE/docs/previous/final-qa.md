# Verification record
17 December 2026 · macOS arm64 · Node 22.23.2 · npm 10.9.8 · React 18 · Vite 6.4.6

## Results
| Check | Result | Evidence |
| --- | --- | --- |
| Original Vite install, tests and build | PASS, 5 tests | [Baseline](baseline.md), [log](logs/baseline.log) |
| Final npm installation, tests and Vite production build | PASS, 11 tests. One size warning | [Install](logs/final-install.log), [tests](logs/tests.log), [build](logs/build.log) |
| Rig validation and compression | PASS, zero errors and warnings on each uncompressed adaptation. Compressed files decoded and inspected in browser | [Pack log](logs/pack.log) |
| Production resource checks | PASS, 18 URLs matched built byte lengths and all public files matched their built copies | [Assets](logs/assets.log) |
| Chromium 160 desktop interaction suite | PASS, no captured page or console errors or unexpected external requests | [Chromium log](logs/browser-chromium.log) |
| WebKit 27.2 layout matrix, menu, validation | PASS | [WebKit log](logs/browser-webkit.log) |
| Mobile emulation, reduced motion, menu, detail, inquiry, RU | PASS, Chromium and WebKit. Touch drag, swatches, door and disabled WebGL were tested in Chromium | [Chromium mobile](logs/mobile-chromium.log), [WebKit mobile](logs/mobile-webkit.log) |
| Hot CSS update, delayed and corrupt GLB | PASS, live Vite dev server | [Dev log](logs/dev-check.log) |
| Keyboard zoom layout and dates | PASS, Chromium native 200% in an isolated profile, 1440 window to 720 CSS pixels | [Zoom log](logs/zoom.log) |
| Accessibility scan | PASS on initial LV views at 1440 and 320, axe-core 4.14.1 WCAG A/AA tags through 2.2, zero reported violations | [Scan](logs/accessibility.log) |
| Glyph rendering | PASS, Chromium reported custom Manrope for 22 Latvian letters and 52 Cyrillic sample characters including spaces | [Font log](logs/fonts.log) |
| Firefox | BLOCKED, Playwright Nightly exited with “Could not find profile folder” using default and alternate temporary directories | [Launch excerpt](logs/firefox.log) |
| Physical hardware and review | UNTESTED on real iOS Safari, Android, screen readers and physical GPU performance. No native linguistic sign-off or collision certification | Required before launch |

Chromium and WebKit exercised 320×720, 375×812, 390×844, 430×932, 768×1024, 1024×768, 1280×720, 1440×900, 1920×1080 and 2560×1440, plus 844×390 and 720×450. Each size checked LV, EN and RU, document width and selected container overflows. These are viewport simulations. The full interaction sequence was run in Chromium. It covered both chapter directions and resize, the opt-in model tour through the cabin, skip and back navigation, filters and saved-state persistence, pointer drag and keyboard range, paint, door, cabin, history Back and Escape in the dialog, focus restoration, two and three comparisons, keyboard hotspots, matching and no-match, invalid and valid dates, missing preferences, preselection, clipboard equality, edits clearing the summary, all languages in each section, FAQ and WebGL loss. Mobile tests included the dialog handoff and touch navigation. Coverage is scoped to the assertions in scripts/.

## Visual review
- [Original](screenshots/base1440.png) and [old door](screenshots/base-door.png) showed an abrupt artwork change. The [updated LV opening](screenshots/desktop-lv.png) stays in one studio. [Detail](screenshots/art-detail.png), [3D study](screenshots/tour.png), [profile](screenshots/profile.png), [wheel](screenshots/wheel.png), [door](screenshots/door.png) and [cabin](screenshots/cabin.png) document the alternatives. The revised 3D invitation includes the rear bumper. Close inspection still shows simplified door edges.
- The mobile CTA initially overflowed in Russian. A labeled calendar control and an expandable menu now keep the action reachable. See [390 LV](screenshots/mobile-chromium-lv.png), [320 RU](screenshots/hero-320-ru.png), [tablet](screenshots/tablet-lv.png), [landscape](screenshots/hero-844-en.png), [desktop RU](screenshots/hero-1440-ru.png), [1920 EN](screenshots/hero-1920-en.png) and [2560 EN](screenshots/hero-2560-en.png).
- [Showroom](screenshots/showroom.png), [mobile door](screenshots/mobile-chromium-door.png), [dialog](screenshots/detail.png), [comparison](screenshots/comparison.png), [hotspots](screenshots/editorial.png), [concierge](screenshots/concierge.png), [booking](screenshots/booking.png), [summary](screenshots/summary.png), [fallback](screenshots/context-fallback.png) and [200% form](screenshots/zoom-200-inquiry.png) are real Playwright captures. Numbered hotspot names and footer credit spacing were corrected after the initial accessibility scan.

## Performance sample
The production preview over loopback in headless Chromium at 1440×900 recorded DOMContentLoaded at 84.6 ms and an initial largest-contentful-paint observation at 252 ms. The raw layout shift sum before input was 0.00192. This is one unthrottled local sample using PerformanceObserver before interaction. It does not predict field performance. The resource log shows no GLB or Three.js chunk at entry. The default artwork weighs 131,232 bytes on desktop and 93,286 on mobile. Main JS is 193.62 kB minified and 64.41 kB gzip. CSS is 30.57 kB and 7.60 kB gzip. The lazy Three.js chunk triggers Vite’s 500 kB advisory at 517.63 kB, 129.97 kB gzip. The loader and decoder chunk is 68.44 kB, 19.56 kB gzip. Adapted models are 1,284,580–1,323,688 bytes each. Out-of-range texture coordinates were intentionally left unquantized by the encoder. No Lighthouse, conversion or frame-rate claim is made.

## Reproduction
Run the following inside 05_WEBSITE_BASE. The browser scripts use Playwright browser binaries. Install them if absent with `npx playwright install chromium webkit`.

```sh
npm install
npm test
npm run build
npm run dev
```

With the dev server running, use another terminal for `node scripts/dev-check.mjs`. That check temporarily appends and removes a CSS property to verify hot replacement. Run `npm run preview` to serve the build at 127.0.0.1:4173. In a separate terminal run the following.

```sh
npm run qa
ENGINE=webkit node scripts/browser.mjs
ENGINE=webkit node scripts/mobile.mjs
node scripts/zoom.mjs
node scripts/accessibility.cjs
node scripts/fonts.mjs
node scripts/verify-assets.mjs
```

The packaged GLBs are ready to use. Optional regeneration uses `npm ci --prefix scripts/assets` and `node scripts/assets/pack.mjs` with the original sibling asset folder present. Rebuild and repeat the visual checks after changing geometry.

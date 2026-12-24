# R7 Visual and Motion Audit

## Inspection coverage

Opened and inspected the actual Chromium application at 1440×900 and 390×844 for each of the 18 project route patterns. All captures are in `docs/qa/review-evidence/` with `r7-route-<route>-desktop.png` and `-mobile.png` names. The authenticated empty Projects screen is `r7-auth-projects-desktop.png`; logout behavior is asserted in the browser run. Images were opened for visual inspection, including project, dataset list/detail, model list, comparison list, trend empty state, alerts mobile, datasets mobile and post-logout state.

## Observations

- Dark-first shared shell and the completed landing-page theme are coherent. At the inspected desktop width the navigation, header and page canvas align cleanly; mobile navigation collapses to a menu button and the observed dataset/alert/trend screens fit the 390 px viewport without page-level horizontal overflow.
- Project detail has a sparse but coherent first-project overview. Counts were actual API-backed zeros from the disposable database.
- Dataset empty state has a useful primary create action. Model empty state shows one-page pagination controls disabled, which is appropriate for zero records.
- Trend empty state is visually broken by the non-finite values (documented separately).
- The sidebar project context row displays a chevron but is a noninteractive `div`; it suggests a selector that cannot be opened.
- Detail views with nonexistent IDs do not consistently present a not-found/error state. The dataset detail shell exposes the unknown ID with zero counts, and comparison detail returns `null`.
- One post-logout screenshot was captured during a Suspense skeleton transition; it is not used as evidence of the final login screen. Login state evidence from the completed prior phase remains available. Logout itself is established by URL and cookie assertions.
- During route probing, two backend request failures were logged as `MethodArgumentTypeMismatchException`; their exact route association was not retained. No browser page exception was recorded by the successful sweep.

## Interaction and motion limits

The test exercised login, project create, reload, logout and direct route navigation. It did not exercise every modal, dropdown, filter, pagination control, chart hover, form validation, SSE state, or permission-disabled action. No motion recording was captured. The reviewed shell uses a transform transition for the mobile drawer and reduced-motion rules exist in the global styles, but every authenticated animation was not individually timed or inspected for jitter/layout shift. Do not mark the full motion/accessibility gate passed.

## Responsive limits

Observed screenshots cover desktop 1440×900 and mobile 390×844 only. Tablet, 1920×1080, 1366×768, 430×932, 360×800, 320 px, 125%/200% zoom, Firefox, and WebKit remain untested. No screenshot-based performance or Lighthouse claim is made.

**Visual gate:** Route screenshots captured and reviewed; product-level visual gate remains FAIL due observed defects and incomplete viewport/interaction coverage.

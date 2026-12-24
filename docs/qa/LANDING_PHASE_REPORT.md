# Public landing-page remediation phase — 2026-12-24

## Scope and result

This phase addressed remediation findings R2, R4, R5, R6 and R9 on the public landing page. The existing design tokens and dark theme from the foundation phase were preserved. No backend source changed and no package was added.

## Deterministic sample analysis

The page uses 24 fixed paired continuous observations, labelled **Illustrative sample data**. On each run it computes candidate-minus-baseline differences, the mean difference, a 10,000-resample percentile paired-bootstrap interval, and a 20,000-permutation two-sided paired sign-flip p-value. The random sequence is a TypeScript implementation of Java's 48-bit `Random` used by the current backend detector; bootstrap interval indices and p-value correction match the inspected backend methods. Seed: 12,345. One metric is shown, so Holm correction is not applicable in this sample.

Known-answer output:

| Quantity | Result |
|---|---:|
| Paired sample size | 24 |
| Baseline mean | 0.89625 |
| Candidate mean | 0.8033333333 |
| Candidate minus baseline | -0.0929166667 |
| 95% paired-bootstrap interval | [-0.1008333333, -0.0850000000] |
| Paired sign-flip p-value | 0.0000499975 |
| Configured illustrative tolerance | ±0.03 |
| Sample verdict | REGRESSION |

The copy explicitly scopes the verdict to this fixed sample and says there is no model-provider request, production workload or production alert. It also notes the limits: one fixed metric, no multiple-testing correction and no power estimate.

## Validation

| Check | Command | Result |
|---|---|---|
| Known-answer and deterministic unit tests, including artwork semantics | `npm.cmd run test:run` | PASS — 4 files, 11 tests |
| Browser interaction, accessibility semantics, links/copy, responsive sizes, reduced motion and page exceptions | `npx.cmd playwright test --workers=1 --timeout=60000` | PASS — 5 Chromium tests |
| Production build | `npm.cmd run build` | PASS — TypeScript and Vite production build |
| Lint | `npm.cmd run lint` | Exit 0, five warnings remain and are classified below |

The Playwright viewport test checked 1440×900, 1024×768, 768×1024, 390×844 and 360×800. It asserted no document-level horizontal overflow. On narrow screens the SVG is intentionally horizontally scrollable in a keyboard-focusable region so its plot labels remain legible.

## Lint warning classification

No lint warnings were suppressed or edited in this phase.

| Location | Warning | Classification |
|---|---|---|
| `frontend/src/components/ui/button.tsx:85` | `react(only-export-components)` | Existing Fast Refresh boundary warning: this shared UI file exports a non-component helper alongside a component. Not a landing-phase functional defect; no code change made. |
| `frontend/src/components/ui/badge.tsx:50` | `react(only-export-components)` | Existing Fast Refresh boundary warning for a shared component/helper export. Not a landing-phase functional defect; no code change made. |
| `frontend/src/contexts/theme.tsx:41` | `react(only-export-components)` | Existing Fast Refresh boundary warning for context/hook exports. Theme behavior is preserved; warning not suppressed. |
| `frontend/src/contexts/auth.tsx:91` | `react(only-export-components)` | Existing Fast Refresh boundary warning for context/hook exports. Authentication was outside the authorized public-page scope. |
| `frontend/src/components/model-dialog.tsx:73` | `react(set-state-in-effect)` | Existing state-update-in-effect design warning in the authenticated model dialog. This phase did not change or exercise that component. |

These warnings are unrelated to the landing implementation. They remain visible for later component-boundary and model-dialog review; lint exits successfully.

## Visual evidence

Captured by the Playwright run under `docs/qa/review-evidence/`:

- `landing-final-desktop-1440x900.png`
- `landing-final-tablet-1024x768.png`
- `landing-final-tablet-768x1024.png`
- `landing-final-mobile-390x844.png`
- `landing-final-mobile-360x800.png`
- `landing-observatory-1440x900.png`

The desktop artwork and full-page desktop/mobile screenshots were opened and visually inspected after capture. The landing view and responsive flow were inspected in Chromium. E2E also checked SVG title and description exposure, repeat calculation equality, the reduced-motion duration, placeholder hash links, unsupported benchmark/webhook copy and uncaught page exceptions.

## Remaining blockers and boundaries

- Authenticated routes and backend-backed journeys remain blocked until an authorized account or supported test environment is available. No authentication bypass or test credential reuse was attempted.
- Firefox, WebKit, Lighthouse, manual screen-reader use and full WCAG 2.2 AA review were not part of this public landing gate.
- The sample verdict is illustrative and not a production result. The page does not call the backend or a model provider for this demonstration.

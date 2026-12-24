# Screen references and implementation contract

Open screens/01-landing.png, 02-login.png, 03-dashboard.png and 04-comparison.png together with reference.png. All are generated visual references, not screenshots of the existing product. Match composition, visual rhythm, line work, typographic hierarchy, palette and information density. Text, numbers and chart geometry in generated images can be inconsistent. The data contract and DESIGN-SPEC.md take precedence. Do not embed the entire reference as a webpage.

## Public landing

Use a ruled masthead with wordmark and descriptor. Product, Statistics and Architecture navigate to real sections. GitHub links to the supplied repository. Provide Sign in and a clearly labeled demo or workspace action. Hero headline is “Catch silent quality regressions”. Supporting copy explains paired evaluation and release gates. Place a custom SVG instrument and engraved dish on the right. Below it show the four-stage workflow, capabilities, gate policy, alert lifecycle, historical monitoring and architecture. Footer links resolve to actual routes or sections. Render a real scrolling page, not a fixed screenshot.

## Login

Keep the same masthead, serif heading, paper background, fine rules and forest primary action. Desktop uses a 45/55 form/illustration layout. Label email and password, use proper autocomplete, password visibility toggle and a submit button. Display validation and authentication errors without leaking account existence. Show pending state and prevent duplicate submissions. Preserve only validated internal return paths. Do not prefill credentials. Use the existing authentication API and session handling. On mobile stack the form first and hide or simplify nonessential artwork. A “Back to product” link returns to landing. No fake SSO, reset flow or secure-access claims without implementation.

## Dashboard overview

Use a forest sidebar with wordmark, workspace/project selector and active navigation. Put project scope and timestamp near the heading. Display latest run, score, delta and gate decision, with units and unavailable states. Arrange historical quality and anomaly evidence side by side. Below show recent runs, alerts and dataset/prompt activity. The sidebar belongs to the authenticated shell, so avoid duplicate public navigation. Never fabricate real activity. Use a visibly labeled demo dataset only in an explicit demo mode.

## Comparison detail

Show baseline and candidate identifiers, compatible dataset version, direction of delta and verdict. Pair-level scatter uses equal axes and y=x reference when scores support it. Otherwise use paired differences or counts for binary scores. Display interval endpoints, unit, sample count, method, threshold, raw and adjusted p-values and correction family. Include item-level evidence with pagination and safe text rendering. Distinguish blocked, inconclusive, improvement and regression. A failed gate is not automatically a statistically significant regression.

## Remaining screens

| Screen | Required behavior |
|---|---|
| Projects | List authorized projects, create with validation, navigate and show empty state |
| Runs | Filter, execute from valid versions, show progress and cancellation status, detail and retry where supported |
| Datasets | Version history, item preview, validated import, explicit new version and integrity errors |
| Prompts | Version list, editor with variable validation, diff and immutable published versions |
| Models | Provider config, masked secrets, validation and edit states, no secret echoed |
| Gates | Policy editor, metric direction, tolerance, confidence and insufficient-evidence behavior, history |
| Alerts | Severity and project filters, evidence links, acknowledge if supported, delivery failures |
| Trends | Chronological series with units and gaps, date filters and links to source runs |
| Settings | Existing permissions and safe logout, clearly mark unsupported actions |

Across all routes provide loading, empty, error, denied and success states. Use native controls, visible focus, keyboard operation, accessible dialogs and responsive layouts. Design state transitions before adding motion. Maintain consistent shared components and typography.

## Ownership and attribution

The upstream LICENSE names Karkala Shiva Reddy as copyright holder. The project owner is Karkala Shiva Reddy. Include a discreet “Project owner · Karkala Shiva Reddy” attribution in the public footer and an About section reachable from the workspace settings. Link to the project repository for source information. Preserve the upstream copyright and license notices. Do not invent a job title, biography, portrait, social handle or contact address. Do not imply that the owner personally endorses a particular evaluation result. Use accessible link labels and keep personal attribution out of metric badges.

# Manual release checklist

Run these checks in an authorized staging environment. Record the browser, build/image digest, date, screenshots, proxy/vault versions and operator. Do not use production credentials or production data for the first pass.

## Native browser zoom and accessibility

- [ ] Open the staging UI in a real desktop Chrome or Edge window and set browser page zoom to **200%** using browser UI or Ctrl+Plus. Do not use device emulation, CSS scaling or a changed viewport as a substitute.
- [ ] Check landing, login, dashboard and each authenticated route. Verify no page-level horizontal scroll, obscured controls, lost content, clipped chart labels or unreachable menus/tables; capture a screenshot of each major page at 200%.
- [ ] Tab through navigation, dialogs, forms, alerts, charts and tables. Confirm visible focus, logical order, Escape closes dialogs/menus, and focus returns to the opener. Confirm chart summary and confidence interval can be read without color alone.
- [ ] Record any browser-specific issue and attach the screenshot. Have an accessibility reviewer complete the screen-reader and contrast review before changing the gate to PASS.

## Staging infrastructure and secrets

- [ ] Through the real staging ingress, send forged `Forwarded`, `X-Forwarded-For` and `X-Real-IP` headers. Verify the app only receives client identity from the documented trusted proxy boundary and direct untrusted requests cannot choose their rate-limit identity.
- [ ] With two or more app instances, verify login and API throttles share counters, expire as configured, and fail closed if MongoDB is unavailable. Check limiter behavior across proxy/network changes.
- [ ] In an isolated provider test account, exercise DNS rebinding (public answer followed by private/loopback/link-local), mixed public/private answers, redirects, and DNS changes between lookup and connection. Confirm the connection uses only an approved resolved address and egress rules independently block internal/metadata ranges.
- [ ] Mount the staging secret store with synthetic credentials. Verify startup rejects missing/invalid secrets, rotation reads old and writes new key versions, project-scoped migration is idempotent, backups restore, and rollback retains the old key until inventory confirms it is unused.
- [ ] Attach the staging vault/KMS access-policy and rotation logs, ingress configuration, Mongo topology and backup/restore evidence to the release record. Do not mark the operations gate PASS based solely on local config-tree tests.
Current environment note (2026-12-25): native 200% browser zoom was not verified in this work session. Playwright viewport changes and CSS/device-scale emulation are not substitutes. The gate remains BLOCKED until an operator records a real Chrome or Edge window, browser page zoom at 200%, route-by-route review, and screenshots as listed above.
## 2026-12-25 local verification note

The local integrated stack was tested with synthetic credentials and disposable MongoDB. Backend health/readiness, Nginx resolution/recovery, browser sign-in/project creation/logout, non-root runtime and a one-user/one-project backup/restore rehearsal passed. This is local evidence only and does not verify production secret storage, public ingress, deployed browser zoom, actual backup storage, or rollback.

### Operator checks still required

1. In supported desktop Chrome or Edge, open the actual staging deployment, set native browser zoom using the browser menu/keyboard to 200%, and inspect landing, login, dashboard, comparison, a long table, dialogs and navigation. Record browser/version, physical display size, viewport, screenshots and clipping/overlap/keyboard findings. Do not substitute CSS zoom or viewport changes.
2. With keyboard only, traverse skip link, masthead/sidebar, project selector, forms, dialogs and charts; verify visible focus, Escape, dialog focus containment/restoration, logical order, and status/error announcements.
3. Use the supported screen reader to verify landmarks, headings, form errors, dialog names, chart summaries and table semantics. Measure contrast of actual focus/hover/disabled/status states.
4. In staging, verify vault/KMS loading and synthetic rotation before any real key cutover. Verify trusted proxy identity and spoofed-forwarding rejection at ingress. Confirm provider egress DNS validation from the production network.
5. Restore a recent protected backup into an isolated environment, verify indexes/migrations/history, rehearse rollback, and capture operator, timestamp, commands and health evidence.
6. Update release gates only with these actual artifacts. Until then G6 and G8 remain BLOCKED; no production readiness claim is valid.

## 2026-12-26 local candidate note

The local app and isolated Compose stack were verified with synthetic credentials. Native browser UI zoom was not performed in this session: Playwright viewport screenshots and CSS/device scale are not native zoom evidence. Screen-reader acceptance and complete human review of rendered contrast/focus states remain open. Use the operator steps above and record browser/version, build digest, operator, screenshots, route list, screen reader and findings before changing G6 from BLOCKED. Production ingress, vault/KMS, distributed behavior, real backup/restore and rollback are also unverified outside local synthetic infrastructure; keep G8 BLOCKED until authorized staging evidence exists.
- [ ] Review `docs/qa/security-evidence/gitleaks-history-final-20261226.redacted.json` and the three referenced historical test/local/CI master-key entries. Confirm they were never used outside disposable environments; if provenance is uncertain, rotate affected keys and document the rotation before release. Do not expose the values in tickets or logs. Any Git history rewrite requires explicit owner authorization.

## Operator execution record — 2026-12-26

No native browser UI, screen reader, or staging environment was available to this automated local session. Leave G6 and production G8 blocked until an operator completes the following on the authorized staging build and records evidence.

### Native browser zoom at 200%

1. Open the staging URL in a real desktop Chrome or Edge window. Record browser name/version, OS, display resolution, staging URL, build/image digest, operator and date.
2. Set browser page zoom to **200%** with the browser menu or `Ctrl`+`+`. Confirm the browser reports 200%; do not use CSS zoom, device emulation, screenshots at half viewport, or device-scale-factor changes.
3. Inspect landing, login, dashboard, comparison, quality gates, a long table, an open dialog and mobile/navigation controls. Capture a screenshot at 200% for each route.
4. Record any clipping, overlap, lost labels, horizontal page scrolling, unreachable action, or chart/table that cannot be inspected. Use local table scrolling only for genuinely two-dimensional evidence.
5. Tab and Shift+Tab through each route at 200%. Confirm every control remains visible and keyboard reachable. Retest at 100% after zooming out.

### Screen reader and focus-return review

1. On Windows, use NVDA with Chrome or Edge. Record screen-reader/browser versions and settings. Start at the top of each route and verify banner, navigation, main and footer landmarks plus a useful page heading hierarchy.
2. Read the login form by label. Trigger invalid credentials and verify the concise error is announced once, associated with the form and does not reveal server details. Toggle password visibility and verify the control name/state.
3. Open the mobile navigation dialog and any project/gate dialog. Verify dialog name, focus containment, Escape close and return of focus to the invoking button. Repeat with keyboard only.
4. Inspect charts using their accessible summaries and adjacent data tables. Confirm measured count, units and unavailable-data explanations are conveyed without relying on colour.
5. Record the exact route, action, expected announcement, observed announcement and pass/fail. Attach a short screen recording or notes for failures.

### Focus and rendered contrast

1. At normal zoom, keyboard-test Tab, Shift+Tab, Enter, Space, Escape, menu arrow keys where applicable, project selector, metric selector, table region and pagination. Record route and focus target after every dialog/menu closes.
2. Measure actual rendered foreground/background pairs for body text, muted text, links, primary/secondary buttons, regression badges, focus rings, disabled controls and errors. Include hover, focused, active and disabled states. Use a WCAG contrast analyzer against rendered pixels; record sampled colours and ratio. Target 4.5:1 for normal text and 3:1 for large text and essential UI boundaries/focus indicators.
3. Do not infer contrast from token names or source hex values when opacity or compositing affects the displayed colour. Keep separate rows for each state and attach screenshots.

## Staging operations checklist

Run these only in an authorized staging environment with synthetic or approved non-customer data. Record target, operator, date, image digests, runbook revision and attached logs. Do not copy secret values into this file.

| Area | Operator action | Evidence required | Status |
|---|---|---|---|
| Ingress and proxy trust | Confirm TLS termination, canonical host and forwarded-header trust restricted to actual ingress addresses. Send spoofed `Forwarded`, `X-Forwarded-For`, `X-Forwarded-Proto` and host headers from an untrusted source; verify identity, secure-cookie behavior and generated URLs do not trust them. | Ingress revision, trusted CIDRs, redacted request/response log and test source location. | BLOCKED — staging access required |
| Secrets and key rotation | Load secrets through the authorized secret store. Confirm missing/invalid-key startup rejection, key IDs/versioning, no secret in logs, provider-key write-only responses, and old/new overlap. Re-encrypt a synthetic credential, read it after rotation, then remove the prior key only after an inventory confirms no records require it. | Store policy/version, redacted audit events, record counts, retirement decision and restore test. | BLOCKED — staging secret store required |
| Distributed rate limiting | Run at least two backend replicas against the shared atomic limiter. Send concurrent requests across both replicas, including trusted/untrusted forwarded-address cases. Verify one shared threshold, expiry, bounded storage and behavior when the limiter is unavailable. | Replica IDs, request counts/timestamps, expected/observed limit, store metrics and redacted logs. | BLOCKED — shared staging infrastructure required |
| Backup and restore | Create a protected staging backup, restore to an isolated database, apply compatible migrations and verify indexes, ownership boundaries, historical runs, comparison evidence and encrypted provider-key readability with the authorized key set. | Backup identifier (no credentials), restore target, checksums/counts, migration output and application smoke evidence. | BLOCKED — staging backup store required |
| Rollback | Rehearse rollback to recorded previous image digests after forward migration. Verify schema/data readability or execute the documented restore path; preserve key overlap and verify health/readiness recovery. | Forward/rollback digests, migration compatibility, timestamps, health checks and rollback operator. | BLOCKED — staging deployment required |

Local synthetic Compose backup/restore and key-rotation tests do not satisfy these staging rows.

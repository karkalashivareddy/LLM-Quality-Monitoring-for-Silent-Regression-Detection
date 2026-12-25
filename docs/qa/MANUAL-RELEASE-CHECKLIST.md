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

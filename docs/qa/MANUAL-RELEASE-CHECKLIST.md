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

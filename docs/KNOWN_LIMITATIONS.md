# Known Limitations — 2026-12-11

This list reflects current source inspection and executed verification. See `docs/qa/IMPLEMENTATION_STATUS.md` and `docs/qa/RELEASE_READINESS.md` for the latest gates.

## Release-blocking gaps

1. **Image vulnerability review.** Docker Scout reports 0 critical and 2 high frontend runtime-image findings after package updates. The backend image scan did not complete, so its status is unknown.
2. **Browser and accessibility review.** CUA browser access failed because the browser host was unavailable. Responsive, keyboard, reduced-motion, contrast, screen-reader and WCAG 2.2 AA behavior remain unverified. No screenshot was captured.
3. **Production key operations.** Legacy provider credentials were not inspected or migrated; master-key rotation, backup/recovery and rollback are not implemented.
4. **SSRF network behavior.** Tests reject selected private/reserved address forms and redirects are disabled; DNS rebinding, resolver pinning and production proxy/ejection behavior are not verified.
5. **Auth and lifecycle coverage.** Auth/BOLA tests now cover key boundaries including VIEWER dataset writes, but not every changed controller/role combination or all cancellation/failure races.
6. **Production deployment.** Compose local stack passed, but production topology, TLS/reverse proxy, secret store, scaling, backups and monitoring are not validated.

## Quality and operations

7. **Frontend lint warnings.** `npm.cmd run lint` exits 0 with five warnings: four Fast Refresh export notices and one state-in-effect notice.
8. **Image policy.** Frontend image is non-root and has no critical findings, but Docker Scout policy remains failed due two high findings, 17 copyleft-licensed packages and missing supply-chain attestations.
9. **Rate limiting is process-local.** Use a single backend instance or enforce shared rate limiting at a gateway before horizontal scaling.
10. **Async trace and retention policy.** Correlation across queued execution and audit-log retention require operational decisions.
11. **Provider behavior.** Tests use local stubs/mock providers; no live external provider credentials or calls were used.
12. **UI validation.** Quality Gates follows the supplied purple/lavender reference direction and the bundle is split by route; the full route set was not reviewed visually in a browser.

## Verified current gates

- Backend: `mvn -B verify` passes, 219 tests, 0 failures/errors/skips, JaCoCo line coverage 86.59% (minimum 80%).
- Frontend: 8 tests pass; type-check and production build pass; npm audit reports 0 vulnerabilities.
- Compose: MongoDB replica set, backend and frontend health checks pass on isolated ports; frontend runs as UID 101 and serves the SPA fallback.

# Known limitations

This file describes the current hardening candidate. Commands, results and open gates are in [verification](VERIFICATION.md).

- **Public and local deployments differ.** Vercel builds the frontend-only showcase, with illustrative sample analysis and no authentication API calls. Authenticated evaluation requires the local Spring Boot API and MongoDB replica set. The ordinary Vite development mode expects that API and logs a failed refresh request when it is absent.
- **Visual review is incomplete.** Ten changed Windows Chromium snapshots were inspected and accepted; the four-test visual suite passed afterward. Linux-specific baselines and a full manual keyboard and screen-reader review are still pending.
- **Browser test scope differs.** The 96 passing Chromium/Firefox/WebKit functional tests use synthetic API fixtures. A separate real-backend workflow completed paired mock-provider evaluations and persisted a regression alert. Fixture-backed tests alone do not prove backend integration.
- **Production operations are outside the local project.** Cloud backend deployment, production secrets, TLS ingress, shared rate limiting, backups and restore drills have not been verified. The in-process job runner and rate limiter assume a controlled local or single-instance deployment.
- **External providers are opt-in.** Tests use mock providers and local stubs. No live provider credentials or model calls were used in the reported runs. Network egress and DNS behavior require deployment-specific review.
- **Statistical intervals are approximate.** Tango's paired score interval showed undercoverage in some simulated small-sample scenarios. Continuous noninferiority requires 100 non-degenerate pairs, but a fixed floor cannot guarantee percentile-bootstrap coverage for arbitrary skew or heavy tails. See [methodology](METHODOLOGY.md).
- **Container and supply-chain results are revision-specific.** Historical scan reports cannot certify the images built from this candidate. Fresh backend-image scanning and signed attestations remain unverified.

## Verification completed on this candidate

- Java 21 `mvnw -B verify` passed after the pagination correction: 299 tests, zero failures, errors or skips, and the existing JaCoCo checks passed. A focused authenticated integration test first reproduced an unbounded page request, then passed after the 100-item cap was added.
- Frontend deterministic install, zero-warning lint, 56 unit tests, production build and npm audit passed at the recorded phase checkpoints. npm audit found zero vulnerabilities.
- An isolated Chromium functional browser run passed 29 tests in 19 files. A built showcase browser smoke check made zero API requests and reported zero page errors on public, missing and protected-entry routes.
- The live Vercel showcase returns the configured security headers. With no cloud backend configured, `/api/v1/me` returns 404 with private no-store caching rather than SPA HTML. Built public pages passed axe with zero serious or critical findings under reduced motion; the interactive observation points remain keyboard accessible.

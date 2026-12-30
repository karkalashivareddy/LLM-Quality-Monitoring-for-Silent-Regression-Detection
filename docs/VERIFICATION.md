# Verification and project status

These are local observations for the v1.0.0 release candidate based on published `b006b47` plus the reviewed unpublished changes. They are not remote CI results. The [release checklist](../RELEASE_CHECKLIST.md) tracks the remaining gates.

| Check | Result and scope |
| --- | --- |
| Java 21 backend | `mvnw.cmd -B clean verify`: 323 tests, zero failures, errors or skips; JaCoCo gates passed, 88.92% line and 69.30% branch coverage overall. |
| Frontend | Clean `npm ci`, zero-warning lint, 55 unit tests, TypeScript production build and `npm audit --audit-level=low` passed; audit reported zero vulnerabilities. The one removed unit test exercised only the retired hosted showcase mode. |
| Functional browsers | Checked-in Chromium, Firefox and WebKit configuration: 96/96 fixture-backed functional cases passed with two workers. Windows Chromium visual suite: 4/4 after inspecting and updating two desktop snapshots; mobile snapshots were retained. Fixture tests do not prove backend integration. |
| Accessibility | Automated axe checks across the route suite found no serious or critical findings. The owner manually verified native Chrome 200% zoom on landing, sign-in, dashboard and comparison report, finding no blocking clipping, overlapping controls, unusable navigation or inaccessible form fields. Human assistive-technology review remains outside this evidence. |
| Real local workflow | Isolated Docker Compose stack built and passed health checks. Real frontend/API/MongoDB mock-provider workflow covered sign-in, project, dataset, prompt, model, two evaluations, comparison, persisted alert, acknowledgement, trends, reload and logout. A degraded 24-pair candidate yielded REGRESSION; reversing it yielded IMPROVEMENT. An insufficient 24-pair comparison yielded INCONCLUSIVE. A separate 200-pair comparison yielded PASS. |
| Persistence and recovery | After backend recreation with bootstrap disabled, the existing account signed in and the persisted PASS report remained available. Isolated `mongodump`/`mongorestore` reproduced 354 documents; the original isolated database was retained. No user database volume was deleted. |
| Container and secret scans | Rebuilt backend Alpine 3.24 image digest `sha256:c4d90f84c050c285f1813d255e8ffdfcfd254fc4b4ffaa76e0f8c3e7d7d10720` and frontend Alpine 3.25 image digest `sha256:5fcd4a7c5e5ca01509c2feb4e2ae04e6ff212acdb61b86e01e4c5094c7da5495` each reported zero OS/library vulnerabilities in completed Trivy scans. Gitleaks found zero in current source. Its 16 historical findings all point to mock access-token literals in removed test fixtures; no evidence linked those literals to live credentials. |
| Controlled performance | Lighthouse 13.9.1 against local production Compose, fresh Chrome profiles and identical settings: landing desktop n=2 score 95, median LCP 1.39 s; landing mobile n=3 score 67–72, median LCP 3.54 s and median TBT 0.89 s; sign-in desktop n=2 score 97–98, median LCP 1.2 s; sign-in mobile n=2 score 78–79, median LCP 5.49 s. CLS was zero in all runs. These measurements do not support the older 92 mobile claim. |

## Scope and open checks

- The local Docker host exhausted its default address pools, so the isolated rehearsal used an external network override. The checked-in default Compose network is unchanged. A clean checkout passed fresh `npm ci`, production build, Compose configuration validation and `git diff --check`.
- Linux visual baselines and human screen-reader review remain outside this completed evidence. Browser fixture checks and local synthetic workflows do not establish live-provider behavior.
- Remote CI, the final release commit and GitHub release remain pending. Production ingress, external credential stores, paid provider calls, multi-instance operation and user-managed backup operations are outside the verified local scope.

Generated scan, browser and performance reports remain local under ignored `artifacts/`. Approved visual baselines remain under `frontend/tests/`.

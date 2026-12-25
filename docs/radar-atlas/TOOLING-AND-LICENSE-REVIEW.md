# Tooling and license review

Date: 2026-12-24

## Existing project toolchain

The project lockfiles and Maven wrapper remain the source of dependency versions. `@axe-core/playwright` is the only new frontend development dependency from this verification work; backend dependency updates are recorded below.

| Tool | Detected version | Compatibility evidence |
|---|---:|---|
| Java | Temurin 21.0.13.1 | Maven compiled with `--release 21`; full verify passed |
| Spring Boot | 3.5.16 | Maven parent; Temurin 21 verify passed (255 tests, JaCoCo thresholds met) |
| Springdoc OpenAPI | 2.10.2 | Compatible Spring Boot 3.5 line; upgraded from 2.6.0 |
| Netty | 4.1.142.Final | Explicitly pinned after Scout flagged 4.1.136.Final; full Maven verify passed |
| Maven | Repository wrapper | `backend/.mvn/wrapper` and `mvnw.cmd`; full verify passed |
| Node.js | 24.19.0 | Existing Vite 8 and TypeScript 7 lockfile install/build passed |
| npm | 11.17.0 | `npm ci` completed from `frontend/package-lock.json` |
| React | 19.3.1 | Existing locked dependency; tests and production build passed |
| TypeScript | 7.0.2 range | Existing locked dependency; production typecheck passed |
| Vite | 8.4.1 | Existing locked dependency; production build passed |
| Playwright | 1.65.2 | Existing locked dependency; 21 E2E tests passed across Chromium, Firefox and WebKit |
| Docker Desktop | 4.101.0 / Engine 29.10.1 | Testcontainers connected to Linux engine and started MongoDB 7 replica-set fixtures |
| MongoDB | 7.0 Testcontainers image | Backend integration tests and Maven verify passed |

`npm ci` reported zero vulnerabilities in the audited dependency tree. Existing lint completes with five warnings; these are the four Fast Refresh export-boundary warnings and the model-dialog state-update-in-effect warning. They were present in the baseline and were not suppressed.

## Container image update and license review

- Frontend runtime is built from Alpine 3.25 with the Alpine `nginx` package, runs as the `nginx` service user, and passed an `nginx -t` configuration check. Alpine 3.25 is a supported stable branch ([Alpine release table](https://www.alpinelinux.org/releases/)); its BusyBox and musl package versions cleared the findings reported for the previous Alpine 3.24 image.
- The NGINX source is distributed under the 2-clause BSD license; BusyBox is GPL-2.0-only. The frontend runtime scan includes the actual installed APK package inventory. The image is 6.1 MB in the local linux/amd64 build.
- `docker scout cves llmq-frontend:local-audit --only-severity critical,high`: **PASS, no vulnerable packages detected** (full severity summary also reports zero medium/low). The Debian bookworm trial was reverted after its fresh scan reported 2 critical and 19 high findings.
- Backend image digest `b171b6b88aed` (198 MB, 192 packages) has a fresh Docker Scout report of 7 critical and 4 high findings across 7 packages. The flagged dependencies are Spring Framework 6.2.19, Spring Boot 3.5.16 and JJWT 0.12.6. Scout lists no public fix for these CVEs; Netty findings cleared at 4.1.142.Final. `spring-webflux` supports the existing OpenAI-compatible WebClient integration. See the latest PROGRESS entry for CVEs and applicability notes.
- Spring Boot 3.5.16 is the final Spring Boot 3 OSS release ([Spring announcement](https://spring.io/blog/2026/06/25/spring-boot-3-5-16-available-now/)). The 3.x major version is retained to honor the project stack requirement; production release should revisit the major-version constraint because Boot 3.5 OSS updates have ended.

## Automated accessibility test dependency

- Added `@axe-core/playwright` 4.14.1 as a development-only dependency for Playwright accessibility scans; it is not imported by application code or included in the production bundle.
- License: MPL-2.0, verified from the npm package metadata. Source: `https://github.com/dequelabs/axe-core-npm`.
- Runtime compatibility: package metadata requires Node.js >=22.12; this worktree uses Node.js 24.19.0. Its peer dependency accepts Playwright Core >=1.0; the project uses locked Playwright 1.65.2.

## Anthropic frontend-design skill

- Source: `https://github.com/anthropics/skills/tree/719bc4d770751e89b8937629f83a2f87bcdef070/skills/frontend-design`
- Pinned upstream commit: `719bc4d770751e89b8937629f83a2f87bcdef070`.
- The upstream `SKILL.md` and `LICENSE.txt` were fetched and checked against the kit copy. Git blob hashes match for both files.
- Apache License 2.0 is included beside both project-local installations: `.agents/skills/frontend-design/` for repository agent discovery and `.claude/skills/frontend-design/` for Claude Code project discovery. Each includes provenance.

## Backend Scout findings: advisory review (2026-12-25)

The last recorded backend image digest is `b171b6b88aed` (Spring Boot 3.5.16, Spring Framework 6.2.19, JJWT 0.12.6). Scout reported 7 critical and 4 high *artifact findings* across seven packages. Those labels are scanner severity, not the upstream advisory severity. The 11 artifact findings map to nine distinct CVEs because Boot CVE-2026-59414 appears in both `spring-boot-autoconfigure` and `spring-boot-actuator-autoconfigure`. The current image must be rebuilt and rescanned after the source changes; this review does not claim the prior digest was cleared.

| CVE / affected artifacts and versions | Upstream severity and exploit preconditions | Repository evidence / disposition | Fix status and residual |
|---|---|---|---|
| [CVE-2026-59313](https://spring.io/security/cve-2026-59313/), `spring-webmvc` 6.2.19 | Spring: LOW. Requires MVC functional `RouterFunction` + `ServerResponse.sse`, attacker-controlled plain-text data streamed to other users. | Source search found no `RouterFunction`, `ServerResponse.sse`, or SSE controller. Not reachable through current application routes. | Framework 7.0.9 OSS; 6.2.20 is Enterprise Support only. Dependency finding remains until supported Framework update. |
| [CVE-2026-47890](https://spring.io/security/cve-2026-47890/), `spring-webmvc` and `spring-webflux` 6.2.19 | Spring: LOW. Requires SSE view-fragment streaming of attacker-controlled data. | No SSE view-fragment path exists in backend source. | Framework 7.0.9 OSS; 6.2.20 Enterprise Support only. Finding remains. |
| [CVE-2026-47884](https://spring.io/security/cve-2026-47884/), `spring-webmvc` 6.2.19 | Spring: MEDIUM. Requires `XsltView`, a catch-all `/**` mapping that renders views, and implicit view names. | No `XsltView` or catch-all MVC view mapping is present. API controllers return JSON. | Framework 7.0.9 OSS; 6.2.20 Enterprise Support only. Finding remains. |
| [CVE-2026-47892](https://spring.io/security/cve-2026-47892/), `spring-webflux` 6.2.19 | Spring: MEDIUM. Requires WebFlux functional endpoints deployed with DispatcherServlet and a vulnerable preflight header-predicate path. | Spring MVC is the servlet application; no WebFlux functional router exists. WebFlux is retained for the provider WebClient. | Framework 7.0.9 OSS; 6.2.20 Enterprise Support only. Finding remains. |
| [CVE-2026-47893](https://spring.io/security/cve-2026-47893/), `spring-webflux` 6.2.19 | Spring: LOW. Requires the WebFlux WebSocket handshake service and sensitive headers exposed through exception reasons. | No WebSocket handler or endpoint exists. | Framework 7.0.9 OSS; 6.2.20 Enterprise Support only. Finding remains. |
| [CVE-2026-47889](https://spring.io/security/cve-2026-47889/), `spring-web` 6.2.19 | Spring: MEDIUM. Requires WebFlux running with Jetty 12 Core reactive adapter. | Runtime uses servlet MVC with Tomcat; no Jetty dependency or Jetty reactive adapter is configured. | Framework 7.0.9 OSS; 6.2.20 Enterprise Support only. Finding remains. |
| [CVE-2026-59282](https://spring.io/security/cve-2026-59282/), `spring-beans` 6.2.19 | Spring: MEDIUM. Requires user-controlled Spring property binding into an object containing a self-populating `List` whose elements expose nested properties. | Search found no `@ModelAttribute`, `DataBinder`, `BeanWrapper`, or `DirectFieldAccessor` use; request bodies bind to ordinary DTOs. This is code-path evidence, not a dependency fix. | Framework 7.0.9 OSS; 6.2.20 Enterprise Support only. Finding remains. |
| [CVE-2026-59414](https://spring.io/security/cve-2026-59414/), Boot 3.5.16 `spring-boot-autoconfigure` + `spring-boot-actuator-autoconfigure` | Spring: CRITICAL. Affected Boot 3.5.0–3.5.17 when authorization rules use `EndpointRequest` or `PathRequest` matchers with trailing slash normalization. | `SecurityConfig` uses explicit string matchers; source contains no `EndpointRequest` or `PathRequest`. Added route regression coverage for slash variants. No claim that the library CVE is fixed. | Boot 3.5.18 is Enterprise Support only; Boot 4.0.10 is the OSS fix. The repository's Boot 3 requirement blocks the public major-version fix. This remains a release-policy blocker. |
| [CVE-2026-142242](https://github.com/advisories/GHSA-j78m-9g88-c867), current `jjwt-impl` 0.12.7 (advisory range `<=0.13.0`) | GitHub: HIGH. JWE decompression can exhaust memory when an attacker knows the recipient public key and submits a highly compressible RSA-OAEP/RSA1_5/ECDH-ES JWE. | Project accepts signed HMAC tokens only, never JWE; `JwtService` explicitly empties the parser `zip()` algorithm set, and a compressed-token rejection test passes. | GitHub lists no patched version through 0.13.0. This application-level mitigation does not clear Scout or replace an upstream fix; retain finding and re-evaluate when a patched release exists. |

Spring's published severities and affected conditions are linked above. Do not close Scout findings from applicability analysis alone. Boot and Framework updates available only through Spring Enterprise Support were not imported: no entitlement was supplied and the dependency/license review does not authorize a commercial dependency. Moving to Boot 4 would also violate the tracked Boot 3 stack constraint. The image findings therefore remain a release risk even where the vulnerable code path is absent or disabled.

## Secret store and key rotation

The `prod` profile imports a mounted Spring config tree from `SECRETS_DIR` (default `/run/secrets/`). Expected file names are `JWT_SECRET`, `CRYPTO_MASTER_KEY`, `CRYPTO_CURRENT_KEY_ID`, `CRYPTO_PREVIOUS_KEYS`, `CRYPTO_LEGACY_KEY`, `LOGIN_THROTTLE_HMAC_SECRET`, `RATE_LIMIT_HMAC_SECRET`, and `CORS_ALLOWED_ORIGINS`. Secret values are synthetic in integration tests; no production secret is read. Production startup rejects short signing/HMAC keys, malformed AES keys, localhost CORS origins, and insecure cookies.

Credential envelopes now carry a key id. Rotation runbook: mount the new 32-byte base64 key as `CRYPTO_MASTER_KEY`, set a fresh `CRYPTO_CURRENT_KEY_ID`, supply the old key as `CRYPTO_PREVIOUS_KEYS=old-id=base64` for versioned envelopes and `CRYPTO_LEGACY_KEY` for pre-versioned records, validate the secret mount and database backup/restore plan, then enable `CRYPTO_ROTATE_ON_STARTUP=true` for one controlled maintenance run. The migration reads project-scoped model records and uses project/id/old-ciphertext compare-and-set updates; plaintext is never logged. Keep previous keys available until a post-migration inventory verifies no records need them. This code path was unit/configuration tested locally; no production migration was run.

Rate-limit counters are atomically shared through MongoDB and expire via migration V4's TTL index. The filter ignores forwarded headers; the deployment edge must supply the real client address as `remoteAddr` or enforce client-aware limits itself. Mongo failure does not fall back to a process-local allow path.
- No upstream script or plugin installer was run.

## Amplicode Spring Skills review

- Reviewed source: `https://github.com/Amplicode/spring-skills/tree/bf19b3c41423a81dd5c2870c407110df846b56b7`.
- Pinned revision: `bf19b3c41423a81dd5c2870c407110df846b56b7`.
- No LICENSE file was present in the inspected repository tree, so its skill text was not copied into this project.
- The repository offers several JPA/JDBC-oriented workflows and optional Spring MCP integration. This application uses Spring Data MongoDB and has no Amplicode MCP connection, so those recipes are not directly compatible as a default workflow.
- The included project-specific `.agents/skills/llmq-backend/SKILL.md` remains the backend workflow. It explicitly requires project scoping, immutable evidence, statistical validation and MongoDB-aware tests.

## Runtime cleanup

After the Maven/Testcontainers baseline finished, `docker image prune --all --force` removed images not referenced by any container and reclaimed 9.188 GB. Images still referenced by containers and all volumes were retained.

## Fresh image scan evidence — 2026-12-25

The current backend image was rebuilt at digest `sha256:0b76a0ba8b9f8e14fc976e3dc2119a5c1374bcefa3394370b958cb8be7ea9a49` and indexed by Scout across 192 packages. The exact fresh scan remains **7 critical / 4 high across 7 packages**. The frontend image digest `sha256:b9520e4f5da5afc7b6e291b71c3aa0ecf3cca075b40f439c3225090c4318226d` indexed 22 packages and has **zero vulnerabilities**. Full unfiltered-to-critical/high Scout markdown output is preserved at `docs/qa/docker-scout-backend-20261225.md` and `docs/qa/docker-scout-frontend-20261225.md`. The backend Scout findings remain open and were not suppressed.

## 2026-12-25 — Final advisory and proxy review from 5fcc9f5

Spring advisories and the reviewed GitHub JJWT advisory were checked again on 2026-12-25. The exact Scout inventory has nine unique CVEs (eleven artifact rows): CVE-2026-59313; CVE-2026-47890; CVE-2026-47884; CVE-2026-47892; CVE-2026-47893; CVE-2026-47889; CVE-2026-59282; CVE-2026-59414 (two Boot artifacts); and CVE-2026-142242 (`jjwt-impl`). Spring Framework 6.2.20 and Boot 3.5.18 are Enterprise Support-only fixes for the applicable Spring CVEs. Public alternatives are Framework 7.0.9 and Boot 4.0.10; Boot 4 migration was not performed because the required stack remains Boot 3. Boot 3.5.16 was confirmed as the final OSS 3.5 release. GitHub lists no patched JJWT version through 0.13.0. Findings remain open even where their exploit preconditions are absent in this source tree.

Production configuration now explicitly sets `server.forward-headers-strategy: none`, covered by the synthetic config-tree integration test. This prevents framework processing of untrusted forwarding headers. Rate limiting uses the socket peer and ignores supplied X-Forwarded-For. A production proxy deployment must define a trusted client identity boundary; this isolated environment has no such ingress to validate. Avoid blanket forwarding-header trust.

A rebuilt backend image after the production proxy-header setting passed `docker build --pull` but remains vulnerable: digest `sha256:65161ed0246d112eb3f8a4c4c02f7e2060f15a31346193778a8f1e7ab1f6731e` (linux/amd64, 192 packages), Scout 1.28.0: 7 critical / 4 high across 7 packages, 9 distinct vulnerabilities. The rebuilt image report is `docs/qa/docker-scout-backend-20261225-final.md`. The latest scan of the frontend image remains 0 findings across 22 packages; report `docs/qa/docker-scout-frontend-20261225-final.md`. Neither finding set was suppressed.

### Additional official advisory check (2026-12-25)

The current Spring advisory index was checked after the image scan, because its feed contains newer December advisories than the Scout result. CVE-2026-123897 is an additional **HIGH** Spring Framework advisory for Framework 6.2.0–6.2.21 (the image has 6.2.19); it requires `DataBinder` direct-field binding of untrusted input into an array/List. Repository search found no `DataBinder`, `initDirectFieldAccess`, `@InitBinder`, or direct-field binder configuration. The application binds JSON request bodies to DTOs. This makes the described code path absent, but does not patch the vulnerable dependency. The public fix is Framework 7.0.11; 6.2.22 is Enterprise Support only. [Official CVE-2026-123897 advisory](https://spring.io/security/cve-2026-123897/).

The current CRITICAL Boot advisory CVE-2026-59411 affects Boot 3.5.0–3.5.17 only when a servlet Actuator application runs on Cloud Foundry and relies on Boot's default security chain. This project defines its own `SecurityFilterChain`; no Cloud Foundry deployment is in this task. CVE-2026-59414 remains the scanner-reported Boot critical: Boot 3.5.0–3.5.17 is affected when `EndpointRequest`/`PathRequest` matcher rules are used with the trailing-slash path form; this repository uses explicit string matchers. The Boot 3.5.18 fix is Enterprise Support only; Boot 4.0.10 is the public fix. [CVE-2026-59411](https://spring.io/security/cve-2026-59411/), [CVE-2026-59414](https://spring.io/security/cve-2026-59414/).

The Spring advisory pages rate CVE-2026-59313, CVE-2026-47890, CVE-2026-47884, CVE-2026-47892, CVE-2026-47893, CVE-2026-47889 and CVE-2026-59282 LOW or MEDIUM and give their matching conditional exploit paths. Scout's generated metadata labels several of these as Critical/9.8. Both views are retained; no finding is downgraded or suppressed based on this discrepancy. For the Spring Framework 6.2 line, Spring lists 6.2.20 as Enterprise Support only (7.0.9 OSS at the time of these advisories). The JJWT HIGH remains without a patched release. The image-level disposition therefore stays blocked.

Other current high or critical advisories checked against the dependency inventory are not present in this image's dependencies (including Spring LDAP and Spring Integration), or target IDE-only tooling rather than a packaged runtime. They are not counted as Scout findings. Newer medium advisory CVE-2026-59496 does match Framework 6.2.19 by version, but requires wildcard `DataBinder#setAllowedFields`/`setDisallowedFields`; source search found neither API nor `@InitBinder`, so its precondition is absent. Its public fix is Framework 7.0.12; 6.2.22 is Enterprise Support only. [Official CVE-2026-59496 advisory](https://spring.io/security/cve-2026-59496/).
## Boot 4 migration dependency and image review — 2026-12-25

The owner authorized the local Boot 4 migration. The implementation pins the Boot parent/plugin to 4.2.1 and retains Java 21. Boot-managed Spring Framework 7.1.1, Security 7.2.1, Spring Data MongoDB 5.2.1, MongoDB driver 5.13.0 and Jackson 3.1.9 were inspected in the resolved Maven tree. Explicit integration dependencies are springdoc 3.3.1, NetworkNT JSON Schema Validator 3.0.9 and Spring Security Nimbus JOSE; JJWT was removed. Review the official compatibility/source links and migration details in docs/qa/BOOT4-MIGRATION-REVIEW.md. License declarations for the Spring components, springdoc, NetworkNT and JOSE stack are Apache License 2.0; no commercial patch or paid service was downloaded or used. Recheck upstream license and dependency versions during future updates.

Docker Scout 1.28.0 on 2026-12-25 indexed 238 packages in backend image sha256:5e2072b57c9c466fd45cbb1e7082e29141ea7bb3e3f0e8dfaea796bae564b671 and 22 packages in frontend image sha256:b38648de6fef237c27c57aac13363eb3ae10c74e2de9a06a0924d69c59b9a7b2; both current reports show zero findings. Corresponding SPDX SBOMs and report files are in docs/qa/. These scan results apply to the recorded digests and scanner inventory at review time; retain the BLOCKED release verdict for visual, manual accessibility and operational gates. Prior Boot 3/JJWT findings remain documented as historical findings for the superseded image, not silently suppressed.
## Final Boot 4 and container review — 2026-12-25

The final resolved runtime uses Spring Boot 4.2.1 on Java 21 with Framework 7.1.1, Security 7.2.1, Spring Data MongoDB 5.2.1, MongoDB driver 5.13.0 and Jackson 3.1.9. `springdoc` is 3.3.1; JJWT is absent and token handling uses Spring Security Nimbus JOSE. Full dependency tree and compatibility notes are in `docs/qa/BOOT4-MIGRATION-REVIEW.md`.

Current official advisory review: Spring Boot 4.2.1 was announced as addressing four Boot CVEs on 2026-12-17. Spring Framework CVE-2026-123897 affects the documented 7.0.0–7.0.10.1 and 6.2.0–6.2.21 ranges; resolved Framework 7.1.1 is outside those affected ranges. The project's final scanned images contain no reported critical/high/medium/low findings. These are digest-specific scan results, not a claim that all future advisories are impossible. Sources: [Boot 4.2.1 release](https://spring.io/blog/2026/12/17/spring-boot-4-2-1-available-now/), [CVE-2026-123897](https://spring.io/security/cve-2026-123897/), [Spring advisories](https://spring.io/security/).

Docker Scout 1.28.0 on 2026-12-25 scanned the actual local final backend digest `sha256:d2dc2dad4fa3c120461d69df5d690897ed050dac64664572745e9ae5036e0997` (238 packages; 0 findings at all severities) and frontend digest `sha256:66db058c1115361a3fc6155229c2e8086ed3f6eb80db30846919f4d3229b359a` (22 packages; 0 findings). Full reports are `docs/qa/docker-scout-backend-final-20261225.md` and `docs/qa/docker-scout-frontend-final-20261225.md`; SPDX SBOMs are `docs/qa/llmq-backend-final.spdx.json` and `docs/qa/llmq-frontend-final.spdx.json`. No finding was suppressed. Prior Boot 3/JJWT findings belong to superseded digests and remain historical, not silently cleared.

Gitleaks v8.30.1 scanned the current source tree on 2026-12-25: approximately 6.18 MB, no leaks. A full-history scan of the post-handoff final commit is recorded in the release ledger after that scan completes. Scanner container digest: `sha256:c00b6bd0aeb3071cbcb79009cb16a60dd9e0a7c60e2be9ab65d25e6bc8abbb7f`.
Final Gitleaks v8.30.1 follow-up: current source tree at implementation commit 70ccf23 scanned 6,188,052 bytes with no leaks; complete history across 51 commits through that commit scanned 5,109,971 bytes in 58.2 seconds with no leaks. Scanner digest: sha256:c00b6bd0aeb3071cbcb79009cb16a60dd9e0a7c60e2be9ab65d25e6bc8abbb7f. The scan-result documentation added afterward contains only metadata and test results; a second current-tree scan passed. No credentials were exposed.

## Visual follow-up tooling and license check — 2026-12-25

No new skill or runtime package was installed. The existing `.agents/skills/frontend-design`, `llmq-frontend`, and `llmq-backend` instructions were used. The frontend-design provenance is pinned to the upstream Anthropic skills commit recorded in its `UPSTREAM.md`; its included `LICENSE.txt` is Apache-2.0. The project-local skill copies were already present, so no upstream source files were recopied. Existing Playwright Test 1.65.2, `@axe-core/playwright` 4.14.1, Chromium build 1255, Firefox 1572, WebKit 2388, Java 21, Maven wrapper and React/TypeScript/Vite lockfile tooling were reused.

Gitleaks v8.30.1 was run from the already pulled official image (digest `sha256:c00b6bd0aeb3071cbcb79009cb16a60dd9e0a7c60e2be9ab65d25e6bc8abbb7f`); it reported no leaks in the current source tree. Docker Scout CLI 1.28.0 scanned the rebuilt frontend image digest `sha256:f4c0f0dcc2b5fbb5c5e9ec7a4193c4c5650007ef7606ee64d9d4a00739cdb3d2`, finding zero vulnerabilities among 22 packages. The tool noted Scout 1.30.0 is available; no unnecessary global upgrade was made. Final Git-history Gitleaks scan is recorded in the release handoff after commit.

After implementation commit `865b9d1`, Gitleaks 8.30.1 checked the full repository history: 54 commits and approximately 5.29 MB, no leaks. It also rescanned the current source tree (6.35 MB) with no leaks. The final release-handoff commit contains only documentation and is separately covered by a post-commit scan reported in the final handoff.

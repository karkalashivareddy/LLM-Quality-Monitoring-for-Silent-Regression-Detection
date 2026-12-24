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
- No upstream script or plugin installer was run.

## Amplicode Spring Skills review

- Reviewed source: `https://github.com/Amplicode/spring-skills/tree/bf19b3c41423a81dd5c2870c407110df846b56b7`.
- Pinned revision: `bf19b3c41423a81dd5c2870c407110df846b56b7`.
- No LICENSE file was present in the inspected repository tree, so its skill text was not copied into this project.
- The repository offers several JPA/JDBC-oriented workflows and optional Spring MCP integration. This application uses Spring Data MongoDB and has no Amplicode MCP connection, so those recipes are not directly compatible as a default workflow.
- The included project-specific `.agents/skills/llmq-backend/SKILL.md` remains the backend workflow. It explicitly requires project scoping, immutable evidence, statistical validation and MongoDB-aware tests.

## Runtime cleanup

After the Maven/Testcontainers baseline finished, `docker image prune --all --force` removed images not referenced by any container and reclaimed 9.188 GB. Images still referenced by containers and all volumes were retained.

# Tooling and license review

Date: 2026-12-24

## Existing project toolchain

The project lockfiles and Maven wrapper remain the source of dependency versions. No application dependency or global tool was added for this setup.

| Tool | Detected version | Compatibility evidence |
|---|---:|---|
| Java | Temurin 21.0.13.1 | Maven compiled with `--release 21`; full verify passed |
| Spring Boot | 3.3.7 | Existing Maven parent; full verify passed |
| Maven | Repository wrapper | `backend/.mvn/wrapper` and `mvnw.cmd`; full verify passed |
| Node.js | 24.19.0 | Existing Vite 8 and TypeScript 7 lockfile install/build passed |
| npm | 11.17.0 | `npm ci` completed from `frontend/package-lock.json` |
| React | 19.3.1 | Existing locked dependency; tests and production build passed |
| TypeScript | 7.0.2 range | Existing locked dependency; production typecheck passed |
| Vite | 8.4.1 | Existing locked dependency; production build passed |
| Playwright | 1.65.2 | Existing locked dependency; Chromium installed with its CLI and six E2E tests passed |
| Docker Desktop | 4.101.0 / Engine 29.10.1 | Testcontainers connected to Linux engine and started MongoDB 7 replica-set fixtures |
| MongoDB | 7.0 Testcontainers image | Backend integration tests and Maven verify passed |

`npm ci` reported zero vulnerabilities in the audited dependency tree. Existing lint completes with five warnings; these are the four Fast Refresh export-boundary warnings and the model-dialog state-update-in-effect warning. They were present in the baseline and were not suppressed.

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

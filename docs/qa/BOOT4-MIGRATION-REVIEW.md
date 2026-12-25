# Spring Boot 4 migration review

Review date: 2026-12-25
Implementation branch: `codex/radar-atlas-implementation`
Migration baseline: local `a19bdad`; no remote changes were made.

## Decision

The authorized migration uses Spring Boot 4.2.1, Java 21, the Boot-managed Spring Framework, Security, Jackson and MongoDB stacks, springdoc 3.3.1, and NetworkNT JSON Schema Validator 3.0.9. Java 21 is within Boot 4.2's supported Java 17–27 range. Maven and the Boot 4.2 Maven wrapper build complete locally. Exact resolved versions and final test/image evidence are recorded in `RELEASE_READINESS.md` after final verification.

Springdoc's current compatibility table says Boot 4.2.x works with springdoc 3.2.1 through 3.3.x and recommends its latest stable version, 3.3.1. NetworkNT 3.0.9 is the Jackson 3 / Java 17+ line. Replacing validator 1.5.5 also removes its direct Jackson 2 tree API use. No direct Jackson version override is retained.

## Changes and compatibility checks

- Migrated Spring Boot parent and plugin management to 4.2.1; kept Java release 21.
- Changed servlet test imports to Boot 4's MVC test package and replaced removed `@SpyBean` use with `@MockitoSpyBean`.
- Migrated application JSON APIs to Jackson 3 and set the Boot 4 date-time JSON configuration. API, authentication and Mongo integration tests cover the current wire behavior. The historical JSON Schema metric continues to use Draft 2020-12 and has known valid/invalid/invalid-schema tests after its Jackson 3 validator update.
- Changed Mongo configuration to `spring.mongodb.uri`; retained Spring Data's `spring.data.mongodb.auto-index-creation` property.
- Changed production forwarded-header configuration to Boot 4.2's `server.request.header.forwarded.strategy: none`; the migration test asserts the selected property.
- Disabled Springdoc API docs and Swagger UI in the production profile. Local/default profile docs stay enabled.
- Migrated Permissions-Policy configuration to Spring Security's non-deprecated `permissionsPolicyHeader` API.
- Replaced JJWT with Spring Security's Nimbus JOSE JWT support. The implementation explicitly accepts HS256, bounds token size, rejects non-compact-three-part tokens, and permits a current and previous signing key for rotation. JWE, compression, unsigned tokens and unexpected algorithms are not accepted by the application contract.
- Removed obsolete direct Jackson 2, Tomcat 10 and Netty overrides. Runtime dependencies remain Boot-managed unless the project requires an explicit upstream release such as NetworkNT 3.0.9.

## Data, API and security implications

No API DTO names or paths were deliberately changed. Boot 4/Jackson 3 output and Mongo document compatibility are covered by the backend integration suite; preserve the existing database and synthetic token compatibility checks in final evidence. Existing access tokens signed with the former JWT secret remain readable only while that secret is supplied as the configured previous key. Remove it after the documented maximum token lifetime and successful migration window. Do not reuse provider-encryption keys as JWT keys.

Production proxy headers are ignored by default. A deployment that needs public-origin reconstruction must define a trusted ingress design and explicitly set the Boot 4.2 forwarded-header strategy; blanket forwarded-header trust is not approved. Production docs endpoints are disabled. Only health is exposed through Actuator.

## Official sources checked on 2026-12-25

- [Spring Boot 4.2.1 release announcement](https://spring.io/blog/2026/12/17/spring-boot-4-2-1-available-now/)
- [Spring Boot system requirements](https://docs.spring.io/spring-boot/system-requirements.html)
- [Spring Boot 4.0 migration guide](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.0-Migration-Guide)
- [Spring Boot JSON support](https://docs.spring.io/spring-boot/reference/features/json.html)
- [Spring Boot 4.2 release notes and forwarded-header migration](https://github.com/spring-projects/spring-boot/wiki/Spring-Boot-4.2-Release-Notes)
- [Spring Security reference](https://docs.spring.io/spring-security/reference/)
- [springdoc compatibility table and current stable version](https://springdoc.org/)
- [NetworkNT JSON Schema Validator upstream README and Jackson 3 release line](https://github.com/networknt/json-schema-validator/blob/master/README.md)
- [GitHub's JJWT advisory](https://github.com/advisories/GHSA-j78m-9g88-c867)

The source pages are dynamic. The versions and constraints above were captured on the review date; later security releases require another dependency and image review.
## Final local verification — 2026-12-25

backend\mvnw.cmd -B verify passed on Java 21.0.13.1: 269 tests, no failures/errors/skips, and all JaCoCo checks met. The resolved tree is in generated build output backend/target/dependency-tree-final.txt: Spring Framework 7.1.1, Spring Security 7.2.1, Spring Data MongoDB 5.2.1, MongoDB sync driver 5.13.0 and Jackson 3.1.9. No JJWT dependency is present. A production-profile run from the built backend image against disposable MongoDB 7 replica-set returned health 200/UP and returned 404 for API docs and Swagger UI. Synthetic keys only; migrations V1–V4 applied. See the release ledger for the Docker network limitation and remaining operations gates.
## Authoritative final rerun — 2026-12-25

The current resolved Maven tree (`backend\mvnw.cmd -B dependency:tree`) confirms Boot 4.2.1, Spring Framework 7.1.1, Spring Security 7.2.1, Spring Data MongoDB 5.2.1, MongoDB sync driver 5.13.0 and Jackson databind 3.1.9. The latest `backend\mvnw.cmd -B verify` passed 272 tests with no failures/errors/skips and all JaCoCo checks. No `io.jsonwebtoken` / JJWT dependency resolves. This replaces older test counts above; it does not change documented API/data compatibility or production limitations in the release ledger.

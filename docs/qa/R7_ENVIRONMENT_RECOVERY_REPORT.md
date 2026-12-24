# R7 Environment Recovery Report

Date: 2026-12-24

## Baseline and preservation

- Branch: `main`
- HEAD at review start: `24007e4785d10564c1a976d4a98ebc37c7f4c404`
- Existing modified tracked paths at start: `docs/PROGRESS.md`, `frontend/index.html`, `frontend/package.json`, `frontend/src/components/layout/Layout.tsx`, `frontend/src/contexts/theme.tsx`, `frontend/src/index.css`, `frontend/src/pages/landing.tsx`, and `frontend/src/pages/login.tsx`. These were pre-existing completed phases and were preserved.
- Four pre-existing untracked backend artifacts were preserved: `JudgeServiceTest.java.bak`, `PairwiseJudgeTest.java.bak`, `MetricsTest.java.bak`, and `backend/test-output.txt` (full paths are in the baseline Git status). No backend production source or dependency version was changed.
- No Git reset, stash, cleanup, or lock-file deletion was performed. `.git/index.lock` was absent and no Git process was found. `.git` has explicit sandbox deny entries; staging/commit remains unavailable from this workspace. No ACL was changed.

## Docker recovery

Initial checks from the restricted shell showed Docker Desktop installed but stopped, no `com.docker.service` process, WSL status/list access denied, and the default `docker_engine` pipe unavailable. Docker context metadata was also inaccessible from the normal sandbox, so the initial client failure alone could not distinguish a stopped engine from sandbox denial.

Using the supported elevated startup path, Docker Desktop was launched normally and became ready under context `desktop-linux`. Docker reported Desktop 4.101.0 / Engine 29.10.1. Testcontainers successfully discovered `npipe:////./pipe/dockerDesktopLinuxEngine` and launched disposable `mongo:7.0` replica-set containers. Testcontainers/Ryuk stopped its containers at JVM completion; no user volumes or existing containers were deleted.

**Result:** Docker prerequisite recovered for authorized elevated test commands. Normal sandbox access to Docker configuration/WSL remains restricted.

## Maven recovery

`mvn` is not installed; the repository wrapper is available. `USERPROFILE` and `HOME` resolve to `C:\Users\karka`, but an initial Maven invocation used `JAVA_HOME=C:\Program Files\Java\jdk-25` despite `java.exe` on `PATH` reporting Java 21. That exposed JaCoCo 0.8.12 class-file incompatibility against JDK 25 (major version 69). This was an environment mismatch, not an application test result.

Subsequent Maven commands explicitly set `JAVA_HOME` and `PATH` to the documented JDK 21 at `C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot` and passed `-Dmaven.repo.local=$env:USERPROFILE\.m2\repository`. Maven then compiled and ran against the writable user-scoped repository.

Results:

- `AuthFlowIntegrationTest`: **PASS**, 10 tests, using JDK 21 and disposable Testcontainers MongoDB.
- `AuthBrowserReviewTest`: **PASS**, 1 test; this invokes Chromium against the actual Spring test server and disposable Mongo fixture. It verified login, refresh-cookie rotation on reload, and logout/protected-route redirect.
- Earlier browser harness attempts failed because of a reused Vite port, an overbroad local-storage assertion (the app stores a theme preference), a startup refresh 401 included in the reload assertion, and a mobile-hidden logout control. Each was isolated and corrected; the passing test uses a dedicated port and no trace capture.

The wrapper command that passed the final browser test was:

```powershell
$env:JAVA_HOME = 'C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot'
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
.\mvnw.cmd "-Dmaven.repo.local=$env:USERPROFILE\.m2\repository" -Dtest=AuthBrowserReviewTest test
```

## Reproducibility and remaining limits

`AuthBrowserReviewTest` creates a UUID-named user with a random password inside its Testcontainers test database. The credentials are passed in process memory to Playwright and are not logged or recorded in traces. The test profile has `COOKIE_SECURE=false` because the browser uses HTTP loopback; this is not a production cookie configuration. The isolated fixture user does not exist in the normal local application database.

The initial Docker/Maven environment blockers are resolved for the approved test invocation. Workspace Git write restrictions remain. Firefox and WebKit were not run. No application source was edited as part of environment recovery.

## Frontend review tooling

The locally installed `frontend-design` skill was available under the configured agent skills path and its instructions were read for the visual review. Existing Playwright was used; no skill collection or package was downloaded/installed. The current frontend dependency list has no axe-core dependency, so an axe scan was not performed or claimed. Existing Recharts, Framer Motion and Lucide packages were left unchanged.

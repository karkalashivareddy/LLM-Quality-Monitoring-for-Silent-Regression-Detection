# Disposable local demo workspace

The public Vercel site is a frontend showcase. Its sample analysis is illustrative and does not have a hosted private-workspace backend. A full demo login is available only after provisioning the separate local Compose stack described here.

## Scope and safeguards

- The provisioning utility accepts only `mongodb://127.0.0.1:39017/llmq?directConnection=true` and checks the disposable bootstrap administrator, the single seeded project, and the project's name and description before writing.
- The created account has account role `VIEWER` and project membership `VIEWER`. The normal authentication API verifies its password. The provisioner also checks that project creation and model-configuration writes return `403`.
- The project uses deterministic mock-provider results. The viewer cannot execute evaluations, change provider credentials, acknowledge alerts, or delete the project through the project-scoped APIs.
- The generated credential file is `frontend/public/local-demo.json`. It is ignored by Git and appears only in a locally rebuilt frontend. Do not include it in a source archive or deploy it to the public Vercel showcase.
- The repository Compose configuration binds the demo frontend, API and MongoDB ports to `127.0.0.1`; keep those loopback bindings when you create local overrides.

## Reproduce

1. Start a **new disposable** Compose project on frontend port `39080`, backend port `19081`, and MongoDB port `39017`, with independent random `JWT_SECRET`, `CRYPTO_MASTER_KEY`, and a one-time bootstrap administrator. Keep the environment file outside this repository. If Docker's default address pools are exhausted, use a separate Compose override with an unused explicit subnet. Do not attach the demo stack to another project's MongoDB network.
2. Run the existing `frontend/tests/seed-local-review-data.mjs` against the disposable frontend with its bootstrap administrator credentials supplied through `LLMQ_SMOKE_URL`, `LLMQ_SMOKE_EMAIL`, and `LLMQ_SMOKE_PASSWORD`. It creates a project and records real deterministic mock-provider evaluation evidence through the application. The project's name and description must match the provisioner's guard.
3. Supply the newly created project ID to `backend/provision-disposable-demo.ps1 -ProjectId <id>`. The helper generates a password, stores its Argon2 hash, verifies the account with the real login endpoint, checks viewer read and write restrictions, then writes the Git-ignored local credential file. It does not print the password.
4. Rebuild and restart **only** this disposable project's frontend container so `local-demo.json` is copied into the local image. Open `http://127.0.0.1:39080/login`. The “Explore the demo workspace” section displays the local credentials and a working sign-in action.
5. Disable administrator bootstrap and remove its password from the disposable environment file after initial provisioning. Keep the generated demo account in the isolated MongoDB volume for local review.

The local credential file is intentionally served to anyone who can reach the disposable frontend. Bind or firewall the demo ports to the intended local review environment. The public repository does not contain the demo password or the isolated database volume.

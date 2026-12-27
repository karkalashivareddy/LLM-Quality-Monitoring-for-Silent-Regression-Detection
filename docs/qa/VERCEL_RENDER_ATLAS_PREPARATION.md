# Vercel, Render and MongoDB Atlas preparation

This is configuration preparation. No cloud service has been created or changed by this document.

## Frontend on Vercel

Set the Vercel project root directory to `frontend` so it reads `frontend/vercel.json`. Use the Vite build and `dist` output. Set the **server-side Vercel environment variable** `BACKEND_URL` to the actual HTTPS origin of the authorized Render backend, without a trailing slash. Do not set `VITE_API_BASE` for this same-origin routing arrangement: the browser already calls `/api/v1`.

The first route in `vercel.json` forwards `/api/*` to `${BACKEND_URL}/api/*`, preserving the existing Spring API paths and cookie-facing origin. The filesystem route serves built assets; the final route serves `index.html` for direct visits to React Router paths. Response headers match the container frontend's security policy, and API responses are marked non-cacheable. No backend hostname or credential is committed.

Vercel expands environment variables in route destinations only when they are listed in the route's `env` array. An unset `BACKEND_URL` leaves a literal placeholder, so it must be configured before a preview or production deployment can verify the API. See [Vercel route environment variables](https://vercel.com/docs/project-configuration/vercel-json#using-environment-variables-in-routes) and [Vercel rewrites](https://vercel.com/docs/routing/rewrites).

## Backend on Render

`render.yaml` prepares a Docker web service from `backend/Dockerfile` with Java 21, the `prod` Spring profile, port 8080 and an HTTP health check at `/actuator/health`. The production profile still requires a secret directory. On Render, upload secret files at runtime under `/etc/secrets/` with these exact file names and values:

| Secret file | Required value |
|---|---|
| `MONGODB_URI` | Authorized MongoDB Atlas connection string for the MongoDB 7-compatible replica set and database. |
| `JWT_SECRET` | A newly generated strong signing secret. |
| `CRYPTO_MASTER_KEY` | Base64 encoding of exactly 32 newly generated random bytes. |
| `LOGIN_THROTTLE_HMAC_SECRET` | A separate newly generated secret. |
| `RATE_LIMIT_HMAC_SECRET` | A separate newly generated secret. |
| `CORS_ALLOWED_ORIGINS` | Exact allowed frontend origin, beginning with `https://llm-quality-monitoring-for-silent-r.vercel.app`; add authorized preview origins deliberately. |

The Render configuration points `SECRETS_DIR` to `/etc/secrets/`. Render makes uploaded secret files available there at runtime; do not add their contents to Git or to the Docker image. See [Render runtime secret files](https://render.com/docs/docker-secrets#accessing-secret-files-at-runtime) and the [Render Blueprint reference](https://render.com/docs/blueprint-spec).

Provision Atlas access for the Render service and verify TLS, replica-set connectivity, backups and the least-privilege database user. Keep `BOOTSTRAP_ADMIN_ENABLED=false` except during an authorized one-time administrator provisioning operation; clear the bootstrap credentials immediately afterwards. Verify `/actuator/health`, sign-in, refresh-cookie behavior, project scoping and a persisted evaluation workflow through the Vercel origin before release.

The isolated local Docker environment currently has a MongoDB 7 replica set and Spring API listening on `127.0.0.1:27017` and `127.0.0.1:8080`; backend health returned HTTP 200 and the frontend proxy returned the expected unauthenticated HTTP 401 from `/api/v1/me`. This verifies local service and proxy reachability only. The live Vercel site was reachable but its `/api/v1/me` previously returned 404; Render and Atlas project configuration and credentials remain unavailable. No cloud deployment or production login is claimed.

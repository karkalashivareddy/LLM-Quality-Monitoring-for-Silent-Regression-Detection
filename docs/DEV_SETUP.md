# Development Setup

Phase 1 runs on Windows with Java 21, the Maven wrapper, and MongoDB 7 as a single-node replica set. Docker Desktop must be using the Linux container engine.

## Prerequisites

- JDK 21 at `C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot`
- Docker Desktop and Docker Compose

Set Java for the current PowerShell session:

```powershell
$env:JAVA_HOME = 'C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot'
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
java -version
```

## Start MongoDB

From the repository root:

```powershell
docker compose up -d mongo mongo-init
docker compose exec mongo mongosh --quiet --eval "rs.status().ok"
```

The second command should print `1`. The compose file initializes replica set `rs0` for local development; it is not configured for production use.

## Configure and run the backend

Create a fresh 48-byte signing key for the local process and set the service environment:

```powershell
$bytes = New-Object byte[] 48
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$env:JWT_SECRET = [Convert]::ToBase64String($bytes)
$env:MONGODB_URI = 'mongodb://localhost:27017/llmq?replicaSet=rs0'
$env:SERVER_PORT = '8081'
$env:COOKIE_SECURE = 'false'
$env:CORS_ALLOWED_ORIGINS = 'http://localhost:5173'
```

`COOKIE_SECURE=false` is read only by the `local` profile; the default profile uses Secure cookies. Do not use the local profile or test signing keys in a deployed environment.

From `backend`:

```powershell
.\mvnw.cmd -q -DskipTests test-compile
.\mvnw.cmd test
.\mvnw.cmd verify
.\mvnw.cmd -Dspring-boot.run.profiles=local spring-boot:run
```

The test profile supplies an isolated test-only JWT key. Integration tests use Testcontainers MongoDB and do not call live LLM providers.

## Runtime endpoints

When the application starts on port 8081:

```powershell
curl.exe -I http://localhost:8081/actuator/health
curl.exe -sS http://localhost:8081/v3/api-docs
curl.exe -I http://localhost:8081/swagger-ui/index.html
```

Only the health actuator endpoint is exposed; health details are hidden. The API docs and Swagger UI are public in this development scaffold. HSTS is sent only over secure requests.

Phase 1 implements authentication and project membership endpoints only. User registration, evaluation runs, model providers, metrics, and the frontend are not implemented.

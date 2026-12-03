# Development Setup

## Prerequisites

### Java 21
```bash
# Windows (using winget)
winget install EclipseAdoptium.Temurin.21.JDK

# Or download from https://adoptium.net/temurin/releases/
```

Set `JAVA_HOME`:
```powershell
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-21.0.13.10002-hotspot"
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
```

### Node.js 20+
```bash
# Windows
winget install OpenJS.NodeJS.LTS

# Or from https://nodejs.org/
```

### Docker Desktop
```bash
winget install Docker.DockerDesktop
```

### MongoDB (via Docker)
```bash
docker run -d --name mongo -p 27017:27017 mongo:7.0 --replSet rs0 --bind_ip_all
docker exec mongo mongosh --eval "try{rs.status()}catch(e){rs.initiate({_id:'rs0',members:[{_id:0,host:'localhost:27017'}]})}"
```

## Environment Variables

Create `.env` in project root:

```bash
JWT_SECRET=<64-char-base64>
CRYPTO_MASTER_KEY=<32-char-base64>
CORS_ALLOWED_ORIGINS=http://localhost:5173
COOKIE_SECURE=false
```

Generate secrets:
```bash
openssl rand -base64 64  # JWT_SECRET
openssl rand -base64 32  # CRYPTO_MASTER_KEY
```

## Backend Development

```bash
cd backend

# Run tests
./mvnw test

# Run with coverage
./mvnw verify

# Run specific test
./mvnw test -Dtest=McNemarTestTest

# Run application
./mvnw spring-boot:run
```

### Profiles
- `local` - Development (default)
- `test` - TestContainers
- `prod` - Production

### IDE Setup (IntelliJ IDEA)
1. Import as Maven project
2. Enable annotation processing
3. Set JDK 21
4. Run `LlmqBackendApplication`

## Frontend Development

```bash
cd frontend

# Install dependencies
npm install

# Dev server
npm run dev

# Run tests
npm run test:run

# Type check
npx tsc --noEmit

# Lint
npm run lint

# Build
npm run build
```

### Vite Dev Server
- Port: 5173
- Proxy: `/api` → `http://localhost:8080`

## Database Migrations

Migrations are versioned Java classes in `MongoMigrationRunner`:
- v1: Legacy fields, user indexes, audit log
- v2: Evaluation collections (datasets, runs, comparisons, gates, alerts, trends)

To add a migration:
1. Increment version in `MongoMigrationRunner`
2. Add migration method
3. Run `./mvnw spring-boot:run` to apply

## Testing

### Backend
```bash
# All tests
./mvnw test

# Specific package
./mvnw test -Dtest="*Test,!AbstractIntegrationTest"

# With coverage
./mvnw verify
```

### Frontend
```bash
# Unit tests
npm run test:run

# E2E tests (requires running stack)
npm run test:e2e

# Coverage
npm run test:coverage
```

## Docker Development

```bash
# Full stack
docker compose up -d

# Logs
docker compose logs -f backend
docker compose logs -f frontend

# Rebuild
docker compose build backend
docker compose up -d backend
```

## Useful Commands

```bash
# Backend logs
docker compose logs -f backend

# MongoDB shell
docker exec -it mongo mongosh

# View backend JAR
ls -la backend/target/*.jar

# Check JaCoCo report
open backend/target/site/jacoco/index.html

# Frontend bundle analysis
npm run build && npx vite-bundle-analyzer dist
```

## Troubleshooting

### Port Conflicts
```bash
# Find process on port 8080
netstat -ano | findstr :8080
taskkill /PID <pid> /F
```

### MongoDB Replica Set Issues
```bash
# Reinitialize
docker compose down -v
docker compose up -d mongo mongo-init
```

### Frontend Build Errors
```bash
cd frontend
rm -rf node_modules package-lock.json
npm install
```

### JWT Secret Missing
```bash
# Generate new
openssl rand -base64 64
# Set in .env
echo "JWT_SECRET=<new-secret>" > .env
```
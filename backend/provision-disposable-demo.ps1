param(
    [Parameter(Mandatory = $true)]
    [ValidatePattern('^[0-9a-fA-F-]{36}$')]
    [string]$ProjectId
)

$ErrorActionPreference = 'Stop'

# This utility is deliberately bound to the isolated demo stack. It cannot
# provision an account in the owner's ordinary local or production database.
$mongoUri = 'mongodb://127.0.0.1:39017/llmq?directConnection=true'
$apiBase = 'http://127.0.0.1:19081'
$email = 'llmq.demo.viewer@local.test'
$repoRoot = Split-Path -Parent $PSScriptRoot
$demoFile = Join-Path $repoRoot 'frontend/public/local-demo.json'
$tempId = [guid]::NewGuid().ToString('N')
$classpathFile = Join-Path $env:TEMP "llmq-demo-$tempId.classpath"
$javaFile = Join-Path $env:TEMP "ProvisionDisposableDemoViewer-$([guid]::NewGuid().ToString('N')).java"
$javaFileCreated = $false
$password = $null

try {
    if (Test-Path -LiteralPath $demoFile) {
        throw 'A local demo file already exists. Preserve its account before provisioning another.'
    }
    $ignored = & git -C $repoRoot check-ignore -- frontend/public/local-demo.json
    if ($LASTEXITCODE -ne 0 -or -not $ignored) {
        throw 'The local demo credential file must be ignored by Git before provisioning.'
    }
    $health = Invoke-RestMethod -Uri "$apiBase/actuator/health" -TimeoutSec 8
    if ($health.status -ne 'UP') { throw 'The isolated demo backend is not healthy.' }

    $bytes = New-Object byte[] 30
    $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
    try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
    $password = [Convert]::ToBase64String($bytes)

    $javaSource = @'
import com.mongodb.client.MongoClients;
import com.mongodb.client.model.Filters;
import java.time.Instant;
import java.util.Date;
import java.util.UUID;
import org.bson.Document;
import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;

public class ProvisionDisposableDemoViewer {
  private static final String URI = "mongodb://127.0.0.1:39017/llmq?directConnection=true";
  private static final String ADMIN = "llmq.disposable.admin@example.test";
  private static final String EMAIL = "llmq.demo.viewer@local.test";
  private static final String PROJECT_NAME = "Synthetic paired review workspace";
  private static final String PROJECT_DESCRIPTION = "Disposable local workspace for the real mock-provider review workflow.";

  public static void main(String[] args) {
    String uri = System.getenv("LLMQ_DEMO_MONGO_URI");
    String projectId = System.getenv("LLMQ_DEMO_PROJECT_ID");
    String password = System.getenv("LLMQ_DEMO_PASSWORD");
    if (!URI.equals(uri) || projectId == null || password == null || password.length() < 16) {
      throw new IllegalStateException("Disposable demo inputs are missing or point outside the isolated stack.");
    }
    var encoder = Argon2PasswordEncoder.defaultsForSpringSecurity_v5_8();
    String hash = encoder.encode(password);
    if (!encoder.matches(password, hash)) throw new IllegalStateException("Password encoder verification failed.");
    try (var client = MongoClients.create(uri)) {
      var database = client.getDatabase("llmq");
      var users = database.getCollection("users");
      var projects = database.getCollection("projects");
      var members = database.getCollection("project_members");
      if (users.countDocuments() != 1 || users.find(Filters.eq("normalizedEmail", ADMIN)).first() == null) {
        throw new IllegalStateException("Expected one disposable bootstrap administrator; no changes made.");
      }
      if (users.find(Filters.eq("normalizedEmail", EMAIL)).first() != null) {
        throw new IllegalStateException("The disposable viewer account already exists; no changes made.");
      }
      Document project = projects.find(Filters.eq("_id", projectId)).first();
      if (project == null || !PROJECT_NAME.equals(project.getString("name"))
          || !PROJECT_DESCRIPTION.equals(project.getString("description"))) {
        throw new IllegalStateException("Target is not the disposable mock-provider project; no changes made.");
      }
      String userId = UUID.randomUUID().toString();
      Date now = Date.from(Instant.now());
      Document user = new Document("_id", userId).append("email", EMAIL)
          .append("normalizedEmail", EMAIL).append("passwordHash", hash)
          .append("role", "VIEWER").append("status", "ACTIVE")
          .append("createdAt", now).append("updatedAt", now);
      Document membership = new Document("_id", UUID.randomUUID().toString())
          .append("projectId", projectId).append("userId", userId)
          .append("role", "VIEWER").append("createdAt", now).append("updatedAt", now);
      try (var session = client.startSession()) {
        session.startTransaction();
        try {
          users.insertOne(session, user);
          members.insertOne(session, membership);
          session.commitTransaction();
        } catch (RuntimeException error) {
          session.abortTransaction();
          throw error;
        }
      }
      System.out.println("DISPOSABLE_VIEWER_CREATED");
    }
  }
}
'@
    $javaStream = [IO.File]::Open($javaFile, [IO.FileMode]::CreateNew, [IO.FileAccess]::Write, [IO.FileShare]::None)
    $javaFileCreated = $true
    try {
        $javaWriter = [IO.StreamWriter]::new($javaStream, [Text.UTF8Encoding]::new($false))
        $javaWriter.Write($javaSource)
        $javaWriter.Dispose()
    }
    finally {
        $javaStream.Dispose()
    }

    Push-Location $repoRoot
    try {
        & .\backend\mvnw.cmd -q -f .\backend\pom.xml org.apache.maven.plugins:maven-dependency-plugin:3.8.1:build-classpath "-DincludeScope=runtime" "-Dmdep.outputFile=$classpathFile"
        if ($LASTEXITCODE -ne 0) { throw 'Could not resolve the backend runtime classpath.' }
    } finally { Pop-Location }
    $classpath = [IO.File]::ReadAllText($classpathFile).Trim()
    if (-not $classpath) { throw 'Backend runtime classpath was empty.' }

    $env:LLMQ_DEMO_MONGO_URI = $mongoUri
    $env:LLMQ_DEMO_PROJECT_ID = $ProjectId
    $env:LLMQ_DEMO_PASSWORD = $password
    try {
        & java --class-path $classpath $javaFile
        if ($LASTEXITCODE -ne 0) { throw 'Demo viewer provisioning failed.' }
    } finally {
        Remove-Item Env:LLMQ_DEMO_MONGO_URI,Env:LLMQ_DEMO_PROJECT_ID,Env:LLMQ_DEMO_PASSWORD -ErrorAction SilentlyContinue
    }

    $body = @{ email = $email; password = $password } | ConvertTo-Json -Compress
    $login = Invoke-RestMethod -Uri "$apiBase/api/v1/auth/login" -Method Post -ContentType 'application/json' -Body $body -TimeoutSec 20
    if (-not $login.accessToken -or $login.user.email -ne $email) {
        throw 'The normal authentication endpoint did not verify the demo viewer.'
    }
    $headers = @{ Authorization = "Bearer $($login.accessToken)" }
    $project = Invoke-RestMethod -Uri "$apiBase/api/v1/projects/$ProjectId" -Headers $headers -TimeoutSec 15
    if ($project.role -ne 'VIEWER') { throw 'Demo project membership was not read-only.' }
    $denied = $false
    try {
        Invoke-RestMethod -Uri "$apiBase/api/v1/projects" -Method Post -Headers $headers -ContentType 'application/json' -Body '{"name":"Denied demo write"}' -TimeoutSec 15 | Out-Null
    } catch {
        $denied = [int]$_.Exception.Response.StatusCode -eq 403
    }
    if (-not $denied) { throw 'The demo viewer could create a project; do not advertise this account.' }
    $denied = $false
    try {
        Invoke-RestMethod -Uri "$apiBase/api/v1/projects/$ProjectId/models" -Method Post -Headers $headers -ContentType 'application/json' -Body '{"name":"Denied provider","provider":"mock","model":"mock"}' -TimeoutSec 15 | Out-Null
    } catch {
        $denied = [int]$_.Exception.Response.StatusCode -eq 403
    }
    if (-not $denied) { throw 'The demo viewer could change model configuration; do not advertise this account.' }

    $json = @{ email = $email; password = $password; projectName = $project.name } | ConvertTo-Json -Compress
    [IO.File]::WriteAllText($demoFile, $json + "`n", [Text.UTF8Encoding]::new($false))
    Write-Output 'DEMO_VIEWER_LOGIN_READ_AND_WRITE_DENIAL_VERIFIED'
    Write-Output 'Local credential file is Git-ignored and ready for an isolated frontend rebuild.'
} finally {
    Remove-Item Env:LLMQ_DEMO_MONGO_URI,Env:LLMQ_DEMO_PROJECT_ID,Env:LLMQ_DEMO_PASSWORD -ErrorAction SilentlyContinue
    if (Test-Path -LiteralPath $classpathFile) { Remove-Item -LiteralPath $classpathFile -Force }
    if ($javaFileCreated -and (Test-Path -LiteralPath $javaFile)) { Remove-Item -LiteralPath $javaFile -Force }
    $password = $null
}

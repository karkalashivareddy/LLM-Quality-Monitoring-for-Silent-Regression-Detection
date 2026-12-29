package com.klef.llmq.backend.api;

import static org.assertj.core.api.Assertions.assertThat;

import com.klef.llmq.backend.domain.Role;
import com.klef.llmq.backend.domain.User;
import com.klef.llmq.backend.domain.UserStatus;
import com.klef.llmq.backend.repository.UserRepository;
import com.klef.llmq.backend.support.AbstractIntegrationTest;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

/** Runs the real frontend against this test's disposable Testcontainers-backed Spring context. */
class AuthBrowserReviewTest extends AbstractIntegrationTest {
    private static final int BROWSER_PORT = availablePort();

    @DynamicPropertySource
    static void browserOrigin(DynamicPropertyRegistry registry) {
        registry.add("app.security.cors-allowed-origins", () -> "http://127.0.0.1:" + BROWSER_PORT);
    }

    private static int availablePort() {
        try (var socket = new java.net.ServerSocket(0, 0, java.net.InetAddress.getLoopbackAddress())) {
            return socket.getLocalPort();
        } catch (java.io.IOException exception) {
            throw new IllegalStateException("Could not reserve a local port for the browser auth test", exception);
        }
    }
    @Autowired UserRepository users;
    @Autowired PasswordEncoder passwordEncoder;
    @Value("${local.server.port}") int port;

    @Test
    void actualBrowserLoginRefreshRecoveryAndLogout() throws Exception {
        String email = "r7-" + UUID.randomUUID() + "@example.test";
        String password = UUID.randomUUID() + "-R7!";
        users.save(new User(User.newId(), email, passwordEncoder.encode(password), Role.ADMIN, UserStatus.ACTIVE, Instant.now()));

        boolean windows = System.getProperty("os.name").toLowerCase(Locale.ROOT).contains("win");
        ProcessBuilder browser = windows
            ? new ProcessBuilder("cmd.exe", "/c", "npm.cmd", "exec", "playwright", "test", "tests/r7-auth.e2e.ts", "--", "--config=playwright.r7.config.ts", "--workers=1", "--reporter=list")
            : new ProcessBuilder("npx", "playwright", "test", "tests/r7-auth.e2e.ts", "--config=playwright.r7.config.ts", "--workers=1", "--reporter=list");
        browser.directory(new java.io.File("../frontend"));
        browser.redirectErrorStream(true);
        browser.environment().put("R7_API_BASE", "http://127.0.0.1:" + port + "/api/v1");
        browser.environment().put("R7_FRONTEND_PORT", Integer.toString(BROWSER_PORT));
        browser.environment().put("VITE_API_BASE", "http://127.0.0.1:" + port + "/api/v1");
        browser.environment().put("R7_EMAIL", email);
        browser.environment().put("R7_PASSWORD", password);
        Process process = browser.start();
        String output;
        try (var stream = process.getInputStream()) {
            output = new String(stream.readAllBytes(), java.nio.charset.StandardCharsets.UTF_8);
        }
        boolean completed = process.waitFor(240, java.util.concurrent.TimeUnit.SECONDS);
        if (!completed) {
            process.destroyForcibly();
            throw new AssertionError("Browser auth check timed out");
        }
        assertThat(process.exitValue()).withFailMessage("Browser auth check failed; test output follows:\n" + output).isZero();
        assertThat(output).contains("1 passed");
    }
}

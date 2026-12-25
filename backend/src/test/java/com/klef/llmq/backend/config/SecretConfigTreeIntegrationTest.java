package com.klef.llmq.backend.config;

import static org.assertj.core.api.Assertions.assertThat;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Base64;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.boot.WebApplicationType;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Import;

class SecretConfigTreeIntegrationTest {
    @TempDir Path secretDirectory;

    @Test void productionProfileLoadsSyntheticSecretFilesAndPassesGuard() throws Exception {
        write("JWT_SECRET", "synthetic-config-tree-jwt-secret-at-least-thirty-two-bytes");
        write("JWT_PREVIOUS_SECRET", "synthetic-previous-jwt-secret-at-least-thirty-two-bytes");
        write("LOGIN_THROTTLE_HMAC_SECRET", "synthetic-config-tree-login-hmac-secret-at-least-thirty-two-bytes");
        write("RATE_LIMIT_HMAC_SECRET", "synthetic-config-tree-rate-hmac-secret-at-least-thirty-two-bytes");
        write("CRYPTO_MASTER_KEY", Base64.getEncoder().encodeToString(new byte[32]));
        write("CORS_ALLOWED_ORIGINS", "https://llmq.example.test");

        try (var context = new SpringApplicationBuilder(SecretProbe.class).web(WebApplicationType.NONE).profiles("prod")
                .run("--SECRETS_DIR=" + secretDirectory.toAbsolutePath() + "/")) {
            assertThat(context.getEnvironment().getProperty("app.security.jwt-secret"))
                .isEqualTo("synthetic-config-tree-jwt-secret-at-least-thirty-two-bytes");
            assertThat(context.getEnvironment().getProperty("app.security.jwt-previous-secret"))
                .isEqualTo("synthetic-previous-jwt-secret-at-least-thirty-two-bytes");
            assertThat(context.getEnvironment().getProperty("server.request.header.forwarded.strategy"))
                .isEqualTo("none");
            assertThat(context.getEnvironment().getProperty("springdoc.api-docs.enabled", Boolean.class))
                .isFalse();
            assertThat(context.getEnvironment().getProperty("springdoc.swagger-ui.enabled", Boolean.class))
                .isFalse();
        }
    }

    private void write(String name, String value) throws Exception {
        Files.writeString(secretDirectory.resolve(name), value, StandardCharsets.UTF_8);
    }

    @Configuration(proxyBeanMethods = false)
    @Import(ProductionConfigurationGuard.class)
    static class SecretProbe {}
}

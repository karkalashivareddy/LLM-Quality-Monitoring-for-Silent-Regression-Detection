package com.klef.llmq.backend.config;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import java.util.Base64;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

class ProductionConfigurationGuardTest {
    @Test void acceptsSyntheticSecretsLoadedFromASecretStorePropertySource() {
        MockEnvironment env = validEnvironment();
        assertThatCode(() -> new ProductionConfigurationGuard(env).afterPropertiesSet()).doesNotThrowAnyException();
    }

    @Test void rejectsMissingOrUnsafeProductionSecrets() {
        MockEnvironment env = validEnvironment().withProperty("app.security.jwt-secret", "too-short");
        assertThatThrownBy(() -> new ProductionConfigurationGuard(env).afterPropertiesSet())
            .isInstanceOf(IllegalStateException.class).hasMessageContaining("jwt-secret");
    }

    private MockEnvironment validEnvironment() {
        return new MockEnvironment()
            .withProperty("app.security.jwt-secret", "synthetic-test-jwt-secret-at-least-thirty-two-bytes")
            .withProperty("app.security.login.hmac-secret", "synthetic-test-login-hmac-secret-at-least-thirty-two-bytes")
            .withProperty("app.security.rate-limit.hmac-secret", "synthetic-test-rate-hmac-secret-at-least-thirty-two-bytes")
            .withProperty("app.crypto.master-key", Base64.getEncoder().encodeToString(new byte[32]))
            .withProperty("app.security.cors-allowed-origins", "https://llmq.example.test")
            .withProperty("app.security.cookie-secure", "true");
    }
}
